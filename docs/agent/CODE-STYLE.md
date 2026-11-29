# CODE STYLE

Extracted from root `AGENTS.md` for on-demand reading.

## Code Style

### General Principles

- Prioritize readability over cleverness. This is production code for long-term maintenance — no placeholders, shortcuts, or half-baked methods.
- No comments in code - explain reasoning in chat/commits
- Avoid premature abstractions - start concrete, extract later
- Stick to existing conventions. Look at other packages when in doubt. Use the centralized TypeScript, ESLint, Prettier, and Tailwind configs.
- Small, focused changes over large dumps
- Trim dead code and copy-paste when you see it
- Never commit unless explicitly asked
- Before every push: `git fetch` the remote and rebase onto the target base (usually `origin/master`). Do not push a diverged branch.

### TypeScript

- Use `type` not `interface` (except when merging is required). Do not use interfaces for props.
- No magic numbers - extract into named constants
- Strict mode with `noUnusedLocals` and `noUnusedParameters`
- Do not use one-letter variable names.
AVOID: `(b) => b.buildIndexEntry()`
PREFER: `(build) => build.buildIndexEntry()`

### React Components

```tsx
import { cva, VariantProps } from 'class-variance-authority';
import { ComponentProps, FC } from 'react';

import { cn } from '../../utils';

const componentVariants = cva('base-classes', {
  variants: { /* ... */ },
  defaultVariants: { /* ... */ },
});

type ComponentProps = ComponentProps<'div'> &
  VariantProps<typeof componentVariants>;

export const Component: FC<ComponentProps> = ({
  className,
  variant,
  ...props
}) => (
  <div className={cn(componentVariants({ variant, className }))} {...props} />
);
```

- Use `const Component: FC<Props>` not `function Component()`
- Compound components (`Component.Sub`) for complex widgets
- Keep business logic out of UI components. Presentation-only; lift complex or performance-critical work to Tauri (Rust).

### Storybook-first UI

When changing anything a user sees (layout, controls, status, empty/loading, overlays), **prefer a component that already exists in Storybook** (`pnpm storybook`, `packages/storybook/src/`). That catalogue is `@tahti-player/ui` plus tahti-web local shared pieces under `packages/storybook/src/tahti-web/`.

1. Look up the Storybook story first. Use that component. Do not hand-roll a second button, badge, tab strip, dialog, empty state, or image treatment.
2. If the Storybook component shows different **data** or **behavior** than the live screen, keep the live data and features. Swap only the visual primitive. Do not drop overlays, counts, routes, or actions to make the page look more like the demo.
3. If no Storybook component exists at all, add it there with the states that exist today (default, empty, loading, error, disabled, selected — whichever apply). Flag states the component should have but does not yet (`Missing states:` in the story docs). Then use it.
4. If a Storybook story is an **orphan** (nothing in the player or tahti-web renders that component), flag it on the story (`Orphan:` in the docs description, and why). Do not delete it in the same pass as a UI sweep unless the user asked to remove it.

**Search / filter end-addon:** `Input` end-addons stay idle (secondary) until the
field has a value, then go active (primary). Do not hard-code primary chrome on
an empty filter. Storybook covers both (`WithEndAddon`, `WithEndAddonActive`).
Sibling filter toggles use `variant="text"` until modified, then `secondary` +
`aria-pressed`.
5. New `@tahti-player/ui` components still follow the directory/test/export checklist below.

**Cross-check [`docs/VIEW-CATALOG.md`](../VIEW-CATALOG.md) after any of these changes:** adding/removing a view, adding/removing a Storybook story, or changing navigation items. Update the route, file path, Storybook status, and candidate flags in the catalog.

### Adding UI Components

When adding a new component to `@tahti-player/ui`:

1. Create component directory: `packages/ui/src/components/MyComponent/`
   - `MyComponent.tsx` - implementation
   - `MyComponent.test.tsx` - tests (aim for 100% coverage)
   - `index.ts` - re-exports
2. Export from `packages/ui/src/components/index.ts`
3. Add Storybook story in `packages/storybook/src/MyComponent.stories.tsx`
4. Include snapshot test(s) covering all variants

### Styling (Tailwind v4)

- CSS-first config in `packages/tailwind-config/global.css` (`@theme` / `@layer`). There is no `tailwind.config.js`.
- Do not use Tailwind's built-in color palette. Prefer the tokens in `global.css`.
- Theme colors: `bg-background`, `text-foreground`, `bg-primary`
- Accents: `accent-green`, `accent-yellow`, `accent-purple`, `accent-blue`, `accent-orange`, `accent-cyan`, `accent-red`
- Fonts are design-system defaults (`font-sans`, `font-heading`). You rarely need to set fonts by hand.
- Use `cn()` for conditional classes, `cva()` for variants

### Accessibility

The 2026-10 axe and keyboard sweeps (`docs/todo/HISTORY.md`, batch 59) settled these. Check new UI against them:

- **Focus:** library `Button`, `ButtonLink` and `ButtonAnchor` draw a `focus-visible` ring; don't add `outline-none` to anything focusable without a replacement ring. A focusable container inside an `overflow-hidden` parent uses `focus-visible:ring-inset`.
- **Popover triggers:** pass the trigger as a single element that forwards its ref (the library `Button`). For a tooltip on the trigger use `Popover`'s `tooltip={{ content, side }}`; never wrap the trigger in `Tooltip`, which drops the props the popover adds.
- **Names:** every dialog has a `Dialog.Title` or an `aria-label` on `Dialog.Root`. `aria-label` only goes on an element with a role (`role="img"` for an icon-plus-text summary like a star rating, `role="group"` for a cluster of controls); a decorative placeholder next to its own text is `aria-hidden`. Icon-only table headers carry an `sr-only` label.
- **Roles:** don't add `role="grid"`/`"list"`/`"button"` unless children and keyboard behaviour match. Only reorderable `TrackTable` rows get dnd-kit's attributes.
- **Structure:** one `h1` per page, no skipped levels (`EmptyState` titles are `h2`). Landmarks come from the shell (`header`, sidebar `nav` "Main", `main#main-content`, queue `aside`); a page section is not an `aside`, and a second `nav` on a page needs an `aria-label`.
- **Text:** links inside running text are underlined, not set apart by colour alone. Small text needs 4.5:1 against its background, so don't fade `text-*-foreground` with `opacity-*`; `readableMuted()` picks a readable colour-scheme tone.
- **Wide content on phones:** wrap a table or chart that scrolls sideways in `HorizontalScroll` with a `label`, so keyboard users can reach and scroll it.
- **Touch targets:** at least 24 px tall for links and buttons in lists.
- **Checking:** the mock app plus axe-core (`addScriptTag` with `axe.min.js`, then `axe.run`) on the routes you touched, at 390 and 1280 px; a Tab-through for focus.

### Layout

- Grids and rows inside a card or side column use container queries (`@container` on the parent, `@md:`/`@4xl:` on the child), not viewport breakpoints; check with the queue panel open at 1366 px.
- A grid with no `grid-cols-*` grows to its widest child on a phone: give it `grid-cols-1`. A `shrink-0 flex-wrap` group never wraps: drop `shrink-0`.
- Text beside buttons: `min-w-0 flex-1 basis-*` on the text and `flex-wrap` on the row, so the buttons drop below instead of squeezing the text into a column.
- Join classes with `cn()`, never a template string, so callers' overrides win.
- Check new layouts at 320, 390, 768 and 1280 px.

### State Management

- **Zustand** - persistent UI state
- **React state** - local, temporary state
- **TanStack Query v5** - HTTP requests/server state
- **TanStack Router** - client-side routing

### Standardized Libraries

- **Icons**: Lucide React (not heroicons, not font-awesome)
- **Toasts**: Sonner
- **Dates**: Luxon
- **Utilities**: lodash-es (use individual imports: `import isEqual from 'lodash-es/isEqual'`)
- **HTTP**: Native fetch via ApiClient base class (no axios)

### Desktop features (where new work goes)

Since 2026-09-01 the desktop app mounts tahti-web (`packages/player/src/main.tsx` → `mountTahtiApp`); Nuclear's desktop UI (`initPlayerApp`, views, stores, hosts, bridge, plugin runtime) was removed in 2026-10; read it with `git show `d703e03cf`:<path>`. Desktop features belong in `packages/tahti-web`, using natives the Tauri shell hands over as `globalThis.__TAHTI_NATIVE_*__` (examples: MCP `src/lib/mcp/`, MPD `src/lib/mpd/`, Discord `src/lib/discord/`, Tahti Jam `src/lib/jam/`, updates `src/lib/updates/`, wired from `packages/player/src/desktop*.ts`). `packages/player/src` now holds only that entry, the desktop wiring and the generated Tauri bindings.

### Adding New Domains (legacy Nuclear plugin SDK)

Kept for the legacy SDK only; the shipped app does not load these plugins, and the player-side stores and hosts (steps 3-4) were removed with the Nuclear desktop UI (last at `d703e03cf`). A "domain" is a feature area exposed to plugins (e.g., settings, queue, favorites). When adding a new domain:

1. **Types** (`packages/plugin-sdk/src/types/myDomain.ts`)
   - Define the `MyDomainHost` interface (the contract between player and SDK)
   - Export any related types plugins will use

2. **API class** (`packages/plugin-sdk/src/api/myDomain.ts`)
   - Create a class that wraps the host and exposes methods to plugins
   - Add to `TahtiAPI` constructor in `packages/plugin-sdk/src/api/index.ts`

3. **Store** (`packages/player/src/stores/myDomainStore.ts`)
   - Zustand store holding the domain state
   - Persists to disk via `@tauri-apps/plugin-store` if needed

4. **Host** (`packages/player/src/services/myDomainHost.ts`)
   - Implements the `MyDomainHost` interface
   - Bridges the SDK API to the Zustand store
   - Passed to `TahtiAPI` when initializing plugins

### External API Clients

In tahti-web, API modules live in `packages/tahti-web/src/api/` and use `requestJson` / `getJson` (credentials included, API `issues`/`error` become the thrown message).

- Validate external data with Zod schemas
- Export singleton instances
- One class per external service

### Internationalization

All user-facing strings go through i18n - no hardcoded UI text.

```tsx
import { useTranslation } from '@tahti-player/i18n';

const { t } = useTranslation();
<span>{t('navigation.settings')}</span>
```

Player strings: add them to `packages/i18n/src/locales/en_US.json` only; the player's other locales come from Crowdin.

tahti-web (`web` namespace) ships English and Finnish, and every English key needs a Finnish string in `fi_FI.json` (`packages/i18n/src/locales.test.ts` fails otherwise). English is the default and the source of truth; Finnish loads as a lazy chunk (`lazyLocales.ts`).

- Components call `useTranslation('web')`; code outside React calls `i18n.t('web:...')`. Module-level lists store a `labelKey` (`ParseKeys<'web'>`), not a label.
- `stores/languageStore.ts` persists the choice (`tahti-language`); `lib/locale.ts` `applyLocale` switches i18n and `<html lang>`. If the Finnish chunk fails to load the app stays in English. The menu (Settings → Appearance) lists only `WEB_LOCALES`.
- `@tahti-player/ui` components take a `labels` prop or read `UiLabels` (`WebUiLabelsProvider` translates them) instead of importing i18n.
- A sentence with a link, a bold name or `<em>` inside it: pass `SLOT` as the interpolation value and render with `withSlot(t(key, { name: SLOT }), node)` (`lib/slotText.tsx`). Backtick-quoted parts render as `<code>` with `withInlineCode` (`lib/inlineCode.tsx`).
- Left in English by decision: legal pages (Terms, Privacy, AGPL), dev tools (ScreenAtlas, port inventory, flow and E2E galleries, More view), brand names and example placeholders.

#### Finding untranslated strings

Four greps cover most hard-coded English in tahti-web. Drop tests, stories and mocks from each, then skip whatever the list below keeps in English on purpose.

```bash
# JSX text: a capitalised phrase of three or more words alone on a line
grep -rnE "^\s+[A-Z][a-z']+( [a-zA-Z',’-]+){2,}[^{}()=;<>]*$" packages/tahti-web/src --include=*.tsx \
  | grep -vE "\.test\.|\.stories\.|mock"

# Attribute literals: placeholder, aria-label, title, label
grep -rnE "(placeholder|aria-label|title|label)=\"[A-Z][a-z]+ [a-z]" packages/tahti-web/src --include=*.tsx \
  | grep -vE "\.test\.|\.stories\.|mock"

# Toast messages (sonner): the literal sits on the line after `toast.x(`
grep -rnE -A1 "toast(\.[a-z]+)?\($" packages/tahti-web/src --include=*.ts --include=*.tsx \
  | grep -vE "\.test\.|\.stories\." | grep -E "^[^ ]+-[0-9]+-\s+['\"\`][A-Z]"

# Object-literal labels and ternary branches the greps above miss
# (`label: 'All time'`, `cond ? 'Push again' : ...`); many hits are data or
# already looked up by key, so check how each one is rendered
grep -rnE "(label|title|description|header|content|browse|install(ed|ing)?): *'[A-Z][a-z]+ [a-z]|[?:] *'[A-Z][a-z]+( [a-z]+)+'" \
  packages/tahti-web/src --include=*.ts --include=*.tsx | grep -vE "\.test\.|\.stories\.|mock|content/"
```

Stays English on purpose (do not translate):

- Brand and product names, and the decided list above (legal pages, dev tools, example placeholders).
- API-bound labels the server matches on, e.g. the render presets `Quick normalize` / `Quick auto-trim` (`useSoundEditor.ts`, `useTrackEditDialog.ts`).
- Grouping keys that double as data, e.g. `Untitled recordings` (`views/studio/recordings/helpers.ts`).

Batch convention: put a batch of new keys under one `web.<area>StringsBatchNN` block (next free `NN` after the highest existing one) in `en_US.json` and `fi_FI.json` only. The other locales have no `web` namespace.

#### Finding unused keys

`pnpm check:i18n-unused` lists `web.*` keys that no file under `packages/*/src` mentions as a quoted key (`'nav.listen'`, `'web:nav.listen'`). Plural suffixes (`_one`, `_other`) count as their base key. Keys built at runtime are kept when the source has a template-literal prefix (`` `sortSounds.mode.${m}` `` keeps `sortSounds.mode.*`) or the prefix is in `DYNAMIC_KEY_ALLOWLIST` (`packages/i18n/scripts/unusedWebKeys.mjs`, e.g. the `lib/seo.ts` page titles). Before you delete a listed key, grep for its last segment to rule out other dynamic lookups. Remove it from `en_US.json` and `fi_FI.json` together: `locales.test.ts` fails when the two `web` trees differ. CI runs the report without failing the build (`Build + lint` job); `--strict` makes it exit 1.
