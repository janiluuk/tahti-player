import { describe, expect, it } from 'vitest';

describe('first-run theme', () => {
  it('defaults to Christmas following the system when nothing is stored', async () => {
    localStorage.clear();
    const { useThemeStore, loadCommunityThemes } = await import('./store');
    await useThemeStore.persist.rehydrate();
    await loadCommunityThemes();
    useThemeStore.getState().init();
    const state = useThemeStore.getState();
    expect(state.themeId).toBe('custom:christmas');
    expect(state.colorMode).toBe('system');
    expect(Object.keys(state.customThemes).sort()).toEqual(
      [
        'custom:christmas',
        'custom:claude',
        'custom:cotton-candy',
        'custom:daydream',
        'custom:deep-black',
        'custom:dracula',
        'custom:everforest',
        'custom:green-machine',
        'custom:gruvbox',
        'custom:neon-violet-pink-duo',
        'custom:nord',
        'custom:nuclear-green',
        'custom:ocean-glow',
        'custom:one-dark',
        'custom:one-dark-blue',
        'custom:pixel',
        'custom:purple-void',
        'custom:ros-pine',
        'custom:ruby-glow',
        'custom:solarized',
        'custom:spotify-dark-theme',
        'custom:tahti-blue',
        'custom:yorha',
      ].sort(),
    );
    expect(state.themes.map((theme) => theme.name)).toEqual([
      'Default',
      'Aurora',
      'Ember',
      'Lagoon',
      'Moss',
      'Tahti',
    ]);
    expect(document.documentElement.getAttribute('data-theme-id')).toBe(
      'nuclear:default',
    );
    expect(document.getElementById('advanced-theme')?.textContent).toContain(
      'oklch(0.97 0.012 95)',
    );
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
  });
});

describe('theme persistence', () => {
  it('keeps shipped presets out of localStorage and caches the active CSS', async () => {
    localStorage.clear();
    const { useThemeStore } = await import('./store');
    await useThemeStore.persist.rehydrate();
    useThemeStore.getState().init();
    useThemeStore.getState().setTheme('custom:gruvbox');
    const bag = JSON.parse(localStorage.getItem('tahti-web-theme') ?? '{}');
    expect(bag.state.customThemes).toEqual({});
    expect(localStorage.getItem('tahti-theme-css')).toBe(
      document.getElementById('advanced-theme')?.textContent,
    );
    useThemeStore.getState().setTheme('nuclear:lagoon');
    expect(localStorage.getItem('tahti-theme-css')).toBeNull();
  });

  it('removes the boot-painted theme style once the theme is applied', async () => {
    const boot = document.createElement('style');
    boot.id = 'advanced-theme-boot';
    document.head.appendChild(boot);
    const { useThemeStore, loadCommunityThemes } = await import('./store');
    useThemeStore.getState().setTheme('custom:gruvbox');
    // A community theme waits for its preset data; the boot style goes once
    // it is applied (immediately, if an earlier test already loaded them).
    await loadCommunityThemes();
    expect(document.getElementById('advanced-theme-boot')).toBeNull();
  });

  it('refreshes Gruvbox while keeping a renamed former preset as a custom theme', async () => {
    localStorage.clear();
    localStorage.setItem(
      'tahti-web-theme',
      JSON.stringify({
        state: {
          themeId: 'custom:nord',
          colorMode: 'dynamic',
          dark: true,
          customThemes: {
            'custom:nord': { version: 1, name: 'My Nord', vars: {} },
            'custom:gruvbox': { version: 1, name: 'Gruvbox', vars: {} },
          },
        },
        version: 0,
      }),
    );
    const { useThemeStore, loadCommunityThemes } = await import('./store');
    await useThemeStore.persist.rehydrate();
    await loadCommunityThemes();
    const { colorMode, customThemes } = useThemeStore.getState();
    expect(colorMode).toBe('dark');
    expect(customThemes['custom:nord'].name).toBe('My Nord');
    expect(
      Object.keys(customThemes['custom:gruvbox'].vars ?? {}).length,
    ).toBeGreaterThan(0);
    useThemeStore.getState().setTheme('custom:gruvbox');
    const bag = JSON.parse(localStorage.getItem('tahti-web-theme') ?? '{}');
    expect(Object.keys(bag.state.customThemes)).toEqual(['custom:nord']);
  });
});

describe('theme document state', () => {
  it('marks the active custom theme on the root element', async () => {
    const { useThemeStore } = await import('./store');
    useThemeStore.getState().setTheme('custom:gruvbox');
    expect(document.documentElement.getAttribute('data-custom-theme-id')).toBe(
      'custom:gruvbox',
    );
    useThemeStore.getState().setTheme('nuclear:ember');
    expect(document.documentElement.hasAttribute('data-custom-theme-id')).toBe(
      false,
    );
  });

  it('no longer writes the legacy theme keys', async () => {
    localStorage.clear();
    const { useThemeStore } = await import('./store');
    useThemeStore.getState().setTheme('nuclear:aurora');
    useThemeStore.getState().setDark(true);
    expect(localStorage.getItem('tahti-nuclear-theme-id')).toBeNull();
    expect(localStorage.getItem('tahti-nuclear-dark')).toBeNull();
  });
});

describe('system color mode', () => {
  const stubSystem = (dark: boolean) => {
    const listeners = new Set<() => void>();
    const query = {
      matches: dark,
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    };
    vi.stubGlobal('matchMedia', () => query);
    return {
      listeners,
      set: (next: boolean) => {
        query.matches = next;
        listeners.forEach((fn) => fn());
      },
    };
  };

  it('starts dark when the system prefers dark and no choice is stored', async () => {
    localStorage.clear();
    stubSystem(true);
    const { useThemeStore } = await import('./store');
    await useThemeStore.persist.rehydrate();
    useThemeStore.getState().init();
    expect(useThemeStore.getState().colorMode).toBe('system');
    expect(useThemeStore.getState().dark).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    useThemeStore.getState().setColorMode('light');
    vi.unstubAllGlobals();
  });

  it('follows system changes only while in system mode', async () => {
    const system = stubSystem(false);
    const { useThemeStore } = await import('./store');
    useThemeStore.getState().setColorMode('system');
    expect(useThemeStore.getState().dark).toBe(false);
    system.set(true);
    expect(useThemeStore.getState().dark).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    useThemeStore.getState().setColorMode('light');
    expect(system.listeners.size).toBe(0);
    system.set(false);
    system.set(true);
    expect(useThemeStore.getState().dark).toBe(false);
    vi.unstubAllGlobals();
  });

  it('keeps an explicit stored choice over the system', async () => {
    localStorage.clear();
    stubSystem(true);
    localStorage.setItem(
      'tahti-web-theme',
      JSON.stringify({
        state: { themeId: 'custom:nord', colorMode: 'light' },
        version: 0,
      }),
    );
    const { useThemeStore } = await import('./store');
    await useThemeStore.persist.rehydrate();
    expect(useThemeStore.getState().colorMode).toBe('light');
    expect(useThemeStore.getState().dark).toBe(false);
    vi.unstubAllGlobals();
  });
});

describe('light and dark per session', () => {
  async function freshStore() {
    const { useThemeStore } = await import('./store');
    useThemeStore.setState({
      colorMode: 'system',
      session: null,
      savedColorModes: {},
    });
    return useThemeStore;
  }

  it('signing out goes back to the system setting and signing in restores the choice', async () => {
    const store = await freshStore();
    store.getState().colorModeForSession('signed-in');
    store.getState().setColorMode('light');
    store.getState().colorModeForSession('anonymous');
    expect(store.getState().colorMode).toBe('system');
    store.getState().colorModeForSession('signed-in');
    expect(store.getState().colorMode).toBe('light');
  });

  it('keeps a choice made while signed out for the next anonymous visit', async () => {
    const store = await freshStore();
    store.getState().colorModeForSession('anonymous');
    store.getState().setColorMode('dark');
    store.getState().colorModeForSession('signed-in');
    store.getState().setColorMode('light');
    store.getState().colorModeForSession('anonymous');
    expect(store.getState().colorMode).toBe('dark');
  });

  it('moves an older fixed mode to signed-in use and starts anonymous on the system', async () => {
    const store = await freshStore();
    store.setState({ colorMode: 'light' });
    store.getState().colorModeForSession('anonymous');
    expect(store.getState().colorMode).toBe('system');
    store.getState().colorModeForSession('signed-in');
    expect(store.getState().colorMode).toBe('light');
  });

  it('keeps a signed-in session on its current mode the first time', async () => {
    const store = await freshStore();
    store.setState({ colorMode: 'dark' });
    store.getState().colorModeForSession('signed-in');
    store.getState().colorModeForSession('signed-in');
    expect(store.getState().colorMode).toBe('dark');
  });

  it('remembers both choices across a reload', async () => {
    const store = await freshStore();
    store.getState().colorModeForSession('signed-in');
    store.getState().setColorMode('dark');
    store.getState().colorModeForSession('anonymous');
    const saved = JSON.parse(localStorage.getItem('tahti-web-theme') ?? '{}');
    expect(saved.state.session).toBe('anonymous');
    expect(saved.state.colorMode).toBe('system');
    expect(saved.state.savedColorModes).toEqual({ 'signed-in': 'dark' });
    await store.persist.rehydrate();
    expect(store.getState().session).toBe('anonymous');
    store.getState().colorModeForSession('signed-in');
    expect(store.getState().colorMode).toBe('dark');
  });
});
