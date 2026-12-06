# Beta content cleanup

**Status:** open

Slice 40 of [next-40.md](next-40.md). Kind: ops. Parent: [beta-launch-findings.md](beta-launch-findings.md).

Test releases show on the front page.

## Scope

- [x] 2026-12-03: no published releases titled `asdada` / `test` on production.
- [x] 2026-12-03: [BETA] channel Sound rows that shared Tahti Selects `mp3Key`s now have unique copies (`apps/api/scripts/dedupe-beta-sound-mp3s.ts`, 54 updates).
- [x] 2026-12-06: `pnpm tahti-ops content beta-cleanup` lists matching latest-release titles (dry-run only; no `--apply`).

## Done when

Beta front page shows only real content.
