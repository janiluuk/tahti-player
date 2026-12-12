# Next 50y (2026-12-12)

**Status:** partial

Player `feat/next-50y`. Radio fix shipped separately: tahti-org#1244 +
player #2343.

## Done

1. Player: pause and resume fade (0.3 s out, 0.5 s in) instead of cutting; play mid-fade turns it around (`usePauseFade`).
2. Events map: hovering a pin previews the place's next events grouped by day (`EventMapPreview`, +N more selects the place); venue buttons hidden behind Show venues (event-map-hover-preview folded).
3. Radio: station now-playing showed `&#039;` (Radio Helsinki feed) and ICY titles were cut at the first apostrophe; decoded on the API (tahti-org#1244) and in the web (#2343).
4. Org: tahti-org#1242 (lineups) and #1243 (Klubitus lineups) merged.
5. New todos: [player-crossfade.md](player-crossfade.md), [visualizer-cover-palette.md](visualizer-cover-palette.md).

## Left

1. [ ] Carried from 50x: scroll position on Esc/back; Facebook Pages + tokens into `stack.env`; signed-in live checks, yaniho write token, board impersonation turnaround target.
