import { describe, expect, it } from "vitest";
import { fadeLevel, shouldMoveOn } from "@/lib/fade";
import { normalizeSettings } from "@/lib/ranking";

describe("Kickback Mode fades", () => {
  it("comes up over 3 seconds, holds, then goes down over the last 6", () => {
    expect(fadeLevel(0, 200)).toBe(0);
    expect(fadeLevel(1.5, 200)).toBeCloseTo(0.5);
    expect(fadeLevel(60, 100)).toBe(1);
    expect(fadeLevel(190, 3)).toBeCloseTo(0.5);
    expect(fadeLevel(200, 0)).toBe(0);
    expect(fadeLevel(60, Infinity)).toBe(1);
  });
  it("moves on only at the very end, never while a song is loading", () => {
    expect(shouldMoveOn(199.5, 0.5)).toBe(true);
    expect(shouldMoveOn(190, 10)).toBe(false);
    expect(shouldMoveOn(0, 0)).toBe(false);
  });
});

describe("Kickback Mode setting", () => {
  it("is off by default and never on together with DJ Mode", () => {
    expect(normalizeSettings({}).kickback).toBe(false);
    expect(normalizeSettings({ kickback: true }).kickback).toBe(true);
    expect(normalizeSettings({ kickback: true, djMode: true }).kickback).toBe(false);
  });
});
