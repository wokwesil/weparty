import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getEventByCode, hostedBy, toPublicEvent } from "@/lib/services/events";
import { currentGuest } from "@/lib/session";
import { baseUrl } from "@/lib/urls";
import { InviteForm } from "./InviteForm";

type Props = { params: Promise<{ code: string }> };
export const dynamic = "force-dynamic";

/** The flyer is the link preview, so it shows up in the text or DM the host sends. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEventByCode((await params).code);
  if (!event) return { title: "Party not found" };
  const cover = toPublicEvent(event).lobby.coverUrl;
  const title = `You're invited: ${event.name}`;
  const description = `Hosted by ${await hostedBy(event)}, featuring We Party. RSVP with your Instagram, then pick the songs.`;
  const images = cover ? [`${await baseUrl()}${cover}`] : undefined;
  return {
    title,
    description,
    openGraph: { title, description, images, type: "website", siteName: "We Party" },
    twitter: { card: images ? "summary_large_image" : "summary", title, description, images },
  };
}

/**
 * The invite a host sends out: the party's flyer, RSVP with Instagram, then
 * pick a vibe (when the host set some) and songs. The normal party link and
 * the QR code open /e/<code> instead, which has no flyer.
 */
export default async function InvitePage({ params }: Props) {
  const event = await getEventByCode((await params).code);
  if (!event) notFound();
  const pub = toPublicEvent(event);
  if (event.status === "ended" || !pub.lobby.coverUrl) redirect(`/e/${event.code}`);
  const guest = await currentGuest(event);
  return (
    <InviteForm
      code={event.code}
      eventName={event.name}
      hostName={await hostedBy(event)}
      venue={event.venue_name}
      startsAt={pub.startsAt}
      flyerUrl={pub.lobby.coverUrl}
      message={pub.lobby.message}
      dressCode={pub.lobby.dressCode}
      // One vibe leaves nothing to choose, so that goes straight to the songs.
      next={pub.vibes.length > 1 ? "vibe" : "pick"}
      goingAs={guest?.instagram_username ?? null}
    />
  );
}
