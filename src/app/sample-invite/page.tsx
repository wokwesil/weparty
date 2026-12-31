import type { Metadata } from "next";
import { vibeTags } from "@/lib/vibes";
import { SampleInvite } from "./SampleInvite";

export const metadata: Metadata = { title: "Sample invite", robots: { index: false } };

/** A made-up party to show what guests get when a host sends the flyer invite. Saves nothing. */
export default function SampleInvitePage() {
  return <SampleInvite vibes={vibeTags(["hip-hop-now", "rnb", "afrobeats"])} />;
}
