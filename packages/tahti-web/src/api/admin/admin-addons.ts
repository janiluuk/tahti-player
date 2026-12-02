import { i18n } from '@tahti-player/i18n';

import type { FetchMeta } from '../client';
import { getJson, mutate, sendJson } from '../http';
import { failMeta, isForceMock } from '../mode';
import { putToStorage } from '../storage-upload';

// ── Admin add-ons ────────────────────────────────────────────────────────

export type AdminAddonScope = 'LISTENER' | 'ARTIST' | 'ADMIN';
export type AdminAddonStatus =
  'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'DISABLED';

// The real ../tahti-org backend (packages/db/prisma/schema.prisma's `Addon`
// model + apps/api/src/routes/admin/addons.ts) is a full widget-bundle store
// with versioning, sandboxed rendering, and a moderation lifecycle. Besides
// `register` (create, status DRAFT) and a metadata-only PATCH, there are `prepare-
// upload`/`publish-version` (JS bundle, see `publishAdminAddonVersion`),
// and the specific actions below (approve/reject/disable, default-config, enabled-by-default).
export type AdminAddon = {
  id: string;
  slug: string;
  scope: AdminAddonScope;
  status: AdminAddonStatus;
  name: string;
  description: string;
  authorName: string;
  /** Freeform marketplace browse/filter tags (e.g. 'social', 'new-releases')
   * -- a deliberately different, unreconciled concept from `PluginCategoryId`
   * (content/pluginStoreCategories.ts), which is the fixed 13-value nav enum
   * for the Settings → Add-ons page shell. Narrowing this to that enum would
   * lose real expressiveness for a widget marketplace; see the "category
   * field enforcement" question in docs/todo/admin-plugin-management-panel.md
   * for the full reasoning. */
  categories: string[];
  iconUrl: string | null;
  currentVersion: string;
  bundleSizeBytes: number;
  moderationNote: string | null;
  /** Starting configJson every NEW install of this addon gets, across every
   * scope. Existing installs are untouched when this changes. */
  defaultConfigJson: unknown;
  /** Platform-wide "on by default": an APPROVED addon with this set renders
   * on its scope's surfaces even with no explicit install row. */
  enabledByDefault: boolean;
  createdAt: string;
  updatedAt: string;
};

const MOCK_ADDONS: AdminAddon[] = [
  {
    id: 'addon-random-artist',
    slug: 'random-artist-week',
    scope: 'LISTENER',
    status: 'APPROVED',
    name: 'Artist of the week',
    description: 'Highlights one artist from the community each week.',
    authorName: 'Tahti',
    categories: ['social', 'new-releases'],
    iconUrl: null,
    currentVersion: '1.0.0',
    bundleSizeBytes: 18400,
    moderationNote: null,
    defaultConfigJson: null,
    enabledByDefault: false,
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
  },
  {
    id: 'addon-channel-stats',
    slug: 'channel-stats',
    scope: 'ARTIST',
    status: 'APPROVED',
    name: 'Channel stats',
    description: 'Shows the artist channel’s current listener statistics.',
    authorName: 'Tahti',
    categories: ['stats'],
    iconUrl: null,
    currentVersion: '1.2.0',
    bundleSizeBytes: 22100,
    moderationNote: null,
    defaultConfigJson: null,
    enabledByDefault: true,
    createdAt: '2026-07-15T00:00:00.000Z',
    updatedAt: '2026-07-15T00:00:00.000Z',
  },
  {
    id: 'addon-pending-example',
    slug: 'pending-example',
    scope: 'LISTENER',
    status: 'PENDING',
    name: 'Now spinning ticker',
    description: 'Scrolling ticker of what every station is playing right now.',
    authorName: 'Community',
    categories: ['other'],
    iconUrl: null,
    currentVersion: '0.1.0',
    bundleSizeBytes: 4200,
    moderationNote: null,
    defaultConfigJson: null,
    enabledByDefault: false,
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'addon-platform-pulse',
    slug: 'platform-pulse',
    scope: 'ADMIN',
    status: 'APPROVED',
    name: 'Platform pulse',
    description:
      'Live snapshot of active listeners and streams, for a shared admin surface like the homepage.',
    authorName: 'Tahti',
    categories: ['stats'],
    iconUrl: null,
    currentVersion: '1.0.0',
    bundleSizeBytes: 15600,
    moderationNote: null,
    defaultConfigJson: {},
    enabledByDefault: false,
    createdAt: '2026-08-05T00:00:00.000Z',
    updatedAt: '2026-08-05T00:00:00.000Z',
  },
];

let mockAddons = [...MOCK_ADDONS];

export async function fetchAdminAddons(
  scope?: AdminAddonScope,
  status?: AdminAddonStatus,
): Promise<{ data: AdminAddon[]; meta: FetchMeta }> {
  if (isForceMock()) {
    return {
      data: mockAddons.filter(
        (addon) =>
          (!scope || addon.scope === scope) &&
          (!status || addon.status === status),
      ),
      meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' },
    };
  }
  try {
    const query = new URLSearchParams();
    if (scope) {
      query.set('scope', scope);
    }
    if (status) {
      query.set('status', status);
    }
    const suffix = query.size > 0 ? `?${query.toString()}` : '';
    const data = await getJson<{ widgets: AdminAddon[] }>(
      `/api/admin/addons${suffix}`,
    );
    return { data: data.widgets, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

export type AdminAddonRegisterInput = {
  slug: string;
  scope: AdminAddonScope;
  name: string;
  description: string;
  authorName: string;
  categories: string[];
  iconUrl?: string;
};

export async function registerAdminAddon(
  input: AdminAddonRegisterInput,
): Promise<{ ok: true; data: AdminAddon } | { ok: false; error: string }> {
  if (isForceMock()) {
    const addon: AdminAddon = {
      id: `addon-${Date.now()}`,
      ...input,
      iconUrl: input.iconUrl || null,
      status: 'DRAFT',
      currentVersion: '0.0.0',
      bundleSizeBytes: 0,
      moderationNote: null,
      defaultConfigJson: null,
      enabledByDefault: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockAddons = [addon, ...mockAddons];
    return { ok: true, data: addon };
  }
  try {
    const data = await sendJson<AdminAddon>('/api/admin/addons', 'POST', input);
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('admin:adminApiErrors.registrationFailed'),
    };
  }
}

export type AdminAddonPatchInput = Pick<
  AdminAddonRegisterInput,
  'name' | 'description' | 'authorName' | 'categories' | 'iconUrl'
>;

/** `PATCH /api/admin/addons/:id` (tahti-org `PatchAddonSchema`): every
 * field is sent; slug and scope can't change after registering. */
export async function updateAdminAddon(
  id: string,
  input: AdminAddonPatchInput,
): Promise<{ ok: true; data: AdminAddon } | { ok: false; error: string }> {
  const body = {
    name: input.name.trim(),
    description: input.description.trim(),
    authorName: input.authorName.trim(),
    categories: input.categories,
    ...(input.iconUrl?.trim() ? { iconUrl: input.iconUrl.trim() } : {}),
  };
  if (isForceMock()) {
    const existing = mockAddons.find((addon) => addon.id === id);
    if (!existing) {
      return { ok: false, error: i18n.t('web:batch58.addonNotFound') };
    }
    const updated: AdminAddon = {
      ...existing,
      ...body,
      iconUrl: body.iconUrl ?? existing.iconUrl,
      updatedAt: new Date().toISOString(),
    };
    mockAddons = mockAddons.map((addon) => (addon.id === id ? updated : addon));
    return { ok: true, data: updated };
  }
  try {
    const data = await sendJson<AdminAddon>(
      `/api/admin/addons/${encodeURIComponent(id)}`,
      'PATCH',
      body,
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('admin:adminApiErrors.updateFailed'),
    };
  }
}

/** Permanent: tahti-org removes the add-on with its versions and installs
 * (FK cascade). Disable is the reversible option. */
export async function deleteAdminAddon(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    if (!mockAddons.some((addon) => addon.id === id)) {
      return { ok: false, error: i18n.t('web:batch58.addonNotFound') };
    }
    mockAddons = mockAddons.filter((addon) => addon.id !== id);
    mockInstallsBySurface = Object.fromEntries(
      Object.entries(mockInstallsBySurface).map(([surface, list]) => [
        surface,
        list.filter((install) => install.widget.id !== id),
      ]),
    );
    return { ok: true };
  }
  return mutate(`/api/admin/addons/${encodeURIComponent(id)}`, 'DELETE');
}

function mockModerate(
  id: string,
  status: AdminAddonStatus,
  moderationNote: string | null,
): { ok: true; data: AdminAddon } | { ok: false; error: string } {
  const existing = mockAddons.find((addon) => addon.id === id);
  if (!existing) {
    return { ok: false, error: i18n.t('web:batch58.addonNotFound') };
  }
  const updated: AdminAddon = {
    ...existing,
    status,
    moderationNote,
    updatedAt: new Date().toISOString(),
  };
  mockAddons = mockAddons.map((addon) => (addon.id === id ? updated : addon));
  return { ok: true, data: updated };
}

export async function approveAdminAddon(
  id: string,
  moderationNote?: string,
): Promise<{ ok: true; data: AdminAddon } | { ok: false; error: string }> {
  if (isForceMock()) {
    return mockModerate(id, 'APPROVED', moderationNote ?? null);
  }
  try {
    const data = await sendJson<AdminAddon>(
      `/api/admin/addons/${encodeURIComponent(id)}/approve`,
      'POST',
      moderationNote ? { moderationNote } : {},
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('admin:adminApiErrors.approveFailed'),
    };
  }
}

export async function rejectAdminAddon(
  id: string,
  moderationNote: string,
): Promise<{ ok: true; data: AdminAddon } | { ok: false; error: string }> {
  if (isForceMock()) {
    return mockModerate(id, 'REJECTED', moderationNote);
  }
  try {
    const data = await sendJson<AdminAddon>(
      `/api/admin/addons/${encodeURIComponent(id)}/reject`,
      'POST',
      { moderationNote },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('admin:adminApiErrors.rejectFailed'),
    };
  }
}

export async function disableAdminAddon(
  id: string,
  moderationNote?: string,
): Promise<{ ok: true; data: AdminAddon } | { ok: false; error: string }> {
  if (isForceMock()) {
    return mockModerate(id, 'DISABLED', moderationNote ?? null);
  }
  try {
    const data = await sendJson<AdminAddon>(
      `/api/admin/addons/${encodeURIComponent(id)}/disable`,
      'POST',
      moderationNote ? { moderationNote } : {},
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('admin:adminApiErrors.disableFailed'),
    };
  }
}

export const ADDON_BUNDLE_MAX_BYTES = 2 * 1024 * 1024;
export const ADDON_VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

export type AdminAddonPublishInput = {
  version: string;
  changelog?: string;
  file: File;
};

/** Three steps against `../tahti-org` apps/api/src/routes/admin/addons.ts:
 * `prepare-upload` presigns a PUT for `<slug>/<version>`, the bundle goes
 * straight to storage, then `publish-version` validates it as an ES module,
 * records the hash and moves the add-on to PENDING for review. */
export async function publishAdminAddonVersion(
  id: string,
  input: AdminAddonPublishInput,
): Promise<{ ok: true; data: AdminAddon } | { ok: false; error: string }> {
  const version = input.version.trim();
  if (!ADDON_VERSION_PATTERN.test(version)) {
    return { ok: false, error: i18n.t('web:batch58.versionFormat') };
  }
  if (input.file.size === 0) {
    return { ok: false, error: i18n.t('web:batch58.bundleEmpty') };
  }
  if (input.file.size > ADDON_BUNDLE_MAX_BYTES) {
    return { ok: false, error: i18n.t('web:batch58.bundleTooLarge') };
  }
  const changelog = input.changelog?.trim() || undefined;
  if (isForceMock()) {
    const existing = mockAddons.find((addon) => addon.id === id);
    if (!existing) {
      return { ok: false, error: i18n.t('web:batch58.addonNotFound') };
    }
    if (existing.currentVersion === version) {
      return {
        ok: false,
        error: i18n.t('web:batch58.versionPublished'),
      };
    }
    const updated: AdminAddon = {
      ...existing,
      currentVersion: version,
      bundleSizeBytes: input.file.size,
      status: 'PENDING',
      moderationNote: null,
      updatedAt: new Date().toISOString(),
    };
    mockAddons = mockAddons.map((addon) => (addon.id === id ? updated : addon));
    return { ok: true, data: updated };
  }
  try {
    const path = `/api/admin/addons/${encodeURIComponent(id)}`;
    const prep = await sendJson<{ uploadUrl: string; bundleKey: string }>(
      `${path}/prepare-upload`,
      'POST',
      { version, fileSizeBytes: input.file.size },
    );
    await putToStorage(prep.uploadUrl, input.file, 'application/javascript');
    const data = await sendJson<AdminAddon>(`${path}/publish-version`, 'POST', {
      version,
      ...(changelog ? { changelog } : {}),
    });
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('admin:adminApiErrors.publishFailed'),
    };
  }
}

export async function setAdminAddonEnabledByDefault(
  id: string,
  enabledByDefault: boolean,
): Promise<{ ok: true; data: AdminAddon } | { ok: false; error: string }> {
  if (isForceMock()) {
    const existing = mockAddons.find((addon) => addon.id === id);
    if (!existing) {
      return { ok: false, error: i18n.t('web:batch58.addonNotFound') };
    }
    const updated: AdminAddon = { ...existing, enabledByDefault };
    mockAddons = mockAddons.map((addon) => (addon.id === id ? updated : addon));
    return { ok: true, data: updated };
  }
  try {
    const data = await sendJson<AdminAddon>(
      `/api/admin/addons/${encodeURIComponent(id)}/enabled-by-default`,
      'POST',
      { enabledByDefault },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('admin:adminApiErrors.updateFailed'),
    };
  }
}

export async function setAdminAddonDefaultConfig(
  id: string,
  defaultConfigJson: Record<string, unknown> | null,
): Promise<{ ok: true; data: AdminAddon } | { ok: false; error: string }> {
  if (isForceMock()) {
    const existing = mockAddons.find((addon) => addon.id === id);
    if (!existing) {
      return { ok: false, error: i18n.t('web:batch58.addonNotFound') };
    }
    const updated: AdminAddon = { ...existing, defaultConfigJson };
    mockAddons = mockAddons.map((addon) => (addon.id === id ? updated : addon));
    return { ok: true, data: updated };
  }
  try {
    const data = await sendJson<AdminAddon>(
      `/api/admin/addons/${encodeURIComponent(id)}/default-config`,
      'POST',
      { defaultConfigJson },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('admin:adminApiErrors.updateFailed'),
    };
  }
}

// ── ADMIN-scope installs (shared surfaces, e.g. the homepage) ──────────────
// Separate from enabledByDefault/defaultConfigJson above: an install is an
// explicit "this widget renders on this specific surface, at this position,
// with this per-install config override" row (`AddonInstall` with
// `adminSurface` set), matching `/api/admin/addons/installs*` in
// `../tahti-org`'s apps/api/src/routes/admin/addons.ts. `surface` is a free
// string server-side; 'homepage' is the only one with a public renderer
// today (`GET /api/v1/addons/homepage`).

export type AdminAddonInstallWidget = Pick<
  AdminAddon,
  | 'id'
  | 'slug'
  | 'name'
  | 'description'
  | 'authorName'
  | 'categories'
  | 'iconUrl'
  | 'currentVersion'
>;

export type AdminAddonInstall = {
  id: string;
  widget: AdminAddonInstallWidget;
  position: number;
  enabled: boolean;
  configJson: unknown;
  createdAt: string;
};

function toInstallWidget(addon: AdminAddon): AdminAddonInstallWidget {
  return {
    id: addon.id,
    slug: addon.slug,
    name: addon.name,
    description: addon.description,
    authorName: addon.authorName,
    categories: addon.categories,
    iconUrl: addon.iconUrl,
    currentVersion: addon.currentVersion,
  };
}

let mockInstallsBySurface: Record<string, AdminAddonInstall[]> = {
  homepage: [
    {
      id: 'install-platform-pulse-homepage',
      widget: toInstallWidget(
        MOCK_ADDONS.find((addon) => addon.slug === 'platform-pulse')!,
      ),
      position: 0,
      enabled: true,
      configJson: {},
      createdAt: '2026-08-10T00:00:00.000Z',
    },
  ],
};

export async function fetchAdminAddonInstalls(
  surface: string,
): Promise<{ data: AdminAddonInstall[]; meta: FetchMeta }> {
  if (isForceMock()) {
    const list = [...(mockInstallsBySurface[surface] ?? [])].sort(
      (a, b) => a.position - b.position,
    );
    return { data: list, meta: { source: 'mock', reason: 'VITE_FORCE_MOCK' } };
  }
  try {
    const data = await getJson<{ installs: AdminAddonInstall[] }>(
      `/api/admin/addons/installs?surface=${encodeURIComponent(surface)}`,
    );
    return { data: data.installs, meta: { source: 'api' } };
  } catch (err) {
    return { data: [], meta: failMeta(err) };
  }
}

export async function createAdminAddonInstall(
  widgetId: string,
  surface: string,
): Promise<
  { ok: true; data: AdminAddonInstall } | { ok: false; error: string }
> {
  if (isForceMock()) {
    const widget = mockAddons.find((addon) => addon.id === widgetId);
    if (!widget || widget.scope !== 'ADMIN' || widget.status !== 'APPROVED') {
      return { ok: false, error: i18n.t('web:batch58.widgetNotFound') };
    }
    const list = mockInstallsBySurface[surface] ?? [];
    if (list.some((install) => install.widget.id === widgetId)) {
      return { ok: false, error: i18n.t('web:batch58.alreadyInstalled') };
    }
    const install: AdminAddonInstall = {
      id: `install-${Date.now()}`,
      widget: toInstallWidget(widget),
      position: list.length,
      enabled: true,
      configJson: widget.defaultConfigJson ?? {},
      createdAt: new Date().toISOString(),
    };
    mockInstallsBySurface = {
      ...mockInstallsBySurface,
      [surface]: [...list, install],
    };
    return { ok: true, data: install };
  }
  try {
    const data = await sendJson<AdminAddonInstall>(
      '/api/admin/addons/installs',
      'POST',
      { widgetId, surface },
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('admin:adminApiErrors.installFailed'),
    };
  }
}

export async function patchAdminAddonInstall(
  id: string,
  surface: string,
  patch: {
    enabled?: boolean;
    position?: number;
    configJson?: Record<string, unknown>;
  },
): Promise<
  { ok: true; data: AdminAddonInstall } | { ok: false; error: string }
> {
  if (isForceMock()) {
    const list = mockInstallsBySurface[surface] ?? [];
    const existing = list.find((install) => install.id === id);
    if (!existing) {
      return { ok: false, error: i18n.t('web:batch58.installNotFound') };
    }
    const updated: AdminAddonInstall = { ...existing, ...patch };
    mockInstallsBySurface = {
      ...mockInstallsBySurface,
      [surface]: list.map((install) => (install.id === id ? updated : install)),
    };
    return { ok: true, data: updated };
  }
  try {
    const data = await sendJson<AdminAddonInstall>(
      `/api/admin/addons/installs/${encodeURIComponent(id)}`,
      'PATCH',
      patch,
    );
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : i18n.t('admin:adminApiErrors.updateFailed'),
    };
  }
}

export async function deleteAdminAddonInstall(
  id: string,
  surface: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isForceMock()) {
    const list = mockInstallsBySurface[surface] ?? [];
    if (!list.some((install) => install.id === id)) {
      return { ok: false, error: i18n.t('web:batch58.installNotFound') };
    }
    mockInstallsBySurface = {
      ...mockInstallsBySurface,
      [surface]: list.filter((install) => install.id !== id),
    };
    return { ok: true };
  }
  return mutate(
    `/api/admin/addons/installs/${encodeURIComponent(id)}`,
    'DELETE',
  );
}
