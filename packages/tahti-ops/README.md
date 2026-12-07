# @tahti-player/tahti-ops

Maintainer CLI that folds scattered `scripts/` entrypoints into one help tree.
Product API / TUI commands stay in sibling [`janiluuk/tahti-cli`](https://github.com/janiluuk/tahti-cli)
(`tahti`) — this package must not ship artist-facing API tooling.

Roadmap / inventory: [`docs/todo/tahti-ops-cli.md`](../../docs/todo/tahti-ops-cli.md).

## Commands

```bash
pnpm tahti-ops --help

# desktop app (needs Rust + Tauri system packages)
pnpm tahti-ops desktop run        # release build, then launch   (= pnpm desktop)
pnpm tahti-ops desktop latest     # build origin/master in .desktop-build, then launch (= pnpm desktop:latest, scripts/tahti-desktop)
pnpm tahti-ops desktop latest --ref feat/x --no-launch   # another branch, build only
pnpm tahti-ops desktop launch     # launch the last build (Linux)
pnpm tahti-ops desktop dev        # dev mode with hot reload     (= pnpm desktop:dev)
pnpm tahti-ops desktop bundle     # installers / packages
pnpm tahti-ops desktop android    # debug build on a device/emulator (JDK 17+, ANDROID_HOME)
pnpm tahti-ops desktop android release [--target aarch64]   # signed APK + .sha256 in artifacts/android (= pnpm build:android:release)

# tests
pnpm tahti-ops test               # every package                (= pnpm test:all)
pnpm tahti-ops test web ui        # chosen groups: web ui player cli ops visualizer storybook types lint all
pnpm tahti-ops test web -- src/views/ListenView.test.tsx

# e2e
pnpm tahti-ops e2e journeys [listener]      # screenshot journeys on the mock app (= pnpm e2e)
pnpm tahti-ops e2e tasks artist --env-file ~/.tahti-e2e.env   # real backend (beta)
pnpm tahti-ops e2e playwright [spec]        # Playwright specs (PLAYWRIGHT_BASE_URL)

# snapshots
pnpm tahti-ops snapshots list               # snapshot files per group
pnpm tahti-ops snapshots update ui player   # re-record groups, then show changed .snap files
pnpm tahti-ops snapshots update all
pnpm tahti-ops snapshots update ui --only packages/ui/src/components/Dialog/Dialog.test.tsx
pnpm tahti-ops snapshots update surfaces    # STORYBOOK-SURFACES.md index

# web app and Storybook
pnpm tahti-ops deploy web         # build + ship beta.tahti.live over SSH (= pnpm deploy:web)
pnpm tahti-ops deploy web --ci    # dispatch Deploy production instead
pnpm tahti-ops deploy storybook

# stack.env on the deploy host
pnpm tahti-ops env list
pnpm tahti-ops env get RATE_LIMIT_AUTH_MAX
pnpm tahti-ops env preset ratelimit-loose --dry-run

# local compose (needs Docker + ../tahti-org)
pnpm tahti-ops stack up [--seed] [--no-cache]
pnpm tahti-ops stack down
pnpm tahti-ops stack status
pnpm tahti-ops stack smoke --dry-run
pnpm tahti-ops stack smoke

# local CI gate
pnpm tahti-ops check ci --dry-run
pnpm tahti-ops check ci-master              # last 10 master CI runs, failing jobs (needs gh auth; --limit, --strict)
pnpm tahti-ops check prod-readiness         # one report: minio-cors/dr, APP_URL apex, hCaptcha, CSRF, DKIM
pnpm tahti-ops check mail-dns               # DKIM CNAME targets (Mailgun vs apex SPF); DNS fix is owner
pnpm tahti-ops content beta-cleanup         # list test-release candidates to unpublish (dry-run only)
pnpm tahti-ops content vary-beta-pages     # distinct layouts, preset covers + avatars for beta artists (--apply writes)

# one-time production initialization
pnpm tahti-ops init secrets
pnpm tahti-ops init buckets

# backups
pnpm tahti-ops backup run
pnpm tahti-ops backup postgres
pnpm tahti-ops backup minio
pnpm tahti-ops backup restore-test
pnpm tahti-ops backup status --dry-run
pnpm tahti-ops backup status

# desktop release: bump, metainfo, commit, tag player@X (= pnpm release:prepare)
pnpm tahti-ops release prepare --dry-run         # next patch after packages/player/package.json
pnpm tahti-ops release prepare minor             # or major, or an explicit 1.48.0
pnpm tahti-ops release prepare 1.48.0 --build   # also build the Tauri bundle locally

# source file size guard (CI: pnpm check:file-size)
pnpm tahti-ops check size           # fail when a file over 800 lines appears or grows
pnpm tahti-ops check size --prune   # drop pins for files you split

# AUR tahti-player-bin (CI: update-aur.yml after a release)
pnpm tahti-ops package aur 1.48.0 --dry-run
pnpm tahti-ops package aur 1.48.0 --no-push   # render + print PKGBUILD/.SRCINFO (Arch, makepkg)

# Flatpak (needs flatpak-node-generator + python3)
pnpm tahti-ops package flatpak sources                    # pnpm/cargo sources into packaging/flatpak
pnpm tahti-ops package flatpak flathub 1.48.0 --dry-run   # CI: update-flathub.yml (GH_TOKEN)

# production deploys (needs SSH to the fleet)
pnpm tahti-ops deploy stack --dry-run
DATABASE_URL=postgresql://… pnpm tahti-ops deploy migrate
DATABASE_URL=postgresql://… TAG=abc1234 pnpm tahti-ops deploy migrate --image
pnpm tahti-ops deploy all

# backups and restore (Swarm manager)
pnpm tahti-ops backup drill                  # timed restore-test + status
pnpm tahti-ops backup crons                  # install the cron jobs
pnpm tahti-ops backup snapshot               # pg_dump before a destructive change
pnpm tahti-ops backup restore [<backup-key>] # incident only: drops live data, asks first

# server release metadata (dated build tags)
pnpm tahti-ops release tag
pnpm tahti-ops release changelog <tag> <sha> [<previous-tag>]
pnpm tahti-ops release meta [github]

# production checks (read-only, Swarm manager) and repo guards
pnpm tahti-ops check prod|mixcloud|revelator|distribution
pnpm tahti-ops check prod-readiness
pnpm tahti-ops check mail-dns [--domain tahti.live]
pnpm tahti-ops check tor [--sync]
pnpm tahti-ops check minio-dr [--strict]
pnpm tahti-ops check minio-cors
pnpm tahti-ops check app-url [<stack.env>]
pnpm tahti-ops check design [routes]
pnpm tahti-ops content beta-cleanup [--limit 50] [--api-base https://api.tahti.live]

# load tests, Docker disk, first-time setup
pnpm tahti-ops load channel <manifest-url> 25 4
pnpm tahti-ops load editor 90
pnpm tahti-ops docker cleanup [--ci]
pnpm tahti-ops dev setup

# unified smoke
pnpm tahti-ops stack smoke --unified [--prod|--e2e|--seed|--all]

# recovery (production; see the recovery runbooks)
pnpm tahti-ops recover radio [--selects]
pnpm tahti-ops recover transcodes [--list-only]
pnpm tahti-ops recover peaks [--slug <channel>] [--enqueue]
pnpm tahti-ops recover bullmq [--yes]
pnpm tahti-ops recover media [--skip-transcode]
```

Progress lines go to stderr (`→` / `✓` / `✗`); script stdout is unchanged.
`--dry-run` prints a one-line label and exits 0.

## Prefer these over raw scripts

| Instead of | Use |
| --- | --- |
| `../tahti-org/scripts/stack-env.sh …` | `pnpm tahti-ops env …` |
| `../tahti-org/scripts/stack-up.sh` | `pnpm tahti-ops stack up` / `stack down` |
| `../tahti-org/scripts/stack-smoke.sh` | `pnpm tahti-ops stack smoke` |
| `../tahti-org/scripts/status-monitor.sh` | `pnpm tahti-ops stack status` |
| `../tahti-org/scripts/init-secrets.sh` | `pnpm tahti-ops init secrets` |
| `../tahti-org/scripts/init-minio-buckets.sh` | `pnpm tahti-ops init buckets` |
| `../tahti-org/scripts/backup.sh …` | `pnpm tahti-ops backup run\|postgres\|minio\|restore-test\|status` |
| `../tahti-org/scripts/db-migrate-deploy.sh` | `pnpm tahti-ops deploy migrate` |
| `../tahti-org/scripts/deploy_prod.sh` | `pnpm tahti-ops deploy stack` |
| `../tahti-org/scripts/deploy_worker_remote.sh` | `pnpm tahti-ops deploy worker` |
| `../tahti-org/scripts/deploy_minio_remote.sh` | `pnpm tahti-ops deploy minio` |
| `backup-drill.sh` / `install-crons.sh` | `pnpm tahti-ops backup drill` / `backup crons` |
| `restore-postgres.sh [key]` | `pnpm tahti-ops backup restore [key]` |
| `pre-destructive-db-snapshot.sh` | `pnpm tahti-ops backup snapshot` |
| `next-release-tag.sh` / `release-changelog.sh` / `release-meta.sh` | `pnpm tahti-ops release tag` / `changelog` / `meta` |
| `check-prod-readiness.sh`, `check-{mixcloud,revelator,distribution}-prod.sh` | `pnpm tahti-ops check prod\|mixcloud\|revelator\|distribution` |
| (minio + app-url + hCaptcha + CSRF + mail-dns report) | `pnpm tahti-ops check prod-readiness` |
| (DKIM CNAME resolve for apex selectors) | `pnpm tahti-ops check mail-dns` |
| (latest releases title filter; no unpublish) | `pnpm tahti-ops content beta-cleanup` |
| `node scripts/check-tor-exit-list-fresh.mjs` / `sync-tor-exit-list.mjs` | `pnpm tahti-ops check tor [--sync]` |
| `assert-minio-dr.sh` / `assert-minio-cors.sh` | `pnpm tahti-ops check minio-dr` / `check minio-cors` |
| `assert-app-url-apex.sh` | `pnpm tahti-ops check app-url` |
| `design-conformance-routes.sh` | `pnpm tahti-ops check design [routes]` |
| `channel-load-test.sh` / `editor-load-test.sh` | `pnpm tahti-ops load channel` / `load editor` |
| `docker-disk-cleanup.sh` / `ci-docker-cleanup.sh` | `pnpm tahti-ops docker cleanup [--ci]` |
| `dev-setup.sh` | `pnpm tahti-ops dev setup` |
| `unified-smoke.sh` | `pnpm tahti-ops stack smoke --unified` |
| `recover-tahti-radio.sh` | `pnpm tahti-ops recover radio` |
| `recover-stuck-sound-transcodes.sh` | `pnpm tahti-ops recover transcodes` |
| `peaks-gap-audit.mjs` | `pnpm tahti-ops recover peaks` |
| `trim-bullmq-backlog.sh` | `pnpm tahti-ops recover bullmq` |
| `vary-beta-artist-pages.sh` | `pnpm tahti-ops content vary-beta-pages` |
| `redeploy-media-workers.sh` | `pnpm tahti-ops recover media` |
| (all three deploys) | `pnpm tahti-ops deploy all` (= `pnpm deploy:prod`) |
| `scripts/build-and-run-player.sh`, `pnpm player:build:run`, `pnpm build:linux:run` | `pnpm tahti-ops desktop run` (= `pnpm desktop`) |
| `scripts/run-linux.sh`, `pnpm player:run` | `pnpm tahti-ops desktop launch` |
| `scripts/build-and-run-android.sh` (removed), `pnpm build:android:run` | `pnpm tahti-ops desktop android` |
| `packages/tahti-web/deploy/deploy-vimage.sh`, `pnpm deploy:tahti-beta` | `pnpm tahti-ops deploy web` |
| `packages/tahti-web/scripts/run-e2e-journeys.sh` | `pnpm tahti-ops e2e journeys` |
| `vitest run -u` per package | `pnpm tahti-ops snapshots update <group>` |
| `scripts/deploy-production.sh` (removed) | `pnpm tahti-ops release prepare <version> --build` |
| `node scripts/check-file-size.mjs` (removed) | `pnpm tahti-ops check size` (= `pnpm check:file-size`) |
| `scripts/update-aur.sh --version X [--dry-run]` (removed) | `pnpm tahti-ops package aur X [--no-push]` |
| `scripts/flatpak-generate-sources.sh`, `scripts/flatpak-update-flathub.sh` (removed) | `pnpm tahti-ops package flatpak sources` / `flathub <version>` |

Cron entries and CI may still call the tahti-org scripts directly. Run by hand
in a terminal, each wrapped script prints one `hint:` line naming its
`tahti-ops` command (skipped when stderr is not a terminal, and when
`tahti-ops` runs it, via `TAHTI_OPS_QUIET=1`).

## Environment

| Variable | Meaning |
| --- | --- |
| `TAHTI_ORG_ROOT` | Path to the tahti-org checkout (default: `../tahti-org`) |
| `DEPLOY_HOST` | SSH host for `env` / `deploy stack` (default `vimage`; `local` for this machine) |
| `DEPLOY_PATH` | Project path on the host (default `/srv/tahti`) |

## Android release APK

`pnpm build:android:release` (`tahti-ops desktop android release`) builds the
release APK with Tauri, aligns it with `zipalign`, signs it with `apksigner`,
verifies the signature and writes
`artifacts/android/tahti-player-<version>-<target|universal>.apk` plus a
`.sha256` checksum. `--target aarch64` builds for phones only, which is much
faster than the universal APK. `--dry-run` prints the steps without building.

Needs JDK 17+, the Android SDK (`ANDROID_HOME` or `ANDROID_SDK_ROOT`) with
build-tools and the NDK (or `NDK_HOME`), and these variables:

| Variable | What |
| --- | --- |
| `ANDROID_KEYSTORE_PATH` | Path to the release keystore (`.jks`) |
| `ANDROID_KEYSTORE_PASSWORD` | Keystore password |
| `ANDROID_KEY_ALIAS` | Key alias in the keystore |
| `ANDROID_KEY_PASSWORD` | Key password |

The command stops with a message naming what is missing before it builds.

In GitHub, **Actions → Android APK → Run workflow** builds an existing
`player@X.Y.Z` tag, checks the tag matches `tauri.conf.json`, and uploads the
signed APK and checksum as a workflow artifact. **publish** attaches
them to the GitHub Release. The workflow reads the repository secrets
`ANDROID_KEYSTORE_BASE64` (the keystore, base64-encoded), `ANDROID_KEYSTORE_PASSWORD`,
`ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`. It is manual only (about 30
minutes, so **Release Player** does not wait on it): run it after a player
release and **publish** (on by default) attaches the APK to that release.
