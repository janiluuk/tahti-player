# FinnRadio now-playing like Radio Helsinki

**Status:** partial

## Goal

When FinnRadio plays, show the current track in the player title the same
way Radio Helsinki does (programme/song via `/api/v1/internet-radio/now-playing`),
not only the station name.

## Why icy-only failed

FinnRadio’s BR Logic stream announces `StreamTitle`, but browsers cannot read
`icy-metaint` (no `Access-Control-Expose-Headers`). The Wix ohjelmaopas page
has no scrapable schedule grid. citrus3’s `/json/stream/finnradio` is what
the site widget polls (often offline while BR Logic is live).

## Plan

1. Org `@tahti/shared`: FinnRadio source for `finnradio.live` — citrus3 JSON
   first, then server-side ICY from the BR Logic stream; map `Artist - Title`
   to Helsinki-style `{ title: null, artist: "Artist — Title" }`.
2. Player: drop `nowPlayingIcyOnly` so `programmingUrl` hits the API; keep
   stream ICY as client fallback.
3. Tests in worker now-playing suite + radioStations catalog.

## Leftovers

- Deploy org parser before the player change helps in production.
- citrus3 mount is often empty; ICY is the live path until they switch mounts.
