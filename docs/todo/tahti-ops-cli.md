# tahti-ops — fold `scripts/` into a universal ops CLI

**Status:** partial

Maintainer/dev CLI that absorbs scattered `scripts/` entrypoints. Separate from
product [`tahti-cli-tool.md`](tahti-cli-tool.md) (`tahti` API/TUI) so artists can
install the product CLI without deploy SSH tooling.

**Binary:** `tahti-ops` (`@tahti-player/tahti-ops`) — root: `pnpm tahti-ops`  
**Decision:** product `tahti` stays API-only; ops lives in its own package
([`docs/DECISIONS.md`](../DECISIONS.md)).

## Shipped

| Command | Replaces | Notes |
| --- | --- | --- |
| `tahti-ops env …` | `scripts/stack-env.sh` | bundled script; prefers org copy when present |
| `tahti-ops stack smoke` | `scripts/stack-smoke.sh` | `--dry-run`; progress on stderr |
| `tahti-ops backup status` | `scripts/backup.sh status` | cron may still call the script on the host |
| `tahti-ops backup run\|postgres\|minio\|restore-test` | `scripts/backup.sh all\|postgres\|minio\|restore-test` | keeps the sibling script's env and safety checks |
| `tahti-ops stack status` | `scripts/status-monitor.sh` | |
| `tahti-ops deploy migrate` | `scripts/db-migrate-deploy.sh` | `--image` supported; sibling script validates `DATABASE_URL` / `TAG` |
| `tahti-ops init secrets\|buckets` | `scripts/init-secrets.sh`, `scripts/init-minio-buckets.sh` | interactive one-time production setup |
| `tahti-ops deploy stack` | `scripts/deploy_prod.sh` | flags: `--no-cache` `--down` |
| `tahti-ops deploy worker` | `scripts/deploy_worker_remote.sh` | flags: `--bootstrap-env` |
| `tahti-ops deploy minio` | `scripts/deploy_minio_remote.sh` | flags: `--bootstrap-env` |
| `tahti-ops deploy all` | stack → worker → minio | stops on first failure |

| `tahti-ops desktop run\|launch\|dev\|bundle\|android` | `scripts/build-and-run-player.sh`, `scripts/run-linux.sh`, `pnpm dev`, `pnpm tauri build`, `scripts/build-and-run-android.sh` (deleted) | root `pnpm desktop`, `pnpm desktop:dev`, `pnpm build:android:run` |
| `tahti-ops test [group…]` | `turbo test` / per-package `pnpm --filter … test` | groups web ui player storybook types lint all; args after `--` |
| `tahti-ops e2e journeys\|tasks\|playwright` | `run-e2e-journeys.sh`, `*-tasks-journey.mjs`, `pnpm test:e2e` | `--env-file` for real-backend credentials |
| `tahti-ops snapshots list\|update` | `vitest run -u` per package, `generate-storybook-surfaces.mjs` | groups ui player hifi surfaces, or all; `--only <test>`; prints changed `.snap` files |
| `tahti-ops storybook surfaces` | `scripts/generate-storybook-surfaces.mjs` | `--check` / `--report` / `--stage`; same as `pnpm storybook:surfaces` |
| `tahti-ops github close-external-issue` | `scripts/close-external-issue.cjs` | Validates workflow hook; GitHub API runs in `close-external-issues.yml` only |
| `tahti-ops deploy web\|storybook` | `deploy-vimage.sh` in each package | `--ci` dispatches `deploy-tahti-web-selfhosted.yml` |
| `tahti-ops release prepare <version>` | `scripts/deploy-production.sh` (deleted) | wraps `prepare-release.mjs`; `--build` adds `tauri build`; refuses an existing tag |
| `tahti-ops check size` | `scripts/check-file-size.mjs` (deleted) | `--update` / `--prune`; baseline stays in `scripts/file-size-baseline.json`; CI via `pnpm check:file-size` |
| `tahti-ops package aur <version>` | `scripts/update-aur.sh` (deleted) | `--no-push` = old script `--dry-run`; `--dry-run` prints steps only; `update-aur.yml` installs `nodejs` and calls it |
| `tahti-ops package flatpak sources\|flathub` | `scripts/flatpak-generate-sources.sh`, `scripts/flatpak-update-flathub.sh` (deleted) | `--out <dir>`; `flathub <version>` needs `GH_TOKEN`; `update-flathub.yml` calls it |
| `tahti-ops backup drill\|crons\|restore [key]\|snapshot` | `backup-drill.sh`, `install-crons.sh`, `restore-postgres.sh`, `pre-destructive-db-snapshot.sh` | restore keeps the script's list + confirm prompt |
| `tahti-ops release tag\|changelog\|meta` | `next-release-tag.sh`, `release-changelog.sh`, `release-meta.sh` | server dated build tags; CI still calls the scripts |
| `tahti-ops check prod\|mixcloud\|revelator\|distribution\|tor\|design` | `check-*-prod.sh`, `check-prod-readiness.sh`, tor-list `.mjs`, `design-conformance-routes.sh` | `check tor --sync`; `check design [routes]` |
| `tahti-ops load channel\|editor`, `docker cleanup [--ci]`, `dev setup` | `channel-load-test.sh`, `editor-load-test.sh`, `docker-disk-cleanup.sh` / `ci-docker-cleanup.sh`, `dev-setup.sh` | |
| `tahti-ops stack smoke --unified` | `unified-smoke.sh` | |
| `tahti-ops recover radio\|transcodes\|bullmq\|media` | `recover-tahti-radio.sh`, `recover-stuck-sound-transcodes.sh`, `trim-bullmq-backlog.sh`, `redeploy-media-workers.sh` | flags pass through (`--selects`, `--list-only`, `--yes`, `--skip-transcode`) |

Shared: `--help`, `--dry-run`, `TAHTI_ORG_ROOT`, short `→` / `✓` / `✗` labels.
The tahti-org wrappers live in one table (`src/commands/org-scripts.mjs`); a
missing script is an error naming it, never a fallback procedure. Every
wrapped tahti-org script prints one `hint:` line naming its command when run by
hand in a terminal (stderr TTY, no `TAHTI_OPS_QUIET`).

## Cross-check of existing scripts (2026-10-20)

- `scripts/deploy-production.sh` is misnamed: it doesn't deploy. It bumps the desktop version, commits, tags `player@X` and runs `tauri build` — the release-prep job `pnpm release:prepare` and the release workflow already cover. Now `tahti-ops release prepare`; script deleted.
- `deploy-vimage.sh` (tahti-web, Storybook) tried `nvm use 22` before 24; this repo needs Node 24 — fixed to prefer 24.
- `build:linux:run` and `player:build:run` were the same script (the Linux one only checks `uname`); both now point at `tahti-ops desktop run`.
- Two web deploy paths exist: `deploy-vimage.sh` from a laptop over SSH, and the self-hosted CI workflow (fails when `/srv/tahti-beta/deploy` drifts to another owner; #1413 swaps the config in by rename). `tahti-ops deploy web [--ci]` exposes both.

## Progress

- 2026-10-27: `tahti-ops release prepare <version> [--build] [--dry-run]` replaces `scripts/deploy-production.sh` (deleted). Runs `prepare-release.mjs` (bump, metainfo, commit, tag), optional `tauri build`, prints the push command.
- 2026-10-27: `tahti-ops desktop android` replaces `scripts/build-and-run-android.sh` (deleted). Same JDK / `ANDROID_HOME` preflight (skipped on `--dry-run`), `tauri android init` when `gen/android` is missing, then `tauri android run --debug`; `pnpm build:android:run` calls it.
- 2026-10-27: `tahti-ops check size [--update|--prune]` replaces `scripts/check-file-size.mjs` (deleted). `pnpm check:file-size` (CI "File size guard") now calls it; same limit, roots and baseline file.
- 2026-10-27: `tahti-ops package aur <version> [--no-push] [--dry-run]` replaces `scripts/update-aur.sh` (deleted), ported to Node (sha256 via fetch, template fill, makepkg as `builduser` when root, clone/commit/push). `update-aur.yml` installs `nodejs` in the Arch container and calls the CLI.
- 2026-10-27: `tahti-ops package flatpak sources [--out <dir>]` and `package flatpak flathub <version> [--dry-run]` replace `scripts/flatpak-generate-sources.sh` and `scripts/flatpak-update-flathub.sh` (deleted), ported to Node. Fixes the pnpm tarball name (the old script kept the `+sha512…` suffix of `packageManager`). `update-flathub.yml` calls the CLI.
- 2026-12-02: tahti-org retired the Next-app screenshot capture scripts and the @tahti/ui design-token guards; `e2e capture`, `stack screenshots` and `check design tokens|reference|font-weight` are gone (`check design` runs `routes` only).
- 2026-12-02: every remaining tahti-org `scripts/` operator entry is wrapped (backup drill/crons/restore/snapshot, release tag/changelog/meta, check prod/mixcloud/revelator/distribution/tor/design, load, docker cleanup, dev setup, `stack smoke --unified`, `e2e capture`, `recover radio|transcodes|bullmq|media`), with one dry-run test per wrapper (`org-scripts.test.ts`). tahti-org scripts print a `hint:` line; ops/ docs, testing.md and rate-limit-policy.md show `tahti-ops` commands. Left: tahti-org `docs/todo/admin-cli-consolidation.md` proposes a separate `tahti-admin` for the same scripts - reconcile; CI workflows still call the scripts directly (by design).
- 2026-11-29: `stack status`, `stack screenshots`, `deploy migrate`, `init secrets`, `init buckets`, and `backup run|postgres|minio|restore-test` expose the next nine sibling ops scripts with the shared dry-run/help/error surface. The sibling scripts remain canonical for credentials, destructive-operation checks, retention, and restore cleanup.

## Script → command inventory

### tahti-org `scripts/` (primary)

| Script | `tahti-ops` surface | Status |
| --- | --- | --- |
| stack-up.sh | `stack up` / `stack down` | done (`stack-up.mjs`) |
| stack-smoke.sh | `stack smoke` | shipped |
| unified-smoke.sh | `stack smoke --unified` | shipped |
| status-monitor.sh | `stack status` | shipped |
| stack-screenshots.sh | - | retired in tahti-org (drove the removed Next app); command dropped |
| stack-env.sh | `env …` | shipped (bundled until org merges) |
| deploy_prod.sh | `deploy stack` | shipped |
| deploy_worker_remote.sh | `deploy worker` | shipped |
| deploy_minio_remote.sh | `deploy minio` | shipped |
| db-migrate-deploy.sh | `deploy migrate` | shipped |
| init-secrets.sh | `init secrets` | shipped |
| init-minio-buckets.sh | `init buckets` | shipped |
| backup.sh | `backup run` / `backup status` | shipped |
| backup-postgres.sh | `backup postgres` | shipped via `backup.sh` |
| backup-minio.sh | `backup minio` | shipped via `backup.sh` |
| restore-postgres.sh / restore-test.sh | `backup restore` / `backup restore-test` | shipped |
| backup-drill.sh | `backup drill` | shipped |
| install-crons.sh | `backup crons` | shipped |
| next-release-tag.sh | `release tag` | shipped |
| release-changelog.sh | `release changelog` | shipped |
| release-meta.sh | `release meta` | shipped |
| check-prod-readiness.sh | `check prod` | shipped |
| check-mixcloud-prod.sh | `check mixcloud` | shipped |
| check-revelator-prod.sh | `check revelator` | shipped |
| check-distribution-prod.sh | `check distribution` | shipped |
| sync-tor-exit-list.mjs / check-tor-exit-list-fresh.mjs | `check tor` | shipped |
| channel-load-test.sh / editor-load-test.sh | `load channel` / `load editor` | shipped |
| design-conformance-routes.sh | `check design [routes]` | shipped |
| check-design-tokens.sh / check-reference-token-values.sh / check-font-weight-cap.sh | - | retired in tahti-org (guarded the retired @tahti/ui); `check design` subchecks dropped |
| dev-setup.sh | `dev setup` | shipped |
| (lint + prettier + type-check) | `check ci` | done (`check-ci.mjs`) |
| recover-tahti-radio.sh | `recover radio` | shipped |
| recover-stuck-sound-transcodes.sh | `recover transcodes` | shipped |
| peaks-gap-audit.mjs | `recover peaks` | shipped |
| assert-minio-dr.sh / assert-minio-cors.sh | `check minio-dr` / `check minio-cors` | shipped |
| trim-bullmq-backlog.sh (+ .cjs) | `recover bullmq` | shipped |
| redeploy-media-workers.sh | `recover media` | shipped |
| pre-destructive-db-snapshot.sh | `backup snapshot` | shipped |
| ci-docker-cleanup.sh / docker-disk-cleanup.sh | `docker cleanup` | shipped |
| run-e2e-journeys.sh | `e2e journeys` | shipped (tahti-web copy; no org script) |
| capture-e2e-screenshots.mjs / capture-mobile-screenshots.mjs / e2e-screenshots.sh / demo-live-screenshots.mjs | - | capture tooling retired in tahti-org (drove the removed Next app); `e2e capture` dropped |

### tahti-player `scripts/` (secondary)

| Script | Proposed surface | Status |
| --- | --- | --- |
| build-and-run-*.sh / run-linux.sh | `desktop run` / `launch` / `android` | shipped (android script deleted) |
| flatpak-*.sh / update-aur.sh | `package flatpak` / `package aur` | shipped (scripts deleted) |
| deploy-production.sh | `release prepare` | shipped (script deleted) |
| scripts/ci/* | `ci digest [--baseline] [--gate \| --gate-only] [--public-base-url] [--dry-run]` | shipped; CI's snapshot-digest build and gate steps call it (the PR comment steps still import `comment-snapshot-digest.mjs` from `actions/github-script`) |
| check-file-size.mjs | `check size` | shipped (script deleted) |
| generate-storybook-surfaces.mjs | `storybook surfaces` | shipped |
| close-external-issue.cjs | `github close-external-issue` | shipped (validate locally; API in CI) |

### Keep package-local

`packages/tahti-web/scripts/` journeys / captures / route checks — fold only
frequent operator entrypoints later (`web audit` / `web journeys`).

## Left

- Decide whether tahti-org's `docs/todo/admin-cli-consolidation.md` (`tahti-admin`, same scripts) is superseded by `tahti-ops` or replaces it; until then both exist only as plans/wrappers over the same `scripts/`.
- Fold this file into HISTORY once that is settled (every inventory row above is shipped).

## Done criteria

1. `tahti-ops --help` lists shipped groups
2. Product `tahti` unchanged / no deploy SSH in that package
