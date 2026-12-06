# Desktop library on Windows and macOS

**Status:** blocked

Slice 23 of [next-40.md](next-40.md). Kind: verify. Parent: [desktop-pro-library.md](desktop-pro-library.md).

Linux is the only tested platform.

## Scope

- [ ] Run the library tests and a manual pass on Windows and macOS: Unicode paths, removable drives, per-format playback, keyboard navigation.
- [ ] Record supported and tested platforms and formats in the parent todo.

## Done when

A platform/format table in the parent todo.

## Decision (user, 2026-12-05)

The agent runs this check itself: desktop app on the Linux PC, live beta in Chrome with the e2e test accounts. Phone-only and screen-reader parts stay with the user.
