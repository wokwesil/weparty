/**
 * Party lobby looks.
 *
 * Each party picks a theme (a ready-made design), then can customise it:
 * accent colour, headline font, background (glow, crowd photo or the host's
 * own flyer), a welcome message and a dress code. Hosts can also list the
 * party on the public Upcoming Parties page (/parties).
 *
 * The look is applied by overriding the app's colour and font CSS variables
 * on a wrapper around every guest screen (see LobbyTheme.tsx), so every
 * existing button, card and glow picks up the party's colours with no
 * per-screen changes.
 *
 * Everything is stored in events.settings.lobby (no extra columns), except
 * the flyer image, which lives in event_covers. Shared by the server and the
 * browser (no secrets in here).
 */

export type LobbyFont = "party" | "classy" | "poster" | "clean";
export type LobbyBackground = "glow" | "crowd" | "flyer";

export type LobbySettings = {
  theme: string;
  /** Hex colour that replaces the theme's main accent, or "" for the theme's own. */
  accent: string;
  /** "" = the theme's own headline font. */
  font: LobbyFont | "";
  background: LobbyBackground;
  /** Shown big on the lobby screen, e.g. "Birthday bash for Kay. Come dressed to impress." */
  message: string;
  dressCode: string;
  /** Show this party on the public Upcoming Parties page (needs a date). */
  listed: boolean;
};

type Palette = {
  /** Main accent (buttons, hearts, highlights). */
  pink: string;
  /** Second accent (gradients, selected states). */
  violet: string;
  /** Third accent (glows). */
  cyan: string;
  /** Small "status" highlights. */
  lime: string;
  night: string;
  night2: string;
  panel: string;
  line: string;
  muted: string;
};

export type LobbyThemeDef = {
  id: string;
  label: string;
  blurb: string;
  font: LobbyFont;
  background: LobbyBackground;
  colors: Palette;
};

export const LOBBY_THEMES: LobbyThemeDef[] = [
  {
    id: "neon",
    label: "Neon Night",
    blurb: "The classic WE PARTY glow. Pink, purple and electric blue.",
    font: "party",
    background: "glow",
    colors: {
      pink: "#ff2e88", violet: "#8b5cf6", cyan: "#22d3ee", lime: "#b6f35c",
      night: "#07060c", night2: "#0f0d18", panel: "#151223", line: "#2a2540", muted: "#a39fbd",
    },
  },
  {
    id: "black-card",
    label: "Black Card",
    blurb: "Black and gold, champagne energy. For the classy nights.",
    font: "classy",
    background: "glow",
    colors: {
      pink: "#e2b857", violet: "#a8813a", cyan: "#f4e3b2", lime: "#f4e3b2",
      night: "#0a0907", night2: "#13110c", panel: "#1a160f", line: "#3b3222", muted: "#bfb197",
    },
  },
  {
    id: "velvet-rose",
    label: "Velvet Rose",
    blurb: "Deep wine and blush pink. Made for R&B and slow jams.",
    font: "classy",
    background: "glow",
    colors: {
      pink: "#ff6fa5", violet: "#a3264f", cyan: "#ffc2d6", lime: "#ffc2d6",
      night: "#110509", night2: "#1a0a10", panel: "#230e16", line: "#45202e", muted: "#c9a3b1",
    },
  },
  {
    id: "miami-sunset",
    label: "Miami Sunset",
    blurb: "Orange, coral and hot pink. Day parties and rooftops.",
    font: "party",
    background: "crowd",
    colors: {
      pink: "#ff6b3d", violet: "#ff2e77", cyan: "#ffd166", lime: "#ffd166",
      night: "#120708", night2: "#1b0c0d", panel: "#251214", line: "#4a2427", muted: "#d4a9a3",
    },
  },
  {
    id: "afro-heat",
    label: "Afro Heat",
    blurb: "Green, gold and fire orange. Afrobeats and amapiano nights.",
    font: "party",
    background: "glow",
    colors: {
      pink: "#ffb703", violet: "#1fbf6a", cyan: "#fb5607", lime: "#8ef0b4",
      night: "#060a06", night2: "#0c120c", panel: "#121a12", line: "#27372a", muted: "#a9bba9",
    },
  },
  {
    id: "block-party",
    label: "Block Party",
    blurb: "Loud poster letters, red and lime. Cookouts and kickbacks.",
    font: "poster",
    background: "crowd",
    colors: {
      pink: "#ff3b3b", violet: "#ff8a00", cyan: "#c6ff3d", lime: "#c6ff3d",
      night: "#0b0b0b", night2: "#141414", panel: "#1b1b1b", line: "#333333", muted: "#b3b3b3",
    },
  },
  {
    id: "ice",
    label: "Ice Out",
    blurb: "Icy blue and silver. Clean, cold, expensive.",
    font: "clean",
    background: "glow",
    colors: {
      pink: "#5cc8ff", violet: "#4f6bff", cyan: "#d6f1ff", lime: "#9ef0ff",
      night: "#04080f", night2: "#09111c", panel: "#0f1927", line: "#22344a", muted: "#9db0c6",
    },
  },
];

export const LOBBY_FONTS: { id: LobbyFont; label: string; css: string }[] = [
  { id: "party", label: "Party", css: '"Unbounded Variable", ui-sans-serif, system-ui, sans-serif' },
  { id: "classy", label: "Classy", css: '"Playfair Display Variable", ui-serif, Georgia, serif' },
  { id: "poster", label: "Poster", css: '"Bebas Neue", "Impact", ui-sans-serif, sans-serif' },
  { id: "clean", label: "Clean", css: '"Inter Variable", ui-sans-serif, system-ui, sans-serif' },
];

/** Quick-pick accent colours shown to the host (any hex works too). */
export const ACCENT_SWATCHES = ["#ff2e88", "#e2b857", "#ff6b3d", "#ffb703", "#1fbf6a", "#22d3ee", "#5cc8ff", "#8b5cf6", "#ff3b3b", "#ffffff"];

export const DEFAULT_LOBBY: LobbySettings = {
  theme: "neon",
  accent: "",
  font: "",
  background: "glow",
  message: "",
  dressCode: "",
  listed: false,
};

export const MAX_LOBBY_MESSAGE = 160;
export const MAX_DRESS_CODE = 60;

/** The one crowd photo WE PARTY already uses on its home page (Unsplash License). */
export const CROWD_PHOTO = "https://images.unsplash.com/photo-1545128485-c400e7702796?auto=format&fit=crop&q=60&w=1400";

export function getTheme(id: string | undefined | null): LobbyThemeDef {
  return LOBBY_THEMES.find((t) => t.id === id) ?? LOBBY_THEMES[0];
}

const HEX = /^#[0-9a-f]{6}$/;
const oneLine = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";

/** Cleans whatever was saved (or sent by a host) into safe lobby settings. */
export function cleanLobby(raw: unknown): LobbySettings {
  const s = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const theme = getTheme(typeof s.theme === "string" ? s.theme : null).id;
  const accent = typeof s.accent === "string" && HEX.test(s.accent.toLowerCase()) ? s.accent.toLowerCase() : "";
  const font = LOBBY_FONTS.some((f) => f.id === s.font) ? (s.font as LobbyFont) : "";
  const background: LobbyBackground = s.background === "crowd" || s.background === "flyer" ? s.background : "glow";
  return {
    theme,
    accent,
    font,
    background,
    message: oneLine(s.message, MAX_LOBBY_MESSAGE),
    dressCode: oneLine(s.dressCode, MAX_DRESS_CODE),
    listed: s.listed === true,
  };
}

/** What guests' phones need to draw the lobby (part of the public event). */
export type LobbyPublic = {
  theme: string;
  accent: string;
  font: LobbyFont | "";
  background: LobbyBackground;
  message: string | null;
  dressCode: string | null;
  coverUrl: string | null;
};

export function lobbyPublic(l: LobbySettings, coverUrl: string | null): LobbyPublic {
  return {
    theme: l.theme,
    accent: l.accent,
    font: l.font,
    background: l.background === "flyer" && !coverUrl ? "glow" : l.background,
    message: l.message || null,
    dressCode: l.dressCode || null,
    coverUrl,
  };
}

function hexToRgb(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Relative luminance (WCAG), 0 = black, 1 = white. */
function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Mixes two hex colours (t = 0 gives a, 1 gives b). */
function mix(a: string, b: string, t: number) {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return `#${x.map((c, i) => Math.round(c + (y[i] - c) * t).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * The CSS variables that turn the app into this party's look. Apply them as
 * an inline style on a wrapper; everything inside follows.
 */
export function lobbyStyle(l: Pick<LobbyPublic, "theme" | "accent" | "font" | "background" | "coverUrl">): Record<string, string> {
  const t = getTheme(l.theme);
  const c = { ...t.colors };
  if (l.accent) {
    c.pink = l.accent;
    // Keep the gradient: second accent becomes a darker shade of the custom colour.
    c.violet = mix(l.accent, t.colors.violet, 0.45);
  }
  const font = LOBBY_FONTS.find((f) => f.id === (l.font || t.font)) ?? LOBBY_FONTS[0];
  // Dark text on light buttons (gold, white, yellow), white text on dark ones.
  const btnLum = (luminance(c.pink) + luminance(c.violet)) / 2;
  const photo = l.background === "flyer" && l.coverUrl ? l.coverUrl : l.background === "crowd" ? CROWD_PHOTO : null;
  return {
    "--color-pink": c.pink,
    "--color-violet": c.violet,
    "--color-cyan": c.cyan,
    "--color-lime": c.lime,
    "--color-night": c.night,
    "--color-night-2": c.night2,
    "--color-panel": c.panel,
    "--color-line": c.line,
    "--color-muted": c.muted,
    "--font-display": font.css,
    "--btn-ink": btnLum > 0.3 ? "#0b0a08" : "#ffffff",
    "--lobby-photo": photo ? `url("${photo}")` : "none",
    "--lobby-photo-opacity": photo ? (l.background === "flyer" ? "0.45" : "0.4") : "0",
    "--lobby-photo-blur": l.background === "flyer" ? "18px" : "0px",
  };
}
