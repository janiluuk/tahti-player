# UI requests, 2026-11-03 (open queue)

**Status:** open

Requests from the 2026-11-03 session not shipped yet. Shipped items moved to HISTORY with #1800.

## Bugs
- [ ] Product call: should board members edit any track? Needs an admin sound-edit route in tahti-org first.
- [x] Embed tracks can't play from their track page: API ships `embedProvider`/`embedUri` (tahti-org#1052). Left: live verify on Mixcloud/hearthis after deploy.
- [ ] NRJ radio doesn't play (see `radio-nova-nrj-playback.md`; tahti-org #1044 moved presets to Bauer's host).
- [~] Real waveforms for every track: list surfaces carry stored peaks (search, Selects, radio, feed, studio collections). Left: production backfill for READY sounds with `peaks IS NULL`. tahti-org branch `agent/next20-org-c` adds `pnpm --filter @tahti/worker backfill:row-peaks` (`apps/worker/src/scripts/backfill-row-peaks.ts`: `--dry-run`, `--limit N` default 500, `--batch N`); after merge, ops runs it with `--dry-run` first, then in capped runs.
- [x] "tahti.live" in the menu: it was the account menu's external link (`UserMenu.tsx`); hidden on phones (2026-11-22).

## Listen / Discover
- [x] Recently played: text search. `filterable` is the CardsRow default (on), so the filter box shows once the row has enough items.

## Track page
- [ ] Like button placement and icon actions: done in #1800; verify.

Finnish locale and the Settings language menu shipped; the rest shipped (HISTORY 2026-11-22, `docs/agent/CODE-STYLE.md` → Internationalization).
