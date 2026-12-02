import { Link } from '@tanstack/react-router';
import {
  BanknoteIcon,
  BuildingIcon,
  EyeIcon,
  FileTextIcon,
  GavelIcon,
  ScrollTextIcon,
  ShieldCheckIcon,
  VoteIcon,
} from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Input,
  SaveButton,
  Select,
  StatTile,
  Textarea,
} from '@tahti-player/ui';

import {
  createAdminResolution,
  fetchAdminGovernanceActivity,
  fetchAdminGovernanceOverview,
  fetchAdminResolutions,
  patchAdminResolution,
  type AdminActivityEntry,
  type AdminGovernanceOverview,
} from '../../../../api/admin';
import type { BoardResolution } from '../../../../api/types';
import { PageEmpty, PageErrorBanner } from '../../../../components/PageStates';
import { StudioPanel } from '../../../../components/StudioPanel';
import { voteChoiceLabel } from '../../../../lib/governanceLabels';
import { apiResult, useSnapshotFetch } from '../../../../lib/useSnapshotFetch';
import type { AdminGovernanceTabId } from '../governanceNav';
import { LegalHoldControl } from '../records/LegalHoldControl';

type ResolutionOutcome = 'PASSED' | 'FAILED' | 'DEFERRED';

type GovernanceOverviewSnapshot = {
  overview: AdminGovernanceOverview | null;
  activity: AdminActivityEntry[];
  totalVotes: number;
  totalComments: number;
  resolutions: BoardResolution[];
};

const EMPTY_OVERVIEW: GovernanceOverviewSnapshot = {
  overview: null,
  activity: [],
  totalVotes: 0,
  totalComments: 0,
  resolutions: [],
};

export function OverviewTab() {
  const { t } = useTranslation(['web', 'admin']);
  const snapshot = useSnapshotFetch<GovernanceOverviewSnapshot>(
    'admin-governance-overview',
    async () => {
      const [overviewResult, activityResult, resolutionsResult] =
        await Promise.all([
          fetchAdminGovernanceOverview(),
          fetchAdminGovernanceActivity(),
          fetchAdminResolutions(),
        ]);
      return {
        overview: apiResult(overviewResult),
        activity: apiResult(activityResult),
        totalVotes: activityResult.totalVotes,
        totalComments: activityResult.totalComments,
        resolutions: apiResult(resolutionsResult),
      };
    },
  );
  const { overview, activity, totalVotes, totalComments, resolutions } =
    snapshot.data ?? EMPTY_OVERVIEW;
  const setResolutions = (
    update: (current: BoardResolution[]) => BoardResolution[],
  ) =>
    snapshot.mutate((current) => {
      const base = current ?? EMPTY_OVERVIEW;
      return { ...base, resolutions: update(base.resolutions) };
    });
  const [resolutionTitle, setResolutionTitle] = useState('');
  const [resolutionBody, setResolutionBody] = useState('');
  const [resolutionOutcome, setResolutionOutcome] =
    useState<ResolutionOutcome>('PASSED');
  const [resolutionFor, setResolutionFor] = useState('1');
  const [resolutionAgainst, setResolutionAgainst] = useState('0');
  const [resolutionAbstain, setResolutionAbstain] = useState('0');
  const [resolutionBusy, setResolutionBusy] = useState(false);

  const votingActivity = activity.filter((entry) =>
    ['VOTE_CAST', 'FEATURE_REQUEST_VOTE', 'FEATURE_REQUEST_UNVOTE'].includes(
      entry.action,
    ),
  );
  const discussionActivity = activity.filter((entry) =>
    ['MOTION_COMMENT_CREATE', 'FEATURE_REQUEST_COMMENT_CREATE'].includes(
      entry.action,
    ),
  );
  const discussionCount = new Set(
    discussionActivity.map((entry) => entry.targetId).filter(Boolean),
  ).size;
  const textMeta = (entry: AdminActivityEntry, key: string) =>
    typeof entry.meta[key] === 'string' ? String(entry.meta[key]) : null;
  const activitySubject = (entry: AdminActivityEntry) =>
    textMeta(entry, 'subjectTitle') ??
    textMeta(entry, 'title') ??
    entry.targetId ??
    t('admin:overviewTabMore.governanceItem');
  const activityAction = (entry: AdminActivityEntry) => {
    if (entry.action === 'VOTE_CAST') {
      const choice = textMeta(entry, 'choice');
      return choice
        ? t('admin:overviewTabMore.votedChoice', {
            choice: voteChoiceLabel(choice, t),
          })
        : t('admin:overviewTabMore.voted');
    }
    if (entry.action === 'FEATURE_REQUEST_VOTE') {
      return t('admin:overviewTabMore.votedForTopic');
    }
    if (entry.action === 'FEATURE_REQUEST_UNVOTE') {
      return t('admin:overviewTabMore.removedVote');
    }
    return t('admin:overviewTabMore.commented');
  };

  const cards: {
    icon: typeof VoteIcon;
    title: string;
    desc: string;
    badge?: string;
    to?: string;
    tab?: AdminGovernanceTabId;
  }[] = [
    {
      icon: VoteIcon,
      title: t('admin:overviewTabMore.memberMotionsVoting'),
      desc: t('admin:overviewTabMore.memberMotionsDesc'),
      badge: overview
        ? t('admin:overviewTabMore.openCount', { count: overview.openMotions })
        : undefined,
      to: '/governance',
    },
    {
      icon: BuildingIcon,
      title: t('admin:overviewTabMore.venueVerificationQueue'),
      desc: t('admin:overviewTabMore.venueQueueDesc'),
      badge: overview
        ? t('admin:overviewTabMore.pendingCount', {
            count: overview.pendingVenueVerifications,
          })
        : undefined,
      to: '/admin/venues',
    },
    {
      icon: ScrollTextIcon,
      title: t('admin:overviewTabMore.annualReportGenerator'),
      desc: t('admin:overviewTabMore.annualReportDesc'),
      badge: overview?.lastAnnualReportYear
        ? t('admin:overviewTabMore.lastYear', {
            year: overview.lastAnnualReportYear,
          })
        : undefined,
      tab: 'reports',
    },
    {
      icon: GavelIcon,
      title: t('admin:overviewTabMore.boardResolutions'),
      desc: t('admin:overviewTabMore.boardResolutionsDesc'),
      badge: overview
        ? t('admin:overviewTabMore.thisYearCount', {
            count: overview.boardResolutionsThisYear,
          })
        : undefined,
    },
    {
      icon: VoteIcon,
      title: t('admin:overviewTabMore.annualGeneralMeeting'),
      desc: t('admin:overviewTabMore.agmDesc'),
      tab: 'agm',
    },
    {
      icon: BanknoteIcon,
      title: t('admin:overviewTabMore.grants'),
      desc: t('admin:overviewTabMore.grantsDesc'),
      tab: 'grants',
    },
    {
      icon: ShieldCheckIcon,
      title: t('admin:overviewTabMore.auditLog'),
      desc: t('admin:overviewTabMore.auditLogDesc'),
      to: '/admin/logs',
    },
    {
      icon: FileTextIcon,
      title: t('admin:overviewTabMore.memberRegister'),
      desc: t('admin:overviewTabMore.memberRegisterDesc'),
      to: '/admin/users',
    },
  ];

  return (
    <>
      {snapshot.error ? (
        <PageErrorBanner
          title={
            snapshot.data
              ? t('admin:adminGovernanceOverview.refreshError')
              : t('admin:adminGovernanceOverview.loadError')
          }
          description={snapshot.error}
          onRetry={snapshot.retry}
        />
      ) : null}
      <StudioPanel
        title={t('admin:adminGovernanceOverview.memberActivity')}
        description={t(
          'admin:adminGovernanceOverview.votingAndDiscussionActivityAcross',
        )}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <StatTile
            value={totalVotes}
            label={t('admin:adminGovernanceOverview.votesRecorded')}
          />
          <StatTile
            value={discussionCount}
            label={t('admin:adminGovernanceOverview.discussions')}
            sublabel={t('admin:adminGovernanceOverview.subjectsWithComments')}
          />
          <StatTile
            value={totalComments}
            label={t('admin:adminGovernanceOverview.comments')}
            sublabel={t(
              'admin:adminGovernanceOverview.recordedGovernanceComments',
            )}
          />
        </div>

        <div
          className="border-border focus-visible:ring-primary mt-4 overflow-x-auto rounded-lg border outline-none focus-visible:ring-2"
          role="region"
          aria-labelledby="governance-voting-activity"
          tabIndex={0}
        >
          <div className="border-border border-b px-3 py-2">
            <h3
              id="governance-voting-activity"
              className="text-xs font-semibold tracking-wide uppercase"
            >
              {t('admin:adminGovernanceOverview.recentVotingActivity')}
            </h3>
          </div>
          {votingActivity.length === 0 ? (
            <PageEmpty title={t('admin:empties.noVotingActivityRecorded')} />
          ) : (
            <ul className="divide-border divide-y">
              {votingActivity.slice(0, 12).map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-start gap-x-3 gap-y-1 px-3 py-2.5 text-sm sm:min-w-[38rem] sm:flex-nowrap"
                >
                  <time
                    dateTime={entry.createdAt}
                    className="text-foreground-secondary shrink-0 text-xs sm:w-32"
                  >
                    {new Date(entry.createdAt).toLocaleString([], {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </time>
                  <span className="min-w-0 font-medium break-words sm:w-36 sm:shrink-0">
                    {entry.actorDisplayName ??
                      entry.actorUsername ??
                      entry.actorId}
                  </span>
                  <span className="text-foreground-secondary shrink-0 text-xs sm:w-32">
                    {activityAction(entry)}
                  </span>
                  <span className="min-w-0 basis-full break-words sm:basis-auto sm:truncate">
                    {activitySubject(entry)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="text-foreground-secondary mt-3 text-xs">
          {t('admin:adminCoopText.auditAttribution')}{' '}
          <Link to="/admin/logs" className="underline-offset-2 hover:underline">
            {t('admin:adminCoopText.openAuditLog')}
          </Link>
        </p>
      </StudioPanel>

      <StudioPanel title={t('admin:adminGovernanceOverview.boardResolutions')}>
        <p className="text-foreground-secondary text-sm">
          {t('admin:adminGovernanceOverview.recordFormalBoardDecisionsHere')}
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setResolutionBusy(true);
            void createAdminResolution({
              title: resolutionTitle.trim(),
              body: resolutionBody.trim(),
              votedAt: new Date().toISOString(),
              outcome: resolutionOutcome,
              voteFor: Number(resolutionFor) || 0,
              voteAgainst: Number(resolutionAgainst) || 0,
              voteAbstain: Number(resolutionAbstain) || 0,
            }).then((result) => {
              setResolutionBusy(false);
              if (result.data) {
                setResolutions((current) => [result.data!, ...current]);
                setResolutionTitle('');
                setResolutionBody('');
              }
            });
          }}
        >
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Input
              value={resolutionTitle}
              onChange={(event) => setResolutionTitle(event.target.value)}
              aria-label={t('admin:adminGovernanceOverview.resolutionTitle')}
              placeholder={t('admin:adminGovernanceOverview.resolutionTitle')}
            />
            <Select
              aria-label={t('admin:adminGovernanceOverview.outcome')}
              value={resolutionOutcome}
              onValueChange={(value) =>
                setResolutionOutcome(value as ResolutionOutcome)
              }
              options={[
                { id: 'PASSED', label: t('admin:overviewTabMore.passed') },
                { id: 'FAILED', label: t('admin:overviewTabMore.failed') },
                { id: 'DEFERRED', label: t('admin:overviewTabMore.deferred') },
              ]}
            />
            <Textarea
              submitOnModEnter
              value={resolutionBody}
              onChange={(event) => setResolutionBody(event.target.value)}
              aria-label={t('admin:adminGovernanceOverview.resolutionBody')}
              placeholder={t('admin:adminGovernanceOverview.resolutionBody')}
              rows={4}
              className="sm:col-span-2"
            />
            <Input
              value={resolutionFor}
              onChange={(event) => setResolutionFor(event.target.value)}
              inputMode="numeric"
              aria-label={t('admin:adminGovernanceOverview.votesFor')}
              placeholder={t('admin:adminGovernanceOverview.votesFor')}
            />
            <Input
              value={resolutionAgainst}
              onChange={(event) => setResolutionAgainst(event.target.value)}
              inputMode="numeric"
              aria-label={t('admin:adminGovernanceOverview.votesAgainst')}
              placeholder={t('admin:adminGovernanceOverview.votesAgainst')}
            />
            <Input
              value={resolutionAbstain}
              onChange={(event) => setResolutionAbstain(event.target.value)}
              inputMode="numeric"
              aria-label={t('admin:adminGovernanceOverview.abstentions')}
              placeholder={t('admin:adminGovernanceOverview.abstentions')}
            />
          </div>
          <SaveButton
            size="sm"
            className="mt-3"
            disabled={
              resolutionBusy ||
              !resolutionTitle.trim() ||
              !resolutionBody.trim()
            }
            saving={resolutionBusy}
            label={t('admin:adminGovernanceOverview.recordResolution')}
            type="submit"
          />
        </form>
        <ul className="divide-border mt-4 divide-y">
          {resolutions.map((resolution) => (
            <li
              key={resolution.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
            >
              <span>
                <span className="font-medium">{resolution.title}</span>
                <span className="text-foreground-secondary ml-2 text-xs">
                  {resolution.outcome}
                </span>
              </span>
              {!resolution.publishedAt && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    void patchAdminResolution(resolution.id, {
                      publishedAt: new Date().toISOString(),
                    }).then((result) => {
                      if (result.data) {
                        setResolutions((current) =>
                          current.map((item) =>
                            item.id === result.data!.id ? result.data! : item,
                          ),
                        );
                      }
                    });
                  }}
                >
                  <EyeIcon size={14} aria-hidden className="mr-1.5" />
                  {t('admin:adminGovernanceOverview.publish')}
                </Button>
              )}
              <div className="w-full">
                <LegalHoldControl
                  kind="resolution"
                  id={resolution.id}
                  title={resolution.title}
                  legalHoldAt={resolution.legalHoldAt}
                  legalHoldReason={resolution.legalHoldReason}
                />
              </div>
            </li>
          ))}
        </ul>
      </StudioPanel>

      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map((c) => {
          const Icon = c.icon;
          const content = (
            <StudioPanel key={c.title} className="h-full">
              <div className="flex items-start gap-3">
                <Icon
                  size={18}
                  aria-hidden
                  className="text-foreground-secondary mt-0.5 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-medium">{c.title}</div>
                    {c.badge && (
                      <span className="text-foreground-secondary shrink-0 text-xs">
                        {c.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-foreground-secondary mt-1 text-xs">
                    {c.desc}
                  </p>
                </div>
              </div>
            </StudioPanel>
          );
          if (c.tab) {
            return (
              <Link
                key={c.title}
                to="/admin/governance/$tab"
                params={{ tab: c.tab }}
                className="rounded-xl transition-opacity hover:opacity-80"
              >
                {content}
              </Link>
            );
          }
          return c.to ? (
            <Link
              key={c.title}
              to={c.to}
              className="rounded-xl transition-opacity hover:opacity-80"
            >
              {content}
            </Link>
          ) : (
            content
          );
        })}
      </div>
    </>
  );
}
