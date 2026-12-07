import { isForceMock } from './mode';
import { requestJson, RequestJsonError } from './request-json';

export const ROW_PEAKS_BATCH = 60;
const FALLBACK_LIMIT = 30;
const FALLBACK_CONCURRENCY = 4;

let batchRouteMissing = false;

async function fetchOnePeaks(id: string): Promise<number[] | null> {
  try {
    const { data } = await requestJson<{ peaks?: number[] | null }>(
      `/api/reactions/track/${encodeURIComponent(id)}`,
    );
    return data.peaks?.length ? data.peaks : null;
  } catch {
    return null;
  }
}

async function fetchPeaksOneByOne(
  ids: readonly string[],
): Promise<Record<string, number[]>> {
  const out: Record<string, number[]> = {};
  const queue = ids.slice(0, FALLBACK_LIMIT);
  const worker = async () => {
    for (let id = queue.shift(); id; id = queue.shift()) {
      const peaks = await fetchOnePeaks(id);
      if (peaks) {
        out[id] = peaks;
      }
    }
  };
  await Promise.all(
    Array.from({ length: FALLBACK_CONCURRENCY }, () => worker()),
  );
  return out;
}

/** Row waveforms for public sound ids, keyed by id. Ids without a waveform
 * are left out. Uses the batch route and falls back to one request per track
 * (first 30) on an API that does not have it yet. */
export async function fetchTrackRowPeaks(
  ids: readonly string[],
): Promise<Record<string, number[]>> {
  if (ids.length === 0 || isForceMock()) {
    return {};
  }
  if (batchRouteMissing) {
    return fetchPeaksOneByOne(ids);
  }
  const out: Record<string, number[]> = {};
  for (let start = 0; start < ids.length; start += ROW_PEAKS_BATCH) {
    const chunk = ids.slice(start, start + ROW_PEAKS_BATCH);
    try {
      const { data } = await requestJson<{ peaks: Record<string, number[]> }>(
        `/api/v1/tracks/peaks?ids=${chunk.map(encodeURIComponent).join(',')}`,
      );
      Object.assign(out, data.peaks);
    } catch (err) {
      if (err instanceof RequestJsonError && err.status === 404) {
        batchRouteMissing = true;
        return { ...out, ...(await fetchPeaksOneByOne(ids.slice(start))) };
      }
    }
  }
  return out;
}

export function resetTrackRowPeaksForTests(): void {
  batchRouteMissing = false;
}
