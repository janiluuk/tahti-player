import type { FetchMeta } from '../client';
import { failMeta, isForceMock } from '../mode';
import { fetchAdminAddons, type AdminAddon } from './admin-addons';

export type RegistryPluginRow = {
  id: string;
  name: string;
  version: string;
  category: string;
  downloadUrl: string | null;
};

export type AdminPluginStatus =
  'listed' | 'installed' | 'update available' | 'unknown';

export type AdminPluginListRow = RegistryPluginRow & {
  status: AdminPluginStatus;
  moderationStatus: AdminAddon['status'] | null;
  installedVersion: string | null;
};

const REGISTRY_URL =
  'https://raw.githubusercontent.com/janiluuk/tahti-registry/master/plugins.json';

const MOCK_REGISTRY: RegistryPluginRow[] = [
  {
    id: 'nuclear-youtube',
    name: 'YouTube',
    version: '1.2.0',
    category: 'stream',
    downloadUrl:
      'https://github.com/janiluuk/tahti-registry/tree/master/plugins/nuclear-youtube',
  },
  {
    id: 'nuclear-bandcamp',
    name: 'Bandcamp',
    version: '1.0.4',
    category: 'stream',
    downloadUrl:
      'https://github.com/janiluuk/tahti-registry/tree/master/plugins/nuclear-bandcamp',
  },
  {
    id: 'random-artist-week',
    name: 'random-artist-week',
    version: '0.9.0',
    category: 'widget',
    downloadUrl: null,
  },
];

function parseRegistry(raw: unknown): RegistryPluginRow[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .map((entry) => {
      if (!entry || typeof entry !== 'object') {
        return null;
      }
      const row = entry as Record<string, unknown>;
      const id = typeof row.id === 'string' ? row.id : null;
      const name = typeof row.name === 'string' ? row.name : null;
      const version = typeof row.version === 'string' ? row.version : null;
      if (!id || !name || !version) {
        return null;
      }
      return {
        id,
        name,
        version,
        category:
          typeof row.category === 'string'
            ? row.category
            : typeof row.kind === 'string'
              ? row.kind
              : 'plugin',
        downloadUrl:
          typeof row.downloadUrl === 'string'
            ? row.downloadUrl
            : typeof row.homepage === 'string'
              ? row.homepage
              : null,
      } satisfies RegistryPluginRow;
    })
    .filter((row): row is RegistryPluginRow => row != null);
}

function compareSemver(a: string, b: string): number {
  const left = a.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const right = b.split('.').map((part) => Number.parseInt(part, 10) || 0);
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) {
      return diff;
    }
  }
  return 0;
}

export function mergeRegistryWithAddons(
  catalog: RegistryPluginRow[],
  addons: AdminAddon[],
): AdminPluginListRow[] {
  const bySlug = new Map(addons.map((addon) => [addon.slug, addon]));
  const rows: AdminPluginListRow[] = catalog.map((plugin) => {
    const installed = bySlug.get(plugin.id);
    if (!installed) {
      return {
        ...plugin,
        status: 'listed',
        moderationStatus: null,
        installedVersion: null,
      };
    }
    bySlug.delete(plugin.id);
    const newer =
      compareSemver(plugin.version, installed.currentVersion) > 0
        ? 'update available'
        : 'installed';
    return {
      ...plugin,
      status: newer,
      moderationStatus: installed.status,
      installedVersion: installed.currentVersion,
    };
  });
  for (const leftover of bySlug.values()) {
    rows.push({
      id: leftover.slug,
      name: leftover.name,
      version: leftover.currentVersion,
      category: leftover.categories[0] ?? 'widget',
      downloadUrl: null,
      status: 'unknown',
      moderationStatus: leftover.status,
      installedVersion: leftover.currentVersion,
    });
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchRegistryPlugins(): Promise<{
  data: RegistryPluginRow[];
  meta: FetchMeta;
}> {
  if (isForceMock()) {
    return {
      data: MOCK_REGISTRY,
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const response = await fetch(REGISTRY_URL, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`registry → ${response.status}`);
    }
    const data = parseRegistry(await response.json());
    return { data, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

export async function fetchAdminPluginList(): Promise<{
  data: AdminPluginListRow[];
  meta: FetchMeta;
}> {
  const [catalog, addons] = await Promise.all([
    fetchRegistryPlugins(),
    fetchAdminAddons(),
  ]);
  if (!catalog.data.length && catalog.meta.source !== 'mock') {
    return { data: [], meta: catalog.meta };
  }
  return {
    data: mergeRegistryWithAddons(catalog.data, addons.data ?? []),
    meta: catalog.meta,
  };
}
