import { useNavigate } from '@tanstack/react-router';
import {
  AudioLinesIcon,
  ClipboardCheckIcon,
  GaugeIcon,
  MoreHorizontalIcon,
  PauseIcon,
  PinIcon,
  PinOffIcon,
  PlayIcon,
  ScissorsIcon,
  SparklesIcon,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  ButtonLink,
  EditIconButton,
  SaveButton,
  Tooltip,
  TrackContextMenu,
  TrackProcessing,
} from '@tahti-player/ui';

import { EntitySocialHeader } from '../../../components/EntitySocialHeader';
import { PlayerWaveform } from '../../../components/PlayerWaveform';
import type { SoundEditorState } from './useSoundEditor';

const TrackAuditDialog = lazy(() =>
  import('../../../components/track-audit/TrackAuditDialog').then((m) => ({
    default: m.TrackAuditDialog,
  })),
);

export function SoundHeader({
  id,
  state,
  editing,
  onEditingChange,
}: {
  id: string;
  state: SoundEditorState;
  editing: boolean;
  onEditingChange: (next: boolean) => void;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const navigate = useNavigate();
  const {
    item,
    description,
    contentTypeLabel,
    pinned,
    pinBusy,
    togglePin,
    notReady,
    hasError,
    quickBusy,
    onNormalize,
    onAutoTrim,
    auditOpen,
    setAuditOpen,
    loadAuditSource,
    onApplyAudit,
    masteringEnabled,
    saving,
    title,
    save,
    isPlaying,
    playBusy,
    setPlayerStatus,
    startPlayback,
    peaks,
    isCurrent,
    currentTime,
    editList,
  } = state;

  const [auditLoaded, setAuditLoaded] = useState(false);
  useEffect(() => {
    if (auditOpen) {
      setAuditLoaded(true);
    }
  }, [auditOpen]);
  if (!item) {
    return null;
  }

  return (
    <EntitySocialHeader
      title={item.title}
      imageUrl={item.bannerUrl}
      imageAlt=""
      backdropUrl={item.backgroundUrl ?? item.bannerUrl}
      subtitle={
        item.isPublic === false ? (
          <span className="inline-flex flex-wrap items-center gap-2">
            {contentTypeLabel}
            <Badge
              variant="pill"
              color="secondary"
              data-testid="sound-visibility-chip"
            >
              {t('library.uploadVisibilityPrivate')}
            </Badge>
          </span>
        ) : (
          contentTypeLabel
        )
      }
      description={description.trim() || undefined}
      actions={
        <>
          <Tooltip
            content={
              pinned
                ? t('studio:soundHeaderStates.unpinFromPage')
                : t('studio:soundHeaderStates.pinToPage')
            }
            side="top"
          >
            <Button
              variant="secondary"
              size="icon-sm"
              className="bg-background text-foreground border-border rounded-md border-(length:--border-width)"
              disabled={pinBusy}
              onClick={() => void togglePin()}
              aria-label={
                pinned
                  ? t('studio:soundHeaderStates.unpinFromPage')
                  : t('studio:soundHeaderStates.pinToPage')
              }
            >
              {pinned ? (
                <PinOffIcon size={16} aria-hidden />
              ) : (
                <PinIcon size={16} aria-hidden />
              )}
            </Button>
          </Tooltip>
          <TrackContextMenu>
            <Tooltip content={t('studio:soundHeader.quickEdits')} side="top">
              <TrackContextMenu.Trigger>
                <Button
                  variant="text"
                  size="icon-sm"
                  className="bg-background text-foreground border-border rounded-md border-(length:--border-width)"
                  disabled={notReady || hasError}
                  aria-label={t('studio:soundHeader.quickEdits')}
                >
                  <MoreHorizontalIcon size={16} aria-hidden />
                </Button>
              </TrackContextMenu.Trigger>
            </Tooltip>
            <TrackContextMenu.Content>
              <TrackContextMenu.Header
                title={t('studio:soundHeader.quickEdits')}
              />
              <TrackContextMenu.Action
                disabled={quickBusy !== null}
                onClick={() => setAuditOpen(true)}
                icon={<ClipboardCheckIcon size={16} aria-hidden />}
              >
                {t('studio:trackAudit.action')}
              </TrackContextMenu.Action>
              <TrackContextMenu.Action
                disabled={quickBusy !== null}
                onClick={onNormalize}
                icon={<GaugeIcon size={16} aria-hidden />}
              >
                {quickBusy === 'normalize'
                  ? t('studio:soundHeaderStates.normalizing')
                  : t('studio:soundHeaderStates.normalizeAudio')}
              </TrackContextMenu.Action>
              <TrackContextMenu.Action
                disabled={quickBusy !== null}
                onClick={onAutoTrim}
                icon={<ScissorsIcon size={16} aria-hidden />}
              >
                {quickBusy === 'trim'
                  ? t('studio:soundHeaderStates.trimmingSilence')
                  : t('studio:soundHeaderStates.trimSilence')}
              </TrackContextMenu.Action>
              {masteringEnabled && (
                <TrackContextMenu.Action
                  onClick={() =>
                    void navigate({
                      to: '/studio/mastering/$id',
                      params: { id },
                    })
                  }
                  icon={<SparklesIcon size={16} aria-hidden />}
                >
                  {t('studio:soundHeaderText.master')}
                </TrackContextMenu.Action>
              )}
            </TrackContextMenu.Content>
          </TrackContextMenu>
          {auditLoaded ? (
            <Suspense fallback={null}>
              <TrackAuditDialog
                isOpen={auditOpen}
                onClose={() => setAuditOpen(false)}
                loadSource={loadAuditSource}
                applying={quickBusy === 'audit'}
                onApply={(fixes, metrics) => {
                  void onApplyAudit(fixes, metrics);
                }}
              />
            </Suspense>
          ) : null}
          <Tooltip content={t('studio:soundHeader.openAudioEditor')} side="top">
            <ButtonLink
              to="/studio/sounds/$id/editor"
              params={{ id }}
              variant="secondary"
              size="icon-sm"
              disabled={notReady || hasError}
              aria-label={t('studio:soundHeader.openAudioEditor')}
              className="bg-background text-foreground border-border rounded-md border-(length:--border-width)"
            >
              <AudioLinesIcon size={16} aria-hidden />
            </ButtonLink>
          </Tooltip>
          {editing ? (
            <SaveButton
              saving={saving}
              disabled={!title.trim()}
              onClick={() => void save()}
            />
          ) : null}
          <EditIconButton
            label={t('studio:soundHeader.editDetails')}
            editing={editing}
            onClick={() => onEditingChange(!editing)}
          />
        </>
      }
      data-testid="studio-sound-social-header"
    >
      <div className="flex items-center gap-4">
        <Tooltip
          content={
            isPlaying
              ? t('studio:soundHeaderStates.pauseTrack')
              : t('studio:soundHeaderStates.playTrack')
          }
          side="top"
        >
          <Button
            size="icon"
            className="size-14 shrink-0 rounded-full shadow-xl"
            disabled={playBusy || notReady || hasError}
            aria-label={
              isPlaying
                ? t('studio:soundHeaderStates.pauseTrack')
                : t('studio:soundHeaderStates.playTrack')
            }
            onClick={() => {
              if (isPlaying) {
                setPlayerStatus('paused');
              } else {
                void startPlayback();
              }
            }}
          >
            {isPlaying ? (
              <PauseIcon size={24} aria-hidden />
            ) : (
              <PlayIcon size={24} aria-hidden />
            )}
          </Button>
        </Tooltip>
        {notReady ? (
          <div className="min-w-0 flex-1">
            <TrackProcessing
              variant="waveform"
              label={t('studio:library.processing')}
            />
          </div>
        ) : (
          <div className="min-w-0 flex-1">
            <PlayerWaveform
              trackId={`sound:${id}`}
              label={item.title}
              peaks={peaks}
              coverUrl={item.bannerUrl}
              durationSec={editList?.sourceDuration ?? item.durationSec ?? 0}
              height={56}
              onSeek={(fraction) =>
                void startPlayback(
                  fraction *
                    (editList?.sourceDuration ?? item.durationSec ?? 0),
                )
              }
            />
            <div className="text-foreground-secondary mt-1 flex justify-between text-xs tabular-nums">
              <span>
                {isCurrent
                  ? `${Math.floor(currentTime / 60)}:${String(Math.floor(currentTime % 60)).padStart(2, '0')}`
                  : '0:00'}
              </span>
              <span>
                {Math.floor(
                  (editList?.sourceDuration ?? item.durationSec ?? 0) / 60,
                )}
                :
                {String(
                  Math.floor(
                    (editList?.sourceDuration ?? item.durationSec ?? 0) % 60,
                  ),
                ).padStart(2, '0')}
              </span>
            </div>
          </div>
        )}
      </div>
    </EntitySocialHeader>
  );
}
