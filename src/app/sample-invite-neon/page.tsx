import type { Metadata } from "next";
import { vibeTags } from "@/lib/vibes";
import { SampleInvite } from "../sample-invite/SampleInvite";

export const metadata: Metadata = { title: "Sample invite", robots: { index: false } };

/** The sample invite in the first (neon) look, to compare with the gold one. src/lib/look.ts keeps it neon. */
export default function NeonSampleInvitePage() {
  return <SampleInvite vibes={vibeTags(["hip-hop-now", "rnb", "afrobeats"])} hostHref="/#how-it-works" flyerUrl="/media/sample-flyer-neon.jpg" />;
}
