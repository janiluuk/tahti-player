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
| open    | [final-season-hardening.md](final-season-hardening.md) | Batch A/B + CSP + SR code-audit; CSRF/CORS/host-only cookie built behind flags (tahti-org, off by default); left: CSRF rollout off → report → enforce, host-only cookie decision, real screen-reader run |
| partial | [personal-mail.md](personal-mail.md) | username@tahti.live mail for artists and board members, read and replied to in Studio → Mail |
| blocked | [broadcast-ingest-reachable.md](broadcast-ingest-reachable.md) | OBS (RTMP 1935) and Traktor (plain Icecast) can't reach prod: router port forwards needed; nobody has gone live yet |
| blocked | [import-and-distribution-keys.md](import-and-distribution-keys.md) | SoundCloud/Mixcloud/Bandcamp/Drive/Spotify imports and Revelator delivery have no keys on prod; only hearthis.at and mastering work |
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

## Next 40 slices

Split out of [next-40.md](next-40.md) (2026-11-30). One file per slice; the parent file stays until that area is folded.

| Status  | File | One-line |
| ------- | ---- | -------- |
| blocked | [waveform-real-playback-check.md](waveform-real-playback-check.md) | Check played colour, bar width and contrast on a real playing track (needs a device) |
| open    | [visualizer-new-presets-pick.md](visualizer-new-presets-pick.md) | Choose 3-4 presets that look clearly different |
| blocked | [visualizer-first-new-preset.md](visualizer-first-new-preset.md) | One preset end to end: `index.ts` + `meta.ts` entry, reduced motion, test, story |
| blocked | [visualizer-phone-frame-time.md](visualizer-phone-frame-time.md) | Measure before shipping any new preset |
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
| open    | [admin-multi-mailbox.md](admin-multi-mailbox.md) | Allow multiple email accounts to be read from the admin page, scan public addresses to verify they work and appear, and add a mailbox filter bar |
| open    | [event-view-orange-border-flicker.md](event-view-orange-border-flicker.md) | Investigate and remove the orange border around the event full view that flickers when switching between events |
| open    | [track-view-collapse-playlist-actions.md](track-view-collapse-playlist-actions.md) | Hide the add-to-group-or-playlist action in the track view behind an icon button to unclutter the view |
| blocked | [studio-unified-header.md](studio-unified-header.md) | Studio still shows tabs above its page titles; Listen, Discover and Library use title-then-tabs; needs a design call (see leaf) |
| open    | [home-hetzner-failover.md](home-hetzner-failover.md) | SPA keeps cdn.tahti.live URLs across home↔Hetzner DNS flip; blocked on org HEL1 + MinIO Phase 0–4 |
| open    | [next-50.md](next-50.md) | Map of the 50 slice files in the Next 50 slices section |
| open    | [next-30d-batch-2026-12.md](next-30d-batch-2026-12.md) | Next 30d: private HLS prototype, image re-crop leftovers, MinIO asserts, live checks |
| open    | [ui-requests-2026-11-03.md](ui-requests-2026-11-03.md) | Open queue from the 2026-11-03 session: board track-edit product call, embed track API fix (tahti-org), server-side peaks. Track page like and recently played search shipped. |
| open | [e2e-coverage-gap.md](e2e-coverage-gap.md) | Journeys for admin themes, Vendors, Map, artist Listen order and Radio slots (2026-12-02); left: collection player placement (product decision) |
| open    | [navigation-flow-audit.md](navigation-flow-audit.md) | Back-link convention + checks; left: cross-section trail on phones (design call) |
| open    | [ux-mobile-web-audit-2026-12.md](ux-mobile-web-audit-2026-12.md) | Desktop & mobile (60-route) UX audit: mobile touch targets (<32px), ChannelView missing `<h1>`, Discover artist/venue broken images, 2 raw HTML controls, PWA manifest, mobile e2e guard |

## Blocked on a decision, credentials or manual testing

| Status  | File | One-line |
| ------- | ---- | -------- |
| blocked | [dead-end-leftovers.md](dead-end-leftovers.md) | OAuth app credentials (ops), Bandcamp API approval, Google Drive Picker, governance Retry |
| blocked | [channel-page-redesign.md](channel-page-redesign.md) | 3 mockup directions published 2026-12-05, waiting on the user's pick; 5 live bugs listed |
| blocked | [ui-nav-audit.md](ui-nav-audit.md) | Channel visual redesign open (design/product) |
| blocked | [track-visualizer-video-editor.md](track-visualizer-video-editor.md) | PulseForge licence / port decision |
| blocked | [admin-plugin-management-panel.md](admin-plugin-management-panel.md) | Multi-phase 13-category project not started |
| blocked | [release-player-workflow-broken.md](release-player-workflow-broken.md) | User store secrets + first real release run |

## Desktop app

| Status  | File | One-line |
| ------- | ---- | -------- |
| blocked | [desktop-pro-library.md](desktop-pro-library.md) | Real-music validation + Phases 6–7 untouched |
| blocked | [desktop-smart-playlists.md](desktop-smart-playlists.md) | Manual check on real 10k+ desktop library |
| blocked | [import-provider-set-to-native-library.md](import-provider-set-to-native-library.md) | Manual desktop run vs real hearthis.at / SoundCloud |
| open    | [desktop-web-gap-map.md](desktop-web-gap-map.md) | Full desktop vs web gap map: web DJ/playlist/PWA parity, desktop deep-links/tray/shortcuts/signing/offline fallback, and unwired Rust backend modules (`history`, `ytdlp`, `stream_server`) |

## Collected leftovers (Next 100t)

Every `partial` todo was closed on 2026-12-14; what each still needed lives here.

| Status  | File | One-line |
| ------- | ---- | -------- |
| open    | [live-checks.md](live-checks.md) | Checks on beta/production and real devices for shipped work (Devices IP, radio shows, Selects, parties, Re-crop, Android nav bar, desktop release build, CI watching) |
| open    | [ops-leftovers.md](ops-leftovers.md) | DKIM, mail cert renewal check, support inbox, log retention, backups and MinIO flags, OAuth/hCaptcha/Discord/Facebook secrets, AI DJ deploy, yaniho imports |
| blocked | [decisions-needed.md](decisions-needed.md) | Association registration and bylaws, accountant and lawyer reviews (incl. the new legal text), copyright provider and licences, Spotify ownership proof, product calls |
| open    | [engineering-leftovers.md](engineering-leftovers.md) | Shell code split, overlay stack, party Liquidsoap playout, AI DJ queue, Yle radio guide, more event sources, artist groups entry (product call) |
| open    | [engineering-leftovers.md](engineering-leftovers.md) | Shell code split, overlay stack, AI DJ event classification, ICS feeds to configure, admin Discord view, desktop waveform embed |
| open    | [engineering-leftovers.md](engineering-leftovers.md) | Shell code split, overlay stack, AI DJ event classification, ICS feeds to configure, artist groups sidebar entry, desktop waveform embed |

## Fold rule (copy into CLAUDE / chat)

```
Done task → append summary to docs/todo/HISTORY.md → delete docs/todo/<file>.md
         → remove row from INDEX.md → strip finished items from WORKPLAN.md
Never leave **Status:** done files in docs/todo/.
```

## Waiting on the board or an external reviewer

| Status  | File | One-line |
| ------- | ---- | -------- |

## Event pages

| Status  | File | One-line |
| ------- | ---- | -------- |
