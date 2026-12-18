import { useCallback, useEffect, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import { postChatReaction } from '../api/studio-extras/posts';
import { useChannelReactions } from '../lib/useChannelReactions';
import { webT } from '../lib/webT';
import { Eyebrow } from './tahti/Eyebrow';

const REACTION_EMOJIS = ['💜', '🔥', '🎶', '🎵', '🌟', '👏', '✨'] as const;
const REACTION_EMOJI_LABEL_KEYS = {
  '💜': 'chatReactionBar.emojiPurpleHeart',
  '🔥': 'chatReactionBar.emojiFire',
  '🎶': 'chatReactionBar.emojiMusicalNotes',
  '🎵': 'chatReactionBar.emojiMusicalNote',
  '🌟': 'chatReactionBar.emojiGlowingStar',
  '👏': 'chatReactionBar.emojiClappingHands',
  '✨': 'chatReactionBar.emojiSparkles',
} as const satisfies Record<(typeof REACTION_EMOJIS)[number], string>;

const INCOMING_VISIBLE_MS = 4000;
const INCOMING_MAX = 12;

type Incoming = { id: number; emoji: string };

let incomingId = 0;

export function ChatReactionBar({
  slug,
  onError,
  pickerOpen = true,
}: {
  slug: string;
  onError: (message: string) => void;
  pickerOpen?: boolean;
}) {
  const { t } = useTranslation('web');
  const [sent, setSent] = useState<(typeof REACTION_EMOJIS)[number] | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [incoming, setIncoming] = useState<Incoming[]>([]);
  const timersRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const timer = window.setTimeout(() => {
      timersRef.current.delete(timer);
      fn();
    }, ms);
    timersRef.current.add(timer);
  }, []);

  const showIncoming = useCallback(
    (emoji: string) => {
      const id = ++incomingId;
      setIncoming((prev) => [...prev, { id, emoji }].slice(-INCOMING_MAX));
      schedule(
        () => setIncoming((prev) => prev.filter((item) => item.id !== id)),
        INCOMING_VISIBLE_MS,
      );
    },
    [schedule],
  );

  useChannelReactions(slug, showIncoming);

  const hasIncoming = incoming.length > 0;
  if (!pickerOpen && !hasIncoming && !sent) {
    return null;
  }

  return (
    <div
      className={
        pickerOpen
          ? 'border-border flex flex-wrap items-center gap-1 border-b px-3 py-2'
          : 'flex flex-wrap items-center gap-1 px-3 py-1'
      }
      data-testid="chat-reaction-bar"
      data-picker-open={pickerOpen || undefined}
    >
      {pickerOpen ? (
        <>
          <Eyebrow className="mr-1">{t('chatReactionBar.react')}</Eyebrow>
          {REACTION_EMOJIS.map((emoji) => (
            <Button
              key={emoji}
              size="xs"
              variant="text"
              disabled={busy}
              aria-label={t('chatReactionBar.reactWith', {
                label: t(REACTION_EMOJI_LABEL_KEYS[emoji]),
              })}
              onClick={() => {
                setBusy(true);
                void postChatReaction(slug, emoji).then((r) => {
                  setBusy(false);
                  if (r.ok) {
                    setSent(emoji);
                    schedule(() => setSent(null), 1200);
                  } else {
                    onError(r.error);
                  }
                });
              }}
            >
              {emoji}
            </Button>
          ))}
        </>
      ) : null}
      {sent && (
        <span className="text-foreground-secondary text-xs" role="status">
          {webT()('strings50n.sentReaction', { emoji: sent })}
          <span className="sr-only">
            {' '}
            ({t(REACTION_EMOJI_LABEL_KEYS[sent])})
          </span>
        </span>
      )}
      {hasIncoming && (
        <span
          className="ml-auto flex gap-0.5 text-sm"
          role="group"
          aria-label={t('chatReactionBar.listenersReactions')}
          data-testid="incoming-reactions"
        >
          {incoming.map((item) => (
            <span key={item.id} className="motion-safe:animate-bounce">
              {item.emoji}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}
