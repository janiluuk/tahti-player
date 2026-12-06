# Top nav: keep music playing on every link

**Status:** partial

## Goal

When the listener uses any top-menu link (brand, Listen/Radio/Discover/Library/Studio entries that live in the top bar, user menu destinations, notifications/messages shortcuts, and the same routes from the mobile More drawer that reuse that nav), playback must continue. Navigating must never stop, pause, or clear the queue as a side effect of the route change alone.

## Why

Document reload or a hard navigation tears down the SPA audio engine. In-app links that still use plain `<a href>` (or open a new document) already caused this on artist Link pages; the same class of bug can still hide in top-menu destinations.

## Done

- Notifications popover links that resolve to a Tahti host or same origin go through `inAppPath` + the router (`NotificationLink`), so they no longer hard-reload.
- Shared `isPlainLeftClick` lives in `lib/inAppPath.ts` (Link page reuses it).

## Left

1. Finish the audit of remaining top-bar / user-menu destinations for any leftover plain anchors.
2. Confirm route changes do not call `playerStore` stop/pause/clear as a lifecycle side effect.
3. Add a regression test (unit or e2e mock) that starts playback, clicks each top-menu destination that stays in-app, and asserts the same track keeps playing in the same document.

## Out of scope

- Explicit user pause/stop controls.
- Leaving the site for an external URL (those may still load a new document).
