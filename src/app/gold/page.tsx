import type { Metadata } from "next";

/** The home page in black and gold. The look itself is switched on in src/lib/look.ts. */
export { default } from "../page";
// Same page as "/", so keep it out of search results.
export const metadata: Metadata = { robots: { index: false } };
