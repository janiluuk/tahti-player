import { allowMockFallback, isStudioMock } from './mode';
import { requestJson } from './request-json';

export type ExportPluginProviderRow = {
  contractVersion: 1;
  id: string;
  name: string;
  description: string;
  capabilities: { submit: boolean; status: boolean; webhook: boolean };
  submitPath: string | null;
  statusPath: string | null;
  webhookPath: string | null;
};

const MOCK_EXPORT_PLUGINS: ExportPluginProviderRow[] = [
  {
    contractVersion: 1,
    id: 'revelator',
    name: 'Revelator',
    description: 'DSP delivery via Revelator (submit / status / webhook).',
    capabilities: { submit: true, status: true, webhook: true },
    submitPath: '/api/me/releases/:id/revelator/submit',
    statusPath: '/api/me/releases/:id/revelator',
    webhookPath: '/api/webhooks/export/revelator',
  },
];

export async function fetchExportPlugins(): Promise<{
  data: ExportPluginProviderRow[];
  source: 'api' | 'mock';
}> {
  if (isStudioMock()) {
    return { data: MOCK_EXPORT_PLUGINS, source: 'mock' };
  }
  try {
    const { data: json } = await requestJson<{
      providers?: ExportPluginProviderRow[];
    }>('/api/me/export-plugins');
    return {
      data: Array.isArray(json.providers) ? json.providers : [],
      source: 'api',
    };
  } catch (err) {
    if (allowMockFallback()) {
      return { data: MOCK_EXPORT_PLUGINS, source: 'mock' };
    }
    throw err instanceof Error ? err : new Error('export-plugins fetch failed');
  }
}
