# Tahti Radio themed shows, track history and upcoming programmes

**Status:** open

User asked (2026-12-13). Like Radio Helsinki's "Mitä täällä tapahtuu", Tahti Radio should run named shows: a theme that wraps a certain style of tracks.

- [ ] Data model (tahti-org): a show theme with a name, a short description, a cover, and a rule for its tracks. The rule is a hand-picked list from the rotation or a filter (genre / sub-genre / tags / BPM range), plus time slots on the weekly clock. Today the rotation is one flat `channel."CuratedRotationItem"` list on the `tahti-radio` channel (22 tracks since 2026-12-13).
- [ ] Playout: during a slot the stream plays only that theme's tracks; outside slots the general rotation plays.
- [ ] Now playing: show the theme name (and cover) with the current track wherever Tahti Radio now-playing appears (player bar, Listen radio row, station page, mini player).
- [ ] Admin: Admin → Radio gets a Shows tab to create themes, assign tracks or filters, and place slots on the week.
- [ ] Track history for every station: Tahti stations and the internet stations (`api/radio-now-playing.ts`, worker `internet-radio-now-playing` sync). Check which stations show nothing today and fix or hide the history block per station.
- [ ] Upcoming programmes for every station: Tahti themes from their slots; for internet stations, the source programme guide where one is parseable (some `programmingUrl`s were dropped as broken in 0.0.527). Show "Coming up" on the station page.
- [ ] What's new line once it ships.
