/**
 * Grafana on vimage6 — public URL and dashboard UIDs from
 * tahti-org/ops/monitoring/vimage6/README.md.
 */

import { adminT } from './webT';

/** The Admin → Monitoring embed needs this origin in tahti-web's CSP
 * `frame-src` (deploy/nginx.conf); a custom `VITE_GRAFANA_URL` must be added
 * there too. */
export const GRAFANA_BASE_URL =
  import.meta.env.VITE_GRAFANA_URL?.replace(/\/$/, '') ||
  'https://grafana.tahti.live';

/** Unauthenticated JSON health endpoint, used to tell "Grafana is down" apart
 * from "the embed is waiting for a sign-in". */
export function grafanaHealthUrl(): string {
  return `${GRAFANA_BASE_URL}/api/health`;
}

export type GrafanaDashboard = {
  uid: string;
  title: string;
  description: string;
};

type DashboardKey = 'vital' | 'overview' | 'infrastructure' | 'docker';

function dashboard(
  key: DashboardKey,
  uid: string,
): GrafanaDashboard & { uid: string } {
  return {
    uid,
    get title() {
      return adminT()(`admin:grafanaMonitoring.dashboards.${key}.title`);
    },
    get description() {
      return adminT()(`admin:grafanaMonitoring.dashboards.${key}.description`);
    },
  };
}

/** Titles and descriptions are getters, so they follow a language switch. */
export const GRAFANA_DASHBOARDS = {
  vital: dashboard('vital', 'tahti-vital-services'),
  overview: dashboard('overview', 'tahti-overview'),
  infrastructure: dashboard('infrastructure', 'tahti-infrastructure'),
  docker: dashboard('docker', 'vimage-docker-os-metrics'),
} as const satisfies Record<string, GrafanaDashboard>;

export type MonitoringService = {
  id: string;
  label: string;
  /** Substring matched against Loki `service` / container name. */
  logService: string;
  grafana: {
    dashboard: keyof typeof GRAFANA_DASHBOARDS;
    note?: string;
  };
  description: string;
};

type ServiceId =
  | 'api'
  | 'web'
  | 'worker'
  | 'chat'
  | 'icecast'
  | 'minio'
  | 'postgres'
  | 'redis';

function service(
  id: ServiceId,
  label: string,
  dashboard: keyof typeof GRAFANA_DASHBOARDS,
): MonitoringService {
  return {
    id,
    label,
    logService: id,
    grafana: {
      dashboard,
      get note() {
        return adminT()(`admin:grafanaMonitoring.services.${id}.note`);
      },
    },
    get description() {
      return adminT()(`admin:grafanaMonitoring.services.${id}.description`);
    },
  };
}

/** Labels are product names; notes and descriptions are translated getters. */
export const MONITORING_SERVICES: MonitoringService[] = [
  service('api', 'API', 'vital'),
  service('web', 'Web / beta', 'vital'),
  service('worker', 'Workers', 'docker'),
  service('chat', 'Chat (Centrifugo)', 'vital'),
  service('icecast', 'Icecast / Liquidsoap', 'vital'),
  service('minio', 'MinIO', 'vital'),
  service('postgres', 'Postgres', 'infrastructure'),
  service('redis', 'Redis', 'infrastructure'),
];

function withQuery(
  path: string,
  params: Record<string, string | undefined>,
): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value != null && value !== '') {
      qs.set(key, value);
    }
  }
  const q = qs.toString();
  return q ? `${path}?${q}` : path;
}

export function grafanaDashboardUrl(
  uid: string,
  opts: { kiosk?: boolean; from?: string; to?: string } = {},
): string {
  return withQuery(`${GRAFANA_BASE_URL}/d/${uid}`, {
    orgId: '1',
    from: opts.from ?? 'now-6h',
    to: opts.to ?? 'now',
    ...(opts.kiosk ? { kiosk: 'tv', theme: 'dark' } : {}),
  });
}

export function grafanaDashboardEmbedUrl(uid: string): string {
  return grafanaDashboardUrl(uid, { kiosk: true });
}

/** Grafana Explore with LogQL for the Tahti Loki job (datasource resolved by name). */
export function grafanaExploreLogsUrl(serviceFilter?: string): string {
  const expr = serviceFilter
    ? `{job="tahti", service=~".*${serviceFilter}.*"}`
    : '{job="tahti"}';
  const left = {
    datasource: 'Loki',
    queries: [
      {
        refId: 'A',
        expr,
        queryType: 'range',
      },
    ],
    range: { from: 'now-1h', to: 'now' },
  };
  return withQuery(`${GRAFANA_BASE_URL}/explore`, {
    orgId: '1',
    left: JSON.stringify(left),
  });
}
