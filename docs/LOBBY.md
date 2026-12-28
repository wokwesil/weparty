# Lobby looks + Upcoming Parties

## Lobby look (host control room → "🎨 Lobby look")

Hosts pick one of 7 designs for their party, then make it their own:

| Design | Feel |
| --- | --- |
| Neon Night | The classic WE PARTY glow (default) |
| Black Card | Black and gold, serif headlines. Posh nights |
| Velvet Rose | Wine and blush pink. R&B nights |
| Miami Sunset | Orange, coral, hot pink, crowd photo. Day parties |
| Afro Heat | Green, gold, fire orange. Afrobeats/amapiano |
| Block Party | Poster letters, red and lime, crowd photo |
| Ice Out | Icy blue and silver |

Customise: main colour (swatches or any colour), headline font (Party, Classy,
Poster, Clean), background (glow, crowd photo, or the host's flyer blurred),
party flyer upload, welcome message (160 chars), dress code.

Every guest screen for the party (lobby/join, pick songs, live queue, replay)
wears the look. The live queue picks up changes without a reload.

How it works: `src/lib/lobby.ts` defines the themes. `LobbyTheme` overrides the
app's colour and font CSS variables (`--color-pink`, `--color-night`,
`--font-display`…) on a wrapper, so every existing button and card follows.
Button text flips to dark on light accents (gold, white) so it stays readable.

Stored in `events.settings.lobby`. The flyer is stored in `event_covers`
(migration `0006_lobby`, runs automatically on the next production deploy),
resized on the host's phone to max 1200px, max 1 MB, JPEG/PNG/WebP only.

## Upcoming Parties (`/parties`)

A public, posh-style page of parties whose owner switched on **List on
Upcoming Parties** (off by default). Shows flyer (or a poster drawn in the
party's design), date, time, venue, host account name, vibes, dress code and
how many people joined. Never guests' names. Grouped into Happening now,
Tonight, This week, Later, with filters. Times show in the visitor's own time
zone.

Rules: a party needs a date to be listed; only the owner/admin (not an
invited DJ) can list or unlist; ended parties and parties that started more
than 8 hours ago drop off automatically.

Linked from the home page ("See upcoming parties") and the footer.

## Tests

- `tests/unit/lobby.test.ts`: cleaning host input, every theme complete, readable button text.
- `tests/integration/lobby.test.ts`: look survives other settings saves, listing rules, flyer upload/remove, non-image flyers rejected.

## Pre-party playlist + 10-song lock

Guests can join and add songs any time before the party's start time (the QR
link and Upcoming Parties both work early). Guest screens show a "Pre-party"
banner with the start time and a countdown.

The host's **Song lock** (Live queue tab, and DJ settings) now works for every
party, not just DJ Mode, and goes up to 10. With it on, the top songs in line
(up to 10) are locked in that order: hearts can't move them, they only reorder
what comes after. Before the start time only the host's own songs lock, so guest
picks can still climb; the guest songs lock at the first queue change after it
starts. As each locked song plays, the next song slides into the lock.

### Same song, several guests

- **Before the party:** each guest who picks a song counts once, and the more
  guests who pick it, the higher it sits. Songs picked by 2+ guests skip the
  one-person-can't-take-over fairness penalty. The host sees "5 requests".
- **Once it starts** (start time passed, or the host played a song): a song
  someone else picked shows "Already picked". Guests can heart it to push it
  up, or pick a new one.

Tests: `tests/integration/song-lock.test.ts`.
