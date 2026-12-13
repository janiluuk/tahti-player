import { InfoIcon, ListPlusIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, cn, MediaArtwork, Tooltip } from '@tahti-player/ui';

import { placeholderArtworkUrl } from '../../lib/placeholderArt';

export type RadioTrackRow = {
  id: string;
  title: string;
  artistName: string;
  artworkUrl: string | null;
  artworkSeed?: string;
  current?: boolean;
  playing?: boolean;
  annotation?: string;
  onPlay?: () => void;
  onInfo?: () => void;
  onQueue?: () => void;
};

export function RadioTrackTable({ rows }: { rows: RadioTrackRow[] }) {
  const { t } = useTranslation('web');
  const hasActions = rows.some((row) => Boolean(row.onQueue || row.onInfo));

  return (
    <div className="border-border overflow-x-auto border-b">
      <table className="w-full table-fixed border-collapse text-left text-sm leading-tight">
        <thead className="bg-background-secondary text-foreground border-border border-b">
          <tr>
            <th scope="col" className="w-12 py-1 pl-2" />
            <th scope="col" className="px-2 py-1 text-xs font-medium">
              {t('trackTableHeaders.title')}
            </th>
            <th scope="col" className="w-1/3 px-2 py-1 text-xs font-medium">
              {t('trackTableHeaders.artist')}
            </th>
            {hasActions ? (
              <th scope="col" className="w-20 px-2 py-1 text-right text-xs" />
            ) : null}
          </tr>
        </thead>
        <tbody className="divide-border divide-y">
          {rows.map((row) => {
            const artwork =
              row.artworkUrl ??
              placeholderArtworkUrl(row.artworkSeed ?? row.id);
            return (
              <tr
                key={row.id}
                data-testid="track-row"
                aria-current={row.current ? 'true' : undefined}
                className={cn(
                  'h-12 transition-colors',
                  row.current
                    ? 'bg-accent/10'
                    : 'hover:bg-background-secondary/60',
                )}
              >
                <td className="w-12 py-0 pl-2">
                  <MediaArtwork
                    src={artwork}
                    alt={row.title}
                    size="sm"
                    onPlay={row.onPlay ?? (() => undefined)}
                    playDisabled={!row.onPlay}
                    isPlaying={Boolean(row.playing)}
                    playLabel={t('actions.playItem', { title: row.title })}
                    pauseLabel={t('actions.pauseItem', { title: row.title })}
                  />
                </td>
                <td className="max-w-0 px-2 py-0">
                  <div className="flex min-w-0 flex-col">
                    {row.onInfo ? (
                      <Button
                        type="button"
                        variant="text"
                        size="flexible"
                        onClick={row.onInfo}
                        className="max-w-full justify-start truncate p-0 text-left text-sm leading-snug font-medium hover:underline"
                      >
                        <span className="truncate">{row.title}</span>
                      </Button>
                    ) : (
                      <span className="truncate font-medium">{row.title}</span>
                    )}
                    {row.annotation ? (
                      <span className="text-foreground-secondary truncate text-xs">
                        {row.annotation}
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="text-foreground-secondary max-w-0 px-2 py-0">
                  <span className="block truncate">{row.artistName}</span>
                </td>
                {hasActions ? (
                  <td className="px-2 py-0 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      {row.onQueue ? (
                        <Tooltip content={t('actions.addToQueue')} side="top">
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="text"
                            aria-label={t('actions.addToQueue')}
                            onClick={row.onQueue}
                          >
                            <ListPlusIcon size={16} aria-hidden />
                          </Button>
                        </Tooltip>
                      ) : null}
                      {row.onInfo ? (
                        <Tooltip
                          content={t('trackTableHeaders.trackOptions')}
                          side="top"
                        >
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="text"
                            aria-label={t('trackTableHeaders.trackOptions')}
                            onClick={row.onInfo}
                          >
                            <InfoIcon size={16} aria-hidden />
                          </Button>
                        </Tooltip>
                      ) : null}
                    </div>
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
