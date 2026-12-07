# Next 50q batch (2026-12-07)

**Status:** partial

Code shipped: tahti-org batch PR (route tests, CSV formula safety, event retention sweep, stack env pass-through, vary-beta-pages script), tahti-org#1229 + tahti-player#2323 (row waveforms), tahti-org#1230 + tahti-player#2324 (image loading), tahti-ops `content vary-beta-pages`.

## Left

1. [ ] Org route tests still missing: missed-live-shows admin, quarterly-reports, grants estimate, listener-geo, transparency ledger latest, manage-stats, tahti-selects reorder.
2. [ ] Web CSV exports (`lib/mapCommentsCsv.ts`, `views/studio/stats/helpers.ts`): same formula neutralising as org `csvNeutralize`.
3. [ ] Ops: confirm `image-renditions-backfill` drains (`remaining` → 0) after #1230 deploys; 41/94 yaniho images lacked `.w384.webp` on 2026-12-07.
4. [ ] Ops: `EVENT_RETENTION_APPLY=1` after a dry run shows sane counts.
5. [ ] Ops (carried): grafana.tahti.live 502; DKIM CNAMEs `mailo`/`k1` point at the apex; MinIO CORS assert needs `mc`; `MINIO_PUBLIC_COLLECTION_COVERS=1` + `migrate:public-collection-covers --apply`.
6. [ ] Carried from folded maps: `storybook-play-census-ci`, `i18n-web-residual-group-sweep` → `i18n-fi-parity`, `bundle-budget-remeasure` (533.1 KB of 535 KB gzip on 2026-12-07), auth cookie-session drop rollout (`auth-refresh-tokens.md`).
