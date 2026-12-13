# Tahti Radio themed shows, track history and upcoming programmes

**Status:** partial

User asked (2026-12-13). Like Radio Helsinki's "Mitä täällä tapahtuu", Tahti Radio should run named shows: a theme that wraps a certain style of tracks.

Done in Next 100c (0.0.607):
- Dedicated Tahti Radio station page at `/radio/station/tahti-radio` (`TahtiRadioStationView`) with Up next and Just played tables; player bar, Listen radio row, favorites, and recent history route there instead of the channel view.
- Catalog station pages (`RadioStationView`) now display the current programme line and a Just played table whenever `useInternetRadioSession` returns history (hidden cleanly when empty).

Left:
- [ ] Data model (tahti-org): a show theme with a name, a short description, a cover, and a rule for its tracks. The rule is a hand-picked list from the rotation or a filter (genre / sub-genre / tags / BPM range), plus time slots on the weekly clock. Today the rotation is one flat `channel."CuratedRotationItem"` list on the `tahti-radio` channel (22 tracks since 2026-12-13).
- [ ] Playout: during a slot the stream plays only that theme's tracks; outside slots the general rotation plays.
- [ ] Now playing: show the theme name (and cover) with the current track wherever Tahti Radio now-playing appears (player bar, Listen radio row, station page, mini player).
- [ ] Admin: Admin → Radio gets a Shows tab to create themes, assign tracks or filters, and place slots on the week.
- [ ] Upcoming programmes for every station: Tahti themes from their slots; for internet stations, the source programme guide where one is parseable (some `programmingUrl`s were dropped as broken in 0.0.527). Show "Coming up" on the station page.
- [ ] What's new line once themed shows ship.
