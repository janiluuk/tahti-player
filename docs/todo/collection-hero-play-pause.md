# Collection and playlist hero: Play becomes Pause while it plays

**Status:** open

Requested 2026-12-16. `views/CollectionView.tsx` (collections and playlists share it) has a hero Play button (`playAll`, around line 398) that always says Play, even while that collection is the one playing.

## Goal

When the current queue was started from this collection or playlist (or the playing track belongs to it), the hero button shows Pause and pauses; pressing it again resumes from where it was instead of restarting from track 1. When something else is playing, it stays Play and starts this collection as today.

## Done when

- The hero button reflects play/pause state for the collection being viewed, with the right icon, label and `aria-pressed`/accessible name.
- Resume does not restart the collection.
- Same behaviour on the embed collection page (`/c/$slug`) if it has a hero Play button.
- Tests for playing, paused and other-collection-playing states; story updated; What's new line.
