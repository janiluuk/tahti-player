# Queue: real windowing above 100 items

**Status:** partial

Slice 22 of [next-40.md](next-40.md). Kind: build. Parent: [desktop-pro-library.md](desktop-pro-library.md).

## Done (2026-12-02)

- `QueuePanel` windows the list above 100 items (`VIRTUALIZE_THRESHOLD`); the `content-visibility: auto` stopgap is gone.
- The windowed list is `shrink-0`: inside the flex-column scroll viewport it used to shrink to the viewport, so a real browser could only scroll the first few hundred rows. jsdom tests could not see this.
- Rows not mounted yet are sized like the first measured row, so the total height is right up front and the scroll position does not shift as rows mount.
- The dragged row stays mounted (range extractor) and dnd-kit auto-scroll mounts rows as it scrolls.
- Storybook `Components/QueuePanel/LongQueue5000` (play test, headless Chromium): scrolls the 5k queue to the end with fewer than 80 rows mounted, then drags row 1 to the bottom edge, auto-scrolls ~1,800 px and drops it at index ~30. rAF intervals logged by the play: 200 px/frame scroll median 16.7 ms, p95 16.7-16.8 ms; auto-scroll during drag 16.7 ms; jumping through the whole queue in 60 frames median 16.7-33 ms.

## Left

- [ ] A DevTools performance trace of scrolling and reordering a 5k queue in the desktop app (the numbers above are rAF intervals in headless Chromium, not a trace).
