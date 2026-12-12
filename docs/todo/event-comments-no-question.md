# Event page: discussion without "Question for the artist"

**Status:** open

Requested 2026-12-12: the event page's comments should be a discussion /
chat about the event, so leave out the "Question for the artist" checkbox
there (it stays on tracks and channels).

- The comments block on `views/EventView.tsx` uses the shared comment
  composer from Next 50r; hide the question option for event targets
  (prop on the composer), and title the block as the event's discussion.
