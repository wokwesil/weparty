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

## Flyer invite (host control room → "💌 Flyer invite")

The host uploads the party flyer and sends one link, `/e/<code>/invite`, with
the party code already in it. Guests see We Party on top, the flyer, "Hosted by
<host> featuring We Party", the date and venue, and RSVP by typing their
Instagram (no Instagram sign-in, so handles aren't verified). Next comes "Pick
your vibe" when the host set two or more of tonight's vibes, then song picking
opened on that vibe.

- It is black and gold, and so are the steps after it in that tab. If the host
  picked their own lobby design or colour, that wins.
- It opens with a 4 second intro: "WE PARTY", "Where we control the vibes",
  "You've been invited to <party>", then the flyer pops in. A tap or key skips
  it. Nobody who already RSVP'd, or who turned off motion, sees it.
- `/sample-invite-neon` is the sample below in the first (neon) look, to compare.
- `/sample-invite` is a made-up "We Party Launch Party" to show people. It
  saves nothing.
- The flyer is also the link preview in texts and DMs.
- The QR code and normal party link (`/e/<code>`) never show the flyer.
- "Host the party" at the bottom of the invite opens the main page at "How it
  works", with the host sign-up right under it. The main page has the same link
  in its footer, going straight to `/host/signup`.
- No flyer uploaded: the invite link opens the normal party page.
- Someone who already RSVP'd sees the flyer and details again, not the form.
- An RSVP makes the person a guest of the party, so it shows in the Guests tab.
- "Hosted by" is the brand on the host's account, or their own name without one.

Browser test: `tests/e2e/invite-flow.mjs`.

## Tests

- `tests/unit/lobby.test.ts`: cleaning host input, every theme complete, readable button text.
- `tests/integration/lobby.test.ts`: look survives other settings saves, listing rules, flyer upload/remove, non-image flyers rejected.

## Pre-party playlist + 10-song lock

Guests can join and add songs any time before the party's start time (the QR
link and Upcoming Parties both work early). Guest screens show a "Pre-party"
banner with the start time and a countdown.

The host's **Song lock** (Live queue tab, and DJ settings) now works for every
party, not just DJ Mode, and goes up to 10. With it on, the first songs in
line (up to 10) are locked in that order: hearts can't move them, they only
reorder what comes after. So when the party starts, the opening playlist is
already built. As each locked song plays, the next song slides into the lock.

Tests: `tests/integration/song-lock.test.ts`.
