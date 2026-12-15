# Live checks (beta, production, real devices)

**Status:** open

Collected 2026-12-14 (Next 100t) when every `partial` todo was closed: the code for each of these has shipped (see HISTORY), and what is left is looking at it on beta/production or on a real device. Tick a line when checked; open a new todo only if the check finds a bug.

## On beta or production (needs a deploy, or a signed-in account)

- [ ] Settings → Security → Devices shows a real IP and country for a new sign-in after the Next 100k proxy-trust fix (was `192.168.2.6` for every session).
- [ ] A beta radio show with tags/BPM picks matching tracks; a themed show switches over at slot start (Liquidsoap reload ≤5 min + 10-minute cache tick, tahti-org#1247). Coming up itself is checked (2026-12-15): `/api/v1/internet-radio/coming-up` on production returns Radio Helsinki (3 shows), Yle Radio 1, Radio Suomi and Klassinen (8 each).
- [ ] Listen does not jump to the middle on reload, signed in on beta (reported 2026-12-14, not reproduced signed out or on the mock app).
- [ ] Selects: #1160/#1166 live on production; Admin → Selects → Fill rotation → Replace for a curated set.
- [ ] Studio → Stats → Audience listener world map on a real session.
- [ ] Discover → Events: a listener with no channel posts an event; event gallery after the tahti-org#1122 deploy.
- [ ] Events importer: read `clutter removed N` after a nightly run; spot-check Discover → Events for leftover non-music listings.
- [ ] Fans Chat on the hub and artist groups end to end on beta.
- [ ] Listening party against the real API: party page in every state, a real late join through the signed stream redirect, Studio create/reschedule/cancel errors, chat slow mode.
- [ ] Track page: embed tracks play on Mixcloud / hearthis.at.
- [ ] Audit for release with a real uploaded track (long-file memory; HLS-only sources show "not available").
- [ ] Re-crop on staging: the presigned original loads (bucket CORS for `originals/`, `tahti-ops check minio-cors`), Re-crop restores the full image with the previous crop.
- [ ] Back/forward between Listen, an artist profile and a track in a real browser against the live API keeps the page without a blank load.
- [ ] Channel page add-on/logo block layout (Full / Half / Third packing) on beta.
- [ ] Google Drive Picker with real `GOOGLE_DRIVE_*` keys on beta.
- [ ] Admin overview Grafana embed once grafana.tahti.live answers (see ops-leftovers).
- [ ] Beta content: no release or sound titled "asdada"/"test"/"asd" is left on production (checked 2026-12-15). Left: the owner's empty public collections `Trance Music` and `249276-9675121` (`media."Collection"`, 0 items each); delete them only with the owner's go-ahead.
- [ ] Listings news: update the opening post `cmsxjutlj000lb07o8troo4ll` (headline "Tahti is open. Come find your next favourite.", keep date and author) once an admin is signed in.

## On a real device

- [ ] Real phone at 360×740 (Android + iOS Safari safe-area insets): Pro Editor, Mastering, Channel Designer and dense Admin tables (the emulated sweep on 2026-12-15 found no sideways scroll and fixed the undersized taps).
- [ ] Android phone with gesture navigation: the bottom bar clears the swipe indicator; if the APK WebView reports a 0 inset edge to edge, pass the native inset in as a CSS variable.
- [ ] iOS Safari and Android Chrome: the 720p background video copy plays inline and the WebGL effects hold 30 fps.
- [ ] Firefox on a real low-end or software-WebGL machine (headless runs still report a GPU).
- [ ] Waveform played colour, bar width and contrast on a playing track ([waveform-real-playback-check.md](waveform-real-playback-check.md)).
- [ ] Desktop release build: playlist/release scrolling, a DevTools trace of scrolling and reordering a 5k queue, and the desktop slowness questions (compositing on, release vs debug, active theme, other laggy views).
- [ ] Desktop DJ catalog with real Rekordbox / Traktor / Serato exports and real music.
- [ ] New 3D visualizer presets on a mid-range phone (frame time) — [visualizer-phone-frame-time.md](visualizer-phone-frame-time.md).

## CI watching

- [ ] A few CI runs with `isolate: false`: hunt leaks with `--sequence.shuffle.files --sequence.seed=<n>` if shards flake.
- [ ] Storybook four-group wall time (slowest under ~3 min of plays); refresh e2e `timings.json` when a shard is more than a minute off the median.
- [ ] Optional: record Chrome's own log (`--enable-logging=stderr --v=1`) when a Storybook play runner loses its browser.
