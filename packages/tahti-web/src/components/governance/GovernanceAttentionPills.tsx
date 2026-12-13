import { useTranslation } from '@tahti-player/i18n';
import { Badge } from '@tahti-player/ui';

type GovernanceAttentionPillsProps = {
  needVote: number;
  openMotions: number;
  topicsNotVoted: number;
};

export function GovernanceAttentionPills({
  needVote,
  openMotions,
  topicsNotVoted,
}: GovernanceAttentionPillsProps) {
  const { t } = useTranslation(['web', 'governance']);
  return (
    <ul
      className="flex flex-wrap gap-1.5"
      data-testid="governance-attention-pills"
    >
      <li>
        <Badge variant="pill" color={needVote > 0 ? 'red' : 'secondary'}>
          {t('governance:governanceViewBatch30.needYourVote', {
            count: needVote,
          })}
        </Badge>
      </li>
      <li>
        <Badge variant="pill" color="secondary">
          {t('governance:governanceViewBatch30.openMotionCount', {
            count: openMotions,
          })}
        </Badge>
      </li>
      <li>
        <Badge
          variant="pill"
          color={topicsNotVoted > 0 ? 'purple' : 'secondary'}
        >
          {t('governance:governanceViewBatch30.topicsNotVotedCount', {
            count: topicsNotVoted,
          })}
        </Badge>
      </li>
    </ul>
  );
}
