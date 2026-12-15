# UI requests, 2026-11-03 (open queue)

**Status:** blocked

Requests from the 2026-11-03 session not shipped yet. Shipped items moved to HISTORY with #1800.

## Bugs
- [ ] Product call: should board members edit any track? Needs an admin sound-edit route in tahti-org first.
- [x] Embed tracks can't play from their track page: API ships `embedProvider`/`embedUri` (tahti-org#1052). Live on prod 2026-12-15: yaniho's 6 hearthis sets carry the fields and the hearthis embed answers; prod has no Mixcloud tracks yet.
- [x] "tahti.live" in the menu: it was the account menu's external link (`UserMenu.tsx`); hidden on phones (2026-11-22).

## Listen / Discover
- [x] Recently played: text search. `filterable` is the CardsRow default (on), so the filter box shows once the row has enough items.

Finnish locale and the Settings language menu shipped; the rest shipped (HISTORY 2026-11-22, `docs/agent/CODE-STYLE.md` → Internationalization).
