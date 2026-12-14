# docs/todo — open work index

Agents: read this file instead of listing or skimming all of `docs/todo/`.  
When a task is finished → fold into [`HISTORY.md`](HISTORY.md), delete the todo file, update this index, and remove finished checkboxes from `WORKPLAN.md` / other active trackers.

Status values: `open` | `blocked` | `partial`.

Shipped work belongs in HISTORY. Rows are grouped by what they wait on.

## Launch follow-up (SPA serves every host since 2026-10-21)

| Status  | File | One-line |
| ------- | ---- | -------- |
| open    | [backup-audit-all-hosts.md](backup-audit-all-hosts.md) | Backups across all monitored hosts: vimage6 (monitoring + off-host target) down, tahti media never backed up, pi4/pi5/web have none; restic 3-2-1 plan |
| open    | [cdn-tahti-local-migration.md](cdn-tahti-local-migration.md) | Production media lost (tahti bucket never backed up); recover, move MinIO + cache to tahti.local, replica on vimage, offsite DR |
| partial | [beta-launch-findings.md](beta-launch-findings.md) | Channel blocks packing regression covered; left: beta content cleanup + live beta checks |
| partial | [signup-to-first-upload-audit.md](signup-to-first-upload-audit.md) | Resend/verify/first-run/upload path shipped; DECISIONS 2026-12-06 defer membership pitch + guided onboarding; API register no-channel shipped (#1214); left: prod hCaptcha check |
| partial | [invite-readiness.md](invite-readiness.md) | 2026-12-05 prod check: API healthy, captcha off on both sides, DKIM CNAMEs point at the apex so invite mail can be quarantined; mock e2e covers verify-then-publish |
| open    | [final-season-hardening.md](final-season-hardening.md) | Batch A/B + CSP + SR code-audit; CSRF/CORS/host-only cookie built behind flags (tahti-org, off by default); left: CSRF rollout off → report → enforce, host-only cookie decision, real screen-reader run |
| partial | [first-100-users-infra.md](first-100-users-infra.md) | Verified on vimage 2026-11-02: rate limits fail closed, disk fine; backup restore test + vimage6 push fixed in tahti-org#1042; left: leaked restore containers, MinIO mirror + DR alias |
| partial | [yaniho-sets-covers.md](yaniho-sets-covers.md) | 183 DJ_SET on yaniho; Studio DJ set series create hint; org public-cover flag + dry migrate (#1214); left: live apply + ops artwork re-fetch |
| partial | [hearthis-import-embeds-originals.md](hearthis-import-embeds-originals.md) | Encoder unstuck via temp transcode on vimage (vimage7 down); yaniho import-sets resumed in logs-run2; left: vimage7 back, CLI silent-exit, finish Sets/embeds |
| partial | [session-ip-country-api.md](session-ip-country-api.md) | Devices IP/country UI + privacy copy (0.0.573) + API live (`tahti-org#1228`); left: re-check Devices after the Next 100k proxy-trust fix deploys (prod sessions all showed the pi4 proxy IP) |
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
| blocked | [board-track-edit-product-call.md](board-track-edit-product-call.md) | Decide how board members edit a track |
| blocked | [embed-downloads-product-call.md](embed-downloads-product-call.md) | Decide whether an embed offers downloads |
| open    | [fans-chat-live-verify.md](fans-chat-live-verify.md) | Verify Fans Chat on the hub after merge |
| partial | [listener-world-map-compact.md](listener-world-map-compact.md) | Compact choropleth listener map; left: live Studio visual check |
| partial | [admin-support-mail-inbox.md](admin-support-mail-inbox.md) | Mail tab + IMAP API + aliases in tree (code done); left: vimage6 aliases, SUPPORT_IMAP_* deploy, live reply check |

## Next 40 slices

Split out of [next-40.md](next-40.md) (2026-11-30). One file per slice; the parent file stays until that area is folded.

| Status  | File | One-line |
| ------- | ---- | -------- |
| blocked | [waveform-real-playback-check.md](waveform-real-playback-check.md) | Check played colour, bar width and contrast on a real playing track (needs a device) |
| partial | [image-original-recrop.md](image-original-recrop.md) | Originals + Re-crop on every Studio image field incl. posts (#2246); nightly cleanup; left: staging CORS / browser Re-crop assert |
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
| blocked | [listening-party-real-api-verify.md](listening-party-real-api-verify.md) | Party page in every state and a real late join |
| blocked | [screen-reader-pass.md](screen-reader-pass.md) | Code audit is done; a real run is not |

## Engineering backlog (no external blocker)

| Status  | File | One-line |
| ------- | ---- | -------- |
| partial | [artist-identity-protection.md](artist-identity-protection.md) | Gaps vs the streaming-broken video: Spotify link ownership proof, DSP delivery consent for featured artists, artistName impersonation, account-change emails, report turnaround (tahti-org) |
| blocked | [studio-unified-header.md](studio-unified-header.md) | Studio still shows tabs above its page titles; Listen, Discover and Library use title-then-tabs; needs a design call (see leaf) |
| open    | [home-hetzner-failover.md](home-hetzner-failover.md) | SPA keeps cdn.tahti.live URLs across home↔Hetzner DNS flip; blocked on org HEL1 + MinIO Phase 0–4 |
| partial | [selects-rotation-variety.md](selects-rotation-variety.md) | #1160/#1166 live on prod (2026-12-07); left: admin "Fill rotation → Replace" |
| partial | [perf-ux-audit-2026-12.md](perf-ux-audit-2026-12.md) | Small default covers and radio logos, lazy track-table images, Library tabs lazy, lighter idle prefetch, one /auth/me, longer static cache (0.0.520); dropped broken radio programmingUrl (0.0.527); flagged: API and CDN cache headers, presigned covers, 99 KB profile JSON, unwired top-list ranks and admin languages, en catalog split, motion measure, hls prefetch, home DOM size |
| partial | [ui-performance-audit.md](ui-performance-audit.md) | Screen-sized backdrops, still mode without GPU, no per-tick table re-render (0.0.475, 10-13 → 60 fps in software mode); shared matchMedia cache (0.0.485), event banner still path + live frame monitor (0.0.487); event page 60 fps without GPU; left: Firefox on a real software-WebGL machine |
| partial | [ci-performance-audit.md](ci-performance-audit.md) | Journeys sharded (`timings.json` refreshed 2026-12-13, 477 tests); bundle budget 510 KB gzip; Storybook 4 groups/chunk 45 + GuidelinesBanner isolation; left: watch shard wall, isolate:false, turbo token |
| partial | [yaniho-hearthis-albums.md](yaniho-hearthis-albums.md) | Album track numbers, dense order, owner + board reorder shipped (tahti-org#1128, web); left: clean existing "artist - album - NN - title" names on production, 1:1 check against hearthis.at |
| partial | [more-3d-visualizers.md](more-3d-visualizers.md) | Visualizers follow the artwork colour; left: 3-4 new 3D presets (user picks the list) |
| partial | [event-page-description-price.md](event-page-description-price.md) | Readable paragraphs + price/Free on the event page (0.0.601) + structured Linked Events/Biletti `priceText`/`isFree` (tahti-org#1246, 0.0.607); left: price on cards (call) |
| partial | [discover-events-tab.md](discover-events-tab.md) | Events tab with range / past / city / venue / search filters and calendar view, posting, banner crop, event page backdrop built; left: live post check, event gallery API deploy (tahti-org#1122 merged) |
| partial | [mobile-bottom-nav-readability.md](mobile-bottom-nav-readability.md) | Taller bar that grows by the gesture-bar inset, bigger labels/icons; left: check on a real Android phone |
| open    | [next-50.md](next-50.md) | Map of the 50 slice files in the Next 50 slices section |
| open    | [next-30d-batch-2026-12.md](next-30d-batch-2026-12.md) | Next 30d: private HLS prototype, image re-crop leftovers, MinIO asserts, live checks |
| partial | [next-50r-batch-2026-12.md](next-50r-batch-2026-12.md) | Next 50r (2026-12-07): sign-in place check, org route tests, CSV safety, comments + questions inbox; ops leftovers listed |
| partial | [next-100k-batch-2026-12.md](next-100k-batch-2026-12.md) | Next 100k (2026-12-14): proxy-trust fix (per-visitor IP), radio show tag/BPM filters + Radio Helsinki coming up, Finnish notifications and pages; left: post-deploy Devices + station checks |
| partial | [next-100l-batch-2026-12.md](next-100l-batch-2026-12.md) | Next 100l (2026-12-14): OpenAPI ok/204 bodies on 40 routes, Finnish account emails and notices, sign-up language; left: success schemas (see 100m), reload jump check |
| partial | [next-100n-batch-2026-12.md](next-100n-batch-2026-12.md) | Next 100n (2026-12-14): board told about deletion requests, OpenAPI responses on 43 + 50 more routes (100o/100p, 62 left), submission note in Radio submissions; left: DTO-backed success schemas |
| partial | [next-100m-batch-2026-12.md](next-100m-batch-2026-12.md) | Next 100m (2026-12-14): Finnish meeting notices with Helsinki time, social sign-up language, OpenAPI media types (155 gaps left) |
| partial | [desktop-snappy-playlists.md](desktop-snappy-playlists.md) | Playlist imports incl. Rekordbox master.db + virtualized facets shipped; left: release scroll check on hardware |
| partial | [help-pages-finnish-redesign.md](help-pages-finnish-redesign.md) | Help + For artists redesign with Finnish; left: native review |
| partial | [events-import-daily.md](events-import-daily.md) | 15+ filter + Konekellari/Klubitus (tahti-org#1238), venue positions (#1239, prod filled 191/195); importer shipped; prod extract 12→521 published (2026-12-04); clutter filter (baby / kids / care-home / community) shipped 2026-12-08; left: nightly leftover fill + spot-check of clutter removal |
| partial | [discord-events-import.md](discord-events-import.md) | Discord guild scheduled events & channel importer (`tahti-org#1249`) + web source label/link shipped; left: bot token + guild/channel IDs in `stack.env` and live import check |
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
| partial | [backdrop-video-renditions.md](backdrop-video-renditions.md) | Background video copies for channel, collection and sound videos, nightly cleanup of unused copies, 5 WebGL effects; left: device check, decision on deleting replaced originals |
| partial | [storybook-play-runner-disconnect.md](storybook-play-runner-disconnect.md) | Chunked plays stay; CI now 4 groups / chunk 45 (2026-12-07); census found no socket leak |
| open | [e2e-coverage-gap.md](e2e-coverage-gap.md) | Journeys for admin themes, Vendors, Map, artist Listen order and Radio slots (2026-12-02); left: collection player placement (product decision) |
| open    | [navigation-flow-audit.md](navigation-flow-audit.md) | Back-link convention + checks; left: cross-section trail on phones (design call) |
| partial | [auth-refresh-tokens.md](auth-refresh-tokens.md) | JWT access + refresh: org #880 + web + CLI `--device` shipped; all Tahti API callers unified on `fetchApi` honoring prefer-tokens + drop-cookie-session flags (off); left: beta→prod rollout |
| partial | [listening-party.md](listening-party.md) | Digital-only v1 merged (tahti-org#1029, tahti-player#1704); chat slow mode built (tahti-org `feat/s30-slices`); left: real-API check after deploy, then playout, formats/pre-orders/physical |
| partial | [listening-parties-discover.md](listening-parties-discover.md) | Discover → Parties tab, widget and row reminders shipped; left: non-artist hosting and Studio filter product calls |

## Blocked on a decision, credentials or manual testing

| Status  | File | One-line |
| ------- | ---- | -------- |
| partial | [copyright-upload-screening.md](copyright-upload-screening.md) | New tracks held until the copyright check passes (AcoustID strict + optional ACRCloud samples, tag clues), board Rights review, release/version gates (rights-scan); left: claim form, ISRC owner lookup, staydown index, notices/strikes, backfill, DJ-set tracklists; needs provider/legal decisions |
| blocked | [dead-end-leftovers.md](dead-end-leftovers.md) | OAuth app credentials (ops), Bandcamp API approval, Google Drive Picker, governance Retry |
| blocked | [channel-page-redesign.md](channel-page-redesign.md) | 3 mockup directions published 2026-12-05, waiting on the user's pick; 5 live bugs listed |
| blocked | [ui-nav-audit.md](ui-nav-audit.md) | Channel visual redesign open (design/product) |
| partial | [wavesurfer-waveforms.md](wavesurfer-waveforms.md) | Only the desktop peaks-only embed is left (deferred, decision 6) |
| partial | [ai-dj-radio-dj-port.md](ai-dj-radio-dj-port.md) | v1 built in next-50t (tahti-org#1235); left: deploy, LocalAI reachability from vimage, first listen, Finnish call |
| blocked | [track-visualizer-video-editor.md](track-visualizer-video-editor.md) | PulseForge licence / port decision |
| blocked | [admin-plugin-management-panel.md](admin-plugin-management-panel.md) | Multi-phase 13-category project not started |
| blocked | [release-player-workflow-broken.md](release-player-workflow-broken.md) | User store secrets + first real release run |

## Desktop app

| Status  | File | One-line |
| ------- | ---- | -------- |
| partial | [dj-catalog-hardening.md](dj-catalog-hardening.md) | Hot cues, memory cues and loops, energy, beatgrid, DJ imports; loop seek uses audio clock (0.0.514); left: real-export and real-music checks |
| blocked | [desktop-pro-library.md](desktop-pro-library.md) | Real-music validation + Phases 6–7 untouched |
| blocked | [desktop-smart-playlists.md](desktop-smart-playlists.md) | Manual check on real 10k+ desktop library |
| blocked | [import-provider-set-to-native-library.md](import-provider-set-to-native-library.md) | Manual desktop run vs real hearthis.at / SoundCloud |
| partial | [desktop-ui-slowness.md](desktop-ui-slowness.md) | Ambient backdrop cheap path + softer PlayerBar blur (2026-11-19); waiting on the user's scroll check |
| partial | [frontend-perf-audit-2.md](frontend-perf-audit-2.md) | Initial `/` JS 483.9 KB gzip (budget 500 KB): discover + governance + settings + library locale splits, lazy track menu, light `RadioTrackTable`; left: remaining `web` catalogue split, overlay stack convergence |
| partial | [tahti-radio-themed-shows.md](tahti-radio-themed-shows.md) | Station page (0.0.607), named shows + station history (0.0.611, tahti-org#1247), and show name in player bar/mini player/Listen row (0.0.613) shipped; tag/BPM filters + Radio Helsinki coming up (Next 100k); left: deploy + beta check, more stations' guides |
| partial | [track-release-audit.md](track-release-audit.md) | Audit for release shipped (0.0.604–0.0.605): analysis incl. loudness range + mono, fixes, A/B, apply = new live version, entry from the tracks list; left: real-track check on beta |

## Fold rule (copy into CLAUDE / chat)

```
Done task → append summary to docs/todo/HISTORY.md → delete docs/todo/<file>.md
         → remove row from INDEX.md → strip finished items from WORKPLAN.md
Never leave **Status:** done files in docs/todo/.
```

## Waiting on the board or an external reviewer

| Status  | File | One-line |
| ------- | ---- | -------- |
| open | [nonprofit-compliance.md](nonprofit-compliance.md) | Finnish nonprofit/GDPR/consumer gaps: register and publish the association identity and bylaws, withdrawal right on fan subscriptions, hCaptcha and transfer disclosure, cookie and legal-basis audit, Finnish legal text; lawyer and accountant review needed |

## Event pages

| Status  | File | One-line |
| ------- | ---- | -------- |
| open | [event-page-source-note.md](event-page-source-note.md) | Drop the imported-source note under the event title; "Järjestäjän sivu" links to the organiser's main page, not the listing |
