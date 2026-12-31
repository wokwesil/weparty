"use client";
import { useEffect } from "react";

/**
 * The few seconds before the flyer: WE PARTY, where we control the vibes,
 * you've been invited to..., then the flyer pops in (globals.css, "Flyer
 * invite intro"). A tap or any key skips it. It is only for show, so screen
 * readers go straight to the invite, and people who turned off motion never
 * see it.
 */
export function InviteIntro({ eventName, onSkip }: { eventName: string; onSkip: () => void }) {
  useEffect(() => {
    window.addEventListener("keydown", onSkip);
    return () => window.removeEventListener("keydown", onSkip);
  }, [onSkip]);

  return (
    <div className="invite-intro" aria-hidden onClick={onSkip}>
      <div className="invite-beat invite-beat-1">
        <span className="invite-word text-gradient">WE</span>
        <span className="invite-word invite-word-2 text-gradient">PARTY</span>
      </div>
      <div className="invite-beat invite-beat-2">
        <span className="invite-word">Where we</span>
        <span className="invite-word invite-word-2">control</span>
        <span className="invite-word invite-word-3 text-gradient">the vibes</span>
      </div>
      <div className="invite-beat invite-beat-3">
        <span className="invite-word invite-small">You&apos;ve been invited to</span>
        <span className="invite-word invite-word-2 invite-name text-gradient">{eventName}</span>
      </div>
      <p className="absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-xs text-muted">Tap to skip</p>
    </div>
  );
}
