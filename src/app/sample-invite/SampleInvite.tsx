"use client";
import { useState } from "react";
import { Backdrop, Wordmark } from "@/components/Brand";
import type { VibeTag } from "@/lib/vibes";
import { InviteForm } from "../e/[code]/invite/InviteForm";
import { VibePicker } from "../e/[code]/vibe/VibePicker";

const PARTY = "We Party Launch Party";

export function SampleInvite({ vibes, hostHref, flyerUrl = "/media/sample-flyer.jpg" }: { vibes: VibeTag[]; hostHref?: string; flyerUrl?: string }) {
  const [step, setStep] = useState<"invite" | "vibe" | "end">("invite");
  const go = (s: typeof step) => {
    window.scrollTo(0, 0);
    setStep(s);
  };
  return (
    <>
      {step === "invite" && (
        <InviteForm
          code="sample"
          eventName={PARTY}
          hostName="Your Name"
          venue="Your venue"
          startsAt={null}
          flyerUrl={flyerUrl}
          message={null}
          dressCode={null}
          next="vibe"
          goingAs={null}
          hostHref={hostHref}
          onSample={() => go("vibe")}
        />
      )}
      {step === "vibe" && <VibePicker code="sample" eventName={PARTY} vibes={vibes} onPick={() => go("end")} />}
      {step === "end" && (
        <main className="relative mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-5 text-center">
          <Backdrop />
          <Wordmark />
          <h1 className="font-display text-3xl font-black leading-tight">Then they select songs</h1>
          <p className="text-sm text-muted">That&apos;s the end of the sample. At a real party, song picking opens here and nothing you typed was saved.</p>
          <button type="button" className="btn btn-primary w-full py-4 text-lg" onClick={() => go("invite")}>PLAY IT AGAIN</button>
        </main>
      )}
    </>
  );
}
