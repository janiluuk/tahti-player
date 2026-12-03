# Deploy `tahti-web` (every public host)

Deploys this package onto **vimage** beside the tahti-org stack (`/srv/tahti`), talking to the **public** API. Despite the `beta` names (`tahti-beta-web`, `/srv/tahti-beta`, `deploy:tahti-beta`), this container serves production: since 2026-10-21 Pi4 NPM forwards every public host (apex, `www`, `app`, `beta`, `admin`, `staging`, `<slug>.tahti.live`, radio, embed) to it. Open decisions on a production-named build: [`docs/todo/final-season-hardening.md`](../../../docs/todo/final-season-hardening.md).

## Quick deploy

From the Tahti Player monorepo root:

```bash
pnpm deploy:tahti-beta
```

Or:

```bash
./packages/tahti-web/deploy/deploy-vimage.sh
```

SSH target defaults to `vimage` (root@192.168.2.100). Override with `DEPLOY_HOST` / `REMOTE_PATH` / `HOST_PORT`.

## Build profiles

This container serves production on every tahti.live host. `beta.tahti.live` 301-redirects to `https://tahti.live` (see `nginx.conf`) until a preprod copy exists.

| Profile | How | Diagnostics (`VITE_ENABLE_DIAGNOSTICS`) |
|---------|-----|----------------------------------------|
| **prod** (default; CI deploys) | `pnpm deploy:tahti-beta` | Off - `/more` and Screen atlas redirect to `/` |
| **beta** | `TAHTI_WEB_DEPLOY_PROFILE=beta pnpm deploy:tahti-beta` | On - for review builds only, never on the production host |

Production builds remove `public/map/` after Vite copies public assets. The
Screen atlas remains available in beta/diagnostics builds via
`pnpm --filter @tahti-player/tahti-web build:diagnostics`. This keeps roughly
166 MB of review screenshots out of the CI artifact, Docker context and live
container while preserving the rest of `public/`.

hCaptcha: CI passes the repository variable `HCAPTCHA_SITEKEY` as `VITE_HCAPTCHA_SITEKEY`; the manual script forwards `VITE_HCAPTCHA_SITEKEY` from the shell. Set the site key **before** the API gets a real `HCAPTCHA_SECRET`, or signup, password reset and chat join fail. With the API's placeholder secret, hCaptcha is not enforced. `deploy-vimage.sh` runs `scripts/check-hcaptcha-env.mjs`, which fails when `HCAPTCHA_SECRET` is set in the shell without `VITE_HCAPTCHA_SITEKEY`.

## Rolling back

The deploy rsyncs a fresh bundle over the live one and keeps no copy of the old one, so a rollback is a deploy of an older ref. Rehearse it without touching production:

```bash
./packages/tahti-web/deploy/rollback-rehearsal.sh            # print the plan for the previous tahti-web commit
./packages/tahti-web/deploy/rollback-rehearsal.sh <ref> --apply   # build that ref with the prod profile and check it
```

`beta.tahti.live` redirects: [`BETA-REDIRECT.md`](BETA-REDIRECT.md).

## What gets installed

| Path / port | Role |
|-------------|------|
| `/srv/tahti` | tahti-org stack (not modified) |
| `/srv/tahti-beta` | SPA `dist/` + `deploy/` (serves production) |
| `192.168.2.100:15180` | Container `tahti-beta-web` |

## API wiring

1. Build leaves `VITE_TAHTI_API_URL` unset → browser calls `/tahti-api/...`.
2. Container nginx (`nginx.conf`) proxies `/tahti-api/` → `https://api.tahti.live/`.
3. Chat: `VITE_CENTRIFUGO_WS=wss://chat.tahti.live/connection/websocket`.

Production CORS already allows `*.tahti.live`.

## Nginx Proxy Manager (Pi4)

`beta.tahti.live` is Proxy Host **#61**; `app.` (#48), the apex (#47) and the `*.tahti.live` wildcard (#55) forward to the same upstream:

| Field | Value |
|-------|--------|
| Domain | `beta.tahti.live` |
| Forward | `http://192.168.2.100:15180` (vimage `tahti-beta-web`) |
| SSL | `*.tahti.live` (npm-162), force HTTPS |

DNS already aliases `beta.tahti.live` with `tahti.live`. Do **not** forward to pi4 `:15180` — that was the old local copy.

Ops note in the Tahti repo: `ops/beta-tahti-live.md`.

## CI deploy (GitHub Actions)

Two workflows can deploy this package after a push to `master`; both are
gated so a public-repo fork PR can never trigger them (`workflow_run`
after `CI` succeeds, or manual `workflow_dispatch` — never
`pull_request`/`pull_request_target`), and they share one concurrency
group (`deploy-tahti-web`) so only one can run at a time.

- **`.github/workflows/deploy-tahti-web.yml`** — GitHub-hosted runner,
  SSHes in through a jumphost (`vimage` sits on a private LAN). Needs the
  `DEPLOY_SSH_PRIVATE_KEY` repo secret; the job no-ops safely if it's
  unset. Requires exposing SSH externally (jumphost + port-forward) —
  dormant/unused as of 2026-09-02, kept as a documented alternative.
- **`.github/workflows/deploy-tahti-web-selfhosted.yml`** — a
  self-hosted GitHub Actions runner registered directly on `vimage`
  (label `tahti-deploy`) deploys locally, no SSH/external exposure
  needed at all. After CI it ships the `tahti-web-dist` artifact that
  CI's `web-dist` job built from the same commit (no rebuild on vimage);
  a manual dispatch builds on the runner. **This is the active path.** Set up
  2026-09-02:
  - Runner runs as an unprivileged `gha-runner` user (member of the
    `docker` group), not root — `/srv/tahti-beta` is owned by
    `gha-runner` so the workflow can rsync/build/compose there directly.
  - Installed as a systemd service
    (`actions.runner.janiluuk-tahti-player.vimage-beta.service`), enabled
    at boot; check with `systemctl status
    actions.runner.janiluuk-tahti-player.vimage-beta` on vimage, or
    `~/actions-runner/svc.sh status` as `gha-runner`.
  - To re-register (e.g. token rotation, new runner): as `gha-runner`,
    `cd ~/actions-runner && ./config.sh remove --token <token>` then
    reconfigure with a fresh registration token from
    `gh api -X POST repos/janiluuk/tahti-player/actions/runners/registration-token`.
