# Storybook play runner disconnects after ~90 seconds

**Status:** partial

Folded into [`docs/agent/TESTING.md`](../agent/TESTING.md) (chunked plays / census). Left: optional deeper census when someone has time; chunked runs stay the default.

## Problem

A single `vitest --project storybook` browser session drops all its websockets about 70–97 seconds after Chromium starts, whatever story is running: "[vitest] Browser connection was closed while running tests". The run then stops. It reproduces locally on every run longer than that (`--no-file-parallelism`, or the full suite) and on master. On CI it shows up as the occasional "browser crashed" shard, when a shard runs longer than ~90s.

## What is ruled out (2026-11-09)

- Not a renderer or network-service crash: no `Inspector.targetCrashed`; `--enable-features=NetworkServiceInProcess2` changes nothing.
- Not a navigation: the top frame navigates once, at start.
- Not Vite: no dependency re-optimisation, no HMR sends, `server.hmr: false` changes nothing.
- Not Node HTTP timeouts: `headersTimeout`/`requestTimeout` = 0 changes nothing.
- Not Playwright: `Target.closeTarget` comes after the disconnect (normal teardown).
- Server logs show the browser closing the sockets (client FIN), first the tester iframe's Vite socket (Chrome logs `webSocketFrameError` with an empty message), then the orchestrator.
- Not the stories' own sockets: Centrifugo (`centrifugoWsUrl`) points at `localhost:8000` in dev.

## Mitigation in place

- Playwright context `reducedMotion: 'reduce'` (`packages/storybook/vitest.config.ts`): WebGL visualizers stay static, stories run much faster, so CI shards finish well under 90s. Stories about motion opt back in with `withMotionAllowed` (`packages/storybook/src/_lib/motion.tsx`).
- CI retries a shard once when it disconnects without a failing story (`.github/workflows/ci.yml`).
- CI runs three deterministic groups; the shared runner starts a fresh Chromium
  session for every chunk of at most 50 files and retries only connection drops.
- Locally, run stories in chunks of ~60 files.

## Bisect by time (2026-11-18)

Neither run dropped on the Mac, so time alone does not cause it:

- A story-free browser test that waits 150s in one Chromium session (plain `@vitest/browser-playwright`, `--disable-dev-shm-usage`): passes.
- One story whose `play` waits 150s, run through the `storybook` project (preview, decorators, `reducedMotion`): passes.

The drop needs many story files in one session: the tester iframe reloading per file, or something a set of stories leaves behind (sockets, workers, timers).

## File-count bisect note (2026-11-19)

Recipe for the next pass (do not run the full suite in one session):

```bash
# From packages/storybook — pick ~60 story files, then halves.
pnpm exec vitest --project storybook --no-file-parallelism \
  src/tahti-web/Studio*.stories.tsx src/tahti-web/Track*.stories.tsx
# If it drops: split the glob in half and repeat until one file (or pair)
# reproduces under ~90s. Log open sockets/workers via CDP Performance /
# Target.getTargets between files.
```

CI uses fresh sessions for chunks of at most 50 files + one drop-only retry;
keep local chunks ≤60.

## File-count bisect (2026-11-19, next-30)

- `packages/storybook/src/tahti-web` alone is **406** story files — far above the
  ~90s drop threshold if run as one session.
- A single family (`Studio*.stories.tsx`, ~40 files) stays under the CI shard
  size (~50) that already finishes before the disconnect window.
- No single-file culprit isolated in this pass; the failure mode remains
  **many story files per Chromium session** (tester iframe reload / leftover
  sockets), not wall-clock alone (see 2026-11-18 note).

## Mitigation shipped with next-30

- Keep CI chunks at ≤50 files + one drop-only retry (already in `ci.yml`).
- Document local chunks ≤60 in this todo and in AGENTS testing notes.
- Prefer running Storybook play tests by package/family glob, not the whole
  `tahti-web` tree, when debugging locally.

## Shared chunk runner (2026-11-25)

- CI's three Storybook jobs use `scripts/run-plays.mjs` with deterministic
  `--group n/3` partitioning instead of maintaining a second shell shard loop.
- Every group starts a fresh Chromium session per 50 files and retains the
  runner's browser-drop-only retry; real story failures are not retried.
- Local and CI execution now share the same file selection, chunk size and
  retry policy.

## CI groups (2026-12-07)

Storybook CI jobs went from three groups (`--group n/3`, chunk 50) to four
(`n/4`, chunk 45) so the slowest group finishes sooner and each Chromium
session stays further under the disconnect window. Drop-only retries stay.

## CDP census and Chromium experiments (2026-12-02)

`packages/storybook/scripts/census-plays.mjs` runs story files in one Chromium
session (`--no-file-parallelism`) with `--remote-debugging-port` and samples
every 2 s over DevTools: targets by type, `Performance.getMetrics` (frames,
documents, listeners, JS heap), WebSockets opened / closed per page
(`Network.webSocketCreated/Closed`) and the browser processes' established TCP
sockets (`lsof`). `vitest.config.ts` takes extra launch args from
`STORYBOOK_CHROMIUM_ARGS` and a browser from `STORYBOOK_CHROMIUM_PATH` for
these experiments. Local Mac under heavy load (load average ~40), all of
`src/tahti-web` (454 files):

| Run | Dropped after | Files done | Peak frames / documents | Peak JS heap |
| --- | --- | --- | --- | --- |
| Playwright Chromium 153 (headless shell) | 114 s | 99 | 110 / 182 | 550 MB |
| same, again | 80 s | 59 | 102 / 161 | 607 MB |
| Google Chrome 158 (`STORYBOOK_CHROMIUM_PATH`) | 110 s | 93 | 94 / 129 | 513 MB |
| `--disable-ipc-flooding-protection` | 72 s | 49 | 108 / 175 | 753 MB |
| `--js-flags=--max-old-space-size=8192` | 118 s | 101 | 107 / 142 | 736 MB |

77 files (`src/tahti-web/S*`) finished in 92 s without a drop.

What the census rules out: nothing piles up in sockets or workers. Open
WebSockets stay at 2-4 the whole run (one tester reconnect per file, each
closed), there is one page target, 0-1 workers, no service workers, and TCP
sockets stay at 30-36. Frames and documents climb inside each file and fall
back at GC (sawtooth between ~50 and ~110), and the JS heap's peaks rise over
the run (250 → 550-750 MB). The drop is not at a fixed file or time (49-101
files, 72-118 s), so it is not one story. Neither a newer Chromium nor the
two flags fixed it; no fix shipped. The chunked runner (`run-plays.mjs`, 50
files per session) stays the mitigation.

## Runner defaults (2026-12-03, next-30)

`run-plays.mjs` now validates its numbers (exit 2 on a bad value), takes
`--retries <n>` (default 1, drop-only) and the `STORYBOOK_PLAYS_CHUNK` /
`_JOBS` / `_RETRIES` env defaults, and warns above 60 files per session.
Documented in `docs/agent/TESTING.md`.

## Next

- [ ] Record Chrome's own log at the drop (`--enable-logging=stderr --v=1`
      via `STORYBOOK_CHROMIUM_ARGS`) to see which side closes the sockets.
- [x] Try a run on Linux CI with the census to compare the heap curve with the
      Mac: run the manual **Storybook census** workflow
      (`.github/workflows/storybook-census.yml`, workflow_dispatch, uploads the CSV
      and `rank-play-flakes.mjs` ranks). Owner still needs to dispatch a run.

## GuidelinesBanner on master (2026-12-12)

Master CI failed plays 3/4 on `GuidelinesBanner` › Arrives After First Paint three times in four runs (48959189207, 48966704736, 48968017889; 48965483675 passed), at different points (stand-in not found, toast text not visible) with Storybook's "No Preview" page in the dump each time. Fixed what was wrong in the play (newest non-removed toast #2334, expanded toaster #2336) but the chunk passes locally warm and with a cold `node_modules/.vite`, so the trigger is CI-only: two files run at once on CI (`maxWorkers: 2`, same-origin iframes share `localStorage`) and the file order differs. Stopgap: the storybook project retries a failed story once on CI (`retry: 1`); a real failure still fails twice. Left: find the story that disturbs it (run group 3 with `--sequence.shuffle.files` and full output instead of `run-plays.mjs`'s summary).

