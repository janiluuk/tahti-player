import { ReplyIcon, SendIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button, Textarea } from '@tahti-player/ui';

import {
  fetchAdminMailMessage,
  fetchAdminMailMessages,
  fetchAdminMailStatus,
  replyAdminMailMessage,
  type AdminMailMessage,
  type AdminMailMessageDetail,
  type AdminMailStatus,
} from '../../../../api/admin';
import { ListingDate } from '../../../../components/ListingDate';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../../components/PageStates';
import { StudioPanel } from '../../../../components/StudioPanel';

/** Shared support mailbox (hello@ / support@ / … → one IMAP box). Board
 * reads and replies as support@tahti.live. */
export function MailTab() {
  const { t } = useTranslation(['web', 'admin']);
  const [status, setStatus] = useState<AdminMailStatus | null>(null);
  const [messages, setMessages] = useState<AdminMailMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [selectedUid, setSelectedUid] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminMailMessageDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [selectedBoxes, setSelectedBoxes] = useState<string[]>([]);

  const toggleBox = (address: string) => {
    const normalized = address.toLowerCase();
    setSelectedBoxes((prev) =>
      prev.includes(normalized)
        ? prev.filter((item) => item !== normalized)
        : [...prev, normalized],
    );
  };

  const filteredMessages =
    selectedBoxes.length === 0
      ? messages
      : messages.filter((row) => {
          const recipient = row.to.toLowerCase();
          return selectedBoxes.some((box) => recipient.includes(box));
        });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void Promise.all([fetchAdminMailStatus(), fetchAdminMailMessages()])
      .then(([nextStatus, list]) => {
        if (cancelled) {
          return;
        }
        setStatus(nextStatus);
        setMessages(list.messages);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : String(err));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  useEffect(() => {
    if (selectedUid == null) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    setMsg(null);
    void fetchAdminMailMessage(selectedUid)
      .then((next) => {
        if (cancelled) {
          return;
        }
        setDetail(next);
        setMessages((current) => {
          const wasUnseen = current.some(
            (row) => row.uid === next.uid && !row.seen,
          );
          if (wasUnseen) {
            setStatus((s) =>
              s ? { ...s, unseen: Math.max(0, s.unseen - 1) } : s,
            );
          }
          return current.map((row) =>
            row.uid === next.uid ? { ...row, seen: true } : row,
          );
        });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setMsg(err instanceof Error ? err.message : String(err));
          setDetail(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setDetailLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedUid]);

  const sendReply = () => {
    if (selectedUid == null || !reply.trim()) {
      return;
    }
    setBusy(true);
    setMsg(null);
    void replyAdminMailMessage(selectedUid, reply.trim())
      .then(() => {
        setReply('');
        setMsg(t('admin:mailTab.replySent'));
      })
      .catch((err: unknown) => {
        setMsg(err instanceof Error ? err.message : String(err));
      })
      .finally(() => setBusy(false));
  };

  if (loading) {
    return <PageLoading label={t('admin:mailTab.loading')} />;
  }

  if (loadError && messages.length === 0) {
    return (
      <PageError
        title={t('admin:mailTab.loadError')}
        description={loadError}
        onRetry={() => setAttempt((n) => n + 1)}
      />
    );
  }

  if (status && !status.configured) {
    return (
      <PageEmpty
        title={t('admin:mailTab.notConfiguredTitle')}
        description={t('admin:mailTab.notConfiguredDescription')}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="border-border bg-background-secondary/30 flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="min-w-0">
          <p className="text-sm font-medium">{t('admin:mailTab.sharedBox')}</p>
          <p className="text-foreground-secondary text-xs">
            {t('admin:mailTab.replyAs', {
              address: status?.replyFrom ?? 'support@tahti.live',
            })}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="pill" color="orange">
            {t('admin:mailTab.unseenCount', { count: status?.unseen ?? 0 })}
          </Badge>
          <Badge variant="pill" color="cyan">
            {t('admin:mailTab.totalCount', { count: status?.total ?? 0 })}
          </Badge>
        </div>
      </div>

      {status?.aliases?.length ? (
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label={t('admin:mailTab.aliasesLabel')}
          data-testid="admin-mail-box-filter"
        >
          <Button
            size="xs"
            variant={selectedBoxes.length === 0 ? 'secondary' : 'text'}
            aria-pressed={selectedBoxes.length === 0}
            onClick={() => setSelectedBoxes([])}
          >
            {t('admin:adminMissedShows.filterAll')}
          </Button>
          {status.aliases.map((address) => {
            const active = selectedBoxes.includes(address.toLowerCase());
            return (
              <Button
                key={address}
                size="xs"
                variant={active ? 'secondary' : 'text'}
                aria-pressed={active}
                onClick={() => toggleBox(address)}
              >
                {address}
              </Button>
            );
          })}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <StudioPanel className="max-h-[32rem] overflow-y-auto p-0 sm:p-0">
          {filteredMessages.length === 0 ? (
            <PageEmpty
              title={t('admin:mailTab.emptyTitle')}
              description={t('admin:mailTab.emptyDescription')}
            />
          ) : (
            <ul className="divide-border divide-y">
              {filteredMessages.map((row) => (
                <li key={row.uid}>
                  <Button
                    variant="text"
                    size="flexible"
                    onClick={() => setSelectedUid(row.uid)}
                    className={`block w-full rounded-none px-3 py-2.5 text-left text-sm font-normal whitespace-normal active:scale-100 ${
                      selectedUid === row.uid ? 'bg-background-secondary' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`line-clamp-2 min-w-0 break-words ${
                          row.seen ? 'font-normal' : 'font-semibold'
                        }`}
                        title={row.subject}
                      >
                        {row.subject}
                      </span>
                      {!row.seen ? (
                        <Badge variant="pill" color="orange">
                          {t('admin:mailTab.unread')}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="text-foreground-secondary truncate text-xs">
                      {row.from} → {row.to} · <ListingDate value={row.date} />
                    </div>
                    {row.snippet ? (
                      <p className="text-foreground-secondary mt-1 line-clamp-2 text-xs">
                        {row.snippet}
                      </p>
                    ) : null}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </StudioPanel>

        <StudioPanel className="flex min-h-[24rem] min-w-0 flex-col p-0 sm:p-0">
          {selectedUid == null ? (
            <p className="text-foreground-secondary p-4 text-sm">
              {t('admin:mailTab.selectAMessage')}
            </p>
          ) : detailLoading || !detail ? (
            <PageLoading label={t('admin:mailTab.loadingMessage')} />
          ) : (
            <>
              <div className="border-border border-b px-4 py-3">
                <h2 className="text-sm font-semibold">{detail.subject}</h2>
                <p className="text-foreground-secondary text-xs">
                  {detail.from} → {detail.to} ·{' '}
                  <ListingDate value={detail.date} />
                </p>
              </div>
              <div className="flex-1 overflow-y-auto px-4 py-3">
                <pre className="font-sans text-sm break-words whitespace-pre-wrap">
                  {detail.text || t('admin:mailTab.noPlainText')}
                </pre>
              </div>
              <div className="border-border border-t px-4 py-3">
                <label className="sr-only" htmlFor="admin-mail-reply">
                  {t('admin:mailTab.replyLabel')}
                </label>
                <Textarea
                  id="admin-mail-reply"
                  className="mb-2 min-h-[6rem] w-full text-sm"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder={t('admin:mailTab.replyPlaceholder')}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    className="gap-1.5"
                    size="sm"
                    disabled={busy || !reply.trim()}
                    onClick={sendReply}
                  >
                    <SendIcon size={14} aria-hidden />
                    {t('admin:mailTab.sendReply')}
                  </Button>
                  <span className="text-foreground-secondary inline-flex items-center gap-1 text-xs">
                    <ReplyIcon size={12} aria-hidden />
                    {status?.replyFrom ?? 'support@tahti.live'}
                  </span>
                  {msg ? (
                    <span className="text-foreground-secondary text-xs">
                      {msg}
                    </span>
                  ) : null}
                </div>
              </div>
            </>
          )}
        </StudioPanel>
      </div>
    </div>
  );
}
