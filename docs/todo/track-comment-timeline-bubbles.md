# Track comments: timeline bubbles + side untimed only

**Status:** open

## Goal

On the track page, timed comments sit as avatar bubbles on the waveform. The
side Comments list shows only untimed comments, formatted with a colour accent
(artist / listener).

## Plan

- [ ] Enrich `buildCommentMarkers` with avatar, author, text, id
- [ ] `PlayerWaveform`: avatar bubbles (SoundCloud-style) + Storybook/tests
- [ ] `TrackBody`: side list = untimed only; colourize author accent
- [ ] What’s new + patch bump
