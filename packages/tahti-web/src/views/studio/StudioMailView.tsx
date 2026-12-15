import {
  InboxIcon,
  MailIcon,
  PenLineIcon,
  ReplyIcon,
  SendIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  Dialog,
  Input,
  SegmentedControl,
  Textarea,
  ViewShell,
} from '@tahti-player/ui';

import {
  activatePersonalMail,
  fetchPersonalMailMessage,
  fetchPersonalMailMessages,
  fetchPersonalMailStatus,
  replyPersonalMail,
  sendPersonalMail,
  type PersonalMailFolder,
  type PersonalMailMessage,
  type PersonalMailRow,
  type PersonalMailStatus,
} from '../../api/personal-mail';
import { ListingDate } from '../../components/ListingDate';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function ActivatePanel({
  status,
  onActivated,
}: {
  status: PersonalMailStatus;
  onActivated: (next: PersonalMailStatus) => void;
}) {
  const { t } = useTranslation('studio');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reason = status.blocked;

  const activate = () => {
    setBusy(true);
    setError(null);
    void activatePersonalMail()
      .then(onActivated)
      .catch((err: unknown) => setError(errorText(err)))
      .finally(() => setBusy(false));
  };

  return (
    <StudioPanel>
      <div className="flex flex-col gap-3" data-testid="personal-mail-activate">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <MailIcon size={18} aria-hidden />
          {t('studioMail.activateTitle', { address: status.address })}
        </h2>
        <p className="text-foreground-secondary text-sm">
          {t('studioMail.activateBody')}
        </p>
        {reason ? (
          <p className="text-sm" data-testid="personal-mail-blocked">
            {reason === 'not-eligible'
              ? t('studioMail.blockedNotEligible')
              : reason === 'reserved-name'
                ? t('studioMail.blockedReservedName')
                : t('studioMail.blockedUnavailable')}
          </p>
        ) : (
          <div>
            <Button onClick={activate} disabled={busy}>
              <MailIcon size={16} aria-hidden className="mr-1.5" />
              {busy
                ? t('studioMail.activating')
                : t('studioMail.activate', { address: status.address })}
            </Button>
          </div>
        )}
        {error ? (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        ) : null}
      </div>
    </StudioPanel>
  );
}

function ComposeDialog({
  isOpen,
  onClose,
  onSent,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSent: () => void;
}) {
  const { t } = useTranslation(['studio', 'web']);
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = () => {
    setBusy(true);
    setError(null);
    void sendPersonalMail({
      to: to.trim(),
      subject: subject.trim(),
      body: body.trim(),
    })
      .then(() => {
        setTo('');
        setSubject('');
        setBody('');
        onSent();
      })
      .catch((err: unknown) => setError(errorText(err)))
      .finally(() => setBusy(false));
  };

  return (
    <Dialog.Root isOpen={isOpen} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <Dialog.Title>{t('studio:studioMail.newMessage')}</Dialog.Title>
        <div className="mt-4 flex flex-col gap-3">
          <Input
            inputMode="email"
            label={t('studio:studioMail.to')}
            value={to}
            onChange={(e) => setTo(e.target.value)}
            autoFocus
          />
          <Input
            label={t('studio:studioMail.subject')}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <Textarea
            label={t('studio:studioMail.message')}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={8}
          />
          {error ? (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          ) : null}
        </div>
        <Dialog.Actions>
          <Dialog.Close>{t('web:actions.cancel')}</Dialog.Close>
          <Button
            type="submit"
            disabled={busy || !to.trim() || !subject.trim() || !body.trim()}
          >
            <SendIcon size={16} aria-hidden className="mr-1.5" />
            {busy
              ? t('studio:studioMail.sending')
              : t('studio:studioMail.send')}
          </Button>
        </Dialog.Actions>
      </form>
    </Dialog.Root>
  );
}

function Mailbox({ status }: { status: PersonalMailStatus }) {
  const { t } = useTranslation('studio');
  const [folder, setFolder] = useState<PersonalMailFolder>('inbox');
  const [messages, setMessages] = useState<PersonalMailRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [detail, setDetail] = useState<PersonalMailMessage | null>(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void fetchPersonalMailMessages(folder)
      .then((list) => {
        if (!cancelled) {
          setMessages(list.messages);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(errorText(err));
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
  }, [folder, attempt]);

  useEffect(() => {
    setDetail(null);
    setReply('');
    if (selected == null) {
      return;
    }
    let cancelled = false;
    void fetchPersonalMailMessage(folder, selected)
      .then((next) => {
        if (cancelled) {
          return;
        }
        setDetail(next);
        setMessages((current) =>
          current.map((row) =>
            row.uid === next.uid ? { ...row, seen: true } : row,
          ),
        );
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setNotice(errorText(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [folder, selected]);

  const sendReply = () => {
    if (selected == null || !reply.trim()) {
      return;
    }
    setBusy(true);
    setNotice(null);
    void replyPersonalMail(selected, reply.trim())
      .then(() => {
        setReply('');
        setNotice(t('studioMail.replySent'));
      })
      .catch((err: unknown) => setNotice(errorText(err)))
      .finally(() => setBusy(false));
  };

  const unseen = messages.filter((row) => !row.seen).length;

  return (
    <div className="flex flex-col gap-4" data-testid="personal-mailbox">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="text-sm font-medium"
            data-testid="personal-mail-address"
          >
            {status.address}
          </span>
          {folder === 'inbox' && unseen > 0 ? (
            <Badge variant="pill" color="orange">
              {t('studioMail.unreadCount', { count: unseen })}
            </Badge>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            aria-label={t('studioMail.folders')}
            options={[
              {
                id: 'inbox',
                label: t('studioMail.inbox'),
                icon: <InboxIcon size={14} aria-hidden />,
              },
              {
                id: 'sent',
                label: t('studioMail.sent'),
                icon: <SendIcon size={14} aria-hidden />,
              },
            ]}
            value={folder}
            onChange={(next) => {
              setFolder(next);
              setSelected(null);
              setNotice(null);
            }}
          />
          <Button size="sm" onClick={() => setComposing(true)}>
            <PenLineIcon size={16} aria-hidden className="mr-1.5" />
            {t('studioMail.write')}
          </Button>
        </div>
      </div>

      {notice && selected == null ? (
        <p role="status" className="text-sm">
          {notice}
        </p>
      ) : null}

      {loading ? (
        <PageLoading label={t('studioMail.loading')} />
      ) : loadError ? (
        <PageError
          title={t('studioMail.loadError')}
          description={loadError}
          onRetry={reload}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <StudioPanel className="max-h-[32rem] overflow-y-auto p-0 sm:p-0">
            {messages.length === 0 ? (
              <PageEmpty
                title={
                  folder === 'inbox'
                    ? t('studioMail.emptyInbox')
                    : t('studioMail.emptySent')
                }
                description={t('studioMail.emptyHint', {
                  address: status.address,
                })}
              />
            ) : (
              <ul
                className="divide-border divide-y"
                data-testid="personal-mail-list"
              >
                {messages.map((row) => (
                  <li key={row.uid}>
                    <Button
                      variant="text"
                      size="flexible"
                      onClick={() => setSelected(row.uid)}
                      aria-current={selected === row.uid ? 'true' : undefined}
                      className={`block w-full rounded-none px-3 py-2.5 text-left text-sm font-normal whitespace-normal active:scale-100 ${
                        selected === row.uid ? 'bg-background-secondary' : ''
                      }`}
                    >
                      <span
                        className={`line-clamp-2 block break-words ${
                          row.seen ? 'font-normal' : 'font-semibold'
                        }`}
                      >
                        {row.subject}
                      </span>
                      <span className="text-foreground-secondary block truncate text-xs">
                        {folder === 'inbox' ? row.from : row.to} ·{' '}
                        <ListingDate value={row.date} />
                      </span>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </StudioPanel>

          <StudioPanel className="flex min-h-[24rem] min-w-0 flex-col p-0 sm:p-0">
            {selected == null ? (
              <p className="text-foreground-secondary p-4 text-sm">
                {t('studioMail.pickAMessage')}
              </p>
            ) : !detail ? (
              <PageLoading label={t('studioMail.loadingMessage')} />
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
                  <pre
                    className="font-sans text-sm break-words whitespace-pre-wrap"
                    data-testid="personal-mail-body"
                  >
                    {detail.text || t('studioMail.noPlainText')}
                  </pre>
                </div>
                {folder === 'inbox' ? (
                  <div className="border-border flex flex-col gap-2 border-t px-4 py-3">
                    <Textarea
                      label={t('studioMail.replyLabel')}
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      rows={5}
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <Button
                        size="sm"
                        onClick={sendReply}
                        disabled={busy || !reply.trim()}
                      >
                        <ReplyIcon size={16} aria-hidden className="mr-1.5" />
                        {busy
                          ? t('studioMail.sending')
                          : t('studioMail.sendReply')}
                      </Button>
                      {notice ? (
                        <span role="status" className="text-sm">
                          {notice}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </StudioPanel>
        </div>
      )}

      <ComposeDialog
        isOpen={composing}
        onClose={() => setComposing(false)}
        onSent={() => {
          setComposing(false);
          setNotice(t('studioMail.messageSent'));
          if (folder === 'sent') {
            reload();
          }
        }}
      />
    </div>
  );
}

/** username@tahti.live for artists and board members: turn it on, then
 * read, reply and write mail without a separate mail app. */
export function StudioMailView() {
  const { t } = useTranslation('studio');
  const [status, setStatus] = useState<PersonalMailStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    void fetchPersonalMailStatus()
      .then((next) => {
        if (!cancelled) {
          setStatus(next);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(errorText(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  return (
    <StudioGate requireChannel={false}>
      <div className="studio-page-layout mx-auto flex max-w-5xl flex-col gap-4 px-1 py-2">
        <ViewShell
          title={t('studioMail.title')}
          subtitle={t('studioMail.subtitle')}
          classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
        >
          {error ? (
            <PageError
              title={t('studioMail.loadError')}
              description={error}
              onRetry={() => setAttempt((n) => n + 1)}
            />
          ) : !status ? (
            <PageLoading label={t('studioMail.loading')} />
          ) : status.active ? (
            <Mailbox status={status} />
          ) : (
            <ActivatePanel status={status} onActivated={setStatus} />
          )}
        </ViewShell>
      </div>
    </StudioGate>
  );
}
