"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useToast } from "@/components/Toast";
import { apiFetch, resizeImageFit } from "@/lib/client";
import {
  ACCENT_SWATCHES,
  getTheme,
  LOBBY_FONTS,
  LOBBY_THEMES,
  lobbyStyle,
  MAX_DRESS_CODE,
  MAX_LOBBY_MESSAGE,
  type LobbyBackground,
  type LobbySettings,
} from "@/lib/lobby";
import type { PartySettings } from "@/lib/ranking";

const BACKGROUNDS: { id: LobbyBackground; label: string; note: string }[] = [
  { id: "glow", label: "Glow", note: "Soft lights in your colours" },
  { id: "crowd", label: "Crowd photo", note: "Hands up under stage lights" },
  { id: "flyer", label: "Your flyer", note: "Your flyer, blurred behind" },
];

/** "Lobby look": the host picks a design for their party and makes it their own. */
export function LobbyPanel({
  eventId,
  code,
  eventName,
  startsAt,
  settings,
  coverUrl,
  role,
  onSaved,
}: {
  eventId: string;
  code: string;
  eventName: string;
  startsAt: string | null;
  settings: PartySettings;
  coverUrl: string | null;
  role: string;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [l, setL] = useState<LobbySettings>(settings.lobby);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Keep in step if another host device changes the look.
  const key = JSON.stringify(settings.lobby);
  useEffect(() => {
    setL(settings.lobby);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = <K extends keyof LobbySettings>(k: K, v: LobbySettings[K]) => setL((p) => ({ ...p, [k]: v }));
  const theme = getTheme(l.theme);
  const dirty = JSON.stringify(l) !== key;
  const canList = role !== "dj";

  const save = async (next = l) => {
    setSaving(true);
    try {
      await apiFetch(`/api/host/events/${eventId}/settings`, { method: "PATCH", json: { lobby: next } });
      toast("Lobby saved. Guests see the new look now.", "success");
      onSaved();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const blob = await resizeImageFit(file);
      const res = await fetch(`/api/host/events/${eventId}/cover`, { method: "POST", body: blob, headers: { "Content-Type": "image/jpeg" } });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Upload failed. Try again.");
      toast("Flyer uploaded.", "success");
      // A flyer is the best backdrop, so switch to it (host can change back).
      setL((p) => ({ ...p, background: "flyer" }));
      onSaved();
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const removeFlyer = async () => {
    try {
      await apiFetch(`/api/host/events/${eventId}/cover`, { method: "DELETE" });
      if (l.background === "flyer") set("background", theme.background === "flyer" ? "glow" : theme.background);
      toast("Flyer removed.", "success");
      onSaved();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const preview = { theme: l.theme, accent: l.accent, font: l.font, background: l.background === "flyer" && !coverUrl ? "glow" : l.background, coverUrl } as const;

  return (
    <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="flex flex-col gap-6">
        {/* 1. Pick a design */}
        <div className="glass rounded-3xl p-5">
          <h2 className="font-display text-lg font-bold">1. Pick a design</h2>
          <p className="text-sm text-muted">This is what guests see when they scan your QR code, all night long.</p>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4" aria-label="Lobby designs">
            {LOBBY_THEMES.map((t) => {
              const on = l.theme === t.id;
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setL((p) => ({ ...p, theme: t.id, accent: "", font: "", background: p.background === "flyer" ? "flyer" : t.background }))}
                    className={`w-full overflow-hidden rounded-2xl text-left transition ${on ? "ring-2 ring-white" : "ring-1 ring-white/10 hover:ring-white/40"}`}
                  >
                    <ThemeSwatch themeId={t.id} label={t.label} />
                    <span className="block bg-night-2 px-3 py-2">
                      <span className="flex items-center justify-between text-sm font-semibold">
                        {t.label} {on && <span aria-hidden>✓</span>}
                      </span>
                      <span className="line-clamp-2 block text-[11px] leading-snug text-muted">{t.blurb}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* 2. Make it yours */}
        <div className="glass flex flex-col gap-5 rounded-3xl p-5">
          <h2 className="font-display text-lg font-bold">2. Make it yours</h2>

          <fieldset>
            <legend className="text-sm font-semibold">Main colour</legend>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => set("accent", "")}
                aria-pressed={!l.accent}
                className={`h-9 rounded-full px-3 text-xs font-semibold ${!l.accent ? "bg-white text-night" : "bg-white/5 text-muted hover:text-white"}`}
              >
                Theme&apos;s own
              </button>
              {ACCENT_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => set("accent", c)}
                  aria-label={`Colour ${c}`}
                  aria-pressed={l.accent === c}
                  className={`h-9 w-9 rounded-full ring-offset-2 ring-offset-night ${l.accent === c ? "ring-2 ring-white" : "ring-1 ring-white/20"}`}
                  style={{ background: c }}
                />
              ))}
              <label className="flex h-9 items-center gap-2 rounded-full bg-white/5 pl-1 pr-3 text-xs text-muted">
                <input
                  type="color"
                  value={l.accent || theme.colors.pink}
                  onChange={(e) => set("accent", e.target.value.toLowerCase())}
                  className="h-7 w-7 cursor-pointer rounded-full border-0 bg-transparent p-0"
                  aria-label="Pick any colour"
                />
                Any colour
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold">Headline font</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {LOBBY_FONTS.map((f) => {
                const on = (l.font || theme.font) === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set("font", f.id === theme.font ? "" : f.id)}
                    className={`min-h-11 rounded-2xl px-4 py-2 text-lg ${on ? "bg-white text-night" : "bg-white/5 hover:bg-white/10"}`}
                    style={{ fontFamily: f.css, fontWeight: 800 }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold">Background</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {BACKGROUNDS.map((b) => {
                const on = l.background === b.id;
                const disabled = b.id === "flyer" && !coverUrl;
                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={on}
                    disabled={disabled}
                    onClick={() => set("background", b.id)}
                    className={`rounded-2xl p-3 text-left disabled:opacity-40 ${on ? "bg-white/15 ring-2 ring-white" : "bg-white/5 hover:bg-white/10"}`}
                  >
                    <span className="block text-sm font-semibold">{b.label}</span>
                    <span className="block text-xs text-muted">{disabled ? "Upload a flyer first" : b.note}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <p className="text-sm font-semibold">Party flyer <span className="font-normal text-muted">(optional)</span></p>
            <p className="text-xs text-muted">Shows on your lobby and on Upcoming Parties. A tall (4:5) image looks best.</p>
            <div className="mt-2 flex items-center gap-3">
              {coverUrl ? (
                <img src={coverUrl} alt="Your flyer" className="aspect-[4/5] w-20 rounded-xl object-cover ring-1 ring-white/15" />
              ) : (
                <span className="grid aspect-[4/5] w-20 place-items-center rounded-xl border-2 border-dashed border-line text-2xl text-muted" aria-hidden>🖼</span>
              )}
              <div className="flex flex-col gap-2">
                <button type="button" className="btn btn-ghost px-4 py-2 text-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  {uploading ? "Uploading…" : coverUrl ? "Change flyer" : "Upload flyer"}
                </button>
                {coverUrl && (
                  <button type="button" className="text-xs text-muted underline hover:text-white" onClick={removeFlyer}>
                    Remove flyer
                  </button>
                )}
              </div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Welcome message <span className="font-normal text-muted">(optional)</span></span>
            <textarea
              className="field min-h-20 resize-y"
              maxLength={MAX_LOBBY_MESSAGE}
              value={l.message}
              onChange={(e) => set("message", e.target.value)}
              placeholder="Kay's 25th. Pick the songs, we'll handle the rest."
            />
            <span className="text-right text-[11px] text-muted">{l.message.length}/{MAX_LOBBY_MESSAGE}</span>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Dress code <span className="font-normal text-muted">(optional)</span></span>
            <input
              className="field"
              maxLength={MAX_DRESS_CODE}
              value={l.dressCode}
              onChange={(e) => set("dressCode", e.target.value)}
              placeholder="All white, Black tie, Come as you are…"
            />
          </label>
        </div>

        {/* 3. Upcoming Parties */}
        <div className="glass flex flex-col gap-3 rounded-3xl p-5">
          <h2 className="font-display text-lg font-bold">3. Put it on Upcoming Parties</h2>
          <p className="text-sm text-muted">
            List this party on the public{" "}
            <Link href="/parties" target="_blank" className="underline underline-offset-2 hover:text-white">Upcoming Parties</Link> page so
            anyone can find it. Off by default: unlisted parties are only reachable with your QR code or link.
          </p>
          <label className={`flex items-start gap-3 ${canList ? "" : "opacity-50"}`}>
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 accent-pink-500"
              checked={l.listed}
              disabled={!canList || (!startsAt && !l.listed)}
              onChange={(e) => set("listed", e.target.checked)}
            />
            <span>
              <span className="block text-sm font-semibold">List on Upcoming Parties</span>
              <span className="text-xs text-muted">
                {!canList
                  ? "Only the party's owner can change this."
                  : startsAt
                    ? "Shows the name, date, venue, flyer, vibes and how many people joined. Never guests' names."
                    : "Add a date and time first in the “QR, details & export” tab."}
              </span>
            </span>
          </label>
        </div>
      </div>

      <aside className="flex flex-col gap-3 lg:sticky lg:top-28 lg:self-start">
        <h2 className="text-xs font-bold tracking-[0.3em] text-muted uppercase">Guest preview</h2>
        <LobbyPreview lobby={{ ...preview, message: l.message, dressCode: l.dressCode }} eventName={eventName} />
        <button className="btn btn-primary" onClick={() => save()} disabled={saving || !dirty}>
          {saving ? "Saving…" : dirty ? "Save lobby" : "Saved"}
        </button>
        <Link href={`/e/${code}`} target="_blank" className="text-center text-xs text-muted underline hover:text-white">
          Open the real guest lobby ↗
        </Link>
      </aside>
    </section>
  );
}

/** A small poster of a theme for the design picker. */
function ThemeSwatch({ themeId, label }: { themeId: string; label: string }) {
  const t = getTheme(themeId);
  const style = lobbyStyle({ theme: themeId, accent: "", font: "", background: "glow", coverUrl: null }) as CSSProperties;
  return (
    <span className="relative block h-24 overflow-hidden bg-night" style={style} aria-hidden>
      <span className="absolute -left-6 -top-8 h-24 w-24 rounded-full bg-pink/50 blur-2xl" />
      <span className="absolute -right-6 top-6 h-20 w-20 rounded-full bg-violet/50 blur-2xl" />
      <span className="absolute bottom-2 left-8 h-12 w-12 rounded-full bg-cyan/30 blur-2xl" />
      <span className="relative flex h-full flex-col justify-end p-3">
        <span className="font-display text-base leading-none font-black" style={{ color: t.colors.cyan }}>{label}</span>
        <span className="mt-2 h-2 w-16 rounded-full bg-[linear-gradient(120deg,var(--color-pink),var(--color-violet))]" />
      </span>
    </span>
  );
}

/** A phone-sized copy of the guest lobby, drawn with the unsaved choices. */
function LobbyPreview({
  lobby,
  eventName,
}: {
  lobby: { theme: string; accent: string; font: LobbySettings["font"]; background: LobbyBackground; coverUrl: string | null; message: string; dressCode: string };
  eventName: string;
}) {
  const style = lobbyStyle(lobby) as CSSProperties;
  return (
    <div className="relative isolate mx-auto aspect-[9/17] w-full max-w-[300px] overflow-hidden rounded-[2rem] bg-night ring-4 ring-white/10" style={style}>
      <div
        className="absolute -inset-6 -z-10 bg-cover bg-center"
        style={{ backgroundImage: "var(--lobby-photo)", opacity: "var(--lobby-photo-opacity)", filter: "blur(var(--lobby-photo-blur))" }}
      />
      <div className="absolute -left-10 -top-10 -z-10 h-48 w-48 rounded-full bg-pink/30 blur-3xl" />
      <div className="absolute -right-10 top-1/3 -z-10 h-44 w-44 rounded-full bg-violet/30 blur-3xl" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(transparent_0,var(--color-night)_80%)]" />
      <div className="flex h-full flex-col p-5">
        <p className="font-display text-sm font-black">
          <span className="text-gradient">WE PARTY</span>
        </p>
        <div className="mt-6 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[9px] font-semibold tracking-[0.3em] text-muted uppercase">You&apos;re invited to</p>
            <p className="mt-1 font-display text-xl leading-tight font-black break-words">{eventName}</p>
          </div>
          {lobby.coverUrl && <img src={lobby.coverUrl} alt="" className="aspect-[4/5] w-14 shrink-0 rounded-lg object-cover" />}
        </div>
        {lobby.message && <p className="mt-3 border-l-2 border-pink pl-2 font-display text-sm leading-snug">{lobby.message}</p>}
        {lobby.dressCode && (
          <p className="mt-2 self-start rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
            👗 <span className="text-muted">Dress code</span> {lobby.dressCode}
          </p>
        )}
        <div className="mt-auto flex flex-col gap-2">
          <div className="rounded-xl border border-line bg-night-2 px-3 py-2 text-xs text-muted">@yourhandle</div>
          <div className="btn btn-primary w-full py-2.5 text-sm">NEXT: PICK A SONG</div>
        </div>
      </div>
    </div>
  );
}
