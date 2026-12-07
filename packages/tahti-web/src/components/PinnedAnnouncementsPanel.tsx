import { PinIcon, SendIcon, Trash2Icon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Button, InlineLoader, Input, Tooltip } from '@tahti-player/ui';

import {
  deletePinnedAnnouncement,
  fetchPinnedAnnouncementsWithMeta,
  postPinnedAnnouncement,
  type PinnedAnnouncement,
} from '../api/announcements';
import { toastWithUndo } from '../lib/undoToast';
import { ConfirmDialog } from './ConfirmDialog';
import { PageEmpty, PageError } from './PageStates';
import { StudioPanel } from './StudioPanel';

export function PinnedAnnouncementsPanel({ slug }: { slug: string }) {
  const { t } = useTranslation(['web', 'studio']);
  const [items, setItems] = useState<PinnedAnnouncement[]>([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<PinnedAnnouncement | null>(
    null,
  );

  const reload = () => {
    setLoading(true);
    setLoadError(null);
    void fetchPinnedAnnouncementsWithMeta(slug)
      .then(({ data, meta }) => {
        setItems(data);
        setLoadError(meta.source === 'api' ? (meta.reason ?? null) : null);
      })
      .catch((err) => {
        setLoadError(
          err instanceof Error
            ? err.message
            : i18n.t('web:batch51.couldNotLoadAnnouncements'),
        );
      })
      .finally(() => setLoading(false));
  };

  useEffect(reload, [slug]);

  const publish = async () => {
    const text = body.trim();
    if (!text) {
      return;
    }
    setBusy(true);
    const result = await postPinnedAnnouncement(text);
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    const created = result.announcement;
    setBody('');
    setItems((current) => [created, ...current].slice(0, 3));
    toastWithUndo(i18n.t('web:batch56.announcementPinned'), {
      undo: () => deletePinnedAnnouncement(created.id),
      undoneMessage: i18n.t('web:batch56.announcementRemoved'),
      onUndone: () =>
        setItems((current) => current.filter((item) => item.id !== created.id)),
    });
  };

  const remove = async (item: PinnedAnnouncement) => {
    const result = await deletePinnedAnnouncement(item.id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setItems((current) => current.filter((entry) => entry.id !== item.id));
  };

  return (
    <StudioPanel
      title={t('studio:pinnedAnnouncementsPanel.pinnedAnnouncements')}
      description={t(
        'studio:pinnedAnnouncementsPanel.shortMessagesShownAboveChat',
      )}
    >
      <div className="flex flex-col gap-3">
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void publish();
          }}
        >
          <Input
            label=""
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder={t(
              'studio:pinnedAnnouncementsPanel.writeAnAnnouncement',
            )}
          />
          <Tooltip
            content={t('studio:pinnedAnnouncementsPanel.pinAnnouncement')}
            side="top"
          >
            <Button
              size="icon-sm"
              variant="secondary"
              aria-label={t('studio:pinnedAnnouncementsPanel.pinAnnouncement')}
              disabled={busy || !body.trim()}
              type="submit"
            >
              <SendIcon size={16} aria-hidden />
            </Button>
          </Tooltip>
        </form>
        {loading ? (
          <InlineLoader
            label={t('studio:pinnedAnnouncementsPanel.loadingAnnouncements')}
          />
        ) : loadError ? (
          <PageError
            title={t('loadErrors.couldNotLoadAnnouncements')}
            description={loadError}
            onRetry={reload}
          />
        ) : items.length === 0 ? (
          <PageEmpty title={t('empties.noPinnedAnnouncements')} />
        ) : (
          <ul className="border-border divide-border divide-y rounded-lg border">
            {items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 p-3">
                <PinIcon
                  size={16}
                  className="text-accent-orange-strong mt-0.5 shrink-0"
                  aria-hidden
                />
                <p className="min-w-0 flex-1 text-sm">{item.body}</p>
                <Tooltip
                  content={t(
                    'studio:pinnedAnnouncementsPanelLabels.deleteBody',
                    {
                      body: item.body,
                    },
                  )}
                  side="top"
                >
                  <Button
                    size="icon-sm"
                    variant="text"
                    aria-label={t(
                      'studio:pinnedAnnouncementsPanelLabels.deleteBody',
                      {
                        body: item.body,
                      },
                    )}
                    onClick={() => setPendingRemove(item)}
                  >
                    <Trash2Icon
                      className="text-accent-red-strong"
                      size={16}
                      aria-hidden
                    />
                  </Button>
                </Tooltip>
              </li>
            ))}
          </ul>
        )}
      </div>
      <ConfirmDialog
        isOpen={pendingRemove !== null}
        destructive
        title={
          pendingRemove
            ? t('studio:pinnedAnnouncements.removeNamed', {
                body: pendingRemove.body,
              })
            : t('studio:pinnedAnnouncements.removeTitle')
        }
        description={t('studio:pinnedAnnouncements.removeDescription')}
        confirmLabel={t('actions.remove')}
        onCancel={() => setPendingRemove(null)}
        onConfirm={() => {
          const item = pendingRemove;
          setPendingRemove(null);
          if (!item) {
            return;
          }
          void remove(item);
        }}
      />
    </StudioPanel>
  );
}
