import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/;
const SOURCE_EXTENSIONS = /\.(ts|tsx|mts|mjs|js|jsx)$/;
const SKIP_DIRS = new Set([
  'node_modules',
  'dist',
  'build',
  '.turbo',
  'locales',
]);

/**
 * Key prefixes built at runtime from data (e.g. `t(\`helpHub.groups.${id}\`)`)
 * that the template-literal scan cannot see, or that it sees under a different
 * spelling. Every key under one of these counts as used.
 */
export const DYNAMIC_KEY_ALLOWLIST = [
  // lib/seo.ts childTitle(): `${childNamespace}.${camel}` page titles.
  'studio.',
  'adminPages.',
];

/**
 * @param {unknown} value
 * @param {string} [prefix]
 * @returns {string[]}
 */
export function collectKeys(value, prefix = '') {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.entries(value).flatMap(([key, nested]) =>
      collectKeys(nested, prefix ? `${prefix}.${key}` : key),
    );
  }
  return prefix ? [prefix] : [];
}

/**
 * Prefixes of keys built from template literals: `` `sortSounds.mode.${m}` ``
 * yields `sortSounds.mode.` and `` `library.tab${name}` `` yields `library.tab`.
 *
 * @param {string} source
 * @returns {string[]}
 */
export function findDynamicPrefixes(source) {
  const prefixes = new Set();
  for (const match of source.matchAll(
    /`(?:web:|admin:|studio:)?([A-Za-z0-9_]+(?:\.[A-Za-z0-9_]*)+)\$\{/g,
  )) {
    prefixes.add(match[1]);
  }
  return [...prefixes];
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * @param {{ keys: string[]; source: string; allowlist?: string[] }} input
 * @returns {string[]} keys (without a namespace prefix) that no source references.
 */
export function findUnusedWebKeys({
  keys,
  source,
  allowlist = DYNAMIC_KEY_ALLOWLIST,
}) {
  const dynamic = [...findDynamicPrefixes(source), ...allowlist];
  const quotedTokens = new Set();
  for (const match of source.matchAll(
    /['"`](?:web:|admin:|studio:)?([A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+)['"`]/g,
  )) {
    quotedTokens.add(match[1]);
  }
  return keys.filter((key) => {
    const base = key.replace(PLURAL_SUFFIX, '');
    if (quotedTokens.has(key) || quotedTokens.has(base)) {
      return false;
    }
    if (dynamic.some((prefix) => base.startsWith(prefix))) {
      return false;
    }
    return !new RegExp(`['"\`:]${escapeRegExp(base)}['"\`]`).test(source);
  });
}

/**
 * @param {string} dir
 * @returns {string[]}
 */
export function listSourceFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) {
      continue;
    }
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      files.push(...listSourceFiles(path));
    } else if (SOURCE_EXTENSIONS.test(entry)) {
      files.push(path);
    }
  }
  return files;
}

/**
 * @param {string} repoRoot
 * @returns {string[]} unused keys qualified by namespace (`web.x`, `admin.y`, `studio.z`)
 */
export function reportUnusedWebKeys(repoRoot) {
  const packagesDir = join(repoRoot, 'packages');
  const sourceDirs = readdirSync(packagesDir)
    .map((name) => join(packagesDir, name, 'src'))
    .filter((dir) => {
      try {
        return statSync(dir).isDirectory();
      } catch {
        return false;
      }
    });
  const source = sourceDirs
    .flatMap(listSourceFiles)
    .map((file) => readFileSync(file, 'utf8'))
    .join('\n');
  const locales = join(packagesDir, 'i18n/src/locales');
  const catalogs = {
    web: JSON.parse(readFileSync(join(locales, 'en_US.json'), 'utf8')).web,
    admin: JSON.parse(readFileSync(join(locales, 'admin/en_US.json'), 'utf8')),
    studio: JSON.parse(
      readFileSync(join(locales, 'studio/en_US.json'), 'utf8'),
    ),
  };
  return Object.entries(catalogs).flatMap(([namespace, catalog]) =>
    findUnusedWebKeys({ keys: collectKeys(catalog), source }).map(
      (key) => `${namespace}.${key}`,
    ),
  );
}

const STUDIO_SOURCE =
  /^packages\/tahti-web\/src\/(views\/studio\/|api\/studio\/)/;

/** Shared components and helpers that only Studio routes render (checked
 * 2026-12-07 after the Studio i18n split), so their `studio:` keys load. */
export const STUDIO_SURFACE_FILES = new Set([
  'packages/tahti-web/src/api/release-track-versions.ts',
  'packages/tahti-web/src/api/revenue.ts',
  'packages/tahti-web/src/components/AddToMusicActions.tsx',
  'packages/tahti-web/src/components/AddToReleasePanel.tsx',
  'packages/tahti-web/src/components/ChannelAnnouncementsPanel.tsx',
  'packages/tahti-web/src/components/ChannelRadioPlaylistPanel.tsx',
  'packages/tahti-web/src/components/ChannelStoreEditor.tsx',
  'packages/tahti-web/src/components/CoverArtGenerator.tsx',
  'packages/tahti-web/src/components/EmbedTrackRow.tsx',
  'packages/tahti-web/src/components/FanSubscriptionStats.tsx',
  'packages/tahti-web/src/components/FanTiersEditor.tsx',
  'packages/tahti-web/src/components/FingerprintTrackPanel.tsx',
  'packages/tahti-web/src/components/ImageUrlForm.tsx',
  'packages/tahti-web/src/components/ImportJobsPanel.tsx',
  'packages/tahti-web/src/components/MultitrackTimeline.tsx',
  'packages/tahti-web/src/components/MusicBrainzRegisterPrompt.tsx',
  'packages/tahti-web/src/components/ObsPresetButton.tsx',
  'packages/tahti-web/src/components/PinnedAnnouncementsPanel.tsx',
  'packages/tahti-web/src/components/ProfileOrderDialog.tsx',
  'packages/tahti-web/src/components/PurchaseOrdersList.tsx',
  'packages/tahti-web/src/components/PurchaseTiersEditor.tsx',
  'packages/tahti-web/src/components/ReleaseTracksToRotation.tsx',
  'packages/tahti-web/src/components/SignalCheckWidget.tsx',
  'packages/tahti-web/src/components/SoundCloudEmbedsPanel.tsx',
  'packages/tahti-web/src/components/SoundUploadLeaveGuard.tsx',
  'packages/tahti-web/src/components/SoundUploadProgress.tsx',
  'packages/tahti-web/src/components/StashFilesPanel.tsx',
  'packages/tahti-web/src/components/StemMixer.tsx',
  'packages/tahti-web/src/components/StudioCollectionMoreMenu.tsx',
  'packages/tahti-web/src/components/StudioGate.tsx',
  'packages/tahti-web/src/components/StudioRadioSubmissionPanel.tsx',
  'packages/tahti-web/src/components/StudioSoundRowMenu.tsx',
  'packages/tahti-web/src/components/TrackInsightsPanel.tsx',
  'packages/tahti-web/src/components/channel-clips/ClipEditorDialog.tsx',
  'packages/tahti-web/src/components/channel-clips/VoiceRecorder.tsx',
  'packages/tahti-web/src/components/library/SubscribedCollections.tsx',
  'packages/tahti-web/src/components/moderation/ChannelChatSettings.tsx',
  'packages/tahti-web/src/components/moderation/ChannelModeratorsPanel.tsx',
  'packages/tahti-web/src/components/moderation/ChatAccessPanel.tsx',
  'packages/tahti-web/src/content/collectionStyles.ts',
  'packages/tahti-web/src/lib/canvas-designer/design-presets.ts',
  'packages/tahti-web/src/lib/canvas-designer/palette.ts',
  'packages/tahti-web/src/lib/newsletterDelivery.ts',
  'packages/tahti-web/src/lib/referrerSourceLabel.ts',
  'packages/tahti-web/src/lib/revenueOrders.ts',
  'packages/tahti-web/src/lib/stemsToMultitrack.ts',
  'packages/tahti-web/src/lib/takeMetamorph.ts',
  'packages/tahti-web/src/views/LibraryEmbedsView.tsx',
  'packages/tahti-web/src/views/settings/panels/BroadcastPanel.tsx',
  'packages/tahti-web/src/views/settings/panels/GrantReportAttributionToggle.tsx',
  'packages/tahti-web/src/views/settings/panels/channelRenameNote.ts',
]);

/**
 * `studio:` keys a source file under `files` mentions. A key used outside
 * the Studio source dirs only works if that surface loads the namespace
 * first, so each such file has to be listed on purpose.
 *
 * @param {Record<string, string>} files repo-relative path -> source
 * @returns {string[]} paths outside Studio sources that use `studio:` keys
 */
export function findStudioKeyUsesOutsideStudio(files) {
  return Object.entries(files)
    .filter(
      ([path, source]) =>
        !STUDIO_SOURCE.test(path) &&
        !STUDIO_SURFACE_FILES.has(path) &&
        !/\.(test|spec|stories)\.(ts|tsx)$/.test(path) &&
        /['"`]studio:[A-Za-z0-9_]+\./.test(source),
    )
    .map(([path]) => path)
    .sort();
}

/**
 * @param {string} repoRoot
 * @returns {string[]}
 */
export function listStudioKeyUsesOutsideStudio(repoRoot) {
  const packagesDir = join(repoRoot, 'packages');
  const files = {};
  for (const name of readdirSync(packagesDir)) {
    const dir = join(packagesDir, name, 'src');
    try {
      if (!statSync(dir).isDirectory()) {
        continue;
      }
    } catch {
      continue;
    }
    for (const file of listSourceFiles(dir)) {
      const path = relative(repoRoot, file).split('\\').join('/');
      files[path] = readFileSync(file, 'utf8');
    }
  }
  return findStudioKeyUsesOutsideStudio(files);
}
