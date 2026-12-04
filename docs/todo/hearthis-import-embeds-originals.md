# Replace hearthis embeds with original audio

**Status:** partial

## Goal

Turn Yaniho (and any artist) hearthis.at **embeds** into real uploads of the
original downloadable file, without losing sound ids / collection membership.
CLI must support scripted dry-run → apply → wait.

## Done

- Org branch `feat/hearthis-embed-localize-preserve`: localize keeps `DJ_SET` /
  `TRACK` (or re-derives from duration); import add tags by duration.
- CLI `tahti hearthis import-embeds`: `--content-type`, `--match`, `--wait`,
  `--json`, non-zero exit on failure; passes `trackUrl` when known.

## Run (after org deploy + downloads enabled on hearthis.at)

```bash
tahti hearthis import-embeds --content-type DJ_SET --dry-run --json
tahti hearthis import-embeds --content-type DJ_SET --wait 3600 --json
```

## Left

- [x] Org localize preserve on main (`c72b09c1` keep DJ_SET when localizing)
- [ ] Live dry-run then apply for yaniho (needs write token + hearthis downloads on)

## Yaniho gap (checked 2026-12-04 against hearthis.at's public API)

- hearthis.at has **549** yaniho uploads: **252** of 15+ minutes (mixes) and
  297 shorter; **539** are downloadable (249 of the 252 mixes).
- Tahti had about 262 (183 `DJ_SET` embeds, 72 uploads, 7 short embeds), so
  about 70 mixes and 220 tracks were never imported, and every mix on Tahti is
  still an embed.
- The localize job (`apps/worker/src/jobs/hearthis-embed-localize.ts`) returns
  silently when a track is not downloadable and stores whatever file
  hearthis.at serves (the original upload, often MP3), then transcodes; it does
  not make WAV.
- Order once the API is up again (api.tahti.live was 502 on 2026-12-04, see
  tahti-org#1182): `tahti hearthis import-embeds --content-type DJ_SET
  --dry-run --json`, then without `--dry-run --wait 3600`; then import the
  missing uploads as local audio (`tahti hearthis import-sets` / `hearthis
  release`) with yaniho's write token, and check Studio → Sounds → Type.

