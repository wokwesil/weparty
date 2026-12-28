/**
 * Saving We Party to a phone's home screen (the installable website, or PWA).
 *
 * Chrome-style browsers hand the page an "install event" once, often early, so it is
 * caught here as soon as the site's code loads. Both the small banner (AppShell)
 * and the Get the app page (/get) use the same saved event.
 */
export type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/** Which instructions a visitor needs. */
export type InstallDevice = "in-app" | "ios-safari" | "ios-other" | "android" | "desktop";

export function detectDevice(ua: string, touchPoints = 0): InstallDevice {
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && touchPoints > 1);
  const android = /Android/.test(ua);
  // Browsers built into social apps can't save a site to the home screen.
  if ((ios || android) && /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Snapchat|; wv\)/i.test(ua)) return "in-app";
  if (ios) return /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/.test(ua) ? "ios-safari" : "ios-other";
  return android ? "android" : "desktop";
}

export function currentDevice(): InstallDevice {
  return detectDevice(navigator.userAgent, navigator.maxTouchPoints);
}

/** True when We Party was opened from its home screen icon. */
export function isStandalone() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

let saved: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own button instead of the browser's
    saved = e as InstallEvent;
    changed();
  });
  window.addEventListener("appinstalled", () => {
    saved = null;
    installed = true;
    changed();
  });
}

export function onInstallChange(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const canPromptInstall = () => saved !== null;
export const wasJustInstalled = () => installed;

/** Opens the browser's own install box. Browsers allow each saved event to be used once. */
export async function promptInstall() {
  const event = saved;
  if (!event) return;
  saved = null;
  try {
    await event.prompt();
    await event.userChoice;
  } catch {
    /* closed, or the browser refused */
  }
  changed();
}
