import { useNavigate, useParams } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  Input,
  MediaArtwork,
  ViewShell,
} from '@tahti-player/ui';

import { fetchBlockedUsers } from '../api/blocks';
import {
  fetchConversation,
  fetchConversations,
  fetchOlderMessages,
  searchUsers,
  sendDm,
  startConversation,
  type ChatDm,
  type ConversationSummary,
} from '../api/messages';
import { DmBlockButton } from '../components/DmBlockButton';
import { DmRoleBadge } from '../components/DmRoleBadge';
import { DmThreadMessages } from '../components/DmThreadMessages';
import { MessageContacts } from '../components/MessageContacts';
import { PageEmpty, PageError } from '../components/PageStates';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';

export function MessagesView({
  threadId: threadIdProp,
}: { threadId?: string } = {}) {
  const { t } = useTranslation(['web', 'community']);
  const routeParams = useParams({ strict: false }) as { id?: string };
  const threadId = threadIdProp ?? routeParams.id;
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [inbox, setInbox] = useState<ConversationSummary[]>([]);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(threadId ?? null);
  const [messages, setMessages] = useState<ChatDm[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderError, setOlderError] = useState(false);
  const [threadError, setThreadError] = useState<string | null>(null);
  const [other, setOther] = useState<ConversationSummary['otherUser'] | null>(
    null,
  );
  const [body, setBody] = useState('');
  const [composeUser, setComposeUser] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [blockedUsernames, setBlockedUsernames] = useState<Set<string>>(
    () => new Set(),
  );

  const reloadInbox = () => {
    void fetchConversations().then((r) => {
      setInbox(r.data);
      setInboxError(r.meta.source === 'api' ? (r.meta.reason ?? null) : null);
    });
  };

  useEffect(() => {
    if (!user) {
      return;
    }
    reloadInbox();
    void fetchBlockedUsers().then((blocked) =>
      setBlockedUsernames(new Set(blocked.map((b) => b.username))),
    );
  }, [user]);

  const setBlocked = (username: string, blocked: boolean) => {
    setBlockedUsernames((current) => {
      const next = new Set(current);
      if (blocked) {
        next.add(username);
      } else {
        next.delete(username);
      }
      return next;
    });
  };

  const loadedThreadRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user || !threadId || loadedThreadRef.current === threadId) {
      return;
    }
    setActiveId(threadId);
    loadThread(threadId);
  }, [user, threadId]);

  function loadThread(id: string) {
    loadedThreadRef.current = id;
    setThreadError(null);
    setOlderError(false);
    void fetchConversation(id).then((r) => {
      if (!r.data) {
        const reason = r.meta.source === 'api' ? (r.meta.reason ?? null) : null;
        setMessages([]);
        setHasMore(false);
        setOther(null);
        setThreadError(
          reason ?? i18n.t('web:batch52.couldNotLoadConversation'),
        );
        return;
      }
      setMessages(r.data.messages);
      setHasMore(r.data.hasMore === true);
      setOther(r.data.otherUser);
    });
  }

  const threadRef = useRef<HTMLDivElement>(null);

  const openThread = (id: string) => {
    setActiveId(id);
    loadThread(id);
    requestAnimationFrame(() => {
      threadRef.current?.scrollIntoView?.({ block: 'nearest' });
    });
    void navigate({ to: '/messages/$id', params: { id } });
  };

  const loadOlder = () => {
    const id = activeId;
    const oldest = messages[0];
    if (!id || !oldest || loadingOlder) {
      return;
    }
    setLoadingOlder(true);
    setOlderError(false);
    void fetchOlderMessages(id, oldest.id).then((page) => {
      setLoadingOlder(false);
      if (!page) {
        setOlderError(true);
        return;
      }
      const shown = new Set(messages.map((m) => m.id));
      setMessages((current) => [
        ...page.messages.filter((m) => !shown.has(m.id)),
        ...current,
      ]);
      setHasMore(page.hasMore);
    });
  };

  const markUnavailable = (id: string) => {
    setOther((o) => (o ? { ...o, available: false } : o));
    setInbox((list) =>
      list.map((c) =>
        c.id === id
          ? { ...c, otherUser: { ...c.otherUser, available: false } }
          : c,
      ),
    );
  };

  const send = () => {
    const text = body.trim();
    const id = activeId;
    if (!text || !id) {
      return;
    }
    void sendDm(id, text).then((r) => {
      if (r.ok) {
        setBody('');
        openThread(id);
        reloadInbox();
      } else if (r.recipientUnavailable) {
        markUnavailable(id);
      } else {
        setMsg(r.error);
      }
    });
  };

  const start = (username: string) => {
    setStarting(true);
    setMsg(null);
    void startConversation(username).then((r) => {
      setStarting(false);
      if (!r.ok) {
        setMsg(r.error);
      } else {
        setComposeUser('');
        reloadInbox();
        openThread(r.conversationId);
      }
    });
  };

  if (!user) {
    return (
      <ViewShell
        title={t('community:messagesPage.messages')}
        data-testid="messages-view"
        classes={{ root: 'px-0 pt-0 mx-auto max-w-4xl' }}
      >
        <p className="text-foreground-secondary text-sm">
          {t('community:messagesPage.signInToReadDms')}
        </p>
        <Button
          size="sm"
          onClick={() => useAuthModalStore.getState().open('login')}
        >
          {t('community:messagesPage.logIn')}
        </Button>
      </ViewShell>
    );
  }

  return (
    <ViewShell
      title={t('community:messagesPage.messages')}
      data-testid="messages-view"
      classes={{ root: 'px-0 pt-0 mx-auto max-w-4xl' }}
    >
      <div className="flex flex-col gap-4">
        <form
          className="border-border flex flex-wrap items-end gap-2 rounded-lg border p-3"
          onSubmit={(event) => {
            event.preventDefault();
            const query = composeUser.trim();
            if (!query || starting) {
              return;
            }
            setMsg(null);
            void searchUsers(query).then((r) => {
              const match =
                r.data.find(
                  (u) => u.username.toLowerCase() === query.toLowerCase(),
                ) ?? r.data[0];
              if (!match) {
                setMsg(
                  t('community:messagesViewBatch33.noAccountFound', { query }),
                );
                return;
              }
              setComposeUser(match.username);
              start(match.username);
            });
          }}
        >
          <div className="min-w-36 flex-1">
            <Input
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              label={t('community:messagesPage.findOrMessage')}
              value={composeUser}
              onChange={(e) => setComposeUser(e.target.value)}
              placeholder={t(
                'community:messagesViewBatch33.usernamePlaceholder',
              )}
            />
          </div>
          <Button
            type="submit"
            size="sm"
            disabled={starting || !composeUser.trim()}
          >
            {t('community:messagesPage.message')}
          </Button>
        </form>

        <MessageContacts onPick={start} disabled={starting} />

        {msg && (
          <p className="text-sm" role="status">
            {msg}
          </p>
        )}

        <div className="grid gap-4 md:grid-cols-[240px_1fr]">
          <ul className="border-border divide-border max-h-96 divide-y overflow-y-auto rounded-lg border">
            {inboxError && inbox.length === 0 ? (
              <li className="p-3">
                <PageError
                  title={t('loadErrors.couldNotLoadYourConversations')}
                  description={inboxError}
                  onRetry={reloadInbox}
                />
              </li>
            ) : inbox.length === 0 ? (
              <li className="p-3">
                <PageEmpty
                  title={t('empties.noConversationsYet')}
                  description={t('empties.searchForSomeoneAboveOrFind')}
                  action={
                    <ButtonLink
                      to="/discover"
                      search={{ tab: 'artists' }}
                      size="sm"
                      variant="secondary"
                    >
                      {t('community:messagesPage.browseArtists')}
                    </ButtonLink>
                  }
                />
              </li>
            ) : (
              inbox.map((c) => (
                <li key={c.id}>
                  <Button
                    variant="text"
                    size="flexible"
                    onClick={() => openThread(c.id)}
                    aria-current={activeId === c.id ? 'page' : undefined}
                    className={`w-full flex-row items-center gap-2.5 rounded-none border-l-2 px-3 py-2 text-left text-sm whitespace-normal active:scale-100 ${
                      activeId === c.id
                        ? 'border-accent-purple bg-accent-purple/20 text-foreground'
                        : 'hover:bg-background-secondary border-transparent'
                    }`}
                  >
                    <MediaArtwork
                      src={c.otherUser.avatarUrl}
                      alt=""
                      seed={c.otherUser.username}
                      size="sm"
                      className="size-9 shrink-0 rounded-full"
                    />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex items-center gap-1.5 font-medium">
                        <span className="truncate">
                          {c.otherUser.displayName}
                        </span>
                        <DmRoleBadge role={c.otherUser.channelRole} />
                      </span>
                      <span className="text-foreground-secondary truncate text-xs">
                        {c.lastMessage?.body ??
                          t('community:messagesView.noMessagesYet')}
                      </span>
                    </span>
                  </Button>
                </li>
              ))
            )}
          </ul>

          <div
            ref={threadRef}
            data-testid="dm-thread"
            className={`border-border min-h-72 flex-col rounded-lg border ${
              activeId ? 'flex' : 'hidden md:flex'
            }`}
          >
            {!activeId ? (
              <div className="p-4">
                <PageEmpty
                  title={t('empties.selectAConversation')}
                  description={
                    inbox.length === 0
                      ? t(
                          'community:messagesViewStates.searchForSomeoneAboveOr',
                        )
                      : t('community:messagesViewStates.pickAThreadFromThe')
                  }
                  action={
                    inbox.length === 0 ? (
                      <ButtonLink
                        to="/discover"
                        search={{ tab: 'artists' }}
                        size="sm"
                        variant="secondary"
                      >
                        {t('community:messagesPage.browseArtists')}
                      </ButtonLink>
                    ) : undefined
                  }
                />
              </div>
            ) : threadError ? (
              <div className="p-4">
                <PageError
                  title={t('loadErrors.couldNotLoadThisConversation')}
                  description={threadError}
                  onRetry={() => loadThread(activeId)}
                />
              </div>
            ) : (
              <>
                <div className="border-border flex items-center gap-1.5 border-b px-3 py-2 text-sm font-medium">
                  <span className="min-w-0 truncate">{other?.displayName}</span>
                  <DmRoleBadge role={other?.channelRole} />
                  {other && other.available !== false ? (
                    <span className="ml-auto">
                      <DmBlockButton
                        username={other.username}
                        displayName={other.displayName}
                        blocked={blockedUsernames.has(other.username)}
                        onChange={(blocked) =>
                          setBlocked(other.username, blocked)
                        }
                      />
                    </span>
                  ) : null}
                </div>
                <DmThreadMessages
                  messages={messages}
                  hasMore={hasMore}
                  loadingOlder={loadingOlder}
                  olderError={olderError}
                  onLoadOlder={loadOlder}
                />
                {other && blockedUsernames.has(other.username) ? (
                  <p
                    role="status"
                    className="border-border text-foreground-secondary border-t p-3 text-sm"
                  >
                    {t('community:messagesPage.youBlockedThisAccountUnblock')}
                  </p>
                ) : other?.available === false ? (
                  <p
                    role="status"
                    className="border-border text-foreground-secondary border-t p-3 text-sm"
                  >
                    {t('messagesApiBatch34.recipientUnavailable')}
                  </p>
                ) : (
                  <form
                    className="border-border flex gap-2 border-t p-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      send();
                    }}
                  >
                    <Input
                      enterKeyHint="send"
                      aria-label={t('community:messagesPage.message')}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder={t('community:messagesPage.writeAMessage')}
                      size="sm"
                    />
                    <Button size="sm" disabled={!body.trim()} type="submit">
                      {t('community:messagesPage.send')}
                    </Button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </ViewShell>
  );
}
