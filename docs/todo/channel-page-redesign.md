# Artist channel page redesign

**Status:** blocked

**Blocker:** P0 fixes shipped (#518–#521); blocked on beta visual check + product go-ahead for wider redesign.

The artist channel page (`/channel/:slug`, `packages/tahti-web/src/views/ChannelView.tsx` plus `src/components/channel-view/`) still doesn't look professional. Example: https://beta.tahti.live/channel/tahti-selects

## Done (2026-10-05)

- **False "On air" badge**: the API sends `signalConnected`, true only with a real ingest signal; the 24/7 rotation sets `state` to LIVE without it. The page now shows "On air" only with a signal, "24/7 rotation" when the stream plays without one, and "Offline" otherwise (#520).
- **Borders, clipped icons, clipped tracklist**: one cause. On desktop the shell's inset sat outside the scroll area, so the page's negative margins pushed it under the clip edge. The channel and track pages now reach the pane edges (#518).
- **Phone hero**: Subscribe no longer covers the channel name (#519).
- A radio-station channel has no Subscribe button (#521).

## Done (2026-10-15)

- Light theme pass: in a light theme the channel's colour scheme made track titles and stat numbers white on white; fixed in #782. `ChannelView` stories now render it in light (Aurora), dark and phone-light modes, with plays that fail if a track title drops under 4.5:1 against its surface (#793).

## Left

- [ ] Check the four fixes on beta at desktop and phone widths once merged.
- [ ] The rest of the redesign: the page still reads as stacked blocks (hero, stage, tracks, comments). Decide what "professional" should look like beyond the fixes above, ideally with a reference.

## Decision (user, 2026-12-05)

Agent drafts 2-3 layout directions as a published page for the user to pick from.

## Mockups (2026-12-05)

Three directions on a canvas for the user to pick: https://claude.ai/artifact/UVVPEbhkgmixaNbvyntzPh
- A · Record sleeve: big artwork + name + Play/Follow/Support, slim now-playing bar, releases grid beside popular tracks, sets.
- B · Stage first: full-width stage with the now-playing track, sticky channel bar with tabs + Follow, track table, side column (about, shows, sets).
- C · Artist column + feed: sticky artist card on the left; latest release feature, popular, discography, sets on the right.
All three hide empty sections and empty playlists.

Live bugs seen on https://tahti.live/channel/yaniho (desktop, 2026-12-05):
- [x] Empty pill badge next to the channel name (Member short label guard; next-50i).
- [ ] "No tracks hosted on Tahti" and "No releases yet" while the artist has tracks (latest-tracks API lists them) and albums (Mute8 LP).
- [x] Player bar: "Station unavailable · Server error (HTTP 403)" → friendly forbidden copy (next-50i).
- [ ] Public playlists include empty ("0 items") ones and a numeric name ("249276-9675121").
- [x] "No upcoming shows booked." empty block at the bottom (ChannelUpcomingShows returns null; next-50i).
