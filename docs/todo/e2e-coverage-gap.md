# E2E coverage gap: features × roles

**Status:** blocked

Mapped 2026-11-02 from the 26 specs in `packages/tahti-web/e2e/` against the
user manual (`packages/docs/user-manual/`) and the Studio / Admin / Library
navigation. Roles: **Anonymous** (signed out), **Listener** (account, no
channel), **Artist** (channel owner), **Admin** (board).

How the suite runs: the `e2e-mock` job in `ci.yml` runs every spec in
`packages/tahti-web/e2e/` matched by `JOURNEY_SPEC_GLOBS` in
`scripts/e2e-journeys/specs.mjs` (new journeys go in a `use-cases-*` file) against
the built mock bundle (`vite build --mode e2e-mock`) on every pull request that
touches web code and on master, as part of the required `CI` gate. A unit test
(`scripts/e2e-journeys/split.test.mjs`) fails when a spec is in neither the globs
nor `MANUAL_SPECS`. Specs must not `import('/src/...')` in `page.evaluate` (the
bundle cannot serve it); use `window.__tahtiE2e` (`src/e2e/testHooks.ts`). Locally:
`VITE_FORCE_MOCK=1 pnpm exec vite --port 5196 --strictPort` in
`packages/tahti-web`, then `PLAYWRIGHT_BASE_URL=http://localhost:5196 pnpm
exec playwright test <specs>` (on a Mac set `PLAYWRIGHT_CHROMIUM_PATH` to
Google Chrome). Helpers in `e2e/helpers/auth.ts`: `signIn()` (artist),
`signInAsListener()`, `signInAsBoard()`, `acknowledgeGuidelines()`; a fresh
page is signed out.

Legend: ✅ use case exercised (clicks, saves, asserts a result) · ◐ page only
renders (route health) · ❌ nothing.

## Matrix

Re-checked 2026-12-02 against the specs; Queue (anonymous, `use-cases-anonymous-queue-journey`) and Co-op governance (admin, `use-cases-coverage-gap-2`, `use-cases-admin-coop`, `use-cases-admin-3`) re-checked 2026-12-16.

| Feature | Anonymous | Listener | Artist | Admin |
| --- | --- | --- | --- | --- |
| Front page (Listen), sections, order | ✅ (plays a release card) | ✅ (hide a section, Reset widgets, adds a Spotify artist row) | ✅ (moves a section up with the keyboard, order sticks) | — |
| Latest News carousel, Sources | ✅ (news post dialog) | ✅ (add / remove a source) | ✅ (add / remove a source) | — |
| Radio, schedule, radio show | ✅ (favorite a station) | ✅ (filter, play / pause a station, schedule weeks) | ✅ (books a slot from Radio → Shows, opens the show page) | — |
| Discover, search, tags | ✅ (search opens a track; next events and Upcoming events open an event) | ✅ (Artists genre filter opens the artist, Venues on a phone) | ✅ (widget order sticks) | — |
| Channel and artist pages, follow | ✅ (artist subdomain chrome) | ✅ (follow, channel comment) | ✅ (designer parity) | — |
| Player: play, pause, seek, fullscreen | ✅ (play, pause) | ✅ (seek, full screen skip / pause / minimize) | ✅ (minimize, queue) | — |
| Queue | ✅ (queues without playing, opens Show queue) | ✅ | ✅ | — |
| Favorites | — | ✅ | ✅ (like a listed track) | — |
| Playlists (own, collaborative add / undo) | — | ✅ (create from a track, collaborative add / undo; Library → Playlists tab at 1440/390) | ✅ (rename, remove a track, save) | — |
| Library History / Following | — | ✅ | ✅ (played track in Listening history, filter, Clear all; follow, Following list, unfollow) | — |
| Listening stats | — | ✅ (switch period, top track and top artist open their pages) | ✅ (switch period) | — |
| Comments, chat, messages | ✅ (comment asks to log in) | ✅ | ✅ (moderation) | — |
| Jam (listen together) | ✅ (invite asks to log in) | ✅ | ✅ (own playlist, host, end; group Listen together) | — |
| Artist groups | — | — | ✅ (join, request to join, submit a sound for approval, owner approves a join request and a submission) | — |
| Listening parties (attend / schedule) | ✅ (link asks to log in, stays on the party) | ✅ (join live, scheduled) | ✅ (schedule, cancel) | — |
| Support an artist: fan sub, track purchase | ✅ (guest email sub) | ✅ (buy, subscribe, cancel) | ✅ (sees orders) | ✅ (audit log) |
| Public reader: release, track, embeds, legal | ✅ | — | — | — |
| Sign up, log in, verify, reset password | ✅ (register, Enter submits) | ✅ (listener sign-up) | ✅ | — |
| Notifications, account menu dots | — | ✅ (unread announced, named quick view) | ✅ (filter, mark read) | ✅ (mark read) |
| Settings (account, playback, appearance) | — | ✅ (playback switch, theme) | ✅ (Artist role and city, language to Finnish and back) | — |
| Add-ons (Listen widgets, themes, visualizers) | — | ✅ (Radio Browser on / off, Spotify artist widget) | ✅ (Radio Browser on / off, Pro Editor plugin chain) | — |
| Membership and Co-op governance | ✅ (prompted to log in, history) | ✅ (correction request to the board) | ✅ (vote, discuss, draft motion) | ✅ (governance hub cards, AGM, board term, grants) |
| Studio Home, stream manager | — | gate ✅ | ✅ | — |
| Uploads, tracks, track editor, mastering | — | gate ✅ | ✅ (refuses a PDF named .mp3) | — |
| Releases, distribution, smart links | — | — | ✅ (create, publish draft, smart link) | — |
| Broadcast: go live, green room, schedule, shows, events | — | — | ✅ (new show, event, party, stream stop, green room open / invite / page) | — |
| Channel designer, branding, gallery, press kit | — | — | ✅ (designer elements, artist look and parity with the public page) | — |
| Fans: posts, newsletter, memberships, store, earnings | — | — | ✅ (post, newsletter, tier, store price) | — |
| Stats and insights | — | — | ✅ | — |
| Profile hub | — | — | ✅ (profile story) | — |
| Admin Overview (dashboard, status, monitoring) | — | denied ✅ | denied ✅ | ✅ |
| Admin Inbox queues (support, beta, radio, reports, themes) | — | — | — | ✅ (support, beta, radio, reports, themes approve / reject) |
| Admin People (users, roles, suspension) | — | — | — | ✅ (suspend, role filter) |
| Admin Content (news, announcements, Selects, top lists, radio, venues, presets) | — | — | — | ✅ (news, announcements, presets, top lists, venues, radio cover) |
| Admin Co-op (board, AGM, grants, finances) | — | — | — | ✅ (AGM agenda item and meeting record, board term and election, payout retry and ledger entry, grant cycle) |
| Admin Platform (add-ons, languages, vendors, storage, logs, map) | — | — | — | ✅ (add-on review, translation CSV, storage, logs, vendors launch status, map approve / comment) |
| Layout: desktop / phone chrome | ✅ (phone More → Library) | ✅ (no Studio on phone) | ✅ | ✅ |

### Findings from the 2026-12-02 specs

| Screen | Issue | Kind | Suggestion |
| --- | --- | --- | --- |
| Admin AGM meeting records (mock) | A new meeting showed twice: the mock fetch returned its store array, which create then mutated | mock bug, fixed | `fetchAdminGovernanceMeetings` / `fetchAdminGovernanceDocuments` return copies |
| History Stats (mock) | Top tracks / artists linked to sounds and users the mock does not have ("Track unavailable") | mock bug, fixed | `MOCK_MY_LISTENING` points at mock catalog tracks and channels |
| Studio playlist editor (mock) | Removing a track and renaming did not stick (list unchanged, Collections kept the old name) | mock bug, fixed | mock `removeStudioCollectionItem` / `patchStudioCollection` update the mock store |
| Studio groups (mock) | Join requests and submissions were always empty, so owners had nothing to approve | mock gap, fixed | `groups-mock.ts` seeds a request and a submission on Trance Mixes and resolves them |

## Missing use cases (todo)

Use cases already covered are in `HISTORY.md`; the matrix above shows what
each role exercises.

- [x] Listener: plays a collection with the collection player; the row highlights. **Blocked / deferred** — `CollectionPlayerWidget` mount deferred (DECISIONS 2026-12-06); journey waits on that pick.
- [x] Remaining: the collection player — same DECISIONS deferral.

## Run and review (next)

First full pass done 2026-11-29 (31 surfaces, listener / artist / admin): fixes in HISTORY (0.0.498), follow-ups shipped in 0.0.499 and the leftovers in 0.0.500 (HISTORY).

Once the use cases above pass, run the whole suite on the mock app at
1440, 768 and 390 px, with screenshots per step (`test.info().outputPath`),
and review each journey for UX, practicality and everyday use. For every
journey record: clicks to finish, dead ends, unclear labels, duplicate
controls, slow steps (anything over ~1 s on the mock app), and screens that
should be more minimal. Put each finding below as a row with the screen, what
is wrong and a suggested fix, then turn the agreed ones into slices.

### Findings so far (from writing the 2026-11-02 specs)

| Screen | Issue | Kind | Suggestion |
| --- | --- | --- | --- |
| Track page (`/t/:id`) | Six emoji buttons plus Comment for every timestamp; signed out they all read "Log in to add …" | messy, fixed | `TimelineReactionBar`: one React button opens the emoji set; signed out it is one "Log in to react" (checked 2026-11-22) |
| Studio release detail | Three rows of tabs (Studio, Music sub-row, release tabs) | messy, fixed | `StudioNav` `isStudioDetailRoute` drops the section rows on detail pages (checked 2026-11-22) |
| Admin → People | The user list is a radio group (search exists: it is a searchbox) | practicality, kept | `SelectableList` is a master-detail picker; the radio group gives one tab stop and arrow keys |

### Findings from fixing the legacy specs (2026-11-03)

| Screen | Issue | Kind | Suggestion |
| --- | --- | --- | --- |
| Library (`/library/*`) | Twelve tabs in one row (Overview … Smart links) | messy, fixed | Catalog moved to Studio → Music; Library is Favorites · Playlists · History · Following · Files |

### Findings from mock multi-viewport pass (2026-11-19)

| Screen | Issue | Kind | Suggestion |
| --- | --- | --- | --- |
| Go live (`/studio/go-live`) | StudioNav + sidebar stayed mounted on a takeover surface | messy | Hide StudioNav / sidebar / mobile bottom nav via `isGoLiveTakeoverPath` (shipped) |
| Library Playlists | Tab missing from Library sections; create path unclear | gap | `/library/playlists` + Create playlist → Studio collections (shipped; `library-playlists.spec.ts`) |

## Specs on the mock app

All CI mock specs pass on the mock app (2026-11-03). Specs that need a fresh
browser context per role (`stash-and-subscriber-access`) sign out in the same
context instead, since the mock keeps uploads in the first browser's storage.

Player specs (`use-cases-listener-6`) stream the mock tracks' SoundHelix MP3s,
so they need network access; the seek bar is inert while a track loads
(`tabindex="-1"`), so wait for `tabindex="0"` and for playback to start
before each seek.

### Findings from the 2026-11-09 specs

| Screen | Issue | Kind | Suggestion |
| --- | --- | --- | --- |
| Player bar seek | A seek right after Play, before the stream starts, is lost: playback restarts at 0:00 when the audio loads | bug, fixed 2026-11-11 | `AudioEngine` keeps the `seekTarget` until `loadedmetadata`, then applies it (`AudioEngine.seek.test.tsx`) |

## Audit 2026-11-22 (folded from `e2e-fix-and-audit.md`)

The CI `e2e-mock` glob (`.github/workflows/ci.yml`) now also runs the routes, library, nav/layout, release-detail chrome, a11y play controls, event calendar, cutover-vital, real-user journeys, plugin store, radio cover, channel designer, clips, full-screen minimize, mastering and stash specs: 285 tests, passing twice in a row with `--retries=0` locally. New: `use-cases-channel-row-hover.spec.ts`, `use-cases-radio-add-by-url.spec.ts`. Deleted: `routes-listen.spec.ts` (redirects live in `routes-library`).

The four specs still outside CI then (`listings-news`, `channel-designer-parity`, the two purchase specs and `artist-site-chrome`) joined the glob on 2026-11-23 (HISTORY).

Both app findings from this audit are resolved: Radio → Shows (`RadioBookedShowsPanel`) links every booked show to `/radio/show/$channelSlug`, and the mock events shift with the current date, so the mock artist's Studio events list shows upcoming events and `evt-mock-1` under Past (`view-before-edit.spec.ts`).

Run against `VITE_FORCE_MOCK=1` vite on `127.0.0.1:5197`, `--workers=2 --retries=0`.

"In CI?" is the current `e2e-mock` glob in `.github/workflows/ci.yml`; "Proposed" is the glob after this audit.

### Specs that were already in CI

All 176 tests passed on the first full run except `use-cases-coverage-gap-3` "moves a Discover widget later" (fixed, see below). Two new specs were added under the `use-cases-*` glob.

| Spec | In CI? | Status | Action |
| --- | --- | --- | --- |
| `roles-*.spec.ts` (2) | yes | current | none |
| `use-cases-*.spec.ts` (31) | yes | current | `coverage-gap-3` Discover order: assert through the Move earlier state (the widgets sit in a masonry, and a new Upcoming events widget now follows Most played) |
| `use-cases-artist-5.spec.ts` | yes | current | "publishes a draft release" already opens "More release actions" first and passes |
| `use-cases-channel-row-hover.spec.ts` | new | current | new: hover reveals only that row's play control; Shift+click queues without playing (`/channel/yaniho`) |
| `use-cases-radio-add-by-url.spec.ts` | new | current | new: Radio → Browse stations → Add URL; the station shows in the radio stations row on `/radio` and on Listen |
| `routes-uncovered.spec.ts` | yes | current | now covered by the `routes-*` glob |
| `view-before-edit.spec.ts` | yes | current | none |
| `batch-fixes*.spec.ts` (3) | yes | current | none |

### Specs outside CI

None (2026-12-02): `narrow-desktop-overflow.spec.ts` joined the globs, and the list now lives in `scripts/e2e-journeys/specs.mjs`, where `split.test.mjs` fails on any spec that is in neither `JOURNEY_SPEC_GLOBS` nor `MANUAL_SPECS`.

### Findings

- **Radio show pages have no entry point from Radio (resolved).** Radio → Shows lists booked shows, each linking to `/radio/show/$channelSlug` (`use-cases-artist-8.spec.ts` books a slot and opens it).
- **Purchase setup in the commerce specs did not stick on the mock (fixed 2026-11-23).** Not a mock bug: the specs took `<id>?edit=true` from the post-upload URL as the sound id, and `patchMockUploadedSound` ignores unknown ids while `setSoundAccess` still returns `{ ok: true }`.
- **Mock data mismatch for the designer parity spec (fixed 2026-11-23).** The mock Studio profile hard-coded "Demo Artist"; it now follows the mock session user like `mockChannel`.
- **Mock artist has no Studio events (fixed).** The mock events shift with the current date (`mockEventsAroundNow` in `api/events.ts`), so Upcoming lists events and `evt-mock-1` is under Past (`view-before-edit.spec.ts`).

### Proposed CI glob

Shipped; on 2026-11-23 the glob also gained `listings-news`, `channel-designer-parity`, `listener-purchase-flow`, `fan-sub-and-track-purchase` and `artist-site-chrome`, and `use-cases-discover-events.spec.ts` (Discover → Events next events, the Upcoming events widget) joined via `use-cases-*`. No spec in `e2e/` is kept out of the mock run any more.
