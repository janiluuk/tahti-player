import type { TFunction } from '@tahti-player/i18n';

export type AdminGovernanceTabId =
  | 'overview'
  | 'reports'
  | 'grants'
  | 'agm'
  | 'board'
  | 'discussions'
  | 'records';

const ADMIN_GOVERNANCE_TAB_IDS: readonly AdminGovernanceTabId[] = [
  'overview',
  'reports',
  'grants',
  'agm',
  'board',
  'discussions',
  'records',
];

export type AdminGovernanceTabItem = {
  id: AdminGovernanceTabId;
  label: string;
};

export function adminGovernanceTabs(
  t: TFunction<readonly ['web', 'governance']>,
): AdminGovernanceTabItem[] {
  return [
    { id: 'overview', label: t('governance:governanceNav.overview') },
    { id: 'reports', label: t('governance:governanceNav.annualReports') },
    { id: 'grants', label: t('governance:governanceNav.grants') },
    { id: 'agm', label: t('governance:governanceNav.agm') },
    { id: 'board', label: t('governance:governanceNav.board') },
    { id: 'discussions', label: t('governance:governanceNav.discussions') },
    { id: 'records', label: t('governance:governanceNav.records') },
  ];
}

export function isAdminGovernanceTabId(
  value: string | undefined,
): value is AdminGovernanceTabId {
  return Boolean(
    value && ADMIN_GOVERNANCE_TAB_IDS.includes(value as AdminGovernanceTabId),
  );
}
