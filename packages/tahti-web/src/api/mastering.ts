import { isStudioMock } from './mode';
import { DEMO_MP3 } from './playables';
import { requestJson } from './request-json';
import { putToStorage } from './storage-upload';

export type MasteringJobStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'ERROR';

/** The track's latest reference mastering (Matchering, run on the server).
 * The mastered file is a preview until the artist saves it as a version. */
export type MasteringJob = {
  id: string;
  status: MasteringJobStatus;
  referenceName: string | null;
  errorMessage: string | null;
  previewUrl: string | null;
  peaks?: number[] | null;
  versionId: string | null;
  expiresAt: string | null;
  createdAt: string;
};

const MOCK_PEAK_COUNT = 600;

function mockMasteredPeaks(): number[] {
  return Array.from({ length: MOCK_PEAK_COUNT }, (_, i) =>
    Math.min(255, Math.round(178 + 70 * Math.abs(Math.sin(i / 9)))),
  );
}

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const mockJobs = new Map<string, MasteringJob & { readyAt: number }>();

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : '';
}

function soundPath(soundId: string, rest = ''): string {
  return `/api/me/sound/${encodeURIComponent(soundId)}/mastering${rest}`;
}

export async function fetchMastering(
  soundId: string,
): Promise<Result<MasteringJob | null>> {
  if (isStudioMock()) {
    const job = mockJobs.get(soundId);
    if (!job) {
      return { ok: true, data: null };
    }
    if (job.status === 'PROCESSING' && Date.now() >= job.readyAt) {
      job.status = 'READY';
      job.previewUrl = DEMO_MP3;
      job.peaks = mockMasteredPeaks();
      job.expiresAt = new Date(Date.now() + 7 * 86_400_000).toISOString();
    }
    return {
      ok: true,
      data: {
        id: job.id,
        status: job.status,
        referenceName: job.referenceName,
        errorMessage: job.errorMessage,
        previewUrl: job.previewUrl,
        peaks: job.peaks ?? null,
        versionId: job.versionId,
        expiresAt: job.expiresAt,
        createdAt: job.createdAt,
      },
    };
  }
  try {
    const { data } = await requestJson<{ job: MasteringJob | null }>(
      soundPath(soundId),
    );
    return { ok: true, data: data.job };
  } catch (err) {
    return { ok: false, error: errorText(err) };
  }
}

/** Uploads the reference track and starts mastering the track to it. */
export async function startMastering(
  soundId: string,
  reference: File,
): Promise<Result<{ jobId: string }>> {
  const referenceName = reference.name.replace(/\.[^.]+$/, '').slice(0, 120);
  if (isStudioMock()) {
    const id = `mock-master-${Date.now()}`;
    mockJobs.set(soundId, {
      id,
      status: 'PROCESSING',
      referenceName,
      errorMessage: null,
      previewUrl: null,
      versionId: null,
      expiresAt: null,
      createdAt: new Date().toISOString(),
      readyAt: Date.now() + 2500,
    });
    return { ok: true, data: { jobId: id } };
  }
  try {
    const contentType = reference.type || 'audio/mpeg';
    const { data: upload } = await requestJson<{
      key: string;
      uploadUrl: string;
    }>(soundPath(soundId, '/reference'), {
      method: 'POST',
      body: JSON.stringify({
        filename: reference.name,
        contentType,
        sizeBytes: reference.size,
      }),
    });
    await putToStorage(upload.uploadUrl, reference, contentType);
    const { data } = await requestJson<{ jobId: string }>(soundPath(soundId), {
      method: 'POST',
      body: JSON.stringify({ referenceKey: upload.key, referenceName }),
    });
    return { ok: true, data: { jobId: data.jobId } };
  } catch (err) {
    return { ok: false, error: errorText(err) };
  }
}

/** Keeps the mastered preview as a new version of the track. */
export async function saveMastering(
  soundId: string,
  jobId: string,
): Promise<Result<{ versionId: string; versionNumber: number }>> {
  if (isStudioMock()) {
    const job = mockJobs.get(soundId);
    if (job) {
      job.versionId = `mock-version-${jobId}`;
      job.expiresAt = null;
    }
    return {
      ok: true,
      data: { versionId: `mock-version-${jobId}`, versionNumber: 2 },
    };
  }
  try {
    const { data } = await requestJson<{
      versionId: string;
      versionNumber: number;
    }>(soundPath(soundId, `/${encodeURIComponent(jobId)}/save`), {
      method: 'POST',
    });
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: errorText(err) };
  }
}
