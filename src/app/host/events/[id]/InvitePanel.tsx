"use client";
import { useToast } from "@/components/Toast";
import { shareLink } from "@/lib/native";
import type { PartySettings } from "@/lib/ranking";
import { FlyerUpload } from "./FlyerUpload";

/** "Flyer invite": the host adds the party flyer and sends one link that opens on it. */
export function InvitePanel({
  eventId,
  eventName,
  joinUrl,
  settings,
  coverUrl,
  hostName,
  onSaved,
}: {
  eventId: string;
  eventName: string;
  joinUrl: string;
  settings: PartySettings;
  coverUrl: string | null;
  /** The host account's name. */
  hostName: string;
  onSaved: () => void;
}) {
  const toast = useToast();
  const url = `${joinUrl}/invite`;
  const send = async () => {
    const how = await shareLink({ title: eventName, text: `You're invited to ${eventName}. RSVP and pick your songs:`, url });
    if (how === "copied") toast("Invite link copied. Paste it in a text or DM.", "success");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast("Invite link copied.", "success");
    } catch {
      toast("Couldn't copy. Press and hold the link to copy it.", "error");
    }
  };

  return (
    <section className="glass flex max-w-xl flex-col gap-6 rounded-3xl p-5">
      <div>
        <h2 className="font-display text-lg font-bold">Flyer invite</h2>
        <p className="mt-1 text-sm text-muted">
          One link with your party code built in. Guests see your flyer, RSVP with their Instagram, then select songs.
          {settings.vibes.length > 1 ? " They pick a vibe first, because you set tonight's vibes." : " Set two or more in “Tonight's vibes” to have them pick a vibe first."}
        </p>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold">Your flyer</p>
        <FlyerUpload eventId={eventId} coverUrl={coverUrl} onSaved={onSaved} />
      </div>

      <p className="text-sm">Guests see: Hosted by <b>{hostName}</b> featuring <b>We Party</b></p>

      {coverUrl ? (
        <div className="flex flex-col gap-3">
          <p className="rounded-xl bg-night-2 px-4 py-3 font-mono text-sm break-all">{url}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={send}>Send invite</button>
            <button type="button" className="btn btn-ghost" onClick={copy}>Copy link</button>
            <a className="btn btn-ghost" href={url} target="_blank" rel="noreferrer">See it as a guest</a>
          </div>
          <p className="text-xs text-muted">RSVPs show up in your Guests tab. Your QR code and regular party link stay the same, with no flyer.</p>
        </div>
      ) : (
        <p className="text-sm text-muted">Upload a flyer to get your invite link.</p>
      )}
    </section>
  );
}
