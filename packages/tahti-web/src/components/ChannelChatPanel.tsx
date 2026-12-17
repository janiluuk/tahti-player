import { LogInIcon, SmileIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import { Button, ButtonLink, Input } from '@tahti-player/ui';

import {
  fetchChatAccess,
  fetchChatHistory,
  requestChatToken,
  requestChatViewerToken,
} from '../api/client';
import { appendMockChatMessage } from '../api/lazy-mock/mock-chat-store';
import type { AuthUser, ChatMessage } from '../api/types';
import { centrifugoWsUrl } from '../lib/centrifugoWsUrl';
import {
  chatErrorFor,
  chatOffMessage,
  isKnownChatError,
  type ChatErrorAction,
} from '../lib/chatErrors';
import { safeCreditName } from '../lib/displayName';
import { useHcaptcha } from '../lib/useHcaptcha';
import { useAuthStore } from '../stores/authStore';
import { ChatAvatar } from './ChatAvatar';
import { ChatDailyListeners } from './ChatDailyListeners';
import { ChatListeningNow } from './ChatListeningNow';
import { ChatMemberList, ChatMemberListButton } from './ChatMemberList';
import { ChatNotice } from './ChatNotice';
import { ChatReactionBar } from './ChatReactionBar';
import { ChatRoomTabs } from './ChatRoomTabs';
import { FanChatRoom } from './FanChatRoom';
import { PageEmpty } from './PageStates';

function chatDisplayName(user: AuthUser): string {
  return (
    safeCreditName(user.displayName, user.username)?.slice(0, 32) ||
    user.username.slice(0, 32)
  );
}

const HANDLE_KEY = 'tahti-web-chat-handle';
const forceMock = () => import.meta.env.VITE_FORCE_MOCK === '1';

// A dropped WebSocket is retried quietly in the background; the "Live"
// badge only disappears if the connection stays down past this grace
// window, so a brief network blip doesn't flicker the UI.
const DISCONNECT_GRACE_MS = 8000;
const RECONNECT_DELAY_MS = 2000;
const MAX_RECONNECT_ATTEMPTS = 5;

type LiveMode = 'live' | 'rest' | 'mock';

type Props = {
  slug: string;
  compact?: boolean;
  /** Fill the right sidebar height (no max-height cap). */
  rail?: boolean;
  /** Seconds a chatter waits between messages (a live listening party's
   * slow mode); the composer counts down after each send. The owner and
   * moderators are exempt, as on the server. */
  slowModeSec?: number;
};

export function ChannelChatPanel({
  slug,
  compact,
  rail,
  slowModeSec = 0,
}: Props) {
  const { t } = useTranslation('web');
  const user = useAuthStore((s) => s.user);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [accessNote, setAccessNote] = useState<string | null>(null);
  const [chatOff, setChatOff] = useState(false);
  const [artistUsername, setArtistUsername] = useState<string | null>(null);
  const [canJoinFanChat, setCanJoinFanChat] = useState(false);
  const [inFanRoom, setInFanRoom] = useState(false);
  const [handle, setHandle] = useState('');
  const [pendingHandle, setPendingHandle] = useState('');
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [errorAction, setErrorAction] = useState<ChatErrorAction>(null);
  const [joining, setJoining] = useState(false);
  const [mode, setMode] = useState<LiveMode>('rest');
  const [wsStatus, setWsStatus] = useState<'off' | 'connecting' | 'connected'>(
    'off',
  );
  const [publishToken, setPublishToken] = useState<string | null>(null);
  const [supporter, setSupporter] = useState(false);
  const [channelRole, setChannelRole] = useState<'owner' | 'moderator' | null>(
    null,
  );
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const slowMode = slowModeSec > 0 && !channelRole;
  const waitSec = slowMode
    ? Math.max(0, Math.ceil((cooldownUntil - now) / 1000))
    : 0;

  useEffect(() => {
    if (cooldownUntil <= Date.now()) {
      return;
    }
    const timer = setInterval(() => {
      const tick = Date.now();
      setNow(tick);
      if (tick >= cooldownUntil) {
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownUntil]);

  // Anonymous join needs hCaptcha when site key is set (signed-in skips captcha server-side).
  const captchaNeeded = !user && !forceMock();
  const {
    captchaRef,
    configured: captchaConfigured,
    getToken,
    reset: resetCaptcha,
  } = useHcaptcha(captchaNeeded);

  const wsRef = useRef<WebSocket | null>(null);
  const msgIdRef = useRef(1);
  const publishIdsRef = useRef(new Set<number>());
  const scrollRef = useRef<HTMLDivElement>(null);
  const badgesRef = useRef({
    supporter: false,
    channelRole: null as typeof channelRole,
    countryCode: null as string | null,
  });

  badgesRef.current = { supporter, channelRole, countryCode };

  // Reconnect bookkeeping. Refs, not state -- they drive retry timers and
  // must never trigger a re-render or an effect re-run on their own.
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const intentionalCloseRef = useRef(false);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const graceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Debounced view of "connected and live" -- only flips to false after
  // DISCONNECT_GRACE_MS of continuous disconnection, so a quick drop/retry
  // doesn't flash the Live badge off and on.
  const [liveDisplay, setLiveDisplay] = useState(false);

  useEffect(() => {
    if (user) {
      setPendingHandle(chatDisplayName(user));
      return;
    }
    const saved = localStorage.getItem(HANDLE_KEY);
    if (saved) {
      setPendingHandle(saved);
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([fetchChatHistory(slug), fetchChatAccess(slug)]).then(
      ([hist, access]) => {
        if (cancelled) {
          return;
        }
        setMessages(hist.data);
        // Only force mock send mode for offline demo — API-down fallback
        // must not block Centrifugo when a real token is available.
        if (forceMock()) {
          setMode('mock');
        } else {
          setMode('rest');
        }
        setCanJoinFanChat(access.data.canJoinFanChat);
        // Older APIs omit chatEnabled; only an explicit false hides the join form.
        setChatOff(access.data.chatEnabled === false);
        setArtistUsername(access.data.artistUsername || null);
        if (access.data.subscribersOnly && !access.data.canPostInChat) {
          setAccessNote(t('channelChatPanelBatch35.subscribersOnlyNote'));
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    let cancelled = false;
    reconnectAttemptsRef.current = 0;
    void requestChatViewerToken(slug).then((token) => {
      if (cancelled || !token || modeRef.current === 'mock') {
        return;
      }
      connectWs(token, null);
    });
    return () => {
      cancelled = true;
      intentionalCloseRef.current = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (graceTimerRef.current) {
        clearTimeout(graceTimerRef.current);
        graceTimerRef.current = null;
      }
      wsRef.current?.close();
      wsRef.current = null;
    };
    // Reconnects on slug change only -- `mode` flipping (e.g. a dropped
    // socket demoting 'live' back to 'rest') must not re-run this and
    // spawn a second, redundant connection; connectWs's own onclose
    // handler owns retrying the existing one.
  }, [slug]);

  // Debounces the visible "Live" state: a brief drop-and-reconnect (the
  // common case) never touches the badge; only a sustained outage does.
  // No cleanup tied to [mode, wsStatus] here on purpose -- intermediate
  // status wiggles while disconnected (off -> connecting -> off, as
  // reconnect attempts happen) must not reset an in-progress countdown,
  // only the true-unmount effect below is allowed to cancel the timer.
  useEffect(() => {
    const nowLive = mode === 'live' && wsStatus === 'connected';
    if (nowLive) {
      if (graceTimerRef.current) {
        clearTimeout(graceTimerRef.current);
        graceTimerRef.current = null;
      }
      setLiveDisplay(true);
      return;
    }
    if (graceTimerRef.current) {
      return;
    }
    graceTimerRef.current = setTimeout(() => {
      graceTimerRef.current = null;
      setLiveDisplay(false);
    }, DISCONNECT_GRACE_MS);
  }, [mode, wsStatus]);

  useEffect(() => {
    return () => {
      if (graceTimerRef.current) {
        clearTimeout(graceTimerRef.current);
      }
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
    };
  }, []);

  // Retries a dropped socket in the background instead of leaving chat
  // silently dead until the listener manually rejoins. `publishAs` is the
  // handle this connection posts under, or null for a read-only viewer.
  function scheduleReconnect(token: string, publishAs: string | null) {
    if (intentionalCloseRef.current) {
      // We closed this ourselves (slug change / unmount) -- not a drop.
      intentionalCloseRef.current = false;
      return;
    }
    if (reconnectAttemptsRef.current >= MAX_RECONNECT_ATTEMPTS) {
      return;
    }
    reconnectAttemptsRef.current += 1;
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
    }
    reconnectTimerRef.current = setTimeout(() => {
      reconnectTimerRef.current = null;
      if (publishAs === null) {
        void requestChatViewerToken(slug).then((freshToken) => {
          if (freshToken) {
            connectWs(freshToken, null);
          }
        });
        return;
      }
      void rejoin(token, publishAs);
    }, RECONNECT_DELAY_MS * reconnectAttemptsRef.current);
  }

  // A chat token lasts an hour and the server drops the connection when it
  // runs out, so reconnecting with the old one fails every time. Ask for a
  // new one first; signed-in listeners and recently verified anonymous ones
  // get it without a captcha.
  async function rejoin(staleToken: string, publishAs: string) {
    try {
      const { data } = await requestChatToken(slug, publishAs, undefined);
      if (!data.token || data.token === 'mock-token') {
        return;
      }
      setPublishToken(data.token);
      setSupporter(Boolean(data.supporter));
      setChannelRole(data.channelRole ?? null);
      setCountryCode(data.countryCode ?? null);
      connectWs(data.token, publishAs);
    } catch (err) {
      if (isKnownChatError(err)) {
        // The server has a reason (captcha again, banned, chat switched
        // off, subscribers only): say so instead of retrying into it.
        showChatError(err);
        return;
      }
      connectWs(staleToken, publishAs);
    }
  }

  function showError(message: string | null, action: ChatErrorAction = null) {
    setError(message);
    setErrorAction(action);
  }

  function showChatError(err: unknown, fallback?: string) {
    const { message, action } = chatErrorFor(err, fallback);
    if (action === 'chat_off') {
      setChatOff(true);
      showError(null);
      return;
    }
    if (action === 'captcha') {
      // Only the join form can collect a fresh captcha solve; pendingHandle
      // still holds the joined handle, so the form comes back prefilled.
      setHandle('');
      setPublishToken(null);
    }
    showError(message, action);
  }

  function connectWs(token: string, publishAs: string | null) {
    const canPublish = publishAs !== null;
    const url = centrifugoWsUrl();
    if (!url) {
      return;
    }
    try {
      wsRef.current?.close();
      const ws = new WebSocket(url);
      wsRef.current = ws;
      setWsStatus('connecting');
      ws.onopen = () => {
        ws.send(JSON.stringify({ id: msgIdRef.current++, connect: { token } }));
      };
      ws.onmessage = (ev) => {
        for (const line of String(ev.data).split('\n')) {
          if (!line.trim()) {
            continue;
          }
          try {
            const data = JSON.parse(line) as {
              id?: number;
              error?: { code?: number; message?: string };
              connect?: { client: string };
              push?: {
                pub?: {
                  data: {
                    handle?: string;
                    text?: string;
                    ts?: number;
                    supporter?: boolean;
                    channelRole?: 'owner' | 'moderator' | null;
                    countryCode?: string | null;
                    system?: boolean;
                    messageId?: string;
                    removedMessageId?: string;
                  };
                };
              };
            };
            if (data.id != null && publishIdsRef.current.delete(data.id)) {
              if (data.error) {
                showChatError(
                  data.error.message,
                  i18n.t('web:batch51.messageNotSent'),
                );
              }
              continue;
            }
            if (data.connect) {
              ws.send(
                JSON.stringify({
                  id: msgIdRef.current++,
                  subscribe: { channel: `channel:${slug}` },
                }),
              );
              reconnectAttemptsRef.current = 0;
              setWsStatus('connected');
              if (canPublish) {
                setMode('live');
              }
            }
            const removedId = data.push?.pub?.data?.removedMessageId;
            if (removedId) {
              setMessages((prev) => prev.filter((m) => m.id !== removedId));
              continue;
            }
            if (data.push?.pub?.data?.text) {
              const msg = data.push.pub.data;
              setMessages((prev) =>
                [
                  ...prev,
                  {
                    id: msg.messageId ?? `${Date.now()}-${Math.random()}`,
                    handle: msg.handle ?? 'anon',
                    text: msg.text!,
                    ts: msg.ts ?? Date.now(),
                    supporter: msg.supporter,
                    channelRole: msg.channelRole ?? null,
                    countryCode: msg.countryCode ?? null,
                    system: msg.system,
                  },
                ].slice(-100),
              );
            }
          } catch {
            // ignore malformed
          }
        }
      };
      ws.onerror = () => {
        setWsStatus('off');
        if (!canPublish) {
          setMode((m) => (m === 'live' ? 'rest' : m));
        }
      };
      ws.onclose = () => {
        setWsStatus('off');
        if (canPublish) {
          setMode((m) => (m === 'live' ? 'rest' : m));
        }
        scheduleReconnect(token, publishAs);
      };
    } catch {
      setWsStatus('off');
    }
  }

  async function join() {
    const h = (user ? chatDisplayName(user) : pendingHandle.trim()).slice(
      0,
      32,
    );
    if (!h) {
      showError(i18n.t('web:batch51.pickHandleToJoin'));
      return;
    }
    const hcaptchaToken =
      captchaNeeded && captchaConfigured ? getToken() : undefined;
    if (captchaNeeded && captchaConfigured && !hcaptchaToken) {
      showError(t('channelChatPanelBatch35.completeCaptcha'), 'captcha');
      return;
    }
    setJoining(true);
    showError(null);
    try {
      const { data, meta: joinMeta } = await requestChatToken(
        slug,
        h,
        hcaptchaToken,
      );
      localStorage.setItem(HANDLE_KEY, data.handle);
      setHandle(data.handle);
      setPublishToken(data.token);
      setSupporter(Boolean(data.supporter));
      setChannelRole(data.channelRole ?? null);
      setCountryCode(data.countryCode ?? null);
      resetCaptcha();
      if (joinMeta.source === 'mock') {
        setMode('mock');
      } else if (data.token && data.token !== 'mock-token') {
        connectWs(data.token, data.handle);
        setMode('rest');
      } else {
        setMode('mock');
      }
    } catch (err) {
      // Fail closed: a real join failure (captcha / API down) must not
      // quietly hand out a working-looking compose box that only echoes
      // locally — that reads as sent but nobody else ever sees it. Stay on
      // the join form and let the user retry once the real thing works.
      resetCaptcha();
      showChatError(err, i18n.t('web:batch51.couldNotJoinChat'));
    } finally {
      setJoining(false);
    }
  }

  function startCooldown() {
    if (slowMode) {
      const sentAt = Date.now();
      setNow(sentAt);
      setCooldownUntil(sentAt + slowModeSec * 1000);
    }
  }

  function send() {
    const text = input.trim().slice(0, 500);
    if (!handle || !text || waitSec > 0) {
      return;
    }

    if (
      mode === 'live' &&
      publishToken &&
      wsRef.current &&
      wsStatus === 'connected'
    ) {
      const badges = badgesRef.current;
      const publishId = msgIdRef.current++;
      publishIdsRef.current.add(publishId);
      wsRef.current.send(
        JSON.stringify({
          id: publishId,
          publish: {
            channel: `channel:${slug}`,
            data: {
              handle,
              text,
              ts: Date.now(),
              supporter: badges.supporter || undefined,
              channelRole: badges.channelRole || undefined,
              countryCode: badges.countryCode || undefined,
            },
          },
        }),
      );
      setInput('');
      startCooldown();
      return;
    }

    // Fail closed: outside the deliberate FORCE_MOCK demo, a message that
    // can't actually reach the live channel must not be echoed locally as
    // if it had — that looks sent but nobody else ever sees it.
    if (mode !== 'mock') {
      showError(i18n.t('web:batch51.notConnectedMessage'));
      return;
    }

    const saved = appendMockChatMessage(slug, {
      handle,
      text,
      ts: Date.now(),
      system: false,
    });
    setMessages((prev) => [...prev, saved].slice(-100));
    setInput('');
    startCooldown();
  }

  if (inFanRoom) {
    return (
      <FanChatRoom
        slug={slug}
        rail={rail}
        onLeave={() => setInFanRoom(false)}
      />
    );
  }

  return (
    <div
      className={`border-border bg-background flex flex-col rounded-lg border ${
        rail ? 'h-full min-h-0 flex-1' : compact ? 'max-h-80' : 'max-h-[28rem]'
      }`}
    >
      <div className="border-border flex items-center justify-between gap-2 border-b px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <ChatRoomTabs
            inFanRoom={inFanRoom}
            canJoinFanChat={canJoinFanChat}
            onPublicRoom={() => setInFanRoom(false)}
            onFanRoom={() => setInFanRoom(true)}
          />
          <ChatDailyListeners slug={slug} />
          {!compact && <ChatMemberListButton slug={slug} />}
          {channelRole && (
            <ButtonLink
              to="/moderate/$slug"
              params={{ slug }}
              size="xs"
              variant="ghost"
            >
              {t('channelChatPanel.moderate')}
            </ButtonLink>
          )}
        </div>
        {liveDisplay && (
          <div className="text-foreground-secondary flex items-center gap-1.5 font-mono text-[10px] tracking-wide uppercase">
            <span
              className="bg-accent-green size-1.5 rounded-full"
              aria-hidden
            />
            {t('channelChatPanel.live')}
            <ChatListeningNow slug={slug} />
          </div>
        )}
      </div>

      {error ? (
        <ChatNotice
          message={error}
          action={errorAction}
          artistUsername={artistUsername}
        />
      ) : (
        accessNote &&
        !chatOff && (
          <ChatNotice
            message={accessNote}
            action="subscribe"
            artistUsername={artistUsername}
          />
        )
      )}

      <div className="flex min-h-0 flex-1">
        <div
          ref={scrollRef}
          role="log"
          tabIndex={0}
          aria-live="polite"
          aria-relevant="additions"
          aria-label={t('channelChatPanel.chatMessages')}
          className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-2 text-sm"
        >
          {messages.length === 0 && (
            <PageEmpty
              title={t('empties.chatStillQuiet')}
              description={t('empties.sayHiToStartTheChat')}
            />
          )}
          {messages.map((m) => (
            <div key={m.id} className="flex items-start gap-1.5 leading-snug">
              <ChatAvatar handle={m.handle} />
              <p className="min-w-0">
                <span
                  className={
                    m.channelRole === 'owner'
                      ? 'text-primary-strong font-semibold'
                      : m.supporter
                        ? 'text-foreground font-semibold'
                        : 'text-foreground-secondary font-medium'
                  }
                >
                  {m.handle}
                </span>
                <span className="text-foreground"> {m.text}</span>
              </p>
            </div>
          ))}
        </div>
        {!compact && <ChatMemberList slug={slug} />}
      </div>

      {!chatOff && (
        <ChatReactionBar
          slug={slug}
          pickerOpen={Boolean(handle) && reactionsOpen}
          onError={(m) =>
            showChatError(m, i18n.t('web:batch51.reactionNotSent'))
          }
        />
      )}

      {chatOff ? (
        <p
          role="status"
          className="border-border text-foreground-secondary border-t p-3 text-sm"
        >
          {chatOffMessage()}
        </p>
      ) : !handle ? (
        <form
          className="border-border flex flex-col gap-2 border-t p-3"
          onSubmit={(event) => {
            event.preventDefault();
            void join();
          }}
        >
          {user ? (
            <p className="text-foreground-secondary text-sm">
              {t('channelChatPanelBatch35.signedInAs', {
                name: chatDisplayName(user),
              })}
            </p>
          ) : (
            <Input
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              label={t('channelChatPanel.handle')}
              value={pendingHandle}
              onChange={(e) => setPendingHandle(e.target.value)}
              placeholder={t('channelChatPanelBatch35.handlePlaceholder')}
              size="sm"
            />
          )}
          {captchaNeeded && captchaConfigured && (
            <div ref={captchaRef} className="min-h-[78px]" />
          )}
          <Button
            size="xs"
            disabled={joining}
            type="submit"
            aria-label={t('channelChatPanelStates.joinChat')}
            className="self-end"
          >
            <LogInIcon size={12} aria-hidden />
            {joining
              ? t('channelChatPanelStates.joining')
              : t('channelChatPanelStates.join')}
          </Button>
        </form>
      ) : (
        <form
          className="border-border flex flex-col gap-1.5 border-t p-3"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <div className="flex gap-2">
            {mode === 'live' && wsStatus !== 'connected' ? (
              <p
                role="status"
                aria-live="polite"
                className="text-foreground-secondary flex-1 self-center text-sm"
              >
                {t('channelChatPanel.connecting')}
              </p>
            ) : (
              <Input
                enterKeyHint="send"
                aria-label={t('channelChatPanel.chatMessage')}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('channelChatPanelBatch35.messageAs', { handle })}
                size="sm"
              />
            )}
            <Button
              size="icon-sm"
              type="button"
              variant={reactionsOpen ? 'secondary' : 'text'}
              aria-pressed={reactionsOpen}
              aria-label={t('chatReactionBar.toggleReactions')}
              data-testid="chat-emoji-toggle"
              onClick={() => setReactionsOpen((open) => !open)}
            >
              <SmileIcon size={16} aria-hidden />
            </Button>
            <Button
              size="sm"
              type="submit"
              disabled={
                !input.trim() ||
                waitSec > 0 ||
                !(
                  mode === 'mock' ||
                  (mode === 'live' && wsStatus === 'connected')
                )
              }
            >
              {t('channelChatPanel.send')}
            </Button>
          </div>
          {slowMode && (
            <p
              role="timer"
              aria-live={waitSec > 0 ? 'off' : 'polite'}
              className="text-foreground-secondary text-xs tabular-nums"
            >
              {waitSec > 0
                ? t('channelChatPanel.slowModeWait', { seconds: waitSec })
                : t('channelChatPanel.slowModeEvery', {
                    seconds: slowModeSec,
                  })}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
