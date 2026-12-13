import {
  FileTextIcon,
  HelpCircleIcon,
  HistoryIcon,
  MessagesSquareIcon,
  ScrollTextIcon,
  VoteIcon,
} from 'lucide-react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

export function LoadErrorCaption({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { t } = useTranslation(['web', 'admin', 'governance']);
  return (
    <p className="text-foreground-secondary mb-2 text-xs" role="status">
      {t('adminCoopText.couldNotRefreshList', { message })}{' '}
      <Button
        variant="plain"
        size="flexible"
        className="inline p-0 text-xs underline underline-offset-2"
        onClick={onRetry}
      >
        {t('governance:governanceViewText.retry')}
      </Button>
    </p>
  );
}

export function quickLinks(t: TFunction<readonly ['web', 'governance']>) {
  return [
    {
      to: '/governance/discussions' as const,
      label: t('governance:governanceView.discussions'),
      icon: MessagesSquareIcon,
    },
    {
      to: '/governance/feature-requests' as const,
      label: t('governance:governanceView.featureRequests'),
      icon: VoteIcon,
    },
    {
      to: '/governance/history' as const,
      label: t('governance:governanceView.closedDecisions'),
      icon: HistoryIcon,
    },
    {
      to: '/transparency' as const,
      label: t('governance:governanceView.transparencyLedger'),
      icon: ScrollTextIcon,
    },
    {
      to: '/governance/documents' as const,
      label: t('governance:governanceGuide.documentsTitle'),
      icon: FileTextIcon,
    },
    {
      to: '/governance/guide' as const,
      label: t('governance:governanceView.governanceHelp'),
      icon: HelpCircleIcon,
    },
  ];
}
