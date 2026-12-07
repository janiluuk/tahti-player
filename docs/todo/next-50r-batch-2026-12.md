# Next 50r batch (2026-12-07)

**Status:** partial

Code shipped in one tahti-org PR and one tahti-player PR (branch `feat/next-50r` in both):

- Sign-in notice: a new device triggers the email only when it also signs in from a city or country this account has not used; the email names the place. The IP is never stored, only country and city in the login audit meta.
- Org route tests: missed-live-shows admin, quarterly reports, grants estimate, listener geo, transparency ledger latest, channel manage stats, Tahti selects reorder.
- Web CSV exports neutralise spreadsheet formulas (`csvCell`).
- Comments and questions: replies (`parentId`), "Question for the artist" (`isQuestion`), reply notifications, `GET /api/me/comments/inbox` + `POST …/seen`; Studio → Fans → Comments & questions with filters and inline replies; public lists show replies under their comment.

## Left

1. [ ] Ops: confirm `image-renditions-backfill` drains (`remaining` → 0) after tahti-org#1230 deploys.
2. [ ] Ops: `EVENT_RETENTION_APPLY=1` after a dry run shows sane counts.
3. [ ] Ops (carried): grafana.tahti.live 502; DKIM CNAMEs `mailo`/`k1` point at the apex; MinIO CORS assert needs `mc`; `MINIO_PUBLIC_COLLECTION_COVERS=1` + `migrate:public-collection-covers --apply`.
4. [ ] Carried: `storybook-play-census-ci` (GuidelinesBanner "Arrives After First Paint" flaked on #2324), `i18n-fi-parity`, `bundle-budget-remeasure`, auth cookie-session drop (`auth-refresh-tokens.md`).
5. [ ] Comments: artist replies from the public pages (today only from the Studio inbox); a per-thread reply count on track rows.
6. [ ] `yaniho-hearthis-albums`: the live import of the 12 album playlists needs the user's go-ahead.
