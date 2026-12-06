import type { TFunction } from '@tahti-player/i18n';

import { webT } from '../lib/webT';

/** Archive item content types — mirrors the backend's ChannelSoundItem.contentType
 * enum. Single source of truth for the label shown wherever content type is
 * picked, filtered, or displayed (Discover, admin Files, track/archive
 * editors, radio submission and rotation panels), so a new backend value
 * only needs one line here instead of a hunt across every picker.
 *
 * LIVE and EMBED are backend/system-assigned — nothing in this app ever
 * sets an item's contentType to either, so they're excluded from the
 * editor's picker (`selectableContentTypes`) and only ever shown as a
 * read-only label or filter chip. */
export type ContentTypeId =
  | 'TRACK'
  | 'DJ_SET'
  | 'PODCAST'
  | 'REMIX'
  | 'SHOW'
  | 'EPISODE'
  | 'CLIP'
  | 'LIVE'
  | 'EMBED';

export type ContentTypeOption = {
  id: ContentTypeId;
  label: string;
  selectable: boolean;
};

/** Badge/FilterChips tint for a content type — keeps type filters and row
 * pills visually distinct without spelling the enum. */
export type ContentTypeBadgeColor =
  | 'green'
  | 'cyan'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'purple'
  | 'blue'
  | 'secondary';

const CONTENT_TYPE_BADGE_COLOR: Record<ContentTypeId, ContentTypeBadgeColor> = {
  TRACK: 'blue',
  DJ_SET: 'purple',
  PODCAST: 'orange',
  REMIX: 'cyan',
  SHOW: 'yellow',
  EPISODE: 'green',
  CLIP: 'red',
  LIVE: 'green',
  EMBED: 'secondary',
};

export function contentTypeBadgeColor(
  contentType: string | null | undefined,
): ContentTypeBadgeColor {
  const resolved = resolveContentTypeId(contentType);
  return resolved ? CONTENT_TYPE_BADGE_COLOR[resolved] : 'secondary';
}

export function contentTypes(t: TFunction<'web'>): ContentTypeOption[] {
  return [
    { id: 'LIVE', label: t('contentTypes.liveBroadcast'), selectable: false },
    { id: 'TRACK', label: t('contentTypes.track'), selectable: true },
    { id: 'DJ_SET', label: t('contentTypes.djSet'), selectable: true },
    { id: 'PODCAST', label: t('contentTypes.podcast'), selectable: true },
    { id: 'REMIX', label: t('contentTypes.remix'), selectable: true },
    { id: 'SHOW', label: t('contentTypes.radioShow'), selectable: true },
    { id: 'EPISODE', label: t('contentTypes.episode'), selectable: true },
    { id: 'CLIP', label: t('contentTypes.clip'), selectable: true },
    { id: 'EMBED', label: t('contentTypes.embed'), selectable: false },
  ];
}

/** Options for a content-type editor picker (upload/edit forms) — excludes
 * the backend/system-only values. */
export function selectableContentTypes(
  t: TFunction<'web'>,
): ContentTypeOption[] {
  return contentTypes(t).filter((type) => type.selectable);
}

/** Backend values retired by the content-taxonomy migration, mapped to the
 * current id so older content (created before the rename) keeps a
 * recognizable label instead of falling back to the raw legacy string. */
const LEGACY_CONTENT_TYPE_ALIASES: Record<string, ContentTypeId> = {
  RADIO_SHOW: 'SHOW',
};

/** Normalize a raw/legacy content-type string to a known id, or `null`. */
export function resolveContentTypeId(
  contentType: string | null | undefined,
): ContentTypeId | null {
  if (!contentType) {
    return null;
  }
  const upper = contentType.toUpperCase();
  const resolved = LEGACY_CONTENT_TYPE_ALIASES[upper] ?? upper;
  return contentTypes(webT()).some((type) => type.id === resolved)
    ? (resolved as ContentTypeId)
    : null;
}

function humanizeCode(code: string): string {
  if (!/^[A-Z0-9_]+$/.test(code)) {
    return code;
  }
  const words = code.replace(/_/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function contentTypeLabel(
  contentType: string | null | undefined,
): string {
  if (!contentType) {
    return 'Unknown';
  }
  const resolved = resolveContentTypeId(contentType);
  if (!resolved) {
    return humanizeCode(contentType);
  }
  return (
    contentTypes(webT()).find((type) => type.id === resolved)?.label ??
    contentType
  );
}

/** Discover filter chip ids — groups that expand to one or more backend
 * contentType values. Clip and Embed are never offered here. */
export type DiscoverContentTypeFilterId =
  'TRACK' | 'DJ_SET' | 'PODCAST' | 'LIVE';

const DISCOVER_CONTENT_TYPE_GROUPS: Record<
  DiscoverContentTypeFilterId,
  ContentTypeId[]
> = {
  TRACK: ['TRACK', 'REMIX'],
  DJ_SET: ['DJ_SET'],
  PODCAST: ['PODCAST', 'SHOW', 'EPISODE'],
  LIVE: ['LIVE'],
};

const DISCOVER_FILTER_ORDER: DiscoverContentTypeFilterId[] = [
  'TRACK',
  'DJ_SET',
  'PODCAST',
  'LIVE',
];

/** Chips shown under Discover → Types. Track covers remixes; Podcast covers
 * radio shows and episodes. */
export function discoverContentTypeFilters(
  t: TFunction<'web'>,
): Array<{ id: DiscoverContentTypeFilterId; label: string }> {
  return [
    { id: 'TRACK', label: t('contentTypes.track') },
    { id: 'DJ_SET', label: t('contentTypes.djSet') },
    { id: 'PODCAST', label: t('contentTypes.podcast') },
    { id: 'LIVE', label: t('contentTypes.liveBroadcast') },
  ];
}

function groupForContentType(
  contentType: string,
): DiscoverContentTypeFilterId | null {
  const resolved = resolveContentTypeId(contentType);
  if (!resolved || resolved === 'CLIP' || resolved === 'EMBED') {
    return null;
  }
  if (resolved === 'REMIX') {
    return 'TRACK';
  }
  if (resolved === 'SHOW' || resolved === 'EPISODE') {
    return 'PODCAST';
  }
  if (
    resolved === 'TRACK' ||
    resolved === 'DJ_SET' ||
    resolved === 'PODCAST' ||
    resolved === 'LIVE'
  ) {
    return resolved;
  }
  return null;
}

/** Collapse raw / legacy content-type ids into Discover chip ids. Drops Clip
 * and Embed; maps Remix → Track and Show/Episode → Podcast. */
export function normalizeDiscoverContentTypeFilter(
  types: string[],
): DiscoverContentTypeFilterId[] {
  const selected = new Set<DiscoverContentTypeFilterId>();
  for (const type of types) {
    const group = groupForContentType(type);
    if (group) {
      selected.add(group);
    }
  }
  return DISCOVER_FILTER_ORDER.filter((id) => selected.has(id));
}

/** Expand Discover chip ids to the backend contentTypes query values. */
export function expandDiscoverContentTypes(types: string[]): ContentTypeId[] {
  const expanded: ContentTypeId[] = [];
  for (const group of normalizeDiscoverContentTypeFilter(types)) {
    for (const id of DISCOVER_CONTENT_TYPE_GROUPS[group]) {
      if (!expanded.includes(id)) {
        expanded.push(id);
      }
    }
  }
  return expanded;
}
