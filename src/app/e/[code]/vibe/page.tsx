import { notFound, redirect } from "next/navigation";
import { getEventByCode, toPublicEvent } from "@/lib/services/events";
import { currentGuest } from "@/lib/session";
import { VibePicker } from "./VibePicker";

type Props = { params: Promise<{ code: string }> };
export const dynamic = "force-dynamic";
export const metadata = { title: "Pick your vibe" };

/** After an RSVP from the flyer invite: choose one of the host's vibes, then see its songs. */
export default async function VibePage({ params }: Props) {
  const event = await getEventByCode((await params).code);
  if (!event) notFound();
  if (event.status === "ended") redirect(`/e/${event.code}/replay`);
  if (!(await currentGuest(event))) redirect(`/e/${event.code}`);
  const { vibes } = toPublicEvent(event);
  if (vibes.length === 0) redirect(`/e/${event.code}/pick`);
  return <VibePicker code={event.code} eventName={event.name} vibes={vibes} />;
}
