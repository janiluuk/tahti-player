import { Trash2Icon } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, ExternalLink, Input } from '@tahti-player/ui';

import {
  addArtistEmbed,
  fetchArtistEmbeds,
  removeArtistEmbed,
  type ArtistEmbed,
} from '../api/artist-embeds';
import { persistEmbedThumbnail } from '../lib/persistEmbedThumbnail';
import { toastWithUndo } from '../lib/undoToast';
import { webT } from '../lib/webT';
import { PageEmpty, PageError } from './PageStates';
import { SoftMediaArtwork } from './SoftMediaArtwork';
import { StudioPanel } from './StudioPanel';

const MAX_EMBEDS = 20;

/** SoundCloud tracks shown on the artist's channel, added by public URL. */
export function SoundCloudEmbedsPanel() {
  const { t } = useTranslation(['web', 'studio']);
  const [embeds, setEmbeds] = useState<ArtistEmbed[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [url, setUrl] = useState('');
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const load = () => {
    setFailed(false);
    void fetchArtistEmbeds().then((result) => {
      setEmbeds(result.data);
      setFailed(result.data === null);
    });
  };

  useEffect(load, []);

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      return;
    }
    setAdding(true);
    const result = await addArtistEmbed(trimmed);
    setAdding(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    const created = result.data;
    setEmbeds((current) => [created, ...(current ?? [])]);
    setUrl('');
    toastWithUndo(webT()('strings50n.addedNamed', { name: created.title }), {
      undo: () => removeArtistEmbed(created.id),
      undoneMessage: webT()('strings50n.removedNamed', { name: created.title }),
      onUndone: () =>
        setEmbeds((current) =>
          (current ?? []).filter((embed) => embed.id !== created.id),
        ),
    });
  };

  const remove = async (id: string) => {
    setRemovingId(id);
    const result = await removeArtistEmbed(id);
    setRemovingId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setEmbeds((current) => (current ?? []).filter((embed) => embed.id !== id));
  };

  const full = (embeds?.length ?? 0) >= MAX_EMBEDS;

  return (
    <StudioPanel
      title={t('studio:soundCloudEmbedsPanel.soundcloudTracks')}
      description={t(
        'studio:soundCloudEmbedsPanelLabels.publicSoundcloudTracksShownOn',
        { MAX_EMBEDS },
      )}
    >
      {failed ? (
        <PageError
          title={t('loadErrors.couldnTLoadYourSoundcloudTracks')}
          onRetry={load}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <form
            className="flex flex-col gap-2 sm:flex-row sm:items-end"
            onSubmit={(event) => void add(event)}
          >
            <div className="min-w-0 flex-1">
              <Input
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                label={t('studio:soundCloudEmbedsPanel.soundcloudTrackUrl')}
                value={url}
                placeholder="https://soundcloud.com/artist/track"
                disabled={full}
                onChange={(event) => setUrl(event.target.value)}
              />
            </div>
            <Button type="submit" disabled={adding || full || !url.trim()}>
              {adding
                ? t('studio:soundCloudEmbedsPanelStates.adding')
                : t('studio:soundCloudEmbedsPanelStates.addTrack')}
            </Button>
          </form>
          {embeds && embeds.length > 0 ? (
            <ul
              className="divide-border divide-y"
              data-testid="soundcloud-embeds"
            >
              {embeds.map((embed) => (
                <li key={embed.id} className="flex items-center gap-3 py-2">
                  <SoftMediaArtwork
                    src={embed.thumbnailUrl}
                    pageUrl={embed.url}
                    alt=""
                    seed={embed.id}
                    size="thumb"
                    onSoftArtwork={(url) => {
                      setEmbeds((current) =>
                        (current ?? []).map((row) =>
                          row.id === embed.id && !row.thumbnailUrl
                            ? { ...row, thumbnailUrl: url }
                            : row,
                        ),
                      );
                      void persistEmbedThumbnail(embed.id, url);
                    }}
                  />
                  <div className="min-w-0 flex-1 text-sm">
                    <ExternalLink
                      href={embed.url}
                      className="block truncate font-semibold no-underline"
                    >
                      {embed.title ?? embed.url}
                    </ExternalLink>
                    {embed.authorName ? (
                      <span className="text-foreground-secondary block truncate text-xs">
                        {embed.authorName}
                      </span>
                    ) : null}
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={webT()('a11yNamed.remove', {
                      name: embed.title ?? embed.url,
                    })}
                    disabled={removingId === embed.id}
                    onClick={() => void remove(embed.id)}
                  >
                    <Trash2Icon
                      className="text-accent-red-strong"
                      size={14}
                      aria-hidden
                    />
                  </Button>
                </li>
              ))}
            </ul>
          ) : embeds ? (
            <PageEmpty title={t('empties.noSoundCloudTracks')} />
          ) : null}
        </div>
      )}
    </StudioPanel>
  );
}
