import { requestJson } from '../../api/client-request';
import { isForceMock } from '../../api/mode';
import { webT } from '../../lib/webT';
import type {
  ExportProvider,
  ExportStatusResult,
  ExportSubmitResult,
} from './provider';

export const revelatorExportProvider: ExportProvider = {
  id: 'revelator',
  label: 'Revelator / DSP delivery',
  behavioral: true,
  async submit(releaseId: string): Promise<ExportSubmitResult> {
    if (isForceMock()) {
      return { ok: true, status: 'pending' };
    }
    try {
      const { data } = await requestJson<{ revelatorStatus?: string }>(
        `/api/me/releases/${encodeURIComponent(releaseId)}/revelator/submit`,
        { method: 'POST' },
      );
      return { ok: true, status: data.revelatorStatus ?? 'pending' };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error ? err.message : webT()('apiErrors.submitFailed'),
      };
    }
  },
  async status(releaseId: string): Promise<ExportStatusResult> {
    if (isForceMock()) {
      return {
        ok: true,
        revelatorId: 'mock-revelator',
        revelatorStatus: 'pending',
        title: 'Mock release',
      };
    }
    try {
      const { data } = await requestJson<{
        revelatorId: string | null;
        revelatorStatus: string | null;
        title: string;
      }>(`/api/me/releases/${encodeURIComponent(releaseId)}/revelator`);
      return {
        ok: true,
        revelatorId: data.revelatorId,
        revelatorStatus: data.revelatorStatus,
        title: data.title,
      };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error ? err.message : webT()('apiErrors.statusFailed'),
      };
    }
  },
};
