import { useNavigate } from '@tanstack/react-router';
import { LogOutIcon, PauseIcon, PlayIcon, XIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Badge, Button, CopyButton, TahtiJam } from '@tahti-player/ui';

import {
  endJam,
  joinJam,
  leaveJam,
  pushJamState,
  removeJamParticipant,
  setJamParticipantControl,
} from '../api/jam';
import type { JamParticipant } from '../api/types';
import { ChannelVisualizer } from '../components/ChannelVisualizer';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { JamParticipantList } from '../components/JamParticipantList';
import { PageEmpty } from '../components/PageStates';
import { useJamGuestPlayback, useJamState } from '../hooks/useJam';
import { useJamCoControl, useJamHostSync } from '../hooks/useJamControl';
import { canControlJam, toggledJamState } from '../lib/jamPlayback';
import { syncDocumentMetadata } from '../lib/seo';
import { webT } from '../lib/webT';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';

/** A frosted glass panel whose glow tints toward the current track's own
 * ambience — same idea as the Channel Designer's cover-reactive preview,
 * applied to Jam's content cards instead of a page background. */
function GlassPanel({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`border-border/60 bg-background/40 shadow-primary/10 rounded-2xl border p-5 shadow-[0_0_60px_-20px_var(--tw-shadow-color)] backdrop-blur-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function JamView({ code }: { code: string }) {
  const { t } = useTranslation(['web', 'community']);
  const navigate = useNavigate();
  const userId = useAuthStore((s) => s.user?.id);
  const openAuth = useAuthModalStore((s) => s.open);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      return;
    }
    let cancelled = false;
    setJoinError(null);
    void joinJam(code)
      .then((session) => {
        if (!cancelled) {
          setSessionId(session.id);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setJoinError(t('community:jamViewBatch31.invalidLink'));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [code, userId]);

  const { session, connectionStatus, ended } = useJamState(sessionId);
  const isHost = Boolean(session && userId && session.hostUserId === userId);
  const canControl = Boolean(session && canControlJam(session, userId));
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [controlSupported, setControlSupported] = useState(true);
  const [pendingControl, setPendingControl] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [removing, setRemoving] = useState<JamParticipant | null>(null);
  const removed = Boolean(
    session && userId && !session.participants.some((p) => p.userId === userId),
  );
  const live = !ended && !removed;
  useJamHostSync(session, isHost && live);
  useJamGuestPlayback(session, !isHost && audioUnlocked && live);
  useJamCoControl(session, !isHost && canControl && audioUnlocked && live);

  const host = session?.participants.find(
    (p) => p.userId === session.hostUserId,
  );
  const hostName = host ? host.displayName.trim() || host.username : null;
  useEffect(() => {
    if (hostName) {
      syncDocumentMetadata(window.location.pathname, {
        title: t('community:jamViewBatch31.documentTitle', { name: hostName }),
      });
    }
  }, [hostName]);

  const removeGuest = async (guest: JamParticipant) => {
    setRemoving(null);
    if (!sessionId) {
      return;
    }
    setPendingControl((prev) => new Set(prev).add(guest.userId));
    const updated = await removeJamParticipant(sessionId, guest.userId);
    setPendingControl((prev) => {
      const next = new Set(prev);
      next.delete(guest.userId);
      return next;
    });
    if (!updated) {
      toast.error(i18n.t('web:toasts.jamCouldNotRemoveMember'));
    }
  };

  const setGuestControl = async (guestId: string, allow: boolean) => {
    if (!sessionId) {
      return;
    }
    setPendingControl((prev) => new Set(prev).add(guestId));
    const updated = await setJamParticipantControl(sessionId, guestId, allow);
    setPendingControl((prev) => {
      const next = new Set(prev);
      next.delete(guestId);
      return next;
    });
    if (!updated) {
      setControlSupported(false);
      toast.error(i18n.t('web:toasts.jamCouldNotChangeControl'));
    }
  };

  const togglePlaybackForEveryone = async () => {
    if (!session) {
      return;
    }
    await pushJamState(session.id, toggledJamState(session)).catch(() => {
      toast.error(i18n.t('web:toasts.jamCouldNotChangePlayback'));
    });
  };

  const leave = async () => {
    if (sessionId) {
      await leaveJam(sessionId).catch(() => {});
    }
    void navigate({ to: '/' });
  };

  const endForEveryone = async () => {
    if (sessionId) {
      await endJam(sessionId).catch(() => {});
    }
    void navigate({ to: '/' });
  };

  if (!userId) {
    return (
      <TahtiJam data-testid="jam-view">
        <div className="flex flex-1 flex-col justify-center">
          <PageEmpty
            icon="inbox"
            title={t('empties.logInToJoinThisJam')}
            description={t('empties.aJamPlaysTheHostS')}
            action={
              <Button onClick={() => openAuth('login')}>
                {t('community:jamPage.logIn')}
              </Button>
            }
          />
        </div>
      </TahtiJam>
    );
  }

  const backToListen = (
    <Button
      size="sm"
      variant="secondary"
      onClick={() => void navigate({ to: '/' })}
    >
      {t('community:jamPage.backToListen')}
    </Button>
  );

  if (joinError) {
    return (
      <TahtiJam data-testid="jam-view">
        <div className="flex flex-1 flex-col justify-center">
          <PageEmpty
            headingLevel={1}
            icon="alert"
            title={t('empties.jamNotFound')}
            description={joinError || t('community:jamViewBatch31.notOpenJam')}
            action={backToListen}
          />
        </div>
      </TahtiJam>
    );
  }

  if (ended) {
    return (
      <TahtiJam data-testid="jam-view">
        <div className="flex flex-1 flex-col justify-center">
          <PageEmpty
            icon="alert"
            title={t('empties.thisJamHasEnded')}
            description={t('empties.theHostClosedTheSession')}
            action={backToListen}
          />
        </div>
      </TahtiJam>
    );
  }

  if (removed) {
    return (
      <TahtiJam data-testid="jam-view">
        <div className="flex flex-1 flex-col justify-center">
          <PageEmpty
            headingLevel={1}
            icon="alert"
            title={t('empties.youAreNoLongerInThis')}
            description={t('empties.theHostRemovedYouFromThe')}
            action={backToListen}
          />
        </div>
      </TahtiJam>
    );
  }

  if (!session || connectionStatus === 'connecting') {
    return (
      <TahtiJam data-testid="jam-view">
        <TahtiJam.Connecting
          labels={{
            title: t('community:jamView.joiningTheJam'),
            subtitle: t('community:jamView.syncingWithTheHost'),
          }}
        />
      </TahtiJam>
    );
  }

  const track = session.currentTrack;

  return (
    <TahtiJam data-testid="jam-view" className="relative h-full">
      <div className="pointer-events-none absolute inset-0 opacity-50">
        <ChannelVisualizer
          fullQuality
          animateWhenIdle
          artworkUrl={track?.coverUrl}
          followArtworkColor
          audioReactive={false}
          className="size-full"
        />
      </div>
      <div className="from-background/40 via-background/70 to-background pointer-events-none absolute inset-0 bg-gradient-to-b" />

      <div className="relative flex flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-6">
        <GlassPanel className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h1 className="font-display text-lg font-bold tracking-tight">
              Tahti Jam
            </h1>
            <Badge
              variant="pill"
              color={connectionStatus === 'connected' ? 'green' : 'yellow'}
            >
              {connectionStatus === 'connected'
                ? t('community:jamViewBatch31.live')
                : connectionStatus === 'reconnecting'
                  ? t('community:jamViewStates.reconnecting')
                  : t('community:jamViewStates.connecting')}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-foreground-secondary hidden text-xs font-semibold tracking-wide uppercase sm:inline">
              {t('community:jamPage.code')}
            </span>
            <code className="bg-background-secondary/60 rounded px-2 py-1 text-sm font-bold tracking-widest">
              {session.code}
            </code>
            <CopyButton
              text={`${window.location.origin}/jam/${session.code}`}
            />
          </div>
        </GlassPanel>

        <GlassPanel className="flex flex-wrap items-center justify-between gap-3">
          <TahtiJam.NowPlaying
            title={track?.title ?? i18n.t('web:batch57.nothingPlayingYet')}
            artist={track?.artistName}
            coverUrl={track?.coverUrl ?? undefined}
          />
          <div className="flex flex-wrap items-center gap-2">
            {canControl && track ? (
              <Button
                className="gap-1.5"
                variant="secondary"
                onClick={() => void togglePlaybackForEveryone()}
              >
                {session.isPlaying ? (
                  <>
                    <PauseIcon size={16} />{' '}
                    {t('community:jamPage.pauseForEveryone')}
                  </>
                ) : (
                  <>
                    <PlayIcon size={16} />{' '}
                    {t('community:jamPage.playForEveryone')}
                  </>
                )}
              </Button>
            ) : null}
            {!isHost && !audioUnlocked && track?.streamUrl ? (
              <Button
                className="gap-1.5"
                onClick={() => setAudioUnlocked(true)}
              >
                <PlayIcon size={16} /> {t('community:jamPage.playAlong')}
              </Button>
            ) : null}
          </div>
          {!isHost && canControl ? (
            <p className="text-foreground-secondary w-full text-xs">
              {audioUnlocked
                ? t('community:jamViewText.controlGivenUnlocked')
                : t('community:jamViewText.controlGiven')}
            </p>
          ) : null}
        </GlassPanel>

        <GlassPanel>
          <JamParticipantList
            participants={session.participants}
            onSetControl={
              isHost && controlSupported
                ? (guestId, allow) => void setGuestControl(guestId, allow)
                : undefined
            }
            onRemove={isHost ? setRemoving : undefined}
            pendingUserIds={pendingControl}
          />
        </GlassPanel>

        <div className="mt-auto flex justify-end gap-2">
          {isHost ? (
            <Button
              variant="secondary"
              className="text-accent-red-strong border-accent-red/40 hover:bg-accent-red/10 gap-1.5"
              onClick={() => void endForEveryone()}
            >
              <XIcon size={16} /> {t('community:jamPage.endJamForEveryone')}
            </Button>
          ) : (
            <Button
              className="gap-1.5"
              variant="secondary"
              onClick={() => void leave()}
            >
              <LogOutIcon size={16} /> {t('community:jamPage.leaveJam')}
            </Button>
          )}
        </div>
      </div>
      <ConfirmDialog
        isOpen={removing !== null}
        destructive
        title={webT()('a11yNamed.removeFromJam', {
          name:
            removing?.displayName?.trim() ||
            removing?.username ||
            webT()('a11yNamed.thisGuest'),
        })}
        description={t('community:jamPage.theyStopHearingTheJam')}
        confirmLabel={t('community:jamPage.remove')}
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) {
            void removeGuest(removing);
          }
        }}
      />
    </TahtiJam>
  );
}
