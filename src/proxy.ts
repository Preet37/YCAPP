import { NextResponse } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const hasClerkKeys = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
);

// API routes are NOT protected here: auth.protect() answers a signed-out fetch with a redirect to
// the hosted sign-in page, which the browser can't read (it surfaces as "Failed to fetch").
// The route handlers check auth() themselves and return a 401 the form can explain.
const isProtectedRoute = createRouteMatcher([
  "/onboarding(.*)",
  "/directory(.*)",
  "/api/directory(.*)",
]);

export default hasClerkKeys
  ? clerkMiddleware(async (auth, req) => {
      if (isProtectedRoute(req)) {
        await auth.protect();
      }
    })
  : () => NextResponse.next();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
