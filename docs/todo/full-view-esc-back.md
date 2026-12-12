# Full views: Esc goes back to the listing

**Status:** open

Requested 2026-12-12: when an event or a track is opened in its full view
(event page, track page) from a listing, Esc closes it and returns to the
listing it was opened from, at the same place (filters, scroll).

- Only when the page was opened from inside the app (history has a Tahti
  entry); a direct link keeps Esc inert.
- Don't steal Esc from open dialogs, menus, inputs or the player's own keys.
- Event page from Discover → Events / map / calendar, track page from
  Listen, Discover, Library, search, artist pages.
- Test the back trail keeps filters (`?tab=events&…`) and scroll position.
