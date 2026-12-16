import type { StudioSound } from '../api/studio-types';

export type M3uEntry = {
  rawLine: string;
  title: string;
  artist: string | null;
  durationSec: number | null;
};

export type ParsedM3uPlaylist = {
  suggestedName: string;
  entries: M3uEntry[];
};

export type M3uMatchResult = {
  matched: Array<{ entry: M3uEntry; sound: StudioSound }>;
  unmatched: M3uEntry[];
};

function stripExtension(name: string): string {
  return name.replace(/\.[a-z0-9]{1,6}$/i, '');
}

function basenameFromLine(line: string): string {
  const withoutQuery = line.split(/[?#]/)[0] ?? line;
  const segment = withoutQuery.split(/[\\/]/).pop() ?? withoutQuery;
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function normalizeTitle(value: string): string {
  return stripExtension(value)
    .replace(/^\d{1,3}\s*[-._)]\s*/, '')
    .toLowerCase()
    .replace(/[^a-z0-9\p{L}]+/gu, ' ')
    .trim();
}

function splitArtistTitle(raw: string): {
  artist: string | null;
  title: string;
} {
  const parts = raw.split(/\s+[-–—]\s+/);
  if (parts.length >= 2) {
    const artist = parts[0]!.trim();
    const title = parts.slice(1).join(' - ').trim();
    if (artist && title) {
      return { artist, title };
    }
  }
  return { artist: null, title: raw.trim() };
}

export function parseM3uPlaylist(
  text: string,
  fallbackName: string,
): ParsedM3uPlaylist {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  let suggestedName =
    stripExtension(fallbackName).trim() || 'Imported playlist';
  const entries: M3uEntry[] = [];
  let pendingExtinf: {
    title: string;
    artist: string | null;
    durationSec: number | null;
  } | null = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      continue;
    }
    if (line.startsWith('#PLAYLIST:')) {
      const playlistName = line.slice('#PLAYLIST:'.length).trim();
      if (playlistName) {
        suggestedName = playlistName;
      }
      continue;
    }
    if (line.startsWith('#EXTINF:')) {
      const body = line.slice('#EXTINF:'.length);
      const comma = body.indexOf(',');
      const durPart = comma >= 0 ? body.slice(0, comma).trim() : body.trim();
      const labelPart = comma >= 0 ? body.slice(comma + 1).trim() : '';
      const parsedDur = Number.parseFloat(durPart);
      const durationSec =
        Number.isFinite(parsedDur) && parsedDur >= 0 ? parsedDur : null;
      const { artist, title } = splitArtistTitle(labelPart);
      pendingExtinf = { title, artist, durationSec };
      continue;
    }
    if (line.startsWith('#')) {
      continue;
    }

    const fallbackLabel = stripExtension(basenameFromLine(line)).trim();
    const fallbackSplit = splitArtistTitle(fallbackLabel);
    const title = pendingExtinf?.title || fallbackSplit.title || line;
    const artist = pendingExtinf?.artist ?? fallbackSplit.artist;
    const durationSec = pendingExtinf?.durationSec ?? null;
    entries.push({ rawLine: line, title, artist, durationSec });
    pendingExtinf = null;
  }

  return { suggestedName, entries };
}

export function matchM3uEntries(
  entries: readonly M3uEntry[],
  sounds: readonly StudioSound[],
): M3uMatchResult {
  const byExact = new Map<string, StudioSound>();
  for (const sound of sounds) {
    const key = normalizeTitle(sound.title);
    if (key && !byExact.has(key)) {
      byExact.set(key, sound);
    }
  }

  const matched: Array<{ entry: M3uEntry; sound: StudioSound }> = [];
  const unmatched: M3uEntry[] = [];
  const usedIds = new Set<string>();

  for (const entry of entries) {
    const candidates = [
      normalizeTitle(entry.title),
      entry.artist ? normalizeTitle(`${entry.artist} - ${entry.title}`) : '',
      normalizeTitle(basenameFromLine(entry.rawLine)),
    ].filter(Boolean);

    let found: StudioSound | undefined;
    for (const key of candidates) {
      const hit = byExact.get(key);
      if (hit && !usedIds.has(hit.id)) {
        found = hit;
        break;
      }
    }

    if (found) {
      usedIds.add(found.id);
      matched.push({ entry, sound: found });
    } else {
      unmatched.push(entry);
    }
  }

  return { matched, unmatched };
}
