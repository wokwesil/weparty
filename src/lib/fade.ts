/**
 * Kickback Mode's fades. Apple gives a web page one player, so two songs can't overlap:
 * the song ending gets quieter, then the next one comes up. (Safari on iPhone and iPad
 * ignores volume changes, so there songs just play one after another.)
 */
export const FADE_OUT_S = 6;
export const FADE_IN_S = 3;
export const FADE_TICK_MS = 200;
/** How long the "can't play this one" note shows before Kickback Mode skips the song. */
export const AUTO_SKIP_MS = 2500;
/** Move on this close to the end, while the song is almost silent. */
const MOVE_ON_S = 0.8;

/** 0 to 1: how loud the song should be, from seconds since it started and seconds left. */
export function fadeLevel(sinceStart: number, left: number) {
  const up = Math.min(1, Math.max(0, sinceStart / FADE_IN_S));
  const down = Math.min(1, Math.max(0, left / FADE_OUT_S));
  return Math.min(up, down);
}

/** True once the song is all but over. Needs real progress, so a song still loading is never cut. */
export function shouldMoveOn(played: number, left: number) {
  return played > FADE_OUT_S && left <= MOVE_ON_S;
}
