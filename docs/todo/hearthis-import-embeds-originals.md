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

- [ ] Merge/deploy org localize preserve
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


## Run 2026-12-04 (production)

- Production DB: 183 `DJ_SET` + 7 `TRACK` hearthis embeds, 72 uploads on
  channel yaniho; dry run: all 190 "would import".
- Converted the 7 short tracks: 4 ready as local audio; 3 "missing url" (no
  hearthis page stored: The Ombudsman, All nite long, Hysterizer) — re-add
  them from their hearthis.at page or import by URL.
- **Blocked: the 183 mixes.** hearthis.at serves yaniho's originals as WAV
  (~635 MB per hour), about 100–150 GB in all; MinIO data is on vimage's root
  disk (`/opt/docker/volumes/tahti-stack_stack_minio`, 26 GB, 29 GB free, same
  disk as Postgres). Move MinIO to `/share/disk2` (814 GB free) first, or
  convert in small batches with `--limit`.
