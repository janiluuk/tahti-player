import { useNavigate } from '@tanstack/react-router';
import {
  GlobeIcon,
  HeadphonesIcon,
  LockIcon,
  MoreVerticalIcon,
  Share2Icon,
  Trash2Icon,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Popover } from '@tahti-player/ui';

import { deleteStudioCollection, patchStudioCollection } from '../api/studio';
import type { StudioCollection } from '../api/studio-types';
import { normalizeCollectionStyle } from '../content/collectionStyles';
import { collectionKind } from '../lib/collectionKind';
import { studioT, webT } from '../lib/webT';
import { ConfirmDialog } from './ConfirmDialog';

/** "⋮" more-options menu shared by the Collection and Playlist editors —
 * both edit the same `StudioCollection` entity via the same delete
 * endpoint. Export is client-side JSON (no export API exists). The
 * Collections list reuses it per row with `onDeleted` / `onChanged`. */
export function StudioCollectionMoreMenu({
  col,
  kindLabel,
  onDeleted,
  onChanged,
}: {
  col: StudioCollection;
  /** e.g. "collection", "playlist", "DJ set" — used in labels/toasts. */
  kindLabel: string;
  /** Replaces the default "go back to /studio/collections" after a delete. */
  onDeleted?: () => void;
  /** Shows a public/private switch and receives the saved collection. */
  onChanged?: (col: StudioCollection) => void;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const isPrivate =
    (col.visibility ?? (col.isPublic === false ? 'PRIVATE' : 'PUBLIC')) ===
    'PRIVATE';
  const looksLikeUnmarkedSet =
    normalizeCollectionStyle(col.style ?? col.type) === 'PLAYLIST' &&
    collectionKind({ type: col.type, name: col.name }) === 'dj-set';

  const markAsDjSet = () => {
    void patchStudioCollection(col.slug, { style: 'DJ_SET_SERIES' }).then(
      (result) => {
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        onChanged?.(result.data);
        toast.success(
          t('studio:studioCollectionMoreMenuStates.markedAsDjSet', {
            name: col.name,
          }),
        );
      },
    );
  };

  const toggleVisibility = () => {
    const visibility = isPrivate ? 'PUBLIC' : 'PRIVATE';
    void patchStudioCollection(col.slug, {
      visibility,
      isPublic: visibility === 'PUBLIC',
    }).then((result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onChanged?.(result.data);
      toast.success(
        visibility === 'PUBLIC'
          ? webT()('strings50n.collectionPublic', { name: col.name })
          : webT()('strings50n.collectionPrivate', { name: col.name }),
      );
    });
  };

  const exportAsJson = () => {
    const payload = {
      name: col.name,
      description: col.description ?? null,
      style: col.style ?? col.type ?? null,
      items: (col.items ?? []).map((item) => ({
        title: item.sound?.title ?? item.release?.title ?? item.id,
        durationSec: item.sound?.durationSec ?? null,
        soundId: item.soundId ?? null,
        releaseId: item.releaseId ?? null,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${col.slug || 'collection'}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const confirmDelete = () => {
    if (deleting) {
      return;
    }
    setDeleting(true);
    void deleteStudioCollection(col.slug).then((result) => {
      if (!result.ok) {
        setDeleting(false);
        toast.error(result.error);
        return;
      }
      setConfirmOpen(false);
      toast.success(
        studioT()('studio:collectionMenu30j.deleted', {
          kind: `${kindLabel.charAt(0).toUpperCase()}${kindLabel.slice(1)}`,
        }),
      );
      if (onDeleted) {
        onDeleted();
      } else {
        void navigate({ to: '/studio/collections' });
      }
    });
  };

  return (
    <>
      <Popover
        anchor="bottom end"
        tooltip={{ content: t('uiStringsBatch41.moreOptions'), side: 'top' }}
        trigger={
          <Button
            variant="text"
            size="icon"
            aria-label={
              onDeleted
                ? webT()('templateText.moreOptionsFor', { name: col.name })
                : webT()('templateText.moreOptionsFor', { name: kindLabel })
            }
          >
            <MoreVerticalIcon size={16} aria-hidden />
          </Button>
        }
        panelClassName="min-w-48"
      >
        <Popover.Menu>
          {onChanged ? (
            <Popover.Item
              closeOnClick
              icon={
                isPrivate ? <GlobeIcon size={16} /> : <LockIcon size={16} />
              }
              onClick={toggleVisibility}
            >
              {isPrivate
                ? t('studio:studioCollectionMoreMenuStates.makePublic')
                : t('studio:studioCollectionMoreMenuStates.makePrivate')}
            </Popover.Item>
          ) : null}
          {onChanged && looksLikeUnmarkedSet ? (
            <Popover.Item
              closeOnClick
              icon={<HeadphonesIcon size={16} />}
              onClick={markAsDjSet}
            >
              {t('studio:studioCollectionMoreMenuStates.markAsDjSet')}
            </Popover.Item>
          ) : null}
          {col.items ? (
            <Popover.Item
              closeOnClick
              icon={<Share2Icon size={16} />}
              onClick={exportAsJson}
            >
              {t('studio:studioCollectionMoreMenuText.exportAsJson')}
            </Popover.Item>
          ) : null}
          <Popover.Item
            closeOnClick
            intent="danger"
            icon={<Trash2Icon className="text-accent-red-strong" size={16} />}
            onClick={() => setConfirmOpen(true)}
          >
            {webT()('strings50n.deleteKind', { kind: kindLabel })}
          </Popover.Item>
        </Popover.Menu>
      </Popover>
      <ConfirmDialog
        isOpen={confirmOpen}
        title={t('studio:studioCollectionMoreMenuLabels.deleteName', {
          name: col.name,
        })}
        description={t(
          'studio:studioCollectionMoreMenuLabels.thisPermanentlyDeletesTheKindlabel',
          { kindLabel },
        )}
        confirmLabel={
          deleting
            ? t('studio:studioCollectionMoreMenuStates.deleting')
            : t('studio:studioCollectionMoreMenuStates.delete')
        }
        destructive
        onCancel={() => setConfirmOpen(false)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
