import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { put } from "@vercel/blob";
import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { sessions, userSessions, users, verifications } from "@/lib/db/schema";
import { embedProfile, verifyCredential, type VerificationResult } from "@/lib/ai";
import { ALL_CATALOG_SESSIONS } from "@/lib/event-catalog";
import { fetchGithubProfile } from "@/lib/github";
import { attemptEffect } from "@/lib/onboarding-policy";
import { checkFailure, stripAnsi } from "@/lib/check-failure";
import { normalizeLink } from "@/lib/links";

const IS_DEVELOPMENT = process.env.NODE_ENV === "development";

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const clerkUser = await currentUser();
  if (!clerkUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    return await handleOnboarding(req, userId, clerkUser);
  } catch (error) {
    // Reached only by a database or storage failure: the AI steps below report their own
    // failures and run before anything is written. The person keeps their answers and can retry.
    console.error("[onboarding] failed", error);
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      {
        error: "Onboarding failed",
        message:
          "Your profile didn't finish saving. Your answers are still here, so please try again in a minute.",
        detail: IS_DEVELOPMENT ? stripAnsi(message) : null,
      },
      { status: 503 }
    );
  }
}

async function handleOnboarding(
  req: NextRequest,
  userId: string,
  clerkUser: NonNullable<Awaited<ReturnType<typeof currentUser>>>
) {
  const formData = await req.formData();
  const buildingText = String(formData.get("buildingText") ?? "");
  const lookingForText = String(formData.get("lookingForText") ?? "");
  const linkedinUrl = normalizeLink(formData.get("linkedinUrl")) ?? "";
  const credentialFile = formData.get("credentialImage");

  if (!(credentialFile instanceof File)) {
    return NextResponse.json({ error: "Missing credential image" }, { status: 400 });
  }

  const name = `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() ||
    clerkUser.username ||
    "Startup School attendee";

  const arrayBuffer = await credentialFile.arrayBuffer();
  const imageBytes = Buffer.from(arrayBuffer);
  const mediaType = credentialFile.type || "image/jpeg";

  // Every AI step runs before anything is stored, so a check that breaks leaves no trace
  // and the person can simply submit again.
  let verification: VerificationResult;
  try {
    verification = await verifyCredential(imageBytes, mediaType, name);
  } catch (error) {
    console.error("[onboarding] badge check unavailable", error);
    return NextResponse.json(
      {
        error: "Badge check unavailable",
        ...checkFailure(error, IS_DEVELOPMENT),
      },
      { status: 503 }
    );
  }

  // A badge/schedule printed with someone else's name is a shared screenshot, not
  // proof this person attended. `null` means no name was visible, which we allow.
  const nameMismatch = verification.nameMatchesClaim === false;
  const passesVerification = verification.isValidCredential && !nameMismatch;

  let embedding: number[] | null = null;
  if (passesVerification) {
    try {
      embedding = await embedProfile(buildingText, lookingForText);
    } catch (error) {
      console.error("[onboarding] profile matching unavailable", error);
      return NextResponse.json(
        {
          error: "Profile matching unavailable",
          ...checkFailure(error, IS_DEVELOPMENT),
        },
        { status: 503 }
      );
    }
  }

  const blob = await put(`credentials/${userId}-${Date.now()}`, imageBytes, {
    access: "private",
    contentType: mediaType,
  });

  const db = getDb();

  const [existing] = await db
    .select({ id: users.id, verified: users.verified })
    .from(users)
    .where(eq(users.clerkUserId, userId));

  const effect = attemptEffect(existing ?? null, passesVerification);

  let dbUserId: string;
  if (effect === "record-only" && existing) {
    // A refused re-upload from a verified attendee must not touch their profile: it would
    // flip them to unverified and drop them out of the directory. Log the attempt only.
    dbUserId = existing.id;
  } else {
    // Only fetched when the person supplied their own handle, and only ever their
    // own public profile.
    const githubUsername = String(formData.get("githubUsername") ?? "").trim();
    const githubProfile = githubUsername ? await fetchGithubProfile(githubUsername) : null;

    const interests = String(formData.get("interests") ?? "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const userValues = {
      clerkUserId: userId,
      name,
      linkedinUrl,
      photoUrl: clerkUser.imageUrl,
      headline: buildingText.slice(0, 140),
      buildingText,
      lookingForText,
      bio: String(formData.get("bio") ?? "").trim() || null,
      githubUsername: githubProfile?.username ?? (githubUsername || null),
      githubData: githubProfile ? JSON.stringify(githubProfile) : null,
      websiteUrl: normalizeLink(formData.get("websiteUrl")),
      xUrl: normalizeLink(formData.get("xUrl")),
      devpostUrl: normalizeLink(formData.get("devpostUrl")),
      interests: interests.length ? interests : null,
      verified: passesVerification,
      // Only a passing attempt rewrites the matching vector; a refused one leaves it alone.
      ...(embedding ? { embedding } : {}),
    };

    if (existing) {
      await db.update(users).set(userValues).where(eq(users.id, existing.id));
      dbUserId = existing.id;
    } else {
      const [inserted] = await db.insert(users).values(userValues).returning({ id: users.id });
      dbUserId = inserted.id;
    }
  }

  await db.insert(verifications).values({
    userId: dbUserId,
    imageBlobUrl: blob.url,
    modelResponseJson: JSON.stringify(verification),
    status: passesVerification ? "verified" : "rejected",
  });

  if (!passesVerification) {
    const reason = nameMismatch
      ? `That credential is printed with a different name (${verification.nameOnCredential}). Please upload your own badge or schedule.`
      : verification.reason ?? "That doesn't look like a valid Startup School credential.";
    const keptNote =
      effect === "record-only" ? " Your verified profile is unchanged." : "";
    return NextResponse.json(
      { reason: reason + keptNote, keptVerifiedProfile: effect === "record-only" },
      { status: 422 }
    );
  }

  // Sessions the model read off the schedule, plus after-parties the user picked by hand
  // (those never appear on the YC Agent schedule, but a party of a few dozen people is a
  // far tighter co-location signal than a 6,000-person Center Court session).
  const knownSlugs = new Set(ALL_CATALOG_SESSIONS.map((s) => s.slug));
  const claimedSlugs = new Set(
    [...verification.sessionSlugs, ...formData.getAll("afterParties").map(String)].filter(
      (slug) => knownSlugs.has(slug)
    )
  );

  if (claimedSlugs.size) {
    const rows = await db
      .select({ id: sessions.id, slug: sessions.slug })
      .from(sessions)
      .where(inArray(sessions.slug, [...claimedSlugs]));

    for (const row of rows) {
      await db
        .insert(userSessions)
        .values({ userId: dbUserId, sessionId: row.id })
        .onConflictDoNothing();
    }
  }

  return NextResponse.json({ ok: true });
}
