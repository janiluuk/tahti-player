# Next 50r batch (2026-12-07)

**Status:** partial

Code shipped in one tahti-org PR and one tahti-player PR (branch `feat/next-50r` in both):

- Sign-in notice: a new device triggers the email only when it also signs in from a city or country this account has not used; the email names the place. The IP is never stored, only country and city in the login audit meta.
- Org route tests: missed-live-shows admin, quarterly reports, grants estimate, listener geo, transparency ledger latest, channel manage stats, Tahti selects reorder.
- Web CSV exports neutralise spreadsheet formulas (`csvCell`).
- Comments and questions: replies (`parentId`), "Question for the artist" (`isQuestion`), reply notifications, `GET /api/me/comments/inbox` + `POST …/seen`; Studio → Fans → Comments & questions with filters and inline replies; public lists show replies under their comment.

## Left

1. [x] (next-50u: all 92 yaniho CDN covers have `.w384.webp`; worker log: last run `remaining` 101, cleared by the next 200-per-night run) Ops: confirm `image-renditions-backfill` drains (`remaining` → 0) after tahti-org#1230 deploys.
2. [ ] Ops: `EVENT_RETENTION_APPLY=1` after a dry run shows sane counts.
3. [ ] Ops (carried): grafana.tahti.live 502; DKIM CNAMEs `mailo`/`k1` point at the apex; MinIO CORS assert needs `mc`; `MINIO_PUBLIC_COLLECTION_COVERS=1` + `migrate:public-collection-covers --apply`.
4. [ ] Carried: `storybook-play-census-ci` (GuidelinesBanner "Arrives After First Paint" flaked on #2324), `bundle-budget-remeasure`, auth cookie-session drop (`auth-refresh-tokens.md`). (`i18n-fi-parity` checked in next-51f: 0 missing fi keys in `web` and all four namespaces.)
5. [x] (next-50u: threads over two replies fold behind Show N more replies) Comments: a per-thread reply count on track rows (artist replies from the track page shipped in next-50t).
7. [ ] Yaniho artist page audit (2026-12-07, signed out, 1440 and 390 wide). Fixed here: visitors no longer see the raw mentions error or 0-item playlists; card subtitles translated; org restores `GET /api/top-lists/ranks` (removed in tahti-org#1198 while web still called it, 404 on every artist page). DJ sets split from Tracks via tahti-player#2326. Left:
   - [x] (deployed by 2026-12-08; /u/yaniho shows Releases and Sets apart) Deploy web: prod still predates #2323 (flat waveforms on every row) and #2326 (sets mixed into Tracks, "Show 235 more tracks").
   - [x] (next-50u: tab row moved right after releases/playlists, before bio) Section tabs (Stage, Albums, DJ sets, Gallery) sit below every section, near the bottom of a ~10,000 px page; ties into `studio-unified-header` style title → tabs → content.
   - Past recordings lists test shows ("asd", "adsadsas"); owner or ops cleanup.
   - Empty collections `Trance Music` and `249276-9675121` (raw hearthis id as name) on the channel; owner can rename or delete.
6. [ ] `yaniho-hearthis-albums`: the live import of the 12 album playlists needs the user's go-ahead.
