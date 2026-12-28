import { describe, expect, it } from "vitest";
import { cleanLobby, DEFAULT_LOBBY, LOBBY_THEMES, lobbyPublic, lobbyStyle } from "../../src/lib/lobby";
import { normalizeSettings } from "../../src/lib/ranking";

describe("party lobby looks", () => {
  it("defaults to the classic look, unlisted", () => {
    expect(cleanLobby(undefined)).toEqual(DEFAULT_LOBBY);
    expect(normalizeSettings({}).lobby).toEqual(DEFAULT_LOBBY);
  });

  it("cleans whatever a host sends", () => {
    const l = cleanLobby({
      theme: "nope",
      accent: "red; background:url(x)",
      font: "comic-sans",
      background: "video",
      message: "  Kay's\n25th   birthday \u0007 ".padEnd(400, "!"),
      dressCode: "All white",
      listed: "yes",
    });
    expect(l.theme).toBe("neon");
    expect(l.accent).toBe("");
    expect(l.font).toBe("");
    expect(l.background).toBe("glow");
    expect(l.message.startsWith("Kay's 25th birthday !")).toBe(true);
    expect(l.message.length).toBe(160);
    expect(l.dressCode).toBe("All white");
    expect(l.listed).toBe(false);
    expect(cleanLobby({ accent: "#E2B857", listed: true, theme: "black-card", font: "poster" })).toMatchObject({
      accent: "#e2b857",
      listed: true,
      theme: "black-card",
      font: "poster",
    });
  });

  it("every theme sets the full colour set and readable button text", () => {
    for (const t of LOBBY_THEMES) {
      const s = lobbyStyle({ theme: t.id, accent: "", font: "", background: "glow", coverUrl: null });
      for (const k of ["--color-pink", "--color-violet", "--color-night", "--color-muted", "--font-display", "--btn-ink"]) {
        expect(s[k], `${t.id} ${k}`).toBeTruthy();
      }
    }
    // Gold buttons get dark text; hot pink keeps white.
    expect(lobbyStyle({ theme: "black-card", accent: "", font: "", background: "glow", coverUrl: null })["--btn-ink"]).toBe("#0b0a08");
    expect(lobbyStyle({ theme: "neon", accent: "", font: "", background: "glow", coverUrl: null })["--btn-ink"]).toBe("#ffffff");
    expect(lobbyStyle({ theme: "neon", accent: "#ffffff", font: "", background: "glow", coverUrl: null })["--btn-ink"]).toBe("#0b0a08");
  });

  it("falls back from 'flyer' when no flyer is uploaded", () => {
    const l = cleanLobby({ background: "flyer" });
    expect(lobbyPublic(l, null).background).toBe("glow");
    expect(lobbyPublic(l, "/api/e/abc/cover?v=1").background).toBe("flyer");
    expect(lobbyStyle({ ...lobbyPublic(l, "/api/e/abc/cover?v=1") })["--lobby-photo"]).toContain("/api/e/abc/cover?v=1");
  });
});
