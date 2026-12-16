# Anonymous listeners follow the system light/dark setting by default

**Status:** open

Requested 2026-12-16: by default, use the operating system's light/dark preference for anonymous listeners.

## What already happens (checked on production 2026-12-16)

A fresh anonymous visit with no saved state already follows the system: headless Chromium with `colorScheme: dark` boots dark (`oklch(0.28 0 263)`), with `light` boots light Gruvbox, and the store saves `colorMode: 'system'`.

- `packages/tahti-web/public/theme-boot.js`: pre-paint script; `colorMode === 'system'` (or nothing saved) → `prefers-color-scheme`.
- `src/plugins/themes/store.ts`: `DEFAULT_THEME_ID` Gruvbox, default `colorMode: 'system'`, the `matchMedia` listener (~l.289), and the legacy migration (~l.440) that turns an old `tahti-nuclear-dark` key into an explicit `light`/`dark`.
- `vite.config.ts` `defaultThemeBootStylePlugin`: inlines the Gruvbox CSS that the boot script then switches.

## Where an anonymous listener still gets a fixed mode

1. Signing out keeps the account's saved mode in `localStorage` (`tahti-web-theme`), so a light-choosing account leaves the browser light after sign-out.
2. An anonymous light/dark toggle saves an explicit mode with no way back to "system" unless the appearance control offers it.
3. A browser with the legacy `tahti-nuclear-dark` key is migrated to an explicit mode, never `system`.

## Plan

1. [ ] Reproduce each case above on beta.
2. [ ] On sign-out (and for any anonymous session with no explicit anonymous choice), reset `colorMode` to `system`; keep an account's explicit choice only while signed in.
3. [ ] Make sure the anonymous appearance control has "System" and it is the default.
4. [ ] Legacy migration: map to `system` unless the user chose explicitly after the system default shipped (or drop the old key).
5. [ ] Tests: store unit tests for sign-out reset and migration; boot script check under both `prefers-color-scheme` values (e2e with `colorScheme`).
