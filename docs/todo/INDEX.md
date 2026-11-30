# docs/todo — open work index

Agents: read this file instead of listing or skimming all of `docs/todo/`.  
When a task is finished → fold into [`HISTORY.md`](HISTORY.md), delete the todo file, update this index, and remove finished checkboxes from `WORKPLAN.md` / other active trackers.

Status values: `open` | `blocked` | `partial`.

Shipped work belongs in HISTORY. Rows are grouped by what they wait on.

## Launch follow-up (SPA serves every host since 2026-10-21)

| Status  | File | One-line |
| ------- | ---- | -------- |
| partial | [beta-launch-findings.md](beta-launch-findings.md) | Channel blocks packing regression covered; left: beta content cleanup + live beta checks |
| open    | [final-season-hardening.md](final-season-hardening.md) | Batch A/B + CSP embed/sandbox + SR code-audit (next-30 pressed/Connecting/Jam/i18n); API-edge CSP enforced in tahti-org#1159; left: CSRF/CORS (tahti-org), real screen-reader run |
| partial | [first-100-users-infra.md](first-100-users-infra.md) | Verified on vimage 2026-11-02: rate limits fail closed, disk fine; backup restore test + vimage6 push fixed in tahti-org#1042; left: leaked restore containers, MinIO mirror + DR alias |
| partial | [radio-nova-nrj-playback.md](radio-nova-nrj-playback.md) | Production presets use the direct CORS-enabled Bauer URLs (checked 2026-11-29); left: disable NRJ preset, real-browser play check of Nova |
| partial | [yaniho-sets-covers.md](yaniho-sets-covers.md) | Link-page cover presign, public itemCount, hearthis artwork on import (tahti-org#1159), Studio DJ sets filter; left: owner set style/loose sets, public-read covers decision, ops artwork re-fetch |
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
| open    | [artist-groups-org-e2e.md](artist-groups-org-e2e.md) | Ship the org side of artist groups and cover it with e2e |
| open    | [fans-chat-live-verify.md](fans-chat-live-verify.md) | Verify Fans Chat on the hub after merge |

## Next 40 slices

Split out of [next-40.md](next-40.md) (2026-11-30). One file per slice; the parent file stays until that area is folded.

| Status  | File | One-line |
| ------- | ---- | -------- |
| open    | [waveform-seekbar-bold-reflection.md](waveform-seekbar-bold-reflection.md) | DOM-bar seekbar gets the same bold floor and faded reflection as ui `Waveform` |
| open    | [waveform-seekbar-cover-colors.md](waveform-seekbar-cover-colors.md) | Discover waveform player takes played/unplayed colours from the cover |
| open    | [waveform-cover-tint-remaining-callers.md](waveform-cover-tint-remaining-callers.md) | Studio sound header, track edit dialog and analysis section pass the cover |
| open    | [waveform-cover-edge-stories.md](waveform-cover-edge-stories.md) | Near-white, near-black, no-cover and dark Gruvbox stories; refresh snapshots |
| open    | [waveform-preview-progress-no-media.md](waveform-preview-progress-no-media.md) | `progress` paints nothing in the no-media preview (found in the 0.0.504 screenshot check) |
| blocked | [waveform-real-playback-check.md](waveform-real-playback-check.md) | Check played colour, bar width and contrast on a real playing track (needs a device) |
| open    | [events-import-more-sources.md](events-import-more-sources.md) | Beyond the single Helsinki music keyword |
| open    | [events-import-ranking-dedupe.md](events-import-ranking-dedupe.md) | Prefer events with an image and ticket URL; collapse multi-night runs |
| open    | [events-import-failure-alert.md](events-import-failure-alert.md) | Same alert channel as the other worker jobs |
| open    | [events-import-prod-run.md](events-import-prod-run.md) | After deploy, run once and read the counts |
| open    | [events-import-curated-label.md](events-import-curated-label.md) | Should imported events be marked in the UI, and should good ones publish without review? |
| open    | [image-renditions-presigned-thumb.md](image-renditions-presigned-thumb.md) | Collection covers and other presigned images get a presigned 640 copy |
| open    | [image-reveal-backdrop-renditions.md](image-reveal-backdrop-renditions.md) | `ImageReveal` and CSS backgrounds that bypass `MediaArtwork` still load originals |
| open    | [image-original-recrop.md](image-original-recrop.md) | Store the capped original and crop rectangle; Re-crop opens the editor on it |
| blocked | [image-renditions-deploy-watch.md](image-renditions-deploy-watch.md) | Merge and deploy the tahti-org branch, then watch `light-daily` drain `remaining` to 0 |
| open    | [visualizer-artwork-ambience.md](visualizer-artwork-ambience.md) | Derive accent and highlight from the cover for every preset |
| open    | [visualizer-new-presets-pick.md](visualizer-new-presets-pick.md) | Choose 3-4 presets that look clearly different |
| blocked | [visualizer-first-new-preset.md](visualizer-first-new-preset.md) | One preset end to end: `index.ts` + `meta.ts` entry, reduced motion, test, story |
| blocked | [visualizer-phone-frame-time.md](visualizer-phone-frame-time.md) | Measure before shipping any new preset |
| open    | [itunes-xml-import-ui.md](itunes-xml-import-ui.md) | The native parser (#177) has no UI yet |
| open    | [itunes-xml-playlists-ratings.md](itunes-xml-playlists-ratings.md) | Layer user data over extracted tags, never overwrite them |
| open    | [library-queue-windowing.md](library-queue-windowing.md) | `content-visibility: auto` is the stopgap; dnd-kit reorder needs real windowing |
| blocked | [library-platform-validation.md](library-platform-validation.md) | Linux is the only tested platform |
| blocked | [library-smart-playlists-real-check.md](library-smart-playlists-real-check.md) | None of the six PRs was tried in the running app |
| open    | [soulseek-addon-configure.md](soulseek-addon-configure.md) | First slice of the native add-on: settings and connection test |
| blocked | [desktop-release-baseline.md](desktop-release-baseline.md) | Explicitly out of scope until someone runs it on hardware |
| blocked | [desktop-ui-slowness-measure.md](desktop-ui-slowness-measure.md) | Release vs debug, active theme, other laggy views |
| blocked | [pulseforge-licence-decision.md](pulseforge-licence-decision.md) | Waiting on the author's LICENSE and the owner's go-ahead |
| blocked | [track-video-pixi-spike.md](track-video-pixi-spike.md) | One layer stack from a Tahti track, full screen, play/pause |
| open    | [track-video-webcodecs-export-spike.md](track-video-webcodecs-export-spike.md) | Deterministic 30 s, 1080p export in the browser; measure time and memory |
| blocked | [release-player-tag-run.md](release-player-tag-run.md) | The root cause is fixed; a real tag push still needs the owner's go-ahead |
| open    | [snap-build-check.md](snap-build-check.md) | Confirm the PR snap build passes |
| blocked | [android-apk-keystore-run.md](android-apk-keystore-run.md) | Blocked on the release keystore (owner) |
| open    | [ci-isolate-false-watch.md](ci-isolate-false-watch.md) | Local shards went from ~85-93 s to ~15 s; watch for leaks in CI |
| open    | [ci-journeys-own-workflow.md](ci-journeys-own-workflow.md) | So beta and Storybook deploys do not wait for the e2e journeys |
| open    | [listening-party-stats-decision.md](listening-party-stats-decision.md) | `ListenHeartbeat` ignores `party:` player ids |
| open    | [listening-party-slow-mode.md](listening-party-slow-mode.md) | Optional party-only slow mode |
| blocked | [listening-party-real-api-verify.md](listening-party-real-api-verify.md) | Party page in every state and a real late join |
| blocked | [screen-reader-pass.md](screen-reader-pass.md) | Code audit is done; a real run is not |
| open    | [beta-content-cleanup.md](beta-content-cleanup.md) | Test releases show on the front page |

## Engineering backlog (no external blocker)

| Status  | File | One-line |
| ------- | ---- | -------- |
| partial | [seo-canonical-host.md](seo-canonical-host.md) | Apex host, OG image, per-route canonical for crawlers (0.0.474); OG image fixes + stack APP_URL in tahti-org#1159; left: check `stack.env` APP_URL on vimage |
| partial | [radio-admin-playlist-ux.md](radio-admin-playlist-ux.md) | Now-playing sound id done on both sides (tahti-org#1159); left: merge + deploy, then drop the recently-played lookup |
| partial | [selects-rotation-variety.md](selects-rotation-variety.md) | tahti-org branch `feat/selects-rotation-variety` ready locally; left: PR, deploy, run Fill rotation on prod |
| partial | [ui-performance-audit.md](ui-performance-audit.md) | Screen-sized backdrops, still mode without GPU, no per-tick table re-render (0.0.475, 10-13 → 60 fps in software mode); shared matchMedia cache (0.0.485), event banner still path + live frame monitor (0.0.487); event page 60 fps without GPU; left: Firefox on a real software-WebGL machine |
| partial | [ci-performance-audit.md](ci-performance-audit.md) | Journeys sharded (master CI ~9 min), migration baseline parallel in tahti-org; tahti-web vitest isolate:false (0.0.485); faster local runs (0.0.487), SettingsView leak fixed (0.0.489); merge→prod: deploy ships CI-built bundle, journeys 6 shards (~12.5 → ~7.5 min est.); production artifact drops the 166 MB diagnostics atlas; journeys run against a built e2e-mock bundle (shard 3 locally 201 → 129 s); initial JS for / 605 → 578 KB gzip (Listen add-ons, auth dialog, tour lazy) with a non-blocking 600 KB budget in `web-dist`; turbo caches save on master only; left: watch CI with no isolation, journeys workflow call, turbo token, split the en `web` namespace |
| partial | [yaniho-hearthis-albums.md](yaniho-hearthis-albums.md) | Album track numbers, dense order, owner + board reorder shipped (tahti-org#1128, web); left: clean existing "artist - album - NN - title" names on production, 1:1 check against hearthis.at |
| partial | [more-3d-visualizers.md](more-3d-visualizers.md) | Visualizers follow the artwork colour; left: 3-4 new 3D presets (user picks the list) |
| partial | [discover-events-tab.md](discover-events-tab.md) | Events tab with range / past / city / venue / search filters and calendar view, posting, banner crop, event page backdrop built; left: live post check, event gallery API deploy (tahti-org#1122 merged) |
| partial | [mobile-bottom-nav-readability.md](mobile-bottom-nav-readability.md) | Taller bar that grows by the gesture-bar inset, bigger labels/icons; left: check on a real Android phone |
| open    | [pattern-detection-grants-ui.md](pattern-detection-grants-ui.md) | Board grant preview anomaly chips + PATTERN_FRAUD_ALERT activity; left: pitch copy after org merge |
| open    | [next-50.md](next-50.md) | Map of the 50 slice files in the Next 50 slices section |
| partial | [help-pages-finnish-redesign.md](help-pages-finnish-redesign.md) | Help + For artists redesign with Finnish; left: native review |
| partial | [events-import-daily.md](events-import-daily.md) | tahti-org Helsinki events job refreshes daily (reschedule, cancel, retry; PR 1164); left: wider sources, ranking, failure alert, one production run |
| partial | [waveform-bold-reflection-cover-color.md](waveform-bold-reflection-cover-color.md) | Waveforms: `Waveform` is bold with reflection and cover colours; still to do: `WaveformSeekbar` / `DiscoverWaveformPlayer`, near-white/near-black cover stories, snapshot refresh |
| partial | [hearthis-to-tahti-release-cli.md](hearthis-to-tahti-release-cli.md) | `tahti hearthis release` shipped (slices 1-8); confirm product defaults + one live run |
| partial | [hearthis-collections-cli.md](hearthis-collections-cli.md) | `tahti hearthis collection`, `collections create` and the shared upload ledger shipped; left: one live run |
| partial | [listings-news-polish.md](listings-news-polish.md) | UI implemented; live opening-post update awaits admin authentication |
| open    | [ui-requests-2026-11-03.md](ui-requests-2026-11-03.md) | Open queue from the 2026-11-03 session: board track-edit product call, embed track API fix (tahti-org), NRJ, server-side peaks. Track page like and recently played search shipped. |
| partial | [listen-artist-channel-cleanup.md](listen-artist-channel-cleanup.md) | Shipped 0.0.296; stage embed stays one widget (0.0.376); left: embed downloads (product call) |
| partial | [artist-groups.md](artist-groups.md) | Groups Phases 0–4 + Discover Groups tab + five mock collectives; left: commit/deploy org, e2e |
| partial | [studio-fans-chat.md](studio-fans-chat.md) | Fans Chat on hub + Settings/Profile pointers; left: live verify after merge |
| partial | [admin-overview-stats-and-grafana.md](admin-overview-stats-and-grafana.md) | Stats on top, slow calls cached (tahti-org#1128), Grafana embed unblocked in tahti-web CSP (0.0.442); Grafana `root_url` set on vimage6 (2026-11-23); left: live check of the embed after the 0.0.442 deploy |
| partial | [google-facebook-login.md](google-facebook-login.md) | Google/Facebook sign-in built (web + tahti-org#1124, #1125); left: provider apps, server secrets, deploy, live check |
| partial | [navigation-performance.md](navigation-performance.md) | Snapshots/GET cache/shell cuts done; remount assert in `useSnapshotFetch.test`; left: real-browser check vs live API |
| partial | [server-image-renditions.md](server-image-renditions.md) | Upload check + WebP copies (256/640/1280) + nightly backfill in tahti-org `feat/image-renditions`, web loads sized copies; left: tahti-org PR/deploy, presigned covers, backdrops, keep originals for re-crop |
| partial | [backdrop-video-renditions.md](backdrop-video-renditions.md) | Background video copies (720/1080 H.264 + poster, tahti-org worker) and 5 WebGL video effects with optional audio reaction; left: PRs, deploy, device check |
| open    | [storybook-play-runner-disconnect.md](storybook-play-runner-disconnect.md) | Many-file Chromium drop; shared local/CI runner uses fresh Chromium per ~50 files + drop-only retry; no single-file culprit yet |
| open    | [e2e-coverage-gap.md](e2e-coverage-gap.md) | Every mock spec in the CI glob (2026-11-23); left: collection player placement, 2 product findings |
| open    | [navigation-flow-audit.md](navigation-flow-audit.md) | Back-link convention + checks; left: cross-section trail on phones (design call) |
| partial | [auth-refresh-tokens.md](auth-refresh-tokens.md) | JWT access + refresh: org #880 + web + CLI `--device` shipped; desktop keychain plugin + cookie cutover remain |
| partial | [tahti-ops-cli.md](tahti-ops-cli.md) | Fold scripts/; status/screenshots, migrate, init and core backup actions now wrapped; remaining inventory is in the todo |
| partial | [listening-party.md](listening-party.md) | Digital-only v1 merged (tahti-org#1029, tahti-player#1704); real-API check after deploy, then playout, formats/pre-orders/physical |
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
| partial | [dj-catalog-hardening.md](dj-catalog-hardening.md) | Camelot/Open Key, mixable tracks, tap tempo, Prepare playlist; cues and DJ-software import still need Rust |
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
