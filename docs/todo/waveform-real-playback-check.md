# Waveforms on a real playing track and a phone

**Status:** blocked

Slice 6 of [next-40.md](next-40.md). Kind: verify. Parent: [waveform-bold-reflection-cover-color.md](waveform-bold-reflection-cover-color.md).

Check played colour, bar width and contrast on a real playing track (needs a device).

## Scope

- [ ] Play a track on beta; check the played/unplayed split follows playback on the track page, a row and the discover player.
- [ ] Check bar width and reflection on a phone and a small dense row; check contrast on dark Gruvbox.
- [ ] Blocked on a person with a device; record findings here.

## Done when

Findings noted; any bug becomes its own slice.

## Decision (user, 2026-12-05)

The agent runs this check itself: desktop app on the Linux PC, live beta in Chrome with the e2e test accounts. Phone-only and screen-reader parts stay with the user.
