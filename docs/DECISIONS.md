# Decisions

Settled forks for this repo (player, `tahti-web`, UI, tooling) so agents do not re-litigate them. Append new rows; do not rewrite old ones. When a decision is superseded, add a new row that says so.

Org, money, governance, API and infra decisions live in [`tahti-org/docs/DECISIONS.md`](https://github.com/janiluuk/tahti-org/blob/main/docs/DECISIONS.md) (`../tahti-org/docs/DECISIONS.md` locally).

```mermaid
flowchart LR
    T["Open question<br/>docs/todo/&lt;task&gt;.md"] --> D["Decided<br/>row here"]
    D --> C["Code + guard test<br/>(Link column)"]
    D -. "org / API / money" .-> O["tahti-org<br/>docs/DECISIONS.md"]
```

`-` in the Date column: undated, recorded before this log kept dates.

## Repo and workflow

| Date | Decision | Why | Link |
| --- | --- | --- | --- |
| 2026-09-05 | Sibling API/org checkout path is **`../tahti-org`** (not `../tahti`). Registry remains `../tahti-registry`. | - | `AGENTS-START-HERE.md`, `TAHTI.md` |
| 2026-09-05 | Completed agent todos fold into `docs/todo/HISTORY.md` and are deleted; active backlog is `docs/todo/INDEX.md` + open-only `WORKPLAN.md`. | - | `CLAUDE.md`, `AGENTS-START-HERE.md` |
| 2026-09-05 | `UI-REDESIGN-WORKLOG.md` is an append-only ship diary, not the open backlog. | - | `AGENTS-START-HERE.md` |
| 2026-09-05 | Root `AGENTS.md` is short; deep topics live under `docs/agent/*`. | - | `AGENTS.md` |
| 2026-09-05 | WORKPLAN is epics only; leaf tasks are `docs/todo/INDEX.md`. | - | `WORKPLAN.md` |
| 2026-10-19 | **Ops CLI is separate from product `tahti`.** Maintainer scripts fold into `@tahti-player/tahti-ops` (`tahti-ops`). Product CLI stays in `janiluuk/tahti-cli` (API/TUI-only). | Product CLI must not ship deploy SSH tooling. | `packages/tahti-ops`, `docs/todo/tahti-ops-cli.md` |
| 2026-12-03 | **Operator scripts live only in `tahti-ops`.** Do not build a second `tahti-admin` CLI in tahti-org; fold `admin-cli-consolidation` into this surface. | One entry point for deploy hosts; tahti-ops already wraps the sibling scripts. | `packages/tahti-ops`, `../tahti-org/docs/todo/admin-cli-consolidation.md` |
| 2026-12-03 | **Full-player title transition default stays `fade`.** Listeners can still pick another transition in Settings → Appearance. | Avoid surprising existing sessions; the setting is already exposed. | `playbackPrefsStore`, `full-player-living-backdrop.md` |
| 2026-12-03 | **E2E journeys own workflow.** Journey shards live in `.github/workflows/e2e-journeys.yml`; the required `CI` gate and beta/Storybook deploys wait on build + unit tests only. Journeys still run on master push (and web PRs). Trade-off: a deploy can ship before journeys finish. | Shorter merge-to-production; journeys remain visible without blocking deploys. | `e2e-journeys.yml`, `ci-journeys-own-workflow.md` |
| 2026-12-06 | **Master merge does not require an up-to-date branch.** Ruleset `master: CI must pass` keeps the required `CI` check but sets `strict_required_status_checks_policy: false`. Repo admins may bypass. Auto-merge is on. Trade-off: a green PR can merge without having re-run CI on the latest master tip. | Parallel PRs were stuck in update-branch → full CI → BEHIND loops; merge latency dominated shipping. | GitHub ruleset 28345482 |
| 2026-12-03 | **Next 40 batch defaults** (org rows in [`../tahti-org/docs/DECISIONS.md`](https://github.com/janiluuk/tahti-org/blob/main/docs/DECISIONS.md)): the session cookie is host-only in production (a `<slug>.tahti.live` page asks for a sign-in once); CSRF rolls out `off → report → enforce`; raw event retention windows are 90 days for `ListenEvent`/`ListenSession`/all `Notification`, 180 for `Download`/`SmartLinkClick`/`RadioPlayLog`/`NewsletterSend`, 365 for `ChatMessage`/`Mention`, none for `AuditLog`; management views of a collection return at most 2,000 items; pattern-detection thresholds are `PATTERN_*` env vars that default to the old hard-coded values. | One place for the web side to find what the API side settled. | [`todo/next-40-batch-2026-12.md`](todo/next-40-batch-2026-12.md) |
| 2026-12-03 | **`beta.tahti.live` stays a 301 to `https://tahti.live`** (path and query kept) until a preprod copy exists; guarded by `deployNginxConf.test.ts`, runbook in `packages/tahti-web/deploy/BETA-REDIRECT.md`. Confirms the 2026-10-28 row. | A second indexable origin splits sitemaps, share links and sign-ins. | `packages/tahti-web/deploy/nginx.conf` |
| 2026-12-03 | **Nuclear upstream is cherry-pick only.** No rebase or merge of `upstream/master`; check monthly for fixes in `ui`, `themes`, `plugin-sdk`, `model` and `src-tauri`. | The tree diverged at 2026-08-11 (rebrand, `tahti-web`, Tahti Storybook). | [`NUCLEAR-UPSTREAM-SYNC.md`](NUCLEAR-UPSTREAM-SYNC.md) |
| 2026-12-04 | **Imported city events publish straight away and say where they came from.** The nightly Linked Events import (Helsinki API: Helsinki, Espoo, Vantaa; plus Espoo's own instance) publishes concerts and gigs on import (`EVENTS_IMPORT_PUBLISH=off` brings back board review); every card and event page names the city calendar and links to the organiser; Coming up and the Events tab load artists' own events separately so listings never crowd them out; the board hides a bad listing from its page and the import never republishes it. | Asked for on 2026-12-04 ("make the event scraping daily to add new events"); production listed 4 upcoming events while about 750 sat in the city calendars. | [`todo/next-30c-batch-2026-12.md`](todo/next-30c-batch-2026-12.md) |

## Plugins and add-ons

| Date | Decision | Why | Link |
| --- | --- | --- | --- |
| - | Marketplace catalog is `tahti-registry`; runtime install list is on-disk `plugins.json`. | Do not migrate the runtime registry until an adapter/contract is accepted. | root `AGENTS.md` |
| - | Import-provider Configure lives in this player repo (modal: settings → test → save/enable). | Do not parallel-configure in Tahti core. | root `AGENTS.md` |
| - | Page widgets configure from Settings → Add-ons, not a second Widgets settings section. | - | `packages/tahti-web/AGENTS.md` |
| 2026-09-16 | **AI DJ:** self-hosted/local LLM, not BYOK; platform stations only for v1 (`tahti-radio`, `tahti-selects`; per-artist opt-in later); additive to human `AnnouncementClip`s and distinguishable from them. | Tahti has free local LLM capacity; editorial integrity for a nonprofit broadcaster; easy to disable and audit. | [`todo/ai-dj-radio-dj-port.md`](todo/ai-dj-radio-dj-port.md) |
| 2026-09-18 | **Add-ons browser has three audience lists:** listener, artist (artists + board), admin (board only). Legacy category deep links map to the right list; themes stay in their own Settings section. Implemented 2026-09-25. | Simpler than implementation categories; settles the unified-page question. | [`todo/admin-plugin-management-panel.md`](todo/admin-plugin-management-panel.md), `pluginStoreCategories.ts` |
| 2026-10-05 | **Configure lifecycle:** host-rendered modal (not SDK hook). Connection test → `{ ok: true } \| { ok: false, error }`; blocks Save when `connectionTest` is advertised. Save and Enable are separate (Enable only after successful test, or after Save when no test). | No silently enabled unverified provider. | root `AGENTS.md`, `../tahti-org/AGENTS.md` |

## Navigation and layout

| Date | Decision | Why | Link |
| --- | --- | --- | --- |
| - | Governance is split by context: member `/governance`, artist `/studio/governance`, board `/admin/governance` + `/admin/agm`. No duplicate global-rail governance. (Artist part superseded 2026-10-28.) | - | root `AGENTS.md` |
| - | Ordinary pages keep persistent chrome; full-screen player, public share canvases, maximized Pro Editor may hide it. | - | root `AGENTS.md` |
| - | Advisory consultation ≠ binding AGM ballot until the sibling API has bylaws-backed contracts. | - | root `AGENTS.md` |
| 2026-09-28 | **Right rail is the queue only.** Chat and notifications are top-bar controls, never rail views or rail header toggles (supersedes the 2026-09-25 "kept in the rail as header toggles" choice). Channel pages open live chat at `/chat/$slug`. | `RightRailTab` is the single literal `'queue'` so they can't return; `RightRailPanel.test.tsx` guards it. | `stores/layoutStore.ts`, `components/RightRailPanel.tsx` |
| 2026-09-28 | **Status bar is desktop-app only.** The web app never shows the bottom status bar (tracks, notifications, storage). | `shouldShowConnectedStatusBar` takes a required `desktopApp`; `ConnectedStatusBar.web.test.tsx` guards it. | `lib/processingItems.ts`, `components/ConnectedStatusBar.tsx` |
| 2026-09-28 | **Governance documents live in Studio → Governance → Documents**, not in Help. Help keeps only a "Policies and service" section at the bottom (terms, privacy, licence, status, news, admin guide). | Lists are in `content/documentLinks.ts`; `HelpGovernanceDocuments.test.tsx` guards it. | `views/HelpView.tsx`, `views/studio/StudioGovernanceView.tsx` |
| 2026-09-28 | **Never conclude "no channel" from a partial user.** Only `/api/auth/me` (flag `profileLoaded`) says whether an account has a channel; login/TOTP/password-reset responses are summaries. Channel setup, the Studio "channel required" gate and onboarding provisioning wait for `profileLoaded`. | - | `stores/authStore.ts`, `components/ChannelSetupDialog.tsx` |
| 2026-10-19 | **Distribution is a StudioNav sibling** (next to Releases). Favorites / Library / Help stay under More on phone. | - | `StudioNav.tsx`, `AppShell.tsx`, `navigationActive.ts` |
| 2026-12-06 | **Community chat (`/chat`) is its own sidebar tab** (Listen / Radio / Discover / Library / Chat), not only a footer or More-drawer entry. Still not a phone bottom primary tab — More opens the same sidebar. Right rail stays queue-only (2026-09-28). | Listeners need a stable entry to the chat hub without hunting Help or channel pages. | `AppSidebarNav.tsx`, `navigationActive.ts` |
| 2026-10-28 | **Co-op is its own sidebar item** for members: governance (motions, topics, documents, guide) moves out of Studio. Supersedes the "artist `/studio/governance`" part of the governance split above. | - | [`todo/navigation-simplification.md`](todo/navigation-simplification.md) |
| 2026-10-30 | **Do not push a login screen.** Show what a visitor can already do. Menus that need an account stay visible and grayed out; they do not navigate and do not open sign-in. Favourites is a Library tab (`/library/favorites`); `/favorites` and `/listen/favorites` redirect there. Opening Library or Favourites never opens the sign-in dialog. | Ask for an account only when the action needs one. | `AppShell.tsx`, `LibraryView.tsx`, `anonymousRoutes.ts`, `TAHTI.md` |

## Auth and signup

| Date | Decision | Why | Link |
| --- | --- | --- | --- |
| 2026-12-07 | **Join keeps email + passwords, with Listener / Artist tabs.** Both tabs stay short; username/display name still come from the email local-part. Artist tab only sets `persistPendingArtistKind` (channel / name / handle in Studio). Band/collective stays a `/join?as=band` preselect → Artist tab, not a third control. API register creates **no** channel (org #1214). | Dead-simple signup; restore “register as artist” without stuffing the form. Supersedes 2026-12-06 email-only / no picker. | `AuthDialog.tsx`, `pendingArtistKind.ts`, [`todo/signup-listener-artist-tabs.md`](todo/signup-listener-artist-tabs.md) |
| 2026-12-06 | **Join is email + passwords only; every new account starts as a listener.** No Listener/Artist/Band picker on register. Username/display name come from the email local-part; artists open a channel later from Studio. API may still create a channel today — product follow-up to stop that. | Dead-simple signup; artist tooling is opt-in after listening. | `AuthDialog.tsx`, `signupIdentityFromEmail.ts`, [`todo/next-50e-batch-2026-12.md`](todo/next-50e-batch-2026-12.md) |
| 2026-12-06 | **Join shows a linked Terms + Privacy sentence, not a checkbox.** Creating an account implies agreement; links open `/terms` and `/privacy`. No `RegisterSchema` boolean field. | GDPR notice without another required control on an already short form. | `AuthDialog.tsx`, [`todo/signup-to-first-upload-audit.md`](todo/signup-to-first-upload-audit.md) |

## Media and UI

| Date | Decision | Why | Link |
| --- | --- | --- | --- |
| 2026-10-21 | **Waveforms use wavesurfer.js** in one `@tahti-player/ui` `Waveform`. Large previews only (track hero, Studio sound header, edit/upload dialog); ambient rows keep the light canvas. Previews use stored `[0..255]` peaks, the editor decodes audio. wavesurfer draws and seeks only, bound to the global player `media`. Rounded mirrored bars, progress `--primary`. Editor plugins: Regions, Timeline, Minimap, Zoom, Hover (no Envelope / Spectrogram / Record in v1). Desktop deferred. ProWaveform stays as fallback until editor parity. | No new API, no decode for previews, one playback source. | [`todo/wavesurfer-waveforms.md`](todo/wavesurfer-waveforms.md) |

## Hosting and cutover

| Date | Decision | Why | Link |
| --- | --- | --- | --- |
| 2026-08-17 | **i18n approach** (from the deleted `CUTOVER-PHASE0.md`): locales are managed from admin - create a new language and import a CSV whose source column is English. No separate client-only i18n scheme. Not built yet. | - | `packages/tahti-web/CUTOVER.md` |
| 2026-10-28 | **The apex `tahti.live` serves the SPA**, not tahti-org's marketing `website/`. **`beta.tahti.live` 301-redirects to `https://tahti.live`** (nginx in the tahti-web container) until a preprod copy of production exists. Production builds never enable `VITE_ENABLE_DIAGNOSTICS`; the Admin sidebar item depends only on the board role. | - | `packages/tahti-web/deploy/`, `AppShell.tsx` |
| 2026-10-28 | **Board admin is the SPA admin** (`/admin/*` in `tahti-web`). Supersedes the 2026-08-17 "Next `/admin/*` stays canonical" decision. | tahti-org #1030 removed the Next `apps/web`; the SPA serves every public host, `admin` included. | `packages/tahti-web/CUTOVER.md`, `src/router/routes-admin.tsx` |
| 2026-10-28 | **`tahti-web` is the only web client.** No custom-domain host routing (PLAT-051 removed); channel hosts are `<slug>.tahti.live` only. | No channel uses a custom domain. | `packages/tahti-web/CUTOVER.md` |

## Deferred until the owner picks (Next 30g)

These stay open on purpose. Do not invent the product answer in a PR; only
fold the leaf when the pick is recorded here.

| Date | Decision | Why | Link |
| --- | --- | --- | --- |
| 2026-12-06 | **Membership pitch after Join is deferred.** No membership story on the post-Join path until the owner chooses the pitch. | Signup leftovers stay product calls. | `signup-to-first-upload-audit.md`, next-30g |
| 2026-12-06 | **`CollectionPlayerWidget` mount is deferred.** Do not place the widget until the owner picks the surface. | Avoid a second player chrome. | next-30g / next-50f |
| 2026-12-06 | **RADIO channel schedule model beyond `tahti-radio` is deferred.** | Needs a product model for station programming. | next-30g / next-50f |
| 2026-12-06 | **Replaced backdrop-video originals keep-or-delete is deferred.** | Storage vs recoverability trade-off. | `backdrop-video-renditions.md` |
| 2026-12-06 | **How board members edit a track is deferred.** | Leaf `board-track-edit-product-call.md`. | that leaf |
| 2026-12-06 | **Whether an embed offers downloads is deferred.** | Leaf `embed-downloads-product-call.md`. | that leaf |
| 2026-12-06 | **Non-artist listening-party hosting is deferred.** | Studio filter + host rules need a product call. | listening-parties-discover leftovers |
| 2026-12-06 | **Multitrack render scope is deferred.** Server ffmpeg vs client export for theDAW stays undecided. | Avoid half a render pipeline. | next-50e / next-50h |
| 2026-12-06 | **Living backdrop default transition stays `fade` until the owner picks.** Settings already let listeners choose. | Do not invent a new default. | `full-player-living-backdrop.md` |
| 2026-12-06 | **Guided onboarding steps after Join are deferred.** No membership/onboarding wizard until the owner picks the pitch. | Signup leftovers stay product calls. | `signup-to-first-upload-audit.md` |
| 2026-12-06 | **Channel page redesign direction is deferred** until the owner picks mockup A/B/C. | Live bugs can still ship separately. | `channel-page-redesign.md` |
| 2026-12-06 | **Cross-section phone navigation trail is not built.** Back-link convention stays; the phone bottom bar already switches Listen ↔ Studio, so no trail or top-bar switch is added. | | navigation audit closed 2026-12-15 |
