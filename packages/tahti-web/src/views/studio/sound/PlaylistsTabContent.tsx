import { ArchiveIcon, ListPlusIcon, RadioTowerIcon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, Tooltip } from '@tahti-player/ui';

import { MaterialGroupsField } from '../../../components/MaterialGroupsField';
import { MaterialSetsField } from '../../../components/MaterialSetsField';
import type { SoundEditorState } from './useSoundEditor';

export function PlaylistsTabContent({
  state,
  isAudioClip,
}: {
  state: SoundEditorState;
  isAudioClip: boolean;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [open, setOpen] = useState(false);
  const {
    item,
    rotationBusy,
    toggleRotation,
    saving,
    visibility,
    moveToStash,
  } = state;

  if (!item) {
    return null;
  }

  const label = t('actions.addToPlaylistItem', { title: item.title });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Tooltip content={label} side="top">
          <Button
            size="icon-sm"
            variant="secondary"
            aria-label={label}
            onClick={() => setOpen(true)}
            data-testid="sound-playlists-groups-open"
          >
            <ListPlusIcon size={16} aria-hidden />
          </Button>
        </Tooltip>
        {!isAudioClip ? (
          <Button
            variant={item.isFallback ? 'secondary' : 'text'}
            disabled={rotationBusy}
            onClick={() => void toggleRotation()}
            aria-pressed={item.isFallback}
          >
            <RadioTowerIcon size={16} aria-hidden className="mr-1.5" />
            {item.isFallback
              ? t('studio:playlistsTabContentStates.removeFromRotation')
              : t('studio:playlistsTabContentStates.addToRotation')}
          </Button>
        ) : null}
        <Button
          variant="text"
          disabled={saving || visibility === 'PRIVATE'}
          onClick={() => void moveToStash()}
        >
          <ArchiveIcon size={16} aria-hidden className="mr-1.5" />
          {t('studio:playlistsTabContent.moveToPrivateStash')}
        </Button>
      </div>

      <Dialog.Root
        isOpen={open}
        onClose={() => setOpen(false)}
        className="max-w-2xl"
      >
        <Dialog.Title>{label}</Dialog.Title>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <MaterialSetsField soundId={item.id} headingLevel={2} />
          <MaterialGroupsField soundId={item.id} headingLevel={2} />
        </div>
        <Dialog.Actions>
          <Dialog.Close>{t('actions.close')}</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Root>
    </div>
  );
}
