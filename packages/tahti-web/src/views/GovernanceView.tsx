import { Link } from '@tanstack/react-router';
import {
  ArrowRightIcon,
  FileTextIcon,
  LandmarkIcon,
  LightbulbIcon,
  ScrollTextIcon,
  UsersIcon,
  VoteIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Box,
  Button,
  ButtonLink,
  ExternalLink,
  Input,
  Textarea,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import {
  createGovernanceMotion,
  fetchFeatureRequests,
  fetchGovernanceDocuments,
  fetchGovernanceMeetings,
  fetchGovernanceMembers,
  fetchGovernanceMotions,
  fetchGovernanceQuarterlyReports,
  fetchMotionCommentsBulk,
  type MotionComment,
} from '../api/client';
import { parseMeetingAgenda } from '../api/governanceMocks';
import type {
  FeatureRequest,
  GovernanceDocument,
  GovernanceMeeting,
  GovernanceMember,
  GovernanceMotion,
  GovernanceQuarterlyReport,
} from '../api/types';
import { AnnualReportsPanel } from '../components/governance/AnnualReportsPanel';
import { AssociationPanel } from '../components/governance/AssociationPanel';
import { CorrectionsPanel } from '../components/governance/CorrectionsPanel';
import { CurrentBoardPanel } from '../components/governance/CurrentBoardPanel';
import { ElectionsPanel } from '../components/governance/ElectionsPanel';
import { GovernanceAttentionPills } from '../components/governance/GovernanceAttentionPills';
import { GovernancePanel } from '../components/governance/GovernancePanel';
import {
  LoadErrorCaption,
  quickLinks,
} from '../components/governance/governanceQuickLinks';
import { GovernanceStatChips } from '../components/governance/GovernanceStatChips';
import { LatestDiscussionsPanel } from '../components/governance/LatestDiscussionsPanel';
import { MotionCard } from '../components/governance/MotionCard';
import { ListingDate } from '../components/ListingDate';
import { PageEmpty, PageError, PageLoading } from '../components/PageStates';
import { hasAccountRole } from '../lib/accountRoles';
import { meetingStateLabel } from '../lib/governanceLabels';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { useSettingsModalStore } from '../stores/settingsModalStore';

export function GovernanceView() {
  const { t } = useTranslation(['web', 'governance']);
  const user = useAuthStore((s) => s.user);
  const isBoard = hasAccountRole(user, 'BOARD');
  const closeSettings = useSettingsModalStore((s) => s.close);
  const [draftOpen, setDraftOpen] = useState(false);
  const [motions, setMotions] = useState<GovernanceMotion[]>([]);
  const [motionComments, setMotionComments] = useState<
    Record<string, MotionComment[]>
  >({});
  const [motionsCursor, setMotionsCursor] = useState<string | null>(null);
  const [loadingMoreMotions, setLoadingMoreMotions] = useState(false);
  const [requests, setRequests] = useState<FeatureRequest[]>([]);
  const [meetings, setMeetings] = useState<GovernanceMeeting[]>([]);
  const [documents, setDocuments] = useState<GovernanceDocument[]>([]);
  const [members, setMembers] = useState<GovernanceMember[]>([]);
  const [reports, setReports] = useState<GovernanceQuarterlyReport[]>([]);
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadErrors, setLoadErrors] = useState<
    Partial<
      Record<
        | 'motions'
        | 'requests'
        | 'meetings'
        | 'documents'
        | 'members'
        | 'reports',
        string
      >
    >
  >({});
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [submittingDraft, setSubmittingDraft] = useState(false);

  const MOTIONS_PAGE_SIZE = 20;

  const reload = () => {
    if (!user) {
      return;
    }
    void Promise.all([
      fetchGovernanceMotions({ limit: MOTIONS_PAGE_SIZE }),
      fetchFeatureRequests(),
      fetchGovernanceMeetings(),
      fetchGovernanceDocuments(),
      fetchGovernanceMembers(),
      fetchGovernanceQuarterlyReports(),
    ]).then(
      ([
        motionsResult,
        requestsResult,
        meetingsResult,
        documentsResult,
        membersResult,
        reportsResult,
      ]) => {
        setMotions(motionsResult.data);
        setMotionsCursor(motionsResult.nextCursor);
        if (motionsResult.data.length > 0) {
          void fetchMotionCommentsBulk(
            motionsResult.data.map((m) => m.id),
          ).then((res) => setMotionComments(res.data));
        }
        setRequests(requestsResult.data);
        setMeetings(meetingsResult.data);
        setDocuments(documentsResult.data);
        setMembers(membersResult.data);
        setReports(reportsResult.data);
        const reasonOf = (meta: { source: string; reason?: string }) =>
          meta.source === 'api' ? meta.reason : undefined;
        setLoadErrors({
          motions: motionsResult.forbidden
            ? undefined
            : reasonOf(motionsResult.meta),
          requests: requestsResult.forbidden
            ? undefined
            : reasonOf(requestsResult.meta),
          meetings: reasonOf(meetingsResult.meta),
          documents: reasonOf(documentsResult.meta),
          members: reasonOf(membersResult.meta),
          reports: reasonOf(reportsResult.meta),
        });
        setForbidden(
          Boolean(motionsResult.forbidden || requestsResult.forbidden) &&
            motionsResult.data.length === 0 &&
            requestsResult.data.length === 0,
        );
        setLoading(false);
      },
    );
  };

  const loadMoreMotions = () => {
    if (!user || !motionsCursor || loadingMoreMotions) {
      return;
    }
    setLoadingMoreMotions(true);
    void fetchGovernanceMotions({
      limit: MOTIONS_PAGE_SIZE,
      cursor: motionsCursor,
    }).then((result) => {
      const reason =
        result.meta.source === 'api' ? (result.meta.reason ?? null) : null;
      if (reason) {
        setActionMsg(
          t('governance:governanceViewBatch30.couldNotLoadMoreMotions', {
            reason,
          }),
        );
        setLoadingMoreMotions(false);
        return;
      }
      setActionMsg(null);
      setMotions((prev) => [...prev, ...result.data]);
      setMotionsCursor(result.nextCursor);
      setLoadingMoreMotions(false);
      if (result.data.length > 0) {
        void fetchMotionCommentsBulk(result.data.map((m) => m.id)).then((res) =>
          setMotionComments((prev) => ({ ...prev, ...res.data })),
        );
      }
    });
  };

  useEffect(() => {
    if (!user) {
      setLoading(false);
      setMotions([]);
      setForbidden(true);
      return;
    }
    setLoading(true);
    reload();
  }, [user]);

  const openMotionsCount = motions.filter(
    (motion) => motion.state === 'OPEN' && !motion.youVoted,
  ).length;
  const openMotionsTotal = motions.filter(
    (motion) => motion.state === 'OPEN',
  ).length;
  const openTopicsCount = requests.filter(
    (request) => request.status === 'OPEN' && !request.youVoted,
  ).length;

  const body = (
    <>
      <div className="flex flex-wrap gap-2">
        {quickLinks(t).map((link) => (
          <ButtonLink
            key={link.label}
            to={link.to}
            onClick={closeSettings}
            size="sm"
            variant="secondary"
          >
            <link.icon size={14} aria-hidden className="mr-1.5" />
            {link.label}
          </ButtonLink>
        ))}
      </div>

      {user && !loading && !forbidden && (
        <GovernanceStatChips
          openMotions={openMotionsTotal}
          topics={requests.length}
          meetings={meetings.length}
          documents={documents.length}
        />
      )}

      {user && !loading && !forbidden && <LatestDiscussionsPanel />}

      {!user && (
        <Box variant="secondary" className="flex flex-col gap-3">
          <p className="text-sm">
            {t('governance:governanceViewText.signInWithACooperative')}
          </p>
          <Button
            size="sm"
            className="w-fit"
            onClick={() => useAuthModalStore.getState().open('login')}
          >
            {t('governance:governanceViewText.logIn')}
          </Button>
        </Box>
      )}

      {user && loading && <PageLoading label={t('loading.loadingMotions')} />}

      {user && !loading && forbidden && (
        <Box variant="secondary" className="flex flex-col gap-3">
          <p className="text-sm">
            {t('governance:governanceViewBatch30.motionsGated', {
              username: user.username,
            })}
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="w-fit"
            onClick={() => useSettingsModalStore.getState().open('account')}
          >
            {t('governance:governanceViewText.manageMembership')}
          </Button>
        </Box>
      )}

      {user && !loading && !forbidden && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <GovernancePanel
            title={t('governance:governanceViewText.needsYourAttention')}
            accent="red"
            icon={VoteIcon}
            variant="secondary"
          >
            <GovernanceAttentionPills
              needVote={openMotionsCount}
              openMotions={openMotionsTotal}
              topicsNotVoted={openTopicsCount}
            />
            <ButtonLink
              to="/governance"
              onClick={closeSettings}
              size="sm"
              variant="noShadow"
              className="mt-1 w-fit"
            >
              {t('governance:governanceViewText.viewAllMotions')}
              <ArrowRightIcon size={14} aria-hidden className="ml-1.5" />
            </ButtonLink>
          </GovernancePanel>
          <GovernancePanel
            title={t('governance:governanceViewText.topTopics')}
            accent="purple"
            icon={LandmarkIcon}
          >
            {loadErrors.requests && requests.length > 0 ? (
              <LoadErrorCaption
                message={loadErrors.requests}
                onRetry={reload}
              />
            ) : null}
            {loadErrors.requests && requests.length === 0 ? (
              <PageError
                title={t('loadErrors.couldNotLoadTopics')}
                description={loadErrors.requests}
                onRetry={reload}
              />
            ) : requests.length === 0 ? (
              <PageEmpty
                title={t('empties.noTopics')}
                action={
                  <ButtonLink
                    to="/governance/feature-requests"
                    onClick={closeSettings}
                    size="sm"
                    variant="secondary"
                  >
                    <LightbulbIcon size={16} aria-hidden />
                    {t('emptyActions.proposeIdea')}
                  </ButtonLink>
                }
              />
            ) : (
              <ul className="divide-border divide-y">
                {requests
                  .filter(
                    (request) =>
                      !['DONE', 'DECLINED', 'DUPLICATE'].includes(
                        request.status,
                      ),
                  )
                  .sort((left, right) => right.voteCount - left.voteCount)
                  .slice(0, 5)
                  .map((request) => (
                    <li
                      key={request.id}
                      className="flex items-center justify-between gap-3 py-2 text-sm first:pt-0 last:pb-0"
                    >
                      <span className="min-w-0 truncate">{request.title}</span>
                      <span className="text-foreground-secondary shrink-0 text-xs">
                        {t('governance:governanceViewBatch30.voteCount', {
                          count: request.voteCount,
                        })}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
            <Link
              to="/governance/feature-requests"
              onClick={closeSettings}
              className="text-foreground-secondary mt-1 text-xs hover:underline"
            >
              {t('governance:governanceViewBatch30.viewAllTopics')}
            </Link>
          </GovernancePanel>
        </div>
      )}

      {user && !loading && !forbidden && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <GovernancePanel
            title={t('governance:governanceViewText.publishedMeetings')}
            accent="blue"
            icon={UsersIcon}
          >
            {loadErrors.meetings && meetings.length > 0 ? (
              <LoadErrorCaption
                message={loadErrors.meetings}
                onRetry={reload}
              />
            ) : null}
            {loadErrors.meetings && meetings.length === 0 ? (
              <PageError
                title={t('loadErrors.couldNotLoadMeetings')}
                description={loadErrors.meetings}
                onRetry={reload}
              />
            ) : meetings.length === 0 ? (
              <PageEmpty title={t('empties.noMeetingRecords')} />
            ) : (
              <ul className="divide-border divide-y">
                {meetings.map((meeting) => {
                  const agenda = parseMeetingAgenda(meeting.agenda);
                  return (
                    <li
                      key={meeting.id}
                      className="py-2 text-sm first:pt-0 last:pb-0"
                    >
                      <Link
                        to="/governance/meetings/$id"
                        params={{ id: meeting.id }}
                        className="font-medium hover:underline"
                      >
                        {meeting.title}
                      </Link>
                      <div className="text-foreground-secondary mt-0.5 text-xs">
                        {meeting.scheduledAt ? (
                          <ListingDate value={meeting.scheduledAt} />
                        ) : (
                          t('governance:governanceLabels.dateNotListed')
                        )}{' '}
                        · {meetingStateLabel(meeting.state, t)}
                        {meeting.quorumMet !== null &&
                          ` · ${t(meeting.quorumMet ? 'governance:governanceLabels.quorumMet' : 'governance:governanceLabels.quorumNotMet')}`}
                        {meeting.eligibleMemberCount !== null &&
                          ` · ${t('governance:governanceLabels.presentOf', { present: meeting.presentCount, eligible: meeting.eligibleMemberCount })}`}
                      </div>
                      {agenda.length > 0 ? (
                        <ul className="mt-2 flex flex-col gap-1">
                          {agenda.map((item) => (
                            <li key={item.title}>
                              <p className="text-xs font-semibold">
                                {item.title}
                              </p>
                              {item.description ? (
                                <p className="text-foreground-secondary text-xs">
                                  {item.description}
                                </p>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </GovernancePanel>
          <GovernancePanel
            title={t('governance:governanceViewText.publishedDocuments')}
            accent="cyan"
            icon={FileTextIcon}
          >
            {loadErrors.documents && documents.length > 0 ? (
              <LoadErrorCaption
                message={loadErrors.documents}
                onRetry={reload}
              />
            ) : null}
            {loadErrors.documents && documents.length === 0 ? (
              <PageError
                title={t('loadErrors.couldNotLoadDocuments')}
                description={loadErrors.documents}
                onRetry={reload}
              />
            ) : documents.length === 0 ? (
              <PageEmpty title={t('empties.noGovernanceDocuments')} />
            ) : (
              <ul className="divide-border divide-y">
                {documents.map((document) => (
                  <li
                    key={document.id}
                    className="py-2 text-sm first:pt-0 last:pb-0"
                  >
                    {document.downloadUrl || document.externalUrl ? (
                      <ExternalLink
                        href={
                          document.downloadUrl ??
                          document.externalUrl ??
                          undefined
                        }
                        className="font-medium no-underline underline-offset-2 hover:underline"
                      >
                        {document.title}
                      </ExternalLink>
                    ) : (
                      <span className="font-medium">{document.title}</span>
                    )}
                    <div className="text-foreground-secondary mt-0.5 text-xs">
                      {document.type} ·{' '}
                      {t('governance:governanceViewBatch30.version', {
                        version: document.version,
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </GovernancePanel>
          <GovernancePanel
            title={t('governance:governanceViewText.quarterlyReviews')}
            accent="yellow"
            icon={ScrollTextIcon}
          >
            {loadErrors.reports && reports.length > 0 ? (
              <LoadErrorCaption message={loadErrors.reports} onRetry={reload} />
            ) : null}
            {loadErrors.reports && reports.length === 0 ? (
              <PageError
                title={t('loadErrors.couldNotLoadReviews')}
                description={loadErrors.reports}
                onRetry={reload}
              />
            ) : reports.length === 0 ? (
              <PageEmpty title={t('empties.noFeatureReviews')} />
            ) : (
              <ul className="divide-border divide-y">
                {reports.map((report) => (
                  <li
                    key={report.id}
                    className="py-2 text-sm first:pt-0 last:pb-0"
                  >
                    {report.downloadUrl ? (
                      <a
                        href={report.downloadUrl}
                        className="font-medium underline-offset-2 hover:underline"
                      >
                        {t('governance:governanceViewBatch30.quarterlyReview', {
                          quarter: report.quarter,
                          year: report.year,
                        })}
                      </a>
                    ) : (
                      <span className="font-medium">
                        {t('governance:governanceViewBatch30.quarterlyReview', {
                          quarter: report.quarter,
                          year: report.year,
                        })}
                      </span>
                    )}
                    <div className="text-foreground-secondary mt-0.5 text-xs">
                      {t('governance:governanceViewBatch30.preparedBy', {
                        name: report.generatedByDisplayName,
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </GovernancePanel>
          <GovernancePanel
            title={t('governance:governanceViewText.memberDirectory')}
            accent="green"
            icon={UsersIcon}
          >
            {loadErrors.members && members.length > 0 ? (
              <LoadErrorCaption message={loadErrors.members} onRetry={reload} />
            ) : null}
            {loadErrors.members && members.length === 0 ? (
              <PageError
                title={t('loadErrors.couldNotLoadTheMemberDirectory')}
                description={loadErrors.members}
                onRetry={reload}
              />
            ) : members.length === 0 ? (
              <PageEmpty title={t('empties.noMemberDirectory')} />
            ) : (
              <ul className="divide-border divide-y">
                {members.slice(0, 8).map((member) => (
                  <li
                    key={member.username}
                    className="py-2 text-sm first:pt-0 last:pb-0"
                  >
                    <span className="font-medium">{member.displayName}</span>
                    <span className="text-foreground-secondary ml-2 text-xs">
                      @{member.username}
                      {member.isBoard
                        ? ` · ${t('governance:governanceViewBatch30.board')}`
                        : ''}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Link
              to="/governance/members"
              onClick={closeSettings}
              className="text-foreground-secondary mt-1 text-xs hover:underline"
            >
              {t('governance:governanceViewBatch30.viewFullDirectory')}
            </Link>
          </GovernancePanel>
          <CurrentBoardPanel />
          <ElectionsPanel />
          <AnnualReportsPanel />
          <AssociationPanel />
          <CorrectionsPanel />
        </div>
      )}

      {user && !loading && !forbidden && (
        <GovernancePanel
          title={t('governance:governanceViewText.submitAMotionDraft')}
          accent="orange"
          icon={VoteIcon}
        >
          <div className="flex items-center gap-1.5">
            <span className="text-foreground-secondary text-xs">
              {t(
                'governance:governanceViewText.advisoryProposalsForBoardReview',
              )}
            </span>
            <Tooltip
              side="bottom"
              content={
                <p className="max-w-64 text-xs leading-relaxed">
                  {t(
                    'governance:governanceViewText.membersCanSubmitAdvisoryProposals',
                  )}
                </p>
              }
            >
              <span
                tabIndex={0}
                role="img"
                aria-label={t(
                  'governance:governanceViewText.aboutMotionDrafts',
                )}
                className="text-foreground-secondary hover:text-foreground inline-flex size-4 cursor-help items-center justify-center rounded-full border border-current"
              >
                <span className="text-[10px] leading-none font-bold">?</span>
              </span>
            </Tooltip>
          </div>
          {!draftOpen ? (
            <Button
              size="sm"
              variant="secondary"
              className="w-fit"
              onClick={() => setDraftOpen(true)}
              data-testid="governance-draft-open"
            >
              {t('governance:governanceViewText.submitAMotionDraft')}
            </Button>
          ) : (
            <form
              className="flex flex-col gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                setSubmittingDraft(true);
                const openAt = new Date().toISOString();
                const closeAt = new Date(
                  Date.now() + 14 * 24 * 60 * 60 * 1000,
                ).toISOString();
                void createGovernanceMotion({
                  title: draftTitle.trim(),
                  description: draftDescription.trim(),
                  openAt,
                  closeAt,
                  advisory: true,
                }).then((result) => {
                  setSubmittingDraft(false);
                  if (!result.ok) {
                    setActionMsg(result.error);
                    return;
                  }
                  setDraftTitle('');
                  setDraftDescription('');
                  setDraftOpen(false);
                  setActionMsg(
                    t('governance:governanceViewBatch30.draftSubmitted'),
                  );
                  reload();
                });
              }}
            >
              <Input
                value={draftTitle}
                onChange={(event) => setDraftTitle(event.target.value)}
                aria-label={t('governance:governanceViewText.motionTitle')}
                placeholder={t('governance:governanceViewText.motionTitle')}
                maxLength={200}
              />
              <Textarea
                submitOnModEnter
                tone="secondary"
                value={draftDescription}
                onChange={(event) => setDraftDescription(event.target.value)}
                aria-label={t(
                  'governance:governanceViewText.explainTheProposal',
                )}
                placeholder={t(
                  'governance:governanceViewText.explainTheProposal',
                )}
                maxLength={10000}
                rows={4}
                className="text-sm"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  className="w-fit"
                  disabled={
                    submittingDraft ||
                    !draftTitle.trim() ||
                    !draftDescription.trim()
                  }
                  type="submit"
                >
                  {submittingDraft
                    ? t('governance:governanceViewStates.submitting')
                    : t('governance:governanceViewStates.submitDraft')}
                </Button>
                <Button
                  size="sm"
                  variant="text"
                  className="w-fit"
                  onClick={() => setDraftOpen(false)}
                >
                  {t('actions.cancel')}
                </Button>
              </div>
            </form>
          )}
        </GovernancePanel>
      )}

      {actionMsg && (
        <p className="border-border bg-background-secondary rounded-lg border px-3 py-2 text-sm">
          {actionMsg}
        </p>
      )}

      {user &&
        !loading &&
        !forbidden &&
        motions.length === 0 &&
        (loadErrors.motions ? (
          <PageError
            title={t('loadErrors.couldNotLoadMotions')}
            description={loadErrors.motions}
            onRetry={reload}
          />
        ) : (
          <PageEmpty title={t('empties.noMotions')} />
        ))}

      {user && motions.length > 0 && (
        <div className="flex flex-col gap-3">
          {loadErrors.motions ? (
            <LoadErrorCaption message={loadErrors.motions} onRetry={reload} />
          ) : null}
          <ul className="border-border divide-border divide-y overflow-hidden rounded-lg border">
            {motions.map((m) => (
              <MotionCard
                key={m.id}
                motion={m}
                isBoard={isBoard}
                memberCount={members.length}
                linkTitle
                preloadedComments={motionComments[m.id]}
                onChanged={reload}
              />
            ))}
          </ul>
          {motionsCursor ? (
            <Button
              size="sm"
              variant="secondary"
              disabled={loadingMoreMotions}
              onClick={loadMoreMotions}
            >
              {loadingMoreMotions
                ? t('governance:governanceViewStates.loading')
                : t('governance:governanceViewStates.loadMoreMotions')}
            </Button>
          ) : null}
        </div>
      )}
    </>
  );

  return (
    <ViewShell
      title={t('governance:governanceViewText.governance')}
      classes={{
        root: 'px-0 pt-0',
        content: 'gap-6',
      }}
    >
      {body}
    </ViewShell>
  );
}
