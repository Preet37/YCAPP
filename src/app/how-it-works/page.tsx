import type { Metadata } from "next";
import { hasClerkKeys } from "@/lib/clerk-enabled";
import { HowItWorksDemo } from "@/components/demo/how-it-works-demo";

export const metadata: Metadata = {
  title: "How Batch works — Startup School Networking",
  description:
    "An interactive walkthrough of Batch: verify your badge, see your rooms as a track, and find the people you shared them with. Runs on sample data.",
};

export default function HowItWorksPage() {
  return (
    <main className="flex-1 w-full">
      <HowItWorksDemo signupHref={hasClerkKeys ? "/onboarding" : null} />
    </main>
  );
}
