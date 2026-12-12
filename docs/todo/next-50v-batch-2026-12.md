# Next 50v (2026-12-12)

**Status:** partial

Partial leftovers after 50u plus the user's queue of 2026-12-12. Player
`feat/next-50v`, org `feat/next-50v`.

## Done

1. Events: clear-filters icon button next to Filters while any filter is set; Clear also turns Past off (todo folded).
2. Sign-up: guided look picker on the "check your email" screen, light/dark then six starter themes applied live; story `Tahti/Auth/SignupThemeGuide` (todo folded).
3. Org: the stack never passed `FACEBOOK_*` / `LINKED_EVENTS_*` / `EVENTS_IMPORT_PUBLISH` / `HELSINKI_EVENTS_PER_RUN` into containers; added to `x-app-env`. `FACEBOOK_PAGE_TOKENS=pageId=token,...` gives each Page its own token.
4. Production (ssh vimage): `20261212150000_artist_event_position` applied; one manual import run updated 186 city + 6 club listings; 191 of 195 upcoming events have a map position; no children's titles left.
5. Beta content: no test releases or tracks on production (only real "test pressing" titles); todo folded.
6. 50u left #2 (events import worker log): runs at 10:41 and 12:17 on 2026-12-12 imported, cleaned and refreshed; ticked.
7. New todo: [event-artist-links.md](event-artist-links.md).

## Left

1. [ ] Facebook: Pages the user (or a contact) manages + their tokens into `stack.env` (`FACEBOOK_EVENT_PAGES`, `FACEBOOK_PAGE_TOKENS`); groups can't be read.
2. [ ] Carried from 50u: signed-in live checks, yaniho write token, board impersonation turnaround target, `ops` list in next-50r.
