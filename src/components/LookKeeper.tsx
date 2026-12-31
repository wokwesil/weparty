"use client";
import { useLayoutEffect } from "react";
import { GOLD_PAGES } from "@/lib/look";

/**
 * Puts the gold look back if React has to redraw the whole page while it
 * starts up (a browser extension or translation changing the page can cause
 * that), which wipes what the <head> script in src/lib/look.ts set.
 */
export function LookKeeper() {
  useLayoutEffect(() => {
    try {
      if (sessionStorage.getItem("weparty-look") === "gold") document.documentElement.dataset.look = "gold";
    } catch {
      // Storage blocked: only the gold pages themselves can be gold.
      if (GOLD_PAGES.test(location.pathname)) document.documentElement.dataset.look = "gold";
    }
  }, []);
  return null;
}
