import { MessageSquareHeartIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  Input,
  Textarea,
  Tooltip,
  useMediaQuery,
} from '@tahti-player/ui';

import {
  fetchStationLibrary,
  requestSong,
  type StationLibraryTrack,
} from '../../api/ai-dj';
import { useAuthStore } from '../../stores/authStore';

/** "Request a song" for a platform station. Shown only while the AI DJ takes
 * requests; the request plays with a shoutout the next time the track comes
 * round in the rotation. */
export function SongRequestButton({
  slug,
  iconOnPhone = false,
}: {
  slug: string;
  /** A round icon button on phones, to sit in the radio hero's icon row. */
  iconOnPhone?: boolean;
}) {
  const { t } = useTranslation('web');
  const signedIn = useAuthStore((s) => Boolean(s.user));
  const phone = useMediaQuery('(max-width: 639px)');
  const [open, setOpen] = useState(false);
  const [available, setAvailable] = useState(false);
  const [query, setQuery] = useState('');
  const [tracks, setTracks] = useState<StationLibraryTrack[]>([]);
  const [chosen, setChosen] = useState<StationLibraryTrack | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetchStationLibrary(slug).then((res) => {
      if (!cancelled) {
        setAvailable(res.data.requestsOpen);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!open) {
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void fetchStationLibrary(slug, query).then((res) => {
        if (!cancelled) {
          setTracks(res.data.tracks);
        }
      });
    }, 200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query, slug]);

  if (!available || !signedIn) {
    return null;
  }

  const close = () => {
    setOpen(false);
    setChosen(null);
    setMessage('');
    setQuery('');
  };

  return (
    <>
      {iconOnPhone && phone ? (
        <Tooltip content={t('songRequest.open')} side="top">
          <Button
            size="icon"
            variant="ghost"
            aria-label={t('songRequest.open')}
            onClick={() => setOpen(true)}
            className="size-10 rounded-full border-white/30 bg-transparent text-white hover:bg-white/15"
          >
            <MessageSquareHeartIcon size={18} aria-hidden />
          </Button>
        </Tooltip>
      ) : (
        <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
          <MessageSquareHeartIcon size={14} aria-hidden className="mr-1.5" />
          {t('songRequest.open')}
        </Button>
      )}
      <Dialog
        isOpen={open}
        onClose={close}
        title={t('songRequest.title')}
        description={t('songRequest.description')}
        actions={
          <>
            <Button variant="text" onClick={close}>
              {t('songRequest.cancel')}
            </Button>
            <Button
              disabled={!chosen || sending}
              onClick={async () => {
                if (!chosen) {
                  return;
                }
                setSending(true);
                const res = await requestSong(slug, chosen.id, message);
                setSending(false);
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(t('songRequest.sent', { title: chosen.title }));
                close();
              }}
            >
              {t('songRequest.send')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Input
            label={t('songRequest.search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {tracks.length === 0 ? (
            <p className="text-foreground-secondary text-sm">
              {t('songRequest.noMatches')}
            </p>
          ) : (
            <ul
              className="border-border max-h-64 overflow-y-auto rounded-md border"
              aria-label={t('songRequest.libraryLabel')}
            >
              {tracks.map((track) => (
                <li key={track.id}>
                  <Button
                    variant="text"
                    className="h-auto w-full justify-start px-3 py-2 text-left"
                    aria-pressed={chosen?.id === track.id}
                    onClick={() => setChosen(track)}
                  >
                    <span className="flex flex-col">
                      <span className="font-bold">{track.title}</span>
                      {track.artistName && (
                        <span className="text-foreground-secondary text-xs">
                          {track.artistName}
                        </span>
                      )}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <Textarea
            label={t('songRequest.message')}
            description={t('songRequest.messageHelp')}
            value={message}
            maxLength={140}
            rows={2}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>
      </Dialog>
    </>
  );
}
