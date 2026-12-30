"use client";
import { useEffect } from "react";

/**
 * Gold home page only: every element marked `data-slide` ("left" or "right")
 * pops onto the screen from that side, with a bounce, when you scroll to it.
 * The marked element itself stays put so it can be watched; its child does the moving
 * (globals.css). Without JavaScript, or with motion turned off, everything is
 * simply there.
 */
export function SlideIn() {
  useEffect(() => {
    if (document.documentElement.dataset.look !== "gold") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = [...document.querySelectorAll<HTMLElement>("[data-slide]")];
    const seen = new IntersectionObserver(
      (entries) => {
        // Cards that arrive together come in one after another.
        entries
          .filter((e) => e.isIntersecting)
          .forEach((e, i) => {
            const el = e.target as HTMLElement;
            el.style.setProperty("--slide-delay", `${i * 150}ms`);
            el.dataset.slideState = "in";
            seen.unobserve(el);
          });
      },
      { threshold: 0.25 },
    );
    for (const el of items) {
      el.dataset.slideState = "wait";
      seen.observe(el);
    }
    return () => {
      seen.disconnect();
      for (const el of items) delete el.dataset.slideState;
    };
  }, []);
  return null;
}
