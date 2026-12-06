# Desktop UI slowness: answer the open questions

**Status:** blocked

Slice 27 of [next-40.md](next-40.md). Kind: verify. Parent: [desktop-ui-slowness.md](desktop-ui-slowness.md).

Release vs debug, active theme, other laggy views.

## Scope

- [ ] Compare a release build with debug; note the active theme (the background only exists on visualization themes).
- [ ] Check scrolling with compositing on, and list views that lag with the animated background off.

## Done when

The four questions in the parent todo answered.

## Decision (user, 2026-12-05)

The agent runs this check itself: desktop app on the Linux PC, live beta in Chrome with the e2e test accounts. Phone-only and screen-reader parts stay with the user.
