"use client";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { canPromptInstall, currentDevice, isStandalone, onInstallChange, promptInstall, wasJustInstalled, type InstallDevice } from "@/lib/install";
import { isNativeApp } from "@/lib/native";

const STEPS: Record<Exclude<InstallDevice, "desktop">, { title: string; steps: React.ReactNode[] }> = {
  "ios-safari": {
    title: "On your iPhone",
    steps: [
      <>Tap <b>Share</b>, the square with an arrow. Don&apos;t see it? Tap <b>•••</b> first.</>,
      <>Scroll down and tap <b>Add to Home Screen</b>.</>,
      <>Tap <b>Add</b>. We Party is now on your home screen.</>,
    ],
  },
  "ios-other": {
    title: "On your iPhone",
    steps: [
      <>Tap <b>Share</b>, the square with an arrow, in the address bar or menu.</>,
      <>Tap <b>Add to Home Screen</b>. If it isn&apos;t there, open this page in Safari.</>,
      <>Tap <b>Add</b>. We Party is now on your home screen.</>,
    ],
  },
  android: {
    title: "On your Android phone",
    steps: [
      <>Tap your browser&apos;s menu, usually <b>⋮</b>.</>,
      <>Tap <b>Install app</b> or <b>Add to Home screen</b>.</>,
      <>Tap <b>Install</b>. We Party is now with your other apps.</>,
    ],
  },
  "in-app": {
    title: "First, open this in your browser",
    steps: [
      <>You&apos;re inside another app, which can&apos;t save We Party. Tap its menu, usually <b>•••</b> or <b>⋮</b>.</>,
      <>Tap <b>Open in browser</b>, or copy the link below and paste it into Safari or Chrome.</>,
      <>This page will then show you how to save We Party.</>,
    ],
  },
};

export function GetTheApp({ url, qr }: { url: string; qr: string }) {
  const [device, setDevice] = useState<InstallDevice | "installed" | null>(null);
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  const canInstall = useSyncExternalStore(onInstallChange, canPromptInstall, () => false);
  const justInstalled = useSyncExternalStore(onInstallChange, wasJustInstalled, () => false);
  useEffect(() => setDevice(isNativeApp() || isStandalone() ? "installed" : currentDevice()), []);

  if (!device) return <div className="min-h-72" aria-hidden />;

  if (device === "installed" || justInstalled) {
    return (
      <section className="glass rounded-3xl p-6 text-center">
        <h2 className="font-display text-xl font-bold">You&apos;ve got the app</h2>
        <p className="mt-2 text-muted">
          {device === "installed" ? "You're using it right now." : "Look for the We Party icon with your other apps."}
        </p>
        <Link href="/" className="btn btn-primary mt-5 w-full py-4">Enter a party</Link>
      </section>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  };

  const guide = device === "desktop" ? null : STEPS[device];
  return (
    <>
      {canInstall && (
        <button className="btn btn-primary w-full py-4 text-lg" onClick={promptInstall}>Install We Party</button>
      )}

      {guide && !canInstall && (
        <section className="glass rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold">{guide.title}</h2>
          <ol className="mt-5 flex list-none flex-col gap-5 p-0">
            {guide.steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-black" aria-hidden>{i + 1}</span>
                <p className="pt-1 leading-relaxed">{step}</p>
              </li>
            ))}
          </ol>
          {device === "in-app" && (
            <>
              <button className="btn btn-primary mt-6 w-full py-4" onClick={copy}>{copied === "yes" ? "Link copied" : "Copy link"}</button>
              <p className="mt-3 text-center text-sm break-all text-muted select-all">{url}</p>
              <p role="status" className="text-center text-sm text-amber-200">{copied === "failed" ? "Couldn't copy. Press and hold the link above instead." : ""}</p>
            </>
          )}
        </section>
      )}

      {device === "desktop" && (
        <section className="glass flex flex-col items-center gap-4 rounded-3xl p-6 text-center">
          <h2 className="font-display text-xl font-bold">Scan with your phone</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR code for the Get the app page" width={220} height={220} className="rounded-2xl" />
          <p className="text-muted">Point your phone&apos;s camera at the code to get We Party on your phone.</p>
        </section>
      )}

      {(device === "ios-safari" || device === "ios-other") && (
        <p className="text-sm text-muted">
          At a party right now? Stay in this browser until it ends. The app starts fresh, so it won't have your spot. Use it for the next one.
        </p>
      )}
    </>
  );
}
