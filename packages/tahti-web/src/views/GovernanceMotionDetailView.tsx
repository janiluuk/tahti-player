import { useEffect, useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Box, Button, ViewShell } from '@tahti-player/ui';

import { fetchGovernanceMembers, fetchGovernanceMotion } from '../api/client';
import type { GovernanceMember, GovernanceMotionDetail } from '../api/types';
import { MotionAgendaItemControl } from '../components/governance/MotionAgendaItemControl';
import { MotionCard } from '../components/governance/MotionCard';
import { MotionCertificatePanel } from '../components/governance/MotionCertificatePanel';
import { MotionCirculateControl } from '../components/governance/MotionCirculateControl';
import { MotionMeetingLinkControl } from '../components/governance/MotionMeetingLinkControl';
import { MotionMeetingNote } from '../components/governance/MotionMeetingNote';
import { MotionSeconders } from '../components/governance/MotionSeconders';
import { PageBackLink } from '../components/PageBackLink';
import { PageLoading } from '../components/PageStates';
import { hasAccountRole } from '../lib/accountRoles';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { useSettingsModalStore } from '../stores/settingsModalStore';

export function GovernanceMotionDetailView({ id }: { id: string }) {
  const { t } = useTranslation(['web', 'governance']);
  const user = useAuthStore((s) => s.user);
  const isBoard = hasAccountRole(user, 'BOARD');
  const [motion, setMotion] = useState<GovernanceMotionDetail | null>(null);
  const [members, setMembers] = useState<GovernanceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  const reload = () => {
    if (!user) {
      return;
    }
    void Promise.all([
      fetchGovernanceMotion(id),
      fetchGovernanceMembers(),
    ]).then(([motionResult, membersResult]) => {
      setMembers(membersResult.data);
      if (!motionResult.ok) {
        setMotion(null);
        setError(motionResult.error);
        setForbidden(Boolean(motionResult.forbidden));
      } else {
        setMotion(motionResult.data);
        setError(null);
        setForbidden(false);
      }
      setLoading(false);
    });
  };

  useEffect(() => {
    if (!user) {
      setLoading(false);
      setMotion(null);
      setForbidden(true);
      return;
    }
    setLoading(true);
    reload();
  }, [user, id]);

  return (
    <div className="flex w-full flex-col gap-4">
      <PageBackLink
        to="/governance"
        label={t('governance:governanceMotionDetailView.governance')}
      />
      <ViewShell
        title={motion?.title ?? 'Motion'}
        classes={{
          root: 'px-0 pt-0',
          content: 'gap-6',
        }}
      >
        {!user && (
          <Box variant="secondary" className="flex flex-col gap-3">
            <p className="text-sm">
              {t(
                'governance:governanceMotionDetailView.signInWithACooperative',
              )}
            </p>
            <Button
              size="sm"
              className="w-fit"
              onClick={() => useAuthModalStore.getState().open('login')}
            >
              {t('governance:governanceMotionDetailView.logIn')}
            </Button>
          </Box>
        )}

        {user && loading && <PageLoading label={t('loading.loadingMotion')} />}

        {user && !loading && forbidden && (
          <Box variant="secondary" className="flex flex-col gap-3">
            <p className="text-sm">
              {t('governance:governanceMotionDetail.membersOnly', {
                username: user.username,
              })}
            </p>
            <Button
              size="sm"
              variant="secondary"
              className="w-fit"
              onClick={() => useSettingsModalStore.getState().open('account')}
            >
              {t('governance:governanceMotionDetailView.manageMembership')}
            </Button>
          </Box>
        )}

        {user && !loading && !forbidden && !motion && (
          <p className="text-foreground-secondary text-sm">
            {error ?? i18n.t('web:batch57.motionNotFound')}
          </p>
        )}

        {user && !loading && !forbidden && motion && (
          <ul className="border-border divide-border divide-y overflow-hidden rounded-lg border">
            <MotionCard
              motion={motion}
              description={motion.description}
              isBoard={isBoard}
              memberCount={members.length}
              defaultExpanded
              onChanged={reload}
            />
          </ul>
        )}

        {user && !loading && !forbidden && motion && (
          <MotionMeetingNote
            meeting={motion.meeting}
            agendaItem={motion.agendaItem}
          />
        )}

        {user && !loading && !forbidden && motion && isBoard && (
          <MotionMeetingLinkControl motion={motion} onChanged={reload} />
        )}

        {user && !loading && !forbidden && motion && isBoard && (
          <MotionAgendaItemControl motion={motion} onChanged={reload} />
        )}

        {user &&
          !loading &&
          !forbidden &&
          motion?.state === 'DRAFT' &&
          isBoard && (
            <MotionCirculateControl
              motionId={motion.id}
              circulatedAt={motion.circulatedAt}
            />
          )}

        {user && !loading && !forbidden && motion && (
          <MotionSeconders motionId={motion.id} refreshKey={motion} />
        )}

        {user && !loading && !forbidden && motion?.state === 'CLOSED' && (
          <MotionCertificatePanel motionId={motion.id} isBoard={isBoard} />
        )}
      </ViewShell>
    </div>
  );
}
