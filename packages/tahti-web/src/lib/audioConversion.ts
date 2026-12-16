export const CONVERSION_TARGETS = ['flac', 'mp3', 'aac'] as const;

export type ConversionTarget = (typeof CONVERSION_TARGETS)[number];

const SOURCE_TIER: Record<string, number> = {
  wav: 3,
  aif: 3,
  aiff: 3,
  flac: 2,
};

const TARGET_TIER: Record<ConversionTarget, number> = {
  flac: 2,
  mp3: 1,
  aac: 1,
};

const LOSSY_TIER = 1;

export function audioFormatOf(
  nameOrFormat: string | null | undefined,
): string | null {
  if (!nameOrFormat) {
    return null;
  }
  const dot = nameOrFormat.lastIndexOf('.');
  const format = (dot >= 0 ? nameOrFormat.slice(dot + 1) : nameOrFormat)
    .trim()
    .toLowerCase();
  return format || null;
}

export function conversionTargetsFor(
  format: string | null | undefined,
): ConversionTarget[] {
  const source = audioFormatOf(format);
  if (!source) {
    return [];
  }
  const tier = SOURCE_TIER[source] ?? LOSSY_TIER;
  return CONVERSION_TARGETS.filter((target) => TARGET_TIER[target] < tier);
}

export function conversionFileName(
  title: string,
  target: ConversionTarget,
): string {
  const stem = title.replace(/[^\w.\- ]+/g, '').trim() || 'track';
  return `${stem}.${target}`;
}
