import { useNavigate } from '@tanstack/react-router';
import {
  AudioLinesIcon,
  ClipboardCheckIcon,
  GlobeIcon,
  MoreHorizontalIcon,
  PinIcon,
  PinOffIcon,
  SparklesIcon,
  Trash2Icon,
  WrenchIcon,
} from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ConfirmDialog,
  Tooltip,
  TrackContextMenu,
} from '@tahti-player/ui';

import type { StudioSound } from '../api/studio-types';
import { isPinned } from '../lib/pinnedTracks';
import { soundStatusLabel } from '../lib/soundStatusLabel';
import { useMasteringFeatureStore } from '../plugins/mastering/store';

type StudioSoundRowMenuProps = {
  item: StudioSound;
  busy: boolean;
  hasEmbed: boolean;
  onTogglePin: () => void;
  onDelete: () => void;
  /** Shown for a ready private track; asks before publishing it. */
  onMakePublic?: () => void;
};

export function soundIsPublic(item: StudioSound): boolean {
  return item.isPublic ?? item.visibility === 'PUBLIC';
}

/** Storybook TrackContextMenu for Studio → Sounds row overflow actions. */
export function StudioSoundRowMenu({
  item,
  busy,
  hasEmbed,
  onTogglePin,
  onDelete,
  onMakePublic,
}: StudioSoundRowMenuProps) {
  const { t } = useTranslation(['web', 'studio']);
  const navigate = useNavigate();
  const masteringEnabled = useMasteringFeatureStore((state) => state.enabled);
  const pinned = isPinned(item);
  const [confirmPublic, setConfirmPublic] = useState(false);
  const canMakePublic =
    onMakePublic != null && item.status === 'READY' && !soundIsPublic(item);

  return (
    <>
      <TrackContextMenu>
        <Tooltip content={t('studio:studioSoundRowMenu.more')} side="top">
          <TrackContextMenu.Trigger>
            <Button
              size="icon-sm"
              variant="text"
              aria-label={t(
                'studio:studioSoundRowMenuLabels.moreActionsForTitle',
                {
                  title: item.title,
                },
              )}
            >
              <MoreHorizontalIcon size={16} aria-hidden />
            </Button>
          </TrackContextMenu.Trigger>
        </Tooltip>
        <TrackContextMenu.Content>
          <TrackContextMenu.Header
            title={item.title}
            subtitle={
              item.status ? soundStatusLabel(item.status, t) : undefined
            }
          />
          {canMakePublic ? (
            <TrackContextMenu.Action
              icon={<GlobeIcon size={16} />}
              onClick={() => {
                if (!busy) {
                  setConfirmPublic(true);
                }
              }}
            >
              {t('studio:studioSoundRowMenu.makePublic')}
            </TrackContextMenu.Action>
          ) : null}
          <TrackContextMenu.Action
            icon={pinned ? <PinOffIcon size={16} /> : <PinIcon size={16} />}
            onClick={() => {
              if (busy) {
                return;
              }
              onTogglePin();
            }}
          >
            {pinned
              ? t('studio:studioSoundRowMenuStates.unpinFromPage')
              : t('studio:studioSoundRowMenuStates.pinToPage')}
          </TrackContextMenu.Action>
          {!hasEmbed ? (
            <TrackContextMenu.Submenu>
              <TrackContextMenu.Submenu.Trigger icon={<WrenchIcon size={16} />}>
                {t('studio:studioSoundRowMenu.audioTools')}
              </TrackContextMenu.Submenu.Trigger>
              <TrackContextMenu.Submenu.Content>
                <TrackContextMenu.Action
                  icon={<AudioLinesIcon size={16} />}
                  onClick={() =>
                    void navigate({
                      to: '/studio/sounds/$id/editor',
                      params: { id: item.id },
                    })
                  }
                >
                  {t('studio:studioSoundRowMenu.openInProEditor')}
                </TrackContextMenu.Action>
                <TrackContextMenu.Action
                  icon={<ClipboardCheckIcon size={16} />}
                  onClick={() =>
                    void navigate({
                      to: '/studio/sounds/$id',
                      params: { id: item.id },
                      search: { audit: true },
                    })
                  }
                >
                  {t('studio:trackAudit.action')}
                </TrackContextMenu.Action>
                {masteringEnabled ? (
                  <TrackContextMenu.Action
                    icon={<SparklesIcon size={16} />}
                    onClick={() =>
                      void navigate({
                        to: '/studio/mastering/$id',
                        params: { id: item.id },
                      })
                    }
                  >
                    {t('studio:studioSoundRowMenu.referenceMastering')}
                  </TrackContextMenu.Action>
                ) : null}
              </TrackContextMenu.Submenu.Content>
            </TrackContextMenu.Submenu>
          ) : null}
          <TrackContextMenu.Action
            icon={<Trash2Icon className="text-accent-red-strong" size={16} />}
            onClick={onDelete}
          >
            {t('studio:studioSoundRowMenu.delete')}
          </TrackContextMenu.Action>
        </TrackContextMenu.Content>
      </TrackContextMenu>
      {canMakePublic ? (
        <ConfirmDialog
          isOpen={confirmPublic}
          title={t('studio:studioSoundRowMenu.makePublicTitle', {
            title: item.title,
          })}
          description={t('studio:studioSoundRowMenu.makePublicDescription')}
          confirmLabel={t('studio:studioSoundRowMenu.makePublicConfirm')}
          onCancel={() => setConfirmPublic(false)}
          onConfirm={() => {
            setConfirmPublic(false);
            onMakePublic?.();
          }}
        />
      ) : null}
    </>
  );
}
