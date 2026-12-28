# Apple Music in WeParty

## What works without any Apple setup

- **Song search** uses Apple's free public iTunes Search API. It returns real
  Apple Music songs with the same IDs, artwork, 30-second previews and
  "Listen on Apple Music" links. Apple limits it to roughly 20 searches a minute
  per server, so WeParty caches results and, if the server gets throttled,
  phones search Apple directly.
- **Replay page and exports**: every played song links to Apple Music.

## What needs the Apple Developer account

| Feature | Who signs in | Where it writes |
|---|---|---|
| Better catalog search (Apple Music API) | nobody | nothing |
| Guests pick from their own library, playlists, recently played | that guest | nothing (read-only) |
| Host creates the REPLAY playlist | host | host's library |
| Host creates/updates the live Offtrack playlist | host | host's library |
| Guest taps "Add to my Apple Music" on the replay page | that guest | that guest's own library |

Each person always signs in on Apple's own screen. WeParty never sees passwords.
Host and guest permissions are separate: a guest's sign-in can only touch that
guest's library, and the host's sign-in only the host's.

## Setup (about 20 minutes plus Apple's enrollment wait)

1. Join the **Apple Developer Program** ($99/year) at developer.apple.com.
   Enrollment as an individual is usually quick; as a company it can take days.
2. In **Certificates, Identifiers & Profiles → Identifiers**, click **+**,
   choose **Media IDs**, describe it as "WeParty", enable **MusicKit**, register.
3. In **Keys**, click **+**, name it "WeParty MusicKit", tick **Media Services
   (MusicKit…)**, configure it with the Media ID from step 2, and download the
   `.p8` file. **You can only download it once.** Note the **Key ID**.
4. Your **Team ID** is shown at the top right of the developer site (Membership).
5. In Vercel add:
   - `APPLE_TEAM_ID`
   - `APPLE_KEY_ID`
   - `APPLE_PRIVATE_KEY` (open the `.p8` in a text editor and paste all of it)
   - `APPLE_MUSIC_STOREFRONT` = `us` (or your country code)
6. Redeploy. `/api/health` should now say `"appleMusic":true`, and guests see a
   "My Apple Music" tab when picking songs.

## Adding songs from your own playlists

Once the key is in, guests (pick screen) and hosts (add songs in the control room)
land on **My Apple Music** first: connect once, open a playlist, tap **Add** on each
song. Guests stop at the party's song limit (15 by default) and send them all at once.
The phone stays signed in for next time. "Search all music" is one tap away for anyone
without Apple Music. Up to 200 playlists and 500 songs per playlist are shown. This
works on the website, not inside the iPhone/Android app shells.

`tests/e2e/apple-playlists.mjs` tests this with a fake Apple Music. Start the app with
`WEPARTY_TEST_CATALOG=1` and a throwaway `APPLE_*` key (see HOST_PLAYER.md). It has not been
tested with a real Apple Music account yet.

## Limits (from Apple's official API)

- Library playlists created through the API are private to that person's
  library. The API **cannot** create a public share link. The host shares the
  replay publicly by opening it in the Music app → Share Playlist → Copy link,
  and pasting that link in the control room. Guests then get an
  "Open on Apple Music" button.
- The API can **add** songs to a playlist but **cannot reorder or remove**
  them. That's why the live Offtrack playlist only appends.
- Library browsing and saving playlists need an active Apple Music subscription
  on that person's account.
- Songs a person uploaded themselves (not in Apple's catalog) can't be shared,
  so they're hidden from the picker.
