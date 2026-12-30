"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";

/**
 * Moving crowd behind the gold home page: a real club, hands up, looped.
 * Only drawn (and only downloaded) in the gold look, see src/lib/look.ts.
 *
 * Footage: https://www.pexels.com/video/people-having-fun-at-a-concert-2022395/
 * Pexels License: free for commercial use, no credit required. Recoloured to
 * black and gold, slowed down, and its strobe lights evened out so it never
 * flashes. No sound. Files: public/media/gold-crowd.{mp4,jpg}
 */
export function GoldCrowd() {
  const [show, setShow] = useState<"video" | "still" | null>(null);
  useEffect(() => {
    if (document.documentElement.dataset.look !== "gold") return;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    // A still picture for people who turned off motion or are saving data.
    setShow(saveData || matchMedia("(prefers-reduced-motion: reduce)").matches ? "still" : "video");
  }, []);
  if (!show) return null;
  const cls = "gold-crowd absolute inset-0 h-full w-full object-cover object-center";
  return show === "still" ? (
    <img src="/media/gold-crowd.jpg" alt="" className={cls} />
  ) : (
    <video
      src="/media/gold-crowd.mp4"
      poster="/media/gold-crowd.jpg"
      className={cls}
      // iPhones only autoplay muted, inline video, and React can miss setting `muted` in time.
      ref={(v) => {
        if (!v) return;
        v.muted = true;
        v.play().catch(() => {});
      }}
      autoPlay
      muted
      loop
      playsInline
      tabIndex={-1}
    />
  );
}
