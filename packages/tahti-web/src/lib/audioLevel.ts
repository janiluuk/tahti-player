const FREQUENCY_SAMPLE_COUNT = 96;

/** Loudness of the low and mid bins, 0-1. A fixed resting level stands in
 * while no analyser is attached (nothing playing yet). */
export function readAudioLevel(
  analyser: AnalyserNode | null,
  frequencyData: Uint8Array,
): number {
  if (!analyser) {
    return 0.22;
  }
  analyser.getByteFrequencyData(frequencyData as Uint8Array<ArrayBuffer>);
  const sampleCount = Math.min(FREQUENCY_SAMPLE_COUNT, frequencyData.length);
  let total = 0;
  for (let index = 0; index < sampleCount; index += 1) {
    total += frequencyData[index] ?? 0;
  }
  return Math.min(1, total / (sampleCount * 180));
}
