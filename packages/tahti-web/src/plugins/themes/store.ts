import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import {
  advancedThemeCSS,
  applyAdvancedTheme,
  clearAdvancedTheme,
  listBasicThemes,
  parseAdvancedTheme,
  setBasicTheme,
  type AdvancedTheme,
  type BasicThemeMeta,
} from '@tahti-player/themes';

import { GRUVBOX_THEME, GRUVBOX_THEME_ID } from './presets';

const CUSTOM_THEME_PREFIX = 'custom:';

const THEME_KEY = 'tahti-nuclear-theme-id';
const DARK_KEY = 'tahti-nuclear-dark';
const PERSIST_NAME = 'tahti-web-theme';
const BOOT_CSS_KEY = 'tahti-theme-css';
const BOOT_STYLE_ID = 'advanced-theme-boot';
const CUSTOM_THEME_ATTR = 'data-custom-theme-id';

/** Basic theme under every custom theme: supplies the structural CSS vars a
 * custom theme doesn't override. Must be the stock theme, whose plain `:root`
 * rules the injected custom-theme CSS can override; other basic themes use
 * `[data-theme-id=...]` selectors that outrank it. */
const BASE_THEME_ID = 'nuclear:default';
/** New visitors get Gruvbox, light or dark following the operating system
 * (the default `colorMode` is `system`). */
const DEFAULT_THEME_ID = GRUVBOX_THEME_ID;

export type ColorMode = 'system' | 'light' | 'dark';

export function systemPrefersDark(): boolean {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

function resolveDarkForMode(mode: ColorMode): boolean {
  if (mode === 'system') {
    return systemPrefersDark();
  }
  return mode === 'dark';
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'theme'
  );
}

function knownBasicThemeIds(): Set<string> {
  return new Set(listBasicThemes().map((t) => t.id));
}

/** Themes shipped pre-installed in the "Your imported themes" list — added
 * by stable id on every load if not already present. A rename is kept (the
 * id stays put), but removing one lets it reappear on the next load since
 * there's no persisted "user deleted this on purpose" flag. */
const PRESET_CUSTOM_THEMES: Record<string, AdvancedTheme> = {
  [GRUVBOX_THEME_ID]: GRUVBOX_THEME,
};

export function isPresetCustomThemeId(id: string): boolean {
  return id in PRESET_CUSTOM_THEMES;
}

function withPresetCustomThemes(
  customThemes: Record<string, AdvancedTheme>,
): Record<string, AdvancedTheme> {
  const missing = Object.entries(PRESET_CUSTOM_THEMES).filter(
    ([id]) => !(id in customThemes),
  );
  if (missing.length === 0) {
    return customThemes;
  }
  return { ...customThemes, ...Object.fromEntries(missing) };
}

function refreshPresetCustomThemes(
  customThemes: Record<string, AdvancedTheme>,
): Record<string, AdvancedTheme> {
  const refreshed: Record<string, AdvancedTheme> = {};
  for (const [id, theme] of Object.entries(customThemes)) {
    const preset = PRESET_CUSTOM_THEMES[id];
    refreshed[id] =
      !preset || preset === theme
        ? theme
        : preset.name === theme.name
          ? preset
          : { ...preset, name: theme.name };
  }
  return withPresetCustomThemes(refreshed);
}

function persistableCustomThemes(
  customThemes: Record<string, AdvancedTheme>,
): Record<string, AdvancedTheme> {
  return Object.fromEntries(
    Object.entries(customThemes).filter(([id, theme]) => {
      const preset = PRESET_CUSTOM_THEMES[id];
      return !preset || preset.name !== theme.name;
    }),
  );
}

function writeIfChanged(key: string, value: string | null) {
  if (localStorage.getItem(key) === value) {
    return;
  }
  if (value === null) {
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, value);
  }
}

function resolveThemeId(
  id: string | null | undefined,
  customThemes: Record<string, AdvancedTheme>,
): string {
  if (id && knownBasicThemeIds().has(id)) {
    return id;
  }
  if (
    id &&
    id.startsWith(CUSTOM_THEME_PREFIX) &&
    (customThemes[id] || PRESET_CUSTOM_THEMES[id])
  ) {
    return id;
  }
  return DEFAULT_THEME_ID;
}

function applyThemeToDocument(
  themeId: string,
  dark: boolean,
  customThemes: Record<string, AdvancedTheme>,
) {
  const custom = customThemes[themeId] ?? PRESET_CUSTOM_THEMES[themeId];
  if (custom) {
    setBasicTheme(BASE_THEME_ID);
    applyAdvancedTheme(custom);
  } else {
    clearAdvancedTheme();
    setBasicTheme(themeId);
  }
  document.getElementById(BOOT_STYLE_ID)?.remove();
  const root = document.documentElement;
  if (custom && root.getAttribute(CUSTOM_THEME_ATTR) !== themeId) {
    root.setAttribute(CUSTOM_THEME_ATTR, themeId);
  } else if (!custom && root.hasAttribute(CUSTOM_THEME_ATTR)) {
    root.removeAttribute(CUSTOM_THEME_ATTR);
  }
  if (dark && root.getAttribute('data-theme') !== 'dark') {
    root.setAttribute('data-theme', 'dark');
  } else if (!dark && root.hasAttribute('data-theme')) {
    root.removeAttribute('data-theme');
  }
  try {
    writeIfChanged(BOOT_CSS_KEY, custom ? advancedThemeCSS(custom) : null);
  } catch {
    // ignore quota / private mode
  }
}

type ThemeState = {
  themes: BasicThemeMeta[];
  customThemes: Record<string, AdvancedTheme>;
  themeId: string;
  dark: boolean;
  /** User's chosen appearance preference. 'system' follows the operating
   * system's color scheme and its changes. */
  colorMode: ColorMode;
  hydrated: boolean;
  init: () => void;
  tickSystemMode: () => void;
  setTheme: (id: string) => void;
  setDark: (dark: boolean) => void;
  setColorMode: (mode: ColorMode) => void;
  /** Parses and applies a theme JSON matching @tahti-player/themes'
   * AdvancedThemeSchema, persisting it under a generated id. */
  importCustomTheme: (
    json: unknown,
  ) => { ok: true; id: string } | { ok: false; error: string };
  /** Overwrites an existing custom theme's vars/dark/name in place (same
   * id) — for re-saving edits to an already-saved preset, as opposed to
   * `importCustomTheme`, which always mints a new id. */
  updateCustomTheme: (
    id: string,
    theme: AdvancedTheme,
  ) => { ok: true } | { ok: false; error: string };
  renameCustomTheme: (
    id: string,
    name: string,
  ) => { ok: true } | { ok: false; error: string };
  removeCustomTheme: (id: string) => void;
};

let systemModeQuery: MediaQueryList | undefined;
let systemModeListener: (() => void) | undefined;

function syncSystemModeListener(colorMode: ColorMode, tick: () => void): void {
  if (colorMode !== 'system') {
    if (systemModeQuery && systemModeListener) {
      systemModeQuery.removeEventListener('change', systemModeListener);
    }
    systemModeQuery = undefined;
    systemModeListener = undefined;
    return;
  }
  if (systemModeQuery || typeof window === 'undefined') {
    return;
  }
  try {
    systemModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    systemModeListener = tick;
    systemModeQuery.addEventListener('change', systemModeListener);
  } catch {
    systemModeQuery = undefined;
    systemModeListener = undefined;
  }
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      themes: listBasicThemes(),
      customThemes: {},
      themeId: DEFAULT_THEME_ID,
      dark: false,
      colorMode: 'system',
      hydrated: false,

      init: () => {
        const { themeId, colorMode } = get();
        const customThemes = withPresetCustomThemes(get().customThemes);
        const id = resolveThemeId(themeId, customThemes);
        const dark = resolveDarkForMode(colorMode);
        applyThemeToDocument(id, dark, customThemes);
        set({ customThemes, themeId: id, dark, hydrated: true });
        syncSystemModeListener(colorMode, get().tickSystemMode);
      },

      tickSystemMode: () => {
        const state = get();
        const nextDark = systemPrefersDark();
        if (state.colorMode === 'system' && nextDark !== state.dark) {
          state.setDark(nextDark);
        }
      },

      setTheme: (rawId) => {
        const { dark, customThemes } = get();
        const id = resolveThemeId(rawId, customThemes);
        applyThemeToDocument(id, dark, customThemes);
        set({ themeId: id });
      },

      setColorMode: (mode) => {
        const { themeId, customThemes } = get();
        const dark = resolveDarkForMode(mode);
        applyThemeToDocument(themeId, dark, customThemes);
        set({ colorMode: mode, dark });
        syncSystemModeListener(mode, get().tickSystemMode);
      },

      setDark: (dark) => {
        const { themeId, customThemes } = get();
        applyThemeToDocument(themeId, dark, customThemes);
        set({ dark });
      },

      importCustomTheme: (json) => {
        let theme: AdvancedTheme;
        try {
          theme = parseAdvancedTheme(json);
        } catch (err) {
          return {
            ok: false,
            error: err instanceof Error ? err.message : 'Invalid theme JSON',
          };
        }
        const id = `${CUSTOM_THEME_PREFIX}${slugify(theme.name)}-${Date.now().toString(36)}`;
        const customThemes = { ...get().customThemes, [id]: theme };
        applyThemeToDocument(id, get().dark, customThemes);
        set({ customThemes, themeId: id });
        return { ok: true, id };
      },

      updateCustomTheme: (id, theme) => {
        if (!get().customThemes[id]) {
          return { ok: false, error: 'Theme was not found.' };
        }
        const customThemes = { ...get().customThemes, [id]: theme };
        if (get().themeId === id) {
          applyThemeToDocument(id, get().dark, customThemes);
        }
        set({ customThemes });
        return { ok: true };
      },

      renameCustomTheme: (id, name) => {
        const trimmedName = name.trim();
        if (!trimmedName) {
          return { ok: false, error: 'Theme name cannot be empty.' };
        }
        const existing = get().customThemes[id];
        if (!existing) {
          return { ok: false, error: 'Theme was not found.' };
        }
        const customThemes = {
          ...get().customThemes,
          [id]: { ...existing, name: trimmedName },
        };
        if (get().themeId === id) {
          applyThemeToDocument(id, get().dark, customThemes);
        }
        set({ customThemes });
        return { ok: true };
      },

      removeCustomTheme: (id) => {
        const customThemes = Object.fromEntries(
          Object.entries(get().customThemes).filter(([key]) => key !== id),
        );
        const stillActive = get().themeId === id;
        set({ customThemes });
        if (stillActive) {
          const fallback = resolveThemeId(undefined, customThemes);
          applyThemeToDocument(fallback, get().dark, customThemes);
          set({ themeId: fallback });
        }
      },
    }),
    {
      name: PERSIST_NAME,
      partialize: (s) => ({
        themeId: s.themeId,
        dark: s.dark,
        colorMode: s.colorMode,
        customThemes: persistableCustomThemes(s.customThemes),
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) {
          return;
        }
        const id = resolveThemeId(state.themeId, state.customThemes);
        const dark = resolveDarkForMode(state.colorMode);
        applyThemeToDocument(id, dark, state.customThemes);
        state.themeId = id;
        state.dark = dark;
        state.hydrated = true;
      },
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ThemeState>;
        // Migrate from older localStorage keys if zustand bag is empty.
        let themeId = p.themeId;
        let dark = p.dark;
        let colorMode = p.colorMode as ColorMode | 'dynamic' | undefined;
        try {
          if (themeId == null) {
            themeId = localStorage.getItem(THEME_KEY) ?? undefined;
          }
          if (dark == null) {
            const raw = localStorage.getItem(DARK_KEY);
            dark = raw == null ? undefined : raw === '1';
          }
          localStorage.removeItem(THEME_KEY);
          localStorage.removeItem(DARK_KEY);
        } catch {
          // ignore
        }
        if (colorMode == null) {
          // Preserve an existing explicit dark/light choice as-is. A
          // first-ever load follows the operating system.
          colorMode = dark == null ? 'system' : dark ? 'dark' : 'light';
        }
        if (colorMode === 'dynamic') {
          colorMode = dark ? 'dark' : 'light';
        }
        const customThemes = refreshPresetCustomThemes(p.customThemes ?? {});
        return {
          ...current,
          customThemes,
          themeId: resolveThemeId(themeId, customThemes),
          colorMode,
          dark: resolveDarkForMode(colorMode),
        };
      },
    },
  ),
);

export function activeThemeRecord(): AdvancedTheme | null {
  const { themeId, customThemes } = useThemeStore.getState();
  return customThemes[themeId] ?? PRESET_CUSTOM_THEMES[themeId] ?? null;
}
