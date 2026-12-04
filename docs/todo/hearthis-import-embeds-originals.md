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
