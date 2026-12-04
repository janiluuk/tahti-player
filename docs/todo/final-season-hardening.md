# Final season - security / performance hardening

**Status:** open

From a 2026-10-17 sweep of `packages/tahti-web` + sibling `../tahti-org`
API/edge. Not a full pentest; concrete evidence only. Do not invent API.

The cutover is done; the hosting state and its open ops items are below.
Batch A (tahti-org #866-#871) and Batch B (tahti-player #1072-#1078)
shipped and are folded into [`HISTORY.md`](HISTORY.md). Only open items
remain below.

## Hosting today (2026-10-28, from the retired CUTOVER.md)

- **2026-10-21 proxy flip:** Pi4 NPM forwards every public host (apex, `www`,
  `app`, `beta`, `admin`, `staging`, `<slug>.tahti.live`, `radio`, embed) to
  the `tahti-beta-web` container on vimage `:15180`. The container serves
  `dist/` and proxies `/tahti-api` and `/api` to `https://api.tahti.live`
  (same-origin, host-only `tahti_session`).
- **2026-10-28, tahti-org #1030:** the legacy Next.js `apps/web` is removed.
  Board admin is the SPA admin (`/admin/*`); see
  [`docs/DECISIONS.md`](../DECISIONS.md). `@tahti/ui`,
  `@tahti/api-client` and `@tahti/addon-sdk` stay in tahti-org.
- Custom-domain host routing (PLAT-051) is gone; no channel uses a custom
  domain. Channel subdomains open their channel (#1456, #1702).
- **Deploys:** merging tahti-player `master` rebuilds and redeploys the SPA
  (`.github/workflows/deploy-tahti-web-selfhosted.yml`, self-hosted runner on
  vimage, see [`deploy/README.md`](../../packages/tahti-web/deploy/README.md)). Merging tahti-org
  `main` deploys the API/worker stack to production (`deploy-production.yml`
  → `scripts/deploy_prod.sh`, compose up on vimage). The `v*`-tag Swarm
  `deploy.yml` path is dormant.
- Route aliases for old `/c/*`, `/dashboard/*`, `/u/:user/subscribe`, OAuth
  and Stripe returns: `lib/prodPathRedirects.ts`, `lib/cutoverReturns.ts`.

## Hosting and ops still open

Items marked **verify** were never confirmed done; check before closing them.

- [ ] **Production build and container.** Production traffic runs on the
  beta container (`tahti-beta-web`, `/srv/tahti-beta`). CI, self-hosted and
  SSH deploy builds now declare `TAHTI_WEB_DEPLOY_PROFILE=prod`; `/more` is
  disabled and the 166.6 MB Screen atlas is removed from the artifact. Left:
  decide on a production-named container/path or image and whether vending the SPA into
  tahti-org (Option A, decided 2026-08-17, never started) is still wanted.
- [ ] **hCaptcha sitekey (verify).** CI passes repo var `HCAPTCHA_SITEKEY` as
  `VITE_HCAPTCHA_SITEKEY` on the production bundle. Manual deploys run
  `packages/tahti-web/scripts/check-hcaptcha-env.mjs` (fails if
  `HCAPTCHA_SECRET` is set without `VITE_HCAPTCHA_SITEKEY`). Left: confirm
  production's API secret state matches the site key.
- [ ] **Apex vs marketing site.** The apex serves the SPA, but
  `tahti-org/website/` still exists and `deploy-production.yml` still
  deploys it. Decide whether to retire `website/` or put it back on the apex.
  The SPA's canonical host is `https://tahti.live` since 0.0.472 (`app.tahti.live`
  301s there).
- [ ] **`beta.tahti.live` fate.** NPM #61 points at the same container. The
  2026-08-17 plan was to sunset beta after a soak; decide alias, redirect or
  remove.
- [ ] **Rollback (verify).** With Next gone, rollback means redeploying an
  earlier tahti-player commit's build. Never rehearsed.
- [ ] **Post-switch regression (verify).** The no-drop ledger (the archived
  `GAP-MAPPING.md`, see [`docs/ARCHIVE.md`](../ARCHIVE.md)) was never ticked on the final host:
  login/TOTP, membership checkout, fan subscribe and portal returns, Stripe
  Connect, OAuth source returns, email links (`APP_URL`), embeds on a
  third-party page, go-live and upload.
- [ ] **Accessibility:** a real screen-reader pass on listen and studio
  critical paths (also P2 #23 below). A code audit fixed the first batch
  (0.0.411); a pass with VoiceOver or NVDA on a real device is still open.
- [x] **P2 policy:** upstream Nuclear sync policy for `@tahti-player/ui` and
  themes: [`docs/NUCLEAR-UPSTREAM-SYNC.md`](../NUCLEAR-UPSTREAM-SYNC.md) (cherry-pick only, monthly check). Favorites/history stay device-local ([`LOCALSTORAGE-KEYS.md`](../../packages/tahti-web/LOCALSTORAGE-KEYS.md)) unless
  an API sync is added.

Desktop MCP / MPD / Jam are desktop-only; never expose `/mcp` on the public
edge ([`docs/MCP.md`](../../packages/tahti-web/docs/MCP.md)).


## P1

Shipped: deploy builds fail if the client bundle inlines an absolute
`VITE_TAHTI_API_URL` (same-origin `/tahti-api` only).

## P2 - hardening

| # | Item | Repo | Notes | Size |
| --- | --- | --- | --- | --- |
| 20 | Host-only cookies + shrink credentialed `*.tahti.live` CORS / CSRF | tahti-org + tahti-web | **Code shipped, rollout open (see below).** Phase-7 double-submit never shipped; XSS on any subdomain = session | M |
| 21 | Enforce CSP (today report-only on API edge) | tahti-org | tahti-org#1159 enforces `default-src 'none'; frame-ancestors 'none'; base-uri 'none'` on `api.tahti.live` except `/`, `/api`, `/docs*` (report-only); `caddy validate` passes. Note: the normal deploy does not copy `infra/Caddyfile` to the server (only the dormant Swarm `deploy.yml` does), so check which proxy actually fronts the API before calling this live. `infra/Caddyfile` `(security_headers)`. The SPA's own nginx CSP is enforced; since 0.0.411 it lives in one `map` (`$tahti_csp`), `/embed/*` pages may be framed by any site (`frame-ancestors *`; the Share → Embed snippet was blocked by `'self'`) and the widget sandbox may be framed by Tahti hosts (it was `'none'`, which blocked `DiscoWidgetFrame`). `src/test/deployNginxConf.test.ts` guards both | M |
| 22 | Upload magic / stricter `audio/*` verification | tahti-org | PR'd 2026-11-05: tahti-org#1071 (415 `not_audio` on complete) + web message #1853; close once merged. Web side done (0.0.411): `lib/audioMagic.ts` refuses a file whose first bytes are plainly not audio (PDF, images, archives, programs, markup) before it uploads; unknown heads still go to the API | M |
| 23 | Screen-reader pass on listen + studio critical paths | tahti-web | Code audit batch done (0.0.411). Next-30 (2026-11-19): stable names + `aria-pressed` on `RadioHeroControls` / `TrackHero` like / `CollectionView` favourite; Fans chat Connecting is a status region; Jam search + clear labeled; `ProcessingIndicator` / `RadioStationDial` / `ChatReactionBar` en/fi. Left: a real screen-reader run | L |
| 24 | Ambient WebGL cost (opt-in already; desktop CPU) | tahti-web / player | Known; reduced-motion/pause exist | M |
| 25 | Auth user PII in `localStorage` (`tahti-web-auth`) | tahti-web | Done in #1764: the snapshot drops the email and channel extras | S |
| 26 | Product-flagged nav leftovers | tahti-web | Distribution StudioNav sibling, `/chat` chrome, mobile More - see feature-swipe flags if still open | product |

### #20 CSRF rollout

**Playbook (production):** `off` → `report` (watch Loki ~7 days) → `enforce`.
Rollback is `report`. Same order is settled in tahti-org `docs/DECISIONS.md`
(2026-12-03). Ops flip: set `CSRF_PROTECTION` in `infra/stack.env` on vimage
and redeploy the API (`pnpm tahti-ops deploy stack`). Do not jump to
`enforce` until the report window is quiet.

Shipped 2026-12-02 (tahti-org `feat/n50-account`, tahti-player
`feat/n50-account`), every switch off by default so merging changes nothing:

- **API** (`apps/api/src/plugins/csrf.ts`, `lib/csrf.ts`): `CSRF_PROTECTION`
  = `off` (default) | `report` | `enforce`. On, every cookie-session response
  carries the token (HMAC of the session id with `SESSION_SECRET`) as the
  readable `tahti_csrf` cookie and the `X-CSRF-Token` header (CORS-exposed).
  Unsafe methods (POST/PUT/PATCH/DELETE) authenticated by the session cookie
  must send it back in `X-CSRF-Token`; bearer/API-token and signed-out
  requests are not checked. `report` logs `CSRF token check failed` (route,
  origin, missing/mismatch) and lets the request through; `enforce` answers
  403 `{ code: 'csrf_failed' }`.
- **CORS** (`plugins/cors.ts`): `CORS_CREDENTIALED_ORIGINS` (comma list).
  Unset = today (every `https://*.tahti.live`). Set, only those origins plus
  `APP_URL`, the desktop app and non-prod localhost get
  `Access-Control-Allow-Credentials`; other allowed origins still get plain
  CORS. `X-CSRF-Token` is allowed and exposed.
- **Host-only cookie:** `SESSION_COOKIE_DOMAIN=host`. Unset = `.tahti.live`
  as today. Host-only signs a user out on any `<slug>.tahti.live` host other
  than the one they signed in on; decide that product cost before flipping.
  Old `.tahti.live` cookies keep working until sign-out (sessions are looked
  up across all cookie candidates).
- All three pass through `infra/docker-compose.stack.yml` (defaults = today)
  and are described in `infra/stack.env.vimage.example`.
- **Web** (`lib/csrfHeader.ts`, installed in `mountTahtiApp`, so desktop too):
  every fetch write to the Tahti API sends `X-CSRF-Token` when a token exists
  (cookie first, else the last `X-CSRF-Token` response header). Storage
  presigned URLs and other origins never get it. Old web + new API works in
  `off`/`report`; new web + old API sends nothing.

Rollout steps (production, tahti-org merges deploy):

1. Merge both PRs (no behaviour change, flags off). Wait until the web build
   with `csrfHeader` is live on every host, and desktop builds with it are out.
2. Set `CSRF_PROTECTION=report` in `infra/stack.env` on vimage, redeploy the
   API. Watch Loki for `CSRF token check failed` for a week; each hit names
   the route and origin. Fix any client that writes without the header.
3. Set `CSRF_PROTECTION=enforce`. Rollback: back to `report`.
4. Separately: `CORS_CREDENTIALED_ORIGINS=https://tahti.live` (plus any host
   that calls `api.tahti.live` directly with cookies; the SPA hosts go
   through the same-origin `/tahti-api` proxy and need no CORS), then decide
   on `SESSION_COOKIE_DOMAIN=host`.

## Out of season

- AI-DJ / radio-dj POC (kill-switch; not production)
- Track visualizer video editor (PulseForge)
- Server-side multitrack render depth
- i18n / Tahti brand token remap

## Already OK (don't reopen)

- Mock gated in production builds (`buildPolicy.ts`)
- Stripe webhook signature fail-closed in prod
- Admin `requireBoard`; internal routes gated
- Session `credentials: 'include'` + same-origin cookie rewrite
- Three.js / mermaid lazy; queue virtualization >200
- Rate-limit plugin exists (auth/API tiers); support contact limited

Capacity / ops follow-on: [`first-100-users-infra.md`](first-100-users-infra.md).
