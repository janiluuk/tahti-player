# UX audit — mobile and web views (2026-12-14)

**Status:** open

Live Playwright audit across 60 routes on `master` (`8517dd430`) in both desktop web (`1440×900`) and mobile (`390×844`), public and signed-in (Board + Artist), plus a static `@tahti-player/ui` primitive sweep.

## What already works cleanly

- **Zero horizontal overflow** (`docOverflow = 0`, `mainOverflow = 0`) across all 60 tested routes on both desktop and mobile (Listen, Discover tabs, Schedule, Library tabs, Studio views, Settings, Messages, Notifications, Governance, Admin views, Channel, Artist, Event composer).
- **Zero uncaught page errors** across all 60 routes.
- **Mobile chrome**: `MobileBottomNav` and the mini player do not overlap; the mobile "More" drawer opens cleanly with `0px` overflow.
- **Component consistency**: Almost the entire `packages/tahti-web/src` codebase already uses `@tahti-player/ui` primitives (only 2 remaining raw-control spots found).

## Findings and todo list

### P1 — Mobile touch targets (< 32px; WCAG 2.5.8 target >= 44px on touch)

Measured on `390×844` mobile viewport:

- [x] **Mini player expand button**: `Expand player` measures `48×28` on `/` — increase tap height to at least `40–44px` on mobile.
- [x] **Card icon actions**: Listen radio station `Favorite <station>` buttons and Discover → Artists `Add to queue` / `Remove favorite` buttons measure `28×28` — increase touch hit area (at least `36×36` or `44×44` via padding/hit-slop) on coarse pointers / mobile.
- [x] **Studio Sounds status filter pills**: `1 public` (`64×24`), `2 private` (`71×24`), `3 ready` (`64×24`) on `/studio/sounds` — raise height to `>= 32–36px` on mobile.
- [x] **Info / help icon triggers**: `About Nameplate`, `About Show page hero` (`/studio/profile/identity`) and `About themes` (`/settings/themes`) measure `20×20` — expand interactive hit area to `>= 36×36` while keeping the `20px` visual icon.
- [ ] **Compact `Toggle` switches**: `Toggle theme`, `Match system`, `Mute`, `Show page hero` measure `44×24` — wrap or pad touch target height so the tap area is at least `36–44px` on touch devices.
- [ ] **Inline text action buttons**: Schedule item buttons (`Mock Friday set`: `109×20`) on `/studio/schedule` and `Show more` (`76×20`) on `/u/$username` — add vertical padding on mobile.

### P1 — Accessibility & broken images

- [ ] **Missing `<h1>` on Channel view**: `/channel/$slug` (`packages/tahti-web/src/views/ChannelView.tsx`) rendered with no `<h1>` element — ensure the channel title renders as `<h1>` for screen-reader and heading-hierarchy compliance.
- [ ] **Broken/unloaded avatars on Discover → Artists**: `/discover?tab=artists` reported `9` unloaded/broken `<img>` elements on desktop (`4` on mobile) in mock mode (`mock/dj-moonlight/avatar.svg` and inline SVG data URLs) and `12` on non-mock localhost. Audit `DirectoryArtistCardGrid` / `MediaArtwork` image loading and mock fixtures so no artist card ever renders a broken image.
- [ ] **Non-mock Discover → Venues images**: `/discover?tab=venues` reported `3` unloaded images on desktop (`1` on mobile) against the live API — verify fallback artwork / rendition handling on venue cards.

### P2 — Remaining `@tahti-player/ui` primitive swaps

- [x] `packages/tahti-web/src/views/ChatView.tsx` (line 95): replace raw `<button role="tab">` (`ChatRoomTab`) with `@tahti-player/ui` `Button` or `Tabs`.
- [x] `packages/tahti-web/src/views/admin/moderation/tabs/MailTab.tsx` (line 252): replace raw `<textarea>` with `@tahti-player/ui` `Textarea`.

### P2 — Mobile web / PWA polish & regression coverage

- [ ] **Web App Manifest & mobile meta**: `packages/tahti-web/index.html` has icons and `viewport-fit=cover` but no `<link rel="manifest">` and no `<meta name="theme-color">` — add a manifest and theme-color sync for Add-to-Home-Screen mobile installs.
- [ ] **Mobile viewport E2E guard**: add a Playwright mobile (`390×844`) layout-hygiene spec to `packages/tahti-web/e2e/` asserting zero horizontal overflow, zero bottom-nav/mini-player overlap, `<h1>` presence, and minimum touch-target size across primary routes.
- [ ] **Small-phone (`360px`) & heavy-editor check**: manually verify Pro Editor (`/studio/sounds/$id/editor`), Mastering (`/studio/mastering/$id`), Channel Designer (`/studio/channel/design`), and dense Admin tables at `360×740` on a real phone (Android + iOS Safari safe-area insets).
