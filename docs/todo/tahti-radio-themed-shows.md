# Tahti Radio themed shows, track history and upcoming programmes

**Status:** partial

User asked (2026-12-13). Like Radio Helsinki's "Mitä täällä tapahtuu", Tahti Radio should run named shows: a theme that wraps a certain style of tracks.

Done in Next 100c (0.0.607):
- Dedicated Tahti Radio station page at `/radio/station/tahti-radio` (`TahtiRadioStationView`) with Up next and Just played tables; player bar, Listen radio row, favorites, and recent history route there instead of the channel view.
- Catalog station pages (`RadioStationView`) now display the current programme line and a Just played table whenever `useInternetRadioSession` returns history (hidden cleanly when empty).

Done in Next 51o (0.0.609, tahti-org#1247 + this PR):
- Shows model (`RadioShowTheme` + weekly `RadioShowSlot`, Europe/Helsinki), playout of the show's picked tracks then genre tracks during a slot (fallback.m3u + worker cache), `nowPlayingShow` / now-playing `show` (only once a show track plays), `GET /api/v1/radio/shows`, board CRUD.
- Web: Admin → Radio → Shows tab (`RadioShowsPanel`), show name in the radio now-playing overlay and on Tahti Radio's station page, Coming up (`RadioComingUpShows`) on the radio Shows tab and the Tahti Radio station page.
- Internet stations: `InternetRadioPlay` history recorded by the now-playing route and worker; station pages list the last week (`useStationHistory`), local session history as fallback.

Done in Next 100h (0.0.613):
- Active Tahti Radio show name now appears in the player bar (desktop & mobile/mini bar), FullScreenPlayer, MediaSession, browser tab title (`usePlayerStationNowPlaying`), and the Listen radio row (`RadioStationsRow`).

Left:
- [ ] Deploy tahti-org#1247 (migration `20261214090000_radio_show_themes`), then create a first show on beta and check the switch over at slot start (Liquidsoap reload ≤5 min + 10-minute cache tick).
- [ ] Coming up for internet stations from their own programme guides: Radio Helsinki (WordPress `djonline.js`) done in Next 100k (`GET /api/v1/internet-radio/coming-up`, station page Coming up list); add other stations' guides as parsers in `packages/shared/src/internet-radio-programme-guide.ts` when a feed is found.
