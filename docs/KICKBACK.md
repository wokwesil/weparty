# Kickback Mode

For parties with no DJ. Guests add songs and vote, and We Party plays the top song,
fades it out, and brings up the next one by itself.

## Turn it on

Control room → **🔥 Kickback Mode** → switch it on → **▶ Start the kickback**.
Turning it on turns DJ Mode off, and the other way around.

## What it needs

1. The Apple Music key in Vercel (APPLE_MUSIC.md, Apple Developer Program, $99/year).
   It does not need `FEATURE_HOST_PLAYER`.
2. The host's own paid Apple Music plan. Guests don't need one.
3. Safari or Chrome on a laptop plugged into the speakers, with the page left open.
   It can't play inside the iPhone/Android app yet.

## What it does by itself

- Plays the top song in crowd order and moves on just before each song ends.
- Fades in over 3 seconds and out over the last 6 (`src/lib/fade.ts`).
- Starts again when the queue runs dry and somebody adds a song.
- Skips a song Apple can't play.

## Limits

- It's a fade, not a DJ mix. Apple gives a web page one player, so songs can't overlap.
  In the iPhone app (iOS 18+), Apple's `MusicPlayer.Transition.crossfade` can overlap them;
  that needs a small native Swift plugin.
- Safari on iPhone and iPad ignores volume changes, so songs play one after another there.
- Apple's rules: a person has to press play, and We Party can't charge for the Apple Music part.
- House parties only. Bars, clubs and paid events need their own music licenses (HOST_PLAYER.md).

## Testing

`tests/unit/fade.test.ts`, and `tests/e2e/kickback.mjs` with a fake Apple Music.
**Not yet tested with a real Apple Music account** (waiting on the Apple key).
