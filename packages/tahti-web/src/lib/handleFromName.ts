const COMBINING_MARKS = /[̀-ͯ]/g;

/** Strips accents the way the API's `suggestUsernameFromName` does, so
 * "Äänitys" becomes "aanitys" rather than losing the letters. */
function foldToAscii(value: string): string {
  return value.toLowerCase().normalize('NFKD').replace(COMBINING_MARKS, '');
}

/** Handle suggested from a display name: `a-z0-9_-`, at most 32 characters,
 * empty when nothing usable is left (e.g. a name of only emoji). */
export function handleFromName(name: string): string {
  return foldToAscii(name)
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
    .replace(/-+$/, '');
}

/** Cleans a handle as it is typed. Leading and trailing hyphens are kept so
 * the field does not fight the cursor; validation reports them instead. */
export function sanitizeHandleInput(value: string): string {
  return foldToAscii(value)
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]+/g, '')
    .slice(0, 32);
}
