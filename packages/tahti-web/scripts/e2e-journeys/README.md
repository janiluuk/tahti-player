# E2E journey shard timings

`timings.json` weights Playwright journey tests so the six CI shards stay even.

Refresh when a shard’s Playwright step drifts more than about a minute from the
others, or after adding many journeys:

```bash
node scripts/e2e-journeys/refresh-timings.mjs
```

(from `packages/tahti-web`; needs `gh`, or pass `--run <id>` / `--from <dir>`).
Commit the updated `timings.json`. Details: `docs/todo/ci-performance-audit.md`.
