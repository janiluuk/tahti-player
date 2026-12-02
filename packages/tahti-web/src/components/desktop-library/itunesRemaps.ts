import type { NativeRootMapping } from '../../lib/nativeLibrary';

const STORAGE_KEY = 'tahti.itunesImport.remaps';

const isMapping = (value: unknown): value is NativeRootMapping =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as NativeRootMapping).from === 'string' &&
  typeof (value as NativeRootMapping).to === 'string';

/** Folder remaps from the last confirmed iTunes import, offered again next time. */
export function loadSavedRemaps(): NativeRootMapping[] {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? '[]',
    );
    return Array.isArray(parsed) ? parsed.filter(isMapping) : [];
  } catch {
    return [];
  }
}

export function saveRemaps(mappings: NativeRootMapping[]): void {
  try {
    if (mappings.length) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mappings));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Remembering remaps is a convenience; the import itself already ran.
  }
}
