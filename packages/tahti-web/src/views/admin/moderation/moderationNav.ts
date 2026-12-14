import type { ParseKeys } from '@tahti-player/i18n';

type WebKey = ParseKeys<['web', 'admin']>;

export type AdminModerationTabId =
  | 'mail'
  | 'support'
  | 'beta'
  | 'radio-submissions'
  | 'content-reports'
  | 'feature-requests'
  | 'missed-shows'
  | 'rights'
  | 'themes'
  | 'appeals';

export type AdminModerationTabItem = {
  id: AdminModerationTabId;
  labelKey: WebKey;
};

/** One admin page, one tab per review queue — see AdminModerationView. Order
 * mirrors how often the board actually triages these day to day. */
export const ADMIN_MODERATION_TABS: AdminModerationTabItem[] = [
  { id: 'mail', labelKey: 'admin:adminModeration.mail' },
  { id: 'support', labelKey: 'admin:adminModeration.support' },
  { id: 'beta', labelKey: 'admin:adminModeration.beta' },
  {
    id: 'radio-submissions',
    labelKey: 'admin:adminModeration.radioSubmissions',
  },
  { id: 'content-reports', labelKey: 'admin:adminModeration.contentReports' },
  { id: 'feature-requests', labelKey: 'admin:adminModeration.featureRequests' },
  { id: 'missed-shows', labelKey: 'admin:adminModeration.missedShows' },
  { id: 'rights', labelKey: 'admin:adminModeration.rights' },
  { id: 'themes', labelKey: 'admin:adminModeration.themes' },
  { id: 'appeals', labelKey: 'admin:adminModeration.appeals' },
];

export const DEFAULT_ADMIN_MODERATION_TAB: AdminModerationTabId = 'mail';

/** The default queue stays an idle chip until the board picks another queue. */
export function inboxChipSelected(active: AdminModerationTabId): string {
  return active === DEFAULT_ADMIN_MODERATION_TAB ? '' : active;
}

export function isAdminModerationTabId(
  value: string | undefined,
): value is AdminModerationTabId {
  return Boolean(value && ADMIN_MODERATION_TABS.some((t) => t.id === value));
}
