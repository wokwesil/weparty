import type { CSSProperties, ReactNode } from "react";
import { getTheme, lobbyStyle, type LobbyPublic } from "@/lib/lobby";

/**
 * Wraps guest screens in the party's chosen look. It only overrides the
 * app's colour and font variables, so every button, card and glow inside
 * follows the party's theme. `isolate` keeps the fixed Backdrop (which sits
 * at z-index -10) drawn above this wrapper's own background.
 */
export function LobbyTheme({ lobby, children, className = "" }: { lobby: LobbyPublic; children: ReactNode; className?: string }) {
  const night = getTheme(lobby.theme).colors.night;
  return (
    <div className={`relative isolate min-h-dvh bg-night ${className}`} style={lobbyStyle(lobby) as CSSProperties} data-lobby-theme={lobby.theme} data-lobby-default={(lobby.theme === "neon" && !lobby.accent) || undefined}>
      {/* Overscroll and the iPhone notch area show the page colour, so match it. */}
      <style>{`html{background:${night}}`}</style>
      {children}
    </div>
  );
}
