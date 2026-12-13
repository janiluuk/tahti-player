import { Link } from '@tanstack/react-router';
import { useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Badge, Button, Input, Textarea } from '@tahti-player/ui';

import {
  patchGovernanceMotion,
  voteOnMotion,
  type MotionComment,
} from '../../api/client';
import type { GovernanceMotion } from '../../api/types';
import { toDatetimeLocalValue } from '../../lib/datetimeLocal';
import { voteChoiceLabel } from '../../lib/governanceLabels';
import { numericDate } from '../../lib/relativeDate';
import { EditIconButton } from '../EditIconButton';
import { MotionDiscussion } from './MotionDiscussion';
import { MotionProposerActions } from './MotionProposerActions';
import { MotionSecondControl } from './MotionSecondControl';

function stateBadge(
  state: string,
  t: TFunction<readonly ['web', 'governance']>,
): {
  color: 'green' | 'orange' | 'secondary';
  label: string;
} {
  if (state === 'OPEN') {
    return {
      color: 'green',
      label: t('governance:governanceLabels.motionStateOpen'),
    };
  }
  if (state === 'CLOSED') {
    return {
      color: 'secondary',
      label: t('governance:governanceLabels.motionStateClosed'),
    };
  }
  if (state === 'DRAFT') {
    return {
      color: 'orange',
      label: t('governance:motionCardBatch34.stateDraft'),
    };
  }
  return { color: 'orange', label: state };
}

function advisoryResultLabel(
  motion: GovernanceMotion,
  t: TFunction<readonly ['web', 'governance']>,
): string | null {
  if (motion.state !== 'CLOSED' || !motion.tally) {
    return null;
  }
  const favoredYes = motion.tally.YES > motion.tally.NO;
  const favoredNo = motion.tally.NO > motion.tally.YES;
  const majority = favoredYes ? 'YES' : favoredNo ? 'NO' : null;
  const result = majority
    ? t('governance:motionCardBatch34.advisoryFavored', {
        choice: voteChoiceLabel(majority, t),
      })
    : t('governance:motionCardBatch34.advisoryNoMajority');
  if (!motion.youVoted || !motion.yourChoice || !majority) {
    return result;
  }
  const won = motion.yourChoice === majority;
  return won
    ? t('governance:motionCardBatch34.votedWithMajority', { result })
    : t('governance:motionCardBatch34.votedWithMinority', { result });
}

function isExpiredMotion(motion: GovernanceMotion): boolean {
  return (
    motion.state === 'OPEN' &&
    Boolean(motion.closeAt) &&
    new Date(motion.closeAt!).getTime() <= Date.now()
  );
}

export function MotionCard({
  motion,
  isBoard,
  memberCount,
  description,
  linkTitle = false,
  defaultExpanded = false,
  preloadedComments,
  onChanged,
}: {
  motion: GovernanceMotion;
  isBoard: boolean;
  memberCount?: number;
  /** Only the detail page passes this — the list view omits descriptions. */
  description?: string;
  /** List view links each title to its detail route; the detail page itself does not. */
  linkTitle?: boolean;
  defaultExpanded?: boolean;
  /** List pages bulk-fetch every visible motion's comments up front
   * (fetchMotionCommentsBulk) and pass the result here so expanding a
   * card doesn't fire its own request. Undefined (not just empty) means
   * "not preloaded" — the card falls back to fetching on expand itself,
   * which is what the standalone detail page still does. */
  preloadedComments?: MotionComment[];
  onChanged: () => void;
}) {
  const { t } = useTranslation(['web', 'governance']);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [voting, setVoting] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(motion.title);
  const [editDescription, setEditDescription] = useState(description ?? '');
  const [editCloseAt, setEditCloseAt] = useState(
    motion.closeAt ? toDatetimeLocalValue(motion.closeAt) : '',
  );
  const [savingEdit, setSavingEdit] = useState(false);

  const expired = isExpiredMotion(motion);
  const badge = expired
    ? {
        color: 'secondary' as const,
        label: t('governance:motionCardFields.expired'),
      }
    : stateBadge(motion.state, t);
  const resultLabel = advisoryResultLabel(motion, t);
  const eligibleVoters = motion.eligibleMemberCount ?? memberCount;
  const m = motion;

  return (
    <li className="p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-bold">
          {linkTitle ? (
            <Link
              to="/governance/motions/$id"
              params={{ id: m.id }}
              className="hover:underline"
            >
              {m.title}
            </Link>
          ) : (
            m.title
          )}
        </h2>
        <Badge variant="pill" color={badge.color}>
          {badge.label}
        </Badge>
      </div>
      <p className="text-foreground-secondary mt-1 text-xs">
        {m.proposer
          ? t('governance:motionCardBatch34.proposedBy', { name: m.proposer })
          : t('governance:motionCardBatch34.motion')}
        {typeof m.totalVotes === 'number'
          ? t('governance:motionCardBatch34.votes', { count: m.totalVotes })
          : ''}
        {typeof m.commentCount === 'number'
          ? t('governance:motionCardBatch34.comments', {
              count: m.commentCount,
            })
          : ''}
      </p>
      {description !== undefined && editing ? (
        <form
          className="mt-2 flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setSavingEdit(true);
            void patchGovernanceMotion(m.id, {
              title: editTitle.trim(),
              description: editDescription.trim(),
              closeAt: new Date(editCloseAt).toISOString(),
            }).then((r) => {
              setSavingEdit(false);
              setActionMsg(
                r.ok
                  ? t('governance:motionCardBatch34.motionUpdated')
                  : r.error,
              );
              if (r.ok) {
                setEditing(false);
                onChanged();
              }
            });
          }}
        >
          <Input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            aria-label={t('governance:motionCard.motionTitle')}
            placeholder={t('governance:motionCard.motionTitle')}
            maxLength={200}
          />
          <Textarea
            submitOnModEnter
            tone="secondary"
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            rows={4}
            maxLength={10000}
            aria-label={t('governance:motionCard.motionDescription')}
            className="text-sm"
          />
          <Input
            label={t('governance:motionCard.votingCloses')}
            type="datetime-local"
            value={editCloseAt}
            onChange={(e) => setEditCloseAt(e.target.value)}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={
                savingEdit ||
                !editTitle.trim() ||
                !editDescription.trim() ||
                !editCloseAt
              }
              type="submit"
            >
              {t('governance:motionCard.saveChanges')}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={savingEdit}
              onClick={() => setEditing(false)}
            >
              {t('governance:motionCard.cancel')}
            </Button>
          </div>
        </form>
      ) : description ? (
        <p className="mt-2 text-sm leading-relaxed">{description}</p>
      ) : null}
      {description !== undefined &&
        !editing &&
        isBoard &&
        m.state === 'DRAFT' && (
          <div className="mt-2">
            <EditIconButton
              label={t('actions.editMotion')}
              variant="text"
              onClick={() => {
                setEditTitle(m.title);
                setEditDescription(description ?? '');
                setEditCloseAt(
                  m.closeAt ? toDatetimeLocalValue(m.closeAt) : '',
                );
                setEditing(true);
              }}
            />
          </div>
        )}
      {m.state === 'DRAFT' && (
        <p className="text-foreground-secondary mt-1 text-xs">
          {m.openAt
            ? t('governance:motionCardBatch34.votingOpensOn', {
                date: numericDate(new Date(m.openAt)),
              })
            : t('governance:motionCardBatch34.votingOpensAfterCirculation')}
        </p>
      )}
      <MotionSecondControl motion={m} onChanged={onChanged} />
      <MotionProposerActions
        motion={m}
        description={description}
        onChanged={onChanged}
      />
      {m.youVoted && (
        <p className="mt-2 text-sm">
          {t('governance:governanceLabels.yourVote')}{' '}
          <Badge variant="pill" color="cyan">
            {m.yourChoice
              ? voteChoiceLabel(m.yourChoice, t)
              : t('governance:governanceLabels.voteRecorded')}
          </Badge>{' '}
          <span className="text-foreground-secondary text-xs">
            {t('governance:governanceLabels.votesCantChange')}
          </span>
        </p>
      )}
      {m.tally && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {(['YES', 'NO', 'ABSTAIN'] as const).map((choice) => (
            <span
              key={choice}
              className="border-border rounded border px-2 py-1"
            >
              {t('governance:governanceLabels.tallyChoice', {
                choice: voteChoiceLabel(choice, t),
                count: m.tally?.[choice] ?? 0,
              })}
            </span>
          ))}
        </div>
      )}
      {typeof eligibleVoters === 'number' &&
        eligibleVoters > 0 &&
        typeof m.totalVotes === 'number' &&
        (m.state === 'OPEN' || m.state === 'CLOSED') && (
          <p className="text-foreground-secondary mt-2 text-xs">
            {t('governance:governanceLabels.membersVoted', {
              votes: m.totalVotes,
              eligible: eligibleVoters,
            })}
            {m.state === 'OPEN'
              ? t('governance:governanceLabels.tallyAtClose')
              : m.tally
                ? t('governance:governanceLabels.percentFor', {
                    percent: Math.round(
                      ((m.tally.YES ?? 0) /
                        Math.max(
                          1,
                          m.tally.YES + m.tally.NO + m.tally.ABSTAIN,
                        )) *
                        100,
                    ),
                  })
                : ''}
          </p>
        )}
      {resultLabel ? (
        <p className="text-foreground-secondary mt-2 text-xs">{resultLabel}</p>
      ) : null}

      {m.state === 'OPEN' && !expired && !m.youVoted && (
        <div className="mt-3 flex flex-wrap gap-2">
          {(['YES', 'NO', 'ABSTAIN'] as const).map((choice) => (
            <Button
              key={choice}
              size="sm"
              variant={choice === 'YES' ? 'default' : 'secondary'}
              disabled={voting}
              onClick={() => {
                setVoting(true);
                void voteOnMotion(m.id, choice).then((r) => {
                  setVoting(false);
                  setActionMsg(
                    r.ok
                      ? t('governance:governanceLabels.votedChoice', {
                          choice: voteChoiceLabel(choice, t),
                        })
                      : r.error,
                  );
                  if (r.ok) {
                    onChanged();
                  }
                });
              }}
            >
              {voteChoiceLabel(choice, t)}
            </Button>
          ))}
        </div>
      )}

      {isBoard && (m.state === 'DRAFT' || m.state === 'OPEN') && (
        <div className="mt-3">
          <Button
            size="sm"
            variant={m.state === 'DRAFT' ? 'default' : 'secondary'}
            disabled={transitioning}
            onClick={() => {
              setTransitioning(true);
              const nextState = m.state === 'DRAFT' ? 'OPEN' : 'CLOSED';
              void patchGovernanceMotion(m.id, { state: nextState }).then(
                (r) => {
                  setTransitioning(false);
                  setActionMsg(
                    r.ok
                      ? nextState === 'OPEN'
                        ? t('governance:motionCardStates.votingOpened')
                        : t(
                            'governance:motionCardStates.motionClosedAndResultPublished',
                          )
                      : r.error,
                  );
                  if (r.ok) {
                    onChanged();
                  }
                },
              );
            }}
          >
            {m.state === 'DRAFT'
              ? t('governance:motionCardStates.openVoting')
              : t('governance:motionCardStates.closePublishResult')}
          </Button>
        </div>
      )}

      {actionMsg && (
        <p className="border-border bg-background-secondary mt-3 rounded-lg border px-3 py-2 text-sm">
          {actionMsg}
        </p>
      )}

      <MotionDiscussion
        motion={m}
        canPost={m.state !== 'CLOSED' && !expired}
        defaultExpanded={defaultExpanded}
        preloadedComments={preloadedComments}
        onMessage={setActionMsg}
        onChanged={onChanged}
      />
    </li>
  );
}
