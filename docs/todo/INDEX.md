# docs/todo — open work index

Agents: read this file instead of listing or skimming all of `docs/todo/`.  
When a task is finished → fold into [`HISTORY.md`](HISTORY.md), delete the todo file, update this index, and remove finished checkboxes from `WORKPLAN.md` / other active trackers.

Status values: `open` | `blocked` | `partial`.

Shipped work belongs in HISTORY. Rows are grouped by what they wait on.

## Launch follow-up (SPA serves every host since 2026-10-21)

| Status  | File | One-line |
| ------- | ---- | -------- |
| partial | [beta-launch-findings.md](beta-launch-findings.md) | Channel blocks packing regression covered; left: beta content cleanup + live beta checks |
| partial | [signup-to-first-upload-audit.md](signup-to-first-upload-audit.md) | Resend verification, clean /verify, Join confirmation + editable handle, first-run Studio card, upload progress/cancel, after-upload next steps shipped (2026-12-02); left: terms step, Listener/Artist choice, membership story, onboarding steps (product calls), production hCaptcha check |
| open    | [final-season-hardening.md](final-season-hardening.md) | Batch A/B + CSP + SR code-audit; CSRF/CORS/host-only cookie built behind flags (tahti-org, off by default); left: CSRF rollout off → report → enforce, host-only cookie decision, real screen-reader run |
| partial | [first-100-users-infra.md](first-100-users-infra.md) | Verified on vimage 2026-11-02: rate limits fail closed, disk fine; backup restore test + vimage6 push fixed in tahti-org#1042; left: leaked restore containers, MinIO mirror + DR alias |
| partial | [yaniho-sets-covers.md](yaniho-sets-covers.md) | 183 DJ_SET on yaniho (Sounds Type filter OK); left: owner DJ_SET_SERIES style, public-read covers, ops artwork re-fetch |
| partial | [hearthis-import-embeds-originals.md](hearthis-import-embeds-originals.md) | CLI import-embeds hardened; left: merge org DJ_SET-preserve localize + live yaniho run |
| open    | [track-comment-timeline-bubbles.md](track-comment-timeline-bubbles.md) | Timed comments as waveform avatar bubbles; side list untimed + colour accent only |
| blocked | [fan-live-chat-discoverable.md](fan-live-chat-discoverable.md) | Live verify Centrifugo Send on brand-new channel — playbook ready |

## Next 50 slices

Split out of [next-50.md](next-50.md). One file per slice. The parent file stays until that area is folded.

| Status  | File | One-line |
| ------- | ---- | -------- |
| open    | [help-finnish-native-review.md](help-finnish-native-review.md) | Native review of the redesigned Help and For artists pages |
| open    | [hearthis-release-product-defaults.md](hearthis-release-product-defaults.md) | Confirm the product defaults for tahti hearthis release |
| open    | [hearthis-release-live-run.md](hearthis-release-live-run.md) | One live tahti hearthis release run |
| open    | [hearthis-collection-live-run.md](hearthis-collection-live-run.md) | One live tahti hearthis collection run |
| open    | [listings-news-opening-post.md](listings-news-opening-post.md) | Update the listings news opening post once an admin is signed in |
| open    | [board-track-edit-product-call.md](board-track-edit-product-call.md) | Decide how board members edit a track |
| open    | [embed-downloads-product-call.md](embed-downloads-product-call.md) | Decide whether an embed offers downloads |
| open    | [fans-chat-live-verify.md](fans-chat-live-verify.md) | Verify Fans Chat on the hub after merge |
| partial | [listener-world-map-compact.md](listener-world-map-compact.md) | Compact choropleth listener map; left: live Studio visual check |
| partial | [track-hero-artwork-actions.md](track-hero-artwork-actions.md) | Track page: big cover left + unified icon actions; left: Storybook visual check |

## Next 40 slices

Split out of [next-40.md](next-40.md) (2026-11-30). One file per slice; the parent file stays until that area is folded.

| Status  | File | One-line |
| ------- | ---- | -------- |
| blocked | [waveform-real-playback-check.md](waveform-real-playback-check.md) | Check played colour, bar width and contrast on a real playing track (needs a device) |
| open    | [events-import-prod-run.md](events-import-prod-run.md) | After deploy, run once and read the counts |
| open    | [events-import-curated-label.md](events-import-curated-label.md) | Should imported events be marked in the UI, and should good ones publish without review? |
| partial | [image-original-recrop.md](image-original-recrop.md) | Originals + crop kept and Re-crop on every Studio image field but post images; nightly cleanup of unused originals; left: replaced images whose old file stays, post images, bucket CORS check |
| blocked | [image-renditions-deploy-watch.md](image-renditions-deploy-watch.md) | Merge and deploy the tahti-org branch, then watch `light-daily` drain `remaining` to 0 |
| open    | [visualizer-new-presets-pick.md](visualizer-new-presets-pick.md) | Choose 3-4 presets that look clearly different |
| blocked | [visualizer-first-new-preset.md](visualizer-first-new-preset.md) | One preset end to end: `index.ts` + `meta.ts` entry, reduced motion, test, story |
| blocked | [visualizer-phone-frame-time.md](visualizer-phone-frame-time.md) | Measure before shipping any new preset |
| partial | [library-queue-windowing.md](library-queue-windowing.md) | Queue windows from 100 items, 5k scroll + drag play test; left: a DevTools trace in the desktop app |
| blocked | [library-platform-validation.md](library-platform-validation.md) | Linux is the only tested platform |
| blocked | [library-smart-playlists-real-check.md](library-smart-playlists-real-check.md) | None of the six PRs was tried in the running app |
| blocked | [desktop-release-baseline.md](desktop-release-baseline.md) | Explicitly out of scope until someone runs it on hardware |
| blocked | [desktop-ui-slowness-measure.md](desktop-ui-slowness-measure.md) | Release vs debug, active theme, other laggy views |
| blocked | [pulseforge-licence-decision.md](pulseforge-licence-decision.md) | Waiting on the author's LICENSE and the owner's go-ahead |
| blocked | [track-video-pixi-spike.md](track-video-pixi-spike.md) | One layer stack from a Tahti track, full screen, play/pause |
| blocked | [release-player-tag-run.md](release-player-tag-run.md) | The root cause is fixed; a real tag push still needs the owner's go-ahead |
| blocked | [android-apk-keystore-run.md](android-apk-keystore-run.md) | Blocked on the release keystore (owner) |
| partial | [ci-isolate-false-watch.md](ci-isolate-false-watch.md) | Shuffle hunt fixed five order-dependent tests, `pnpm test:shuffle` (2026-12-02); left: watch ten master CI runs |
| blocked | [listening-party-real-api-verify.md](listening-party-real-api-verify.md) | Party page in every state and a real late join |
| blocked | [screen-reader-pass.md](screen-reader-pass.md) | Code audit is done; a real run is not |
| open    | [beta-content-cleanup.md](beta-content-cleanup.md) | Test releases show on the front page |

## Engineering backlog (no external blocker)

| Status  | File | One-line |
| ------- | ---- | -------- |
| partial | [seo-canonical-host.md](seo-canonical-host.md) | Apex host, OG image, per-route canonical for crawlers (0.0.474); stack.env APP_URL verified apex 2026-12-03 |
| partial | [radio-admin-playlist-ux.md](radio-admin-playlist-ux.md) | Now-playing sound id + player dropped recently-played lookup; left: merge + deploy org #1159 |
| partial | [selects-rotation-variety.md](selects-rotation-variety.md) | Variety branch merged as tahti-org#1160; left: confirm #1160/#1166 on production, run Fill rotation → Replace |
| partial | [ui-performance-audit.md](ui-performance-audit.md) | Screen-sized backdrops, still mode without GPU, no per-tick table re-render (0.0.475, 10-13 → 60 fps in software mode); shared matchMedia cache (0.0.485), event banner still path + live frame monitor (0.0.487); event page 60 fps without GPU; left: Firefox on a real software-WebGL machine |
| partial | [ci-performance-audit.md](ci-performance-audit.md) | Journeys sharded (master CI ~9 min), migration baseline parallel in tahti-org; tahti-web vitest isolate:false (0.0.485); faster local runs (0.0.487), SettingsView leak fixed (0.0.489); merge→prod: deploy ships CI-built bundle, journeys 6 shards (~12.5 → ~7.5 min est.); production artifact drops the 166 MB diagnostics atlas; journeys run against a built e2e-mock bundle (shard 3 locally 201 → 129 s); initial JS for / 605 → 578 KB gzip (Listen add-ons, auth dialog, tour lazy) with a non-blocking 600 KB budget in `web-dist`; turbo caches save on master only; left: watch CI with no isolation, journeys workflow call, turbo token, split the en `web` namespace |
| partial | [yaniho-hearthis-albums.md](yaniho-hearthis-albums.md) | Album track numbers, dense order, owner + board reorder shipped (tahti-org#1128, web); left: clean existing "artist - album - NN - title" names on production, 1:1 check against hearthis.at |
| partial | [more-3d-visualizers.md](more-3d-visualizers.md) | Visualizers follow the artwork colour; left: 3-4 new 3D presets (user picks the list) |
| partial | [discover-events-tab.md](discover-events-tab.md) | Events tab with range / past / city / venue / search filters and calendar view, posting, banner crop, event page backdrop built; left: live post check, event gallery API deploy (tahti-org#1122 merged) |
| partial | [mobile-bottom-nav-readability.md](mobile-bottom-nav-readability.md) | Taller bar that grows by the gesture-bar inset, bigger labels/icons; left: check on a real Android phone |
| open    | [pattern-detection-grants-ui.md](pattern-detection-grants-ui.md) | Board grant preview anomaly chips + PATTERN_FRAUD_ALERT activity; left: org notify + formal appeal API |
| open    | [next-50.md](next-50.md) | Map of the 50 slice files in the Next 50 slices section |
| open    | [next-50-batch-2026-12.md](next-50-batch-2026-12.md) | New Next 50 engineering batch (2026-12): decisions, appeal, CI/e2e, media, ops scripts, retention |
| partial | [next-30-batch-2026-12.md](next-30-batch-2026-12.md) | Next 30 after 0.0.511: SPA e2e/Studio i18n/CSRF + org OpenAPI/TestContext/private-HLS spike (30b); fold when 30b merges |
| partial | [next-30b-batch-2026-12.md](next-30b-batch-2026-12.md) | Next 30b: chart exclusions, OpenAPI gap audit, TestContext, private HLS spike; left: more OpenAPI routes, retention, live checks |
| partial | [next-30c-batch-2026-12.md](next-30c-batch-2026-12.md) | Next 30c (cross-repo): city events published daily from Helsinki and Espoo calendars, appeals UI, notification kinds, fallback rotation, hearthis Sets |
| partial | [desktop-snappy-playlists.md](desktop-snappy-playlists.md) | Engine DJ + playlist files + virtualized facets (0.0.514); left: release scroll check, Rekordbox master.db |
| partial | [next-40-batch-2026-12.md](next-40-batch-2026-12.md) | Next 40 engineering batch (2026-12): 16 of 40 slices shipped (docs, scripts, ops wraps, org defaults); left: SPA e2e ports, Studio i18n split, OpenAPI/TestContext, retention worker |
| partial | [help-pages-finnish-redesign.md](help-pages-finnish-redesign.md) | Help + For artists redesign with Finnish; left: native review |
| partial | [events-import-daily.md](events-import-daily.md) | Helsinki, Espoo and Vantaa sources, ranking, multi-night fold and a three-failure alert built (tahti-org `feat/s30-slices`); left: one production run, curated-label decision |
| partial | [waveform-bold-reflection-cover-color.md](waveform-bold-reflection-cover-color.md) | Waveforms: bold, reflection and cover colours done on all playback surfaces (0.0.505); left: one real-device check ([next-40 slice 6](waveform-real-playback-check.md)) |
| partial | [hearthis-to-tahti-release-cli.md](hearthis-to-tahti-release-cli.md) | `tahti hearthis release` shipped (slices 1-8); confirm product defaults + one live run |
| partial | [hearthis-collections-cli.md](hearthis-collections-cli.md) | `tahti hearthis collection`, `collections create` and the shared upload ledger shipped; left: one live run |
| partial | [listings-news-polish.md](listings-news-polish.md) | UI implemented; live opening-post update awaits admin authentication |
| open    | [ui-requests-2026-11-03.md](ui-requests-2026-11-03.md) | Open queue from the 2026-11-03 session: board track-edit product call, embed track API fix (tahti-org), server-side peaks. Track page like and recently played search shipped. |
| partial | [listen-artist-channel-cleanup.md](listen-artist-channel-cleanup.md) | Shipped 0.0.296; stage embed stays one widget (0.0.376); left: embed downloads (product call) |
| partial | [artist-groups.md](artist-groups.md) | Groups Phases 0–4, org side on main, mock e2e journey (2026-12-02); left: live check |
| partial | [studio-fans-chat.md](studio-fans-chat.md) | Fans Chat on hub + Settings/Profile pointers; left: live verify after merge |
| partial | [admin-overview-stats-and-grafana.md](admin-overview-stats-and-grafana.md) | Stats on top, slow calls cached (tahti-org#1128), Grafana embed unblocked in tahti-web CSP (0.0.442); Grafana `root_url` set on vimage6 (2026-11-23); left: live check of the embed after the 0.0.442 deploy |
| partial | [google-facebook-login.md](google-facebook-login.md) | Google/Facebook sign-in built (web + tahti-org#1124, #1125); left: provider apps, server secrets, deploy, live check |
| partial | [navigation-performance.md](navigation-performance.md) | Snapshots/GET cache/shell cuts done; remount assert in `useSnapshotFetch.test`; left: real-browser check vs live API |
| partial | [server-image-renditions.md](server-image-renditions.md) | WebP copies, backfill, sized copies in web, presigned 640 copies everywhere incl. groups and audience (2026-12-02); left: push/merge org branch, watch backfill drain |
| partial | [backdrop-video-renditions.md](backdrop-video-renditions.md) | Background video copies for channel, collection and sound videos, nightly cleanup of unused copies, 5 WebGL effects; left: device check, decision on deleting replaced originals |
| partial | [storybook-play-runner-disconnect.md](storybook-play-runner-disconnect.md) | DevTools census found no socket/worker leak; Chrome 158 and flags did not help (2026-12-02); chunked runs stay |
| open | [e2e-coverage-gap.md](e2e-coverage-gap.md) | Journeys for admin themes, Vendors, Map, artist Listen order and Radio slots (2026-12-02); left: collection player placement (product decision) |
| open    | [navigation-flow-audit.md](navigation-flow-audit.md) | Back-link convention + checks; left: cross-section trail on phones (design call) |
| partial | [auth-refresh-tokens.md](auth-refresh-tokens.md) | JWT access + refresh: org #880 + web + CLI `--device` shipped; desktop keychain plugin + cookie cutover remain |
| partial | [tahti-ops-cli.md](tahti-ops-cli.md) | Every tahti-org operator script wrapped with dry-run tests, scripts print tahti-ops hints (2026-12-02); left: tahti-ops vs tahti-admin decision |
| partial | [listening-party.md](listening-party.md) | Digital-only v1 merged (tahti-org#1029, tahti-player#1704); chat slow mode built (tahti-org `feat/s30-slices`); left: real-API check after deploy, then playout, formats/pre-orders/physical |
| partial | [listening-parties-discover.md](listening-parties-discover.md) | Discover → Parties tab, widget and row reminders shipped; left: non-artist hosting and Studio filter product calls |
| partial | [full-player-living-backdrop.md](full-player-living-backdrop.md) | Living static backdrop, cover glow, ping-pong names and 4 title transitions built (0.0.488); listeners can pick it in Settings → Appearance (0.0.491); left: pick the default transition (stays `fade` until the user picks) |

## Blocked on a decision, credentials or manual testing

| Status  | File | One-line |
| ------- | ---- | -------- |
| blocked | [dead-end-leftovers.md](dead-end-leftovers.md) | OAuth app credentials (ops), Bandcamp API approval, Google Drive Picker, governance Retry |
| blocked | [channel-page-redesign.md](channel-page-redesign.md) | Beta check + wider redesign product go-ahead |
| blocked | [ui-nav-audit.md](ui-nav-audit.md) | Channel visual redesign open (design/product) |
| partial | [wavesurfer-waveforms.md](wavesurfer-waveforms.md) | Only the desktop peaks-only embed is left (deferred, decision 6) |
| blocked | [ai-dj-radio-dj-port.md](ai-dj-radio-dj-port.md) | POC not committed; no prod ship without go-ahead |
| blocked | [track-visualizer-video-editor.md](track-visualizer-video-editor.md) | PulseForge licence / port decision |
| blocked | [admin-plugin-management-panel.md](admin-plugin-management-panel.md) | Multi-phase 13-category project not started |
| blocked | [release-player-workflow-broken.md](release-player-workflow-broken.md) | User store secrets + first real release run |

## Desktop app

| Status  | File | One-line |
| ------- | ---- | -------- |
| partial | [android-apk-release.md](android-apk-release.md) | Signed APK command and Android APK workflow shipped; left: repo secrets + first real run, then `ANDROID_RELEASES_ENABLED` |
| partial | [dj-catalog-hardening.md](dj-catalog-hardening.md) | Hot cues, memory cues and loops, energy, beatgrid, DJ imports; loop seek uses audio clock (0.0.514); left: real-export and real-music checks |
| blocked | [desktop-pro-library.md](desktop-pro-library.md) | Real-music validation + Phases 6–7 untouched |
| blocked | [desktop-smart-playlists.md](desktop-smart-playlists.md) | Manual check on real 10k+ desktop library |
| blocked | [import-provider-set-to-native-library.md](import-provider-set-to-native-library.md) | Manual desktop run vs real hearthis.at / SoundCloud |
| partial | [desktop-ui-slowness.md](desktop-ui-slowness.md) | Ambient backdrop cheap path + softer PlayerBar blur (2026-11-19); waiting on the user's scroll check |

## Fold rule (copy into CLAUDE / chat)

```
Done task → append summary to docs/todo/HISTORY.md → delete docs/todo/<file>.md
         → remove row from INDEX.md → strip finished items from WORKPLAN.md
Never leave **Status:** done files in docs/todo/.
```
