# Queue: real windowing above 100 items

**Status:** open

Slice 22 of [next-40.md](next-40.md). Kind: build. Parent: [desktop-pro-library.md](desktop-pro-library.md).

`content-visibility: auto` is the stopgap; dnd-kit reorder needs real windowing.

## Scope

- [ ] `QueuePanel` skips layout above 100 items but is not virtualized.
- [ ] Window the list while keeping dnd-kit reorder and auto-scroll working (render the dragged item and neighbours, measure row height once).
- [ ] Verify with a 5k-item queue.

## Done when

Scrolling and reordering a 5k queue stay under 16 ms frames in a trace; existing queue tests pass.
