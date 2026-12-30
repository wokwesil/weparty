"use client";
import { useLayoutEffect } from "react";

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
      // Storage blocked: only /gold itself can be gold.
      if (location.pathname === "/gold") document.documentElement.dataset.look = "gold";
    }
  }, []);
  return null;
}
