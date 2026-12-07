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
- [x] Live dry-run for yaniho (2026-12-06): 190 embeds would import; 37 Sets, 29 new, 8 already exist as collections (rerun with `--slug`)
- [ ] Apply: 2026-12-07 check: 179 of 183 sets and 4 tracks are local audio now; 7 embeds left (4 DJ_SET, 3 TRACK incl. private Mute8 05), dry run says all 7 "would import". Apply failed: the token in `~/.config/tahti-import` is read-only ("This API token does not have write access"). Needs a yaniho write token, then `tahti hearthis import-embeds --wait 3600 --json`.
- [ ] CLI: a collection run can exit 0 with no output mid-download (seen on `import-sets` and `collection`); find the unsettled promise
- [x] CLI: long imports use `XDG_CONFIG_HOME=$HOME/.config/tahti-import` (token isolation)
- [~] Rerun `/home/jani/workspace/hearthis-yaniho` `logs-run2` (2026-12-06 ~20:47): import-sets resumed after API/redis restore; temp `tahti-temp-transcode` on vimage draining localize/transcode while vimage7 is down (no route to 192.168.2.106)
- [ ] Bring vimage7 back (or keep temp transcode worker) so the encode lane stays up without a one-off container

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

