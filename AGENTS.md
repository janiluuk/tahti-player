# AGENTS.md

Guidelines for AI coding agents working on Tahti Player.

**Start here first:** [`AGENTS-START-HERE.md`](./AGENTS-START-HERE.md). Settled forks: [`docs/DECISIONS.md`](./docs/DECISIONS.md). Open tasks: [`docs/todo/INDEX.md`](./docs/todo/INDEX.md).

On-demand detail (do not load unless the task needs it):

| Topic | File |
| --- | --- |
| System architecture (repos, infra, diagram) | [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) |
| Repo root files, `packaging/`, service config | [`docs/REPO-LAYOUT.md`](./docs/REPO-LAYOUT.md) |
| Data flow (listen / studio publish / go-live, traced) | [`docs/DATA-FLOW.md`](./docs/DATA-FLOW.md) |
| Navigation graph (every feature, how to reach it) | [`docs/NAVIGATION-GRAPH.md`](./docs/NAVIGATION-GRAPH.md) |
| Code style / components / accessibility / layout / domains / i18n | [`docs/agent/CODE-STYLE.md`](./docs/agent/CODE-STYLE.md) |
| View catalog (Storybook coverage, routes, candidates) | [`docs/VIEW-CATALOG.md`](./docs/VIEW-CATALOG.md) |
| Marketplace registry checklist | [`docs/agent/REGISTRY.md`](./docs/agent/REGISTRY.md) |
| Testing wrappers & conventions | [`docs/agent/TESTING.md`](./docs/agent/TESTING.md) |
| Tauri / Rust backend | [`docs/agent/RUST.md`](./docs/agent/RUST.md) |
| Changelog & releasing | [`docs/agent/RELEASE.md`](./docs/agent/RELEASE.md) |

## Project Overview

Tahti Player is a free, open-source music player without ads or tracking, built on [Nuclear](https://github.com/nukeop/nuclear)'s player UI. Desktop app: Tauri (Rust + React), pnpm monorepo + Turborepo.

This repository is the Tahti fork of Nuclear (`janiluuk/tahti-player`). Upstream: `nukeop/nuclear`. Sibling API: **`../tahti-org`**. Marketplace: **`../tahti-registry`**. Product and repo overview: [`TAHTI.md`](./TAHTI.md). Listen/studio SPA: `packages/tahti-web` → [`packages/tahti-web/AGENTS.md`](./packages/tahti-web/AGENTS.md).

**Themes** = CSS variables → Tailwind. **Plugins** are unsandboxed. Store catalog = `tahti-registry` (not on-disk runtime `plugins.json`).

### Packages

- `@tahti-player/player` — Tauri app
- `@tahti-player/ui` / `storybook` / `plugin-sdk` / `model` / `themes` / `hifi` / `i18n`
- `@tahti-player/tahti-web` — beta.tahti.live
- Product `tahti` CLI — sibling [`../tahti-cli`](https://github.com/janiluuk/tahti-cli) (not in this monorepo)
- `@tahti-player/tahti-ops` — maintainer `tahti-ops` (folds `scripts/`; separate from product CLI)
- `@tahti-player/docs` / `website` / `tools` / shared eslint + tailwind configs

## Environment

- **Node:** `.node-version` = 24; `engines.node >= 24`. Node 20/22 will fail.
- **pnpm:** `pnpm@12.5.1` pinned in `packageManager`; `corepack enable` or install via npm.
- **Rust:** ≥ 1.77.2 + Tauri 2 system deps — only for `@tahti-player/player` (`pnpm dev`, `pnpm tauri build`). `pnpm dev:tahti` (web) needs none of this.
- **Offline web dev:** `VITE_FORCE_MOCK=1 pnpm dev:tahti` — no API needed; login `demo@tahti.live` / any password.

## Commands

```bash
pnpm dev                 # Player
pnpm dev:remote          # Bind Vite 0.0.0.0 for remote control
pnpm storybook
pnpm dev:tahti           # tahti-web
pnpm tahti --help        # product API/TUI CLI
pnpm tahti-ops --help    # maintainer CLI: desktop, test, e2e, snapshots, deploy, stack, env, backup, release, check, recover
pnpm desktop             # build + launch the desktop app (tahti-ops desktop run)
pnpm desktop:latest      # build origin/master in .desktop-build + launch (scripts/tahti-desktop)
pnpm test:all            # every package's tests + chunked Storybook plays
pnpm test:changed        # tests related to changes since origin/master (see docs/agent/TESTING.md)
pnpm test:stories:changed # Storybook plays for changed stories/components
pnpm e2e                 # screenshot journeys on the mock app (tahti-ops e2e journeys)
pnpm snapshots update ui player   # re-record snapshot groups (tahti-ops snapshots)
pnpm deploy:web          # ship beta.tahti.live (tahti-ops deploy web)
pnpm build && pnpm tauri build
pnpm lint && pnpm type-check && pnpm test
pnpm --filter @tahti-player/ui test -- src/components/Badge/Badge.test.tsx
```

## Invariants (keep short)

- No comments in code; never commit unless asked; rebase onto the latest base before every push; format changed files with Prettier before every push; small focused changes.
- Import-provider Configure lives in this repo (host-rendered modal: settings → test → save, then enable). Settled 2026-10-05 — [`docs/DECISIONS.md`](./docs/DECISIONS.md).
- **Todo lifecycle:** `docs/todo/` + INDEX (`open|blocked|partial`) → when done fold HISTORY, delete file, strip WORKPLAN. See [`CLAUDE.md`](./CLAUDE.md).
- Governance API in `../tahti-org`. Contexts: member `/governance`, artist `/studio/governance`, board `/admin/governance` + `/admin/agm`. No invented DTOs; advisory ≠ AGM ballot until sibling contracts exist.
- Registry: after plugin/theme add/change, update `../tahti-registry` — full checklist in [`docs/agent/REGISTRY.md`](./docs/agent/REGISTRY.md). Do not migrate runtime `plugins.json` yet.
- Storybook-first UI (see START-HERE / Storybook cheat sheet).
- **View catalog cross-check:** when adding/removing a view, Storybook story, or navigation item, update [`docs/VIEW-CATALOG.md`](./docs/VIEW-CATALOG.md) — verify route, file path, Storybook status, and candidate flags.
- Persistent chrome on ordinary surfaces; takeover surfaces may hide it. Tests: assert nav mounted before `aria-current`. Details: [`docs/agent/TESTING.md`](./docs/agent/TESTING.md).
- User-facing player strings via i18n (`en_US.json` only here).
- Changelog / release: [`docs/agent/RELEASE.md`](./docs/agent/RELEASE.md).

## Design & tooling

Neo-brutalist, purposeful motion, no generic AI chrome. pnpm workspaces, Turborepo, Vite, Vitest, ESLint+Prettier, Husky.

## Pitfalls

- Don't install Rust or Tauri system deps to work on `tahti-web` — `pnpm dev:tahti` is pure Vite.
- The lockfile (`pnpm-lock.yaml`) is committed; don't delete it — installs are deterministic against it.
- A red CI run isn't always a real failure: Storybook shards sometimes lose their browser ("Browser connection was closed"); re-run the failed job. Snapshot mismatches in the core packages fail `test-core` and post a visual digest to the PR. Docs-only PRs skip every job except the gate. See [`docs/agent/TESTING.md`](./docs/agent/TESTING.md) → CI pipeline.
