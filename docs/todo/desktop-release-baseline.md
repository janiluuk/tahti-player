# Desktop release-build performance baseline

**Status:** blocked

Slice 26 of [next-40.md](next-40.md). Kind: verify. Parent: [desktop-pro-library.md](desktop-pro-library.md).

Explicitly out of scope until someone runs it on hardware.

## Scope

- [ ] Record hardware and a release-build CPU and native-memory baseline with flamegraph and RSS/PSS tooling.
- [ ] Measure the native host and the WebView process tree separately from the JS heap.

## Done when

Numbers recorded in the performance workplan.

## Decision (user, 2026-12-05)

The agent runs this check itself: desktop app on the Linux PC, live beta in Chrome with the e2e test accounts. Phone-only and screen-reader parts stay with the user.
