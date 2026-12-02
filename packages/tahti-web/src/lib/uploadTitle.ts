const MAX_TITLE_LENGTH = 200;

/**
 * Readable track title from an uploaded file's name: `final_mix_v3.wav`
 * becomes "Final mix v3". Drops the extension, browser duplicate markers
 * (`(1)`, `copy`) and a zero-padded track number, reads underscores and
 * joining dashes as spaces, and capitalises the first letter of an
 * all-lowercase name. Versions like `v3` stay, since they tell takes apart.
 */
export function titleFromFilename(filename: string): string {
  const base = filename
    .replace(/^.*[\\/]/, '')
    .replace(/\.[a-z0-9]{1,5}$/i, '');
  const title = base
    .replace(/[\s_-]*\(\d{1,3}\)$/, '')
    .replace(/[\s_-]+copy(?:[\s_-]*\d{1,3})?$/i, '')
    .replace(/_+/g, ' ')
    .replace(/(\S)-+(?=\S)/g, '$1 ')
    .replace(/^0\d{1,2}(?:\s*[-.]\s*|\s+)(?=\S)/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!title) {
    return base.trim() || filename;
  }
  const capitalised =
    title === title.toLowerCase()
      ? title.charAt(0).toLocaleUpperCase() + title.slice(1)
      : title;
  return capitalised.slice(0, MAX_TITLE_LENGTH);
}
