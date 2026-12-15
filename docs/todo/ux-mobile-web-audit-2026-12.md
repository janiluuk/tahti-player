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

### P1 — Accessibility & broken images

- [x] **Missing `<h1>` on Channel view**: verified `ChannelHeroBlock` (`nameAsHeading`), `ChannelFallbackHeader` (`<h1 className="sr-only">`), and `ChannelNotFound` (`headingLevel={1}`) all render `<h1>`.
- [x] **Broken/unloaded avatars on Discover → Artists**: added explicit `width="200" height="200"` to `public/mock/dj-moonlight/avatar.svg` so Chromium reports non-zero intrinsic dimensions.
- [x] **Non-mock Discover → Venues images**: verified `VenuesDirectory` uses `MediaArtwork` with `seed={venue.slug}` fallback and added `renditionWidth={640}` for faster card thumbnails.

### P2 — Remaining `@tahti-player/ui` primitive swaps

- [x] `packages/tahti-web/src/views/ChatView.tsx` (line 95): replace raw `<button role="tab">` (`ChatRoomTab`) with `@tahti-player/ui` `Button` or `Tabs`.
- [x] `packages/tahti-web/src/views/admin/moderation/tabs/MailTab.tsx` (line 252): replace raw `<textarea>` with `@tahti-player/ui` `Textarea`.

### P2 — Mobile web / PWA polish & regression coverage

- [x] **Web App Manifest & mobile meta**: shipped in `#2418` (`public/manifest.webmanifest` + `index.html`).
- [x] **Mobile viewport E2E guard**: shipped in `#2418` (`packages/tahti-web/e2e/phone-layout-hygiene.spec.ts`).
- [ ] **Small-phone (`360px`) & heavy-editor check**: manually verify Pro Editor (`/studio/sounds/$id/editor`), Mastering (`/studio/mastering/$id`), Channel Designer (`/studio/channel/design`), and dense Admin tables at `360×740` on a real phone (Android + iOS Safari safe-area insets).
  - 2026-12-15 emulated sweep (mock app, 360×740 touch): 12 heavy Studio and Admin routes have no sideways page scroll. Undersized taps fixed with coarse-pointer hit areas that keep the layout: admin log level and source chips, admin financial name links, the audit CSV link, stem downloads and Open my channel. Toggle switches already had one. Real-phone check still open.
