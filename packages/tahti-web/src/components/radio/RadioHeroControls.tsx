import { HeartIcon, RadioTowerIcon } from 'lucide-react';

import { Button, ButtonLink, EditIconLink, Tooltip } from '@tahti-player/ui';

import { TAHTI_RADIO_SLUG } from '../../api/playables';

const overlayIconButtonClass =
  'size-10 rounded-full border-white/30 bg-transparent text-white hover:bg-white/15 sm:size-11';

/** Favourite and open-channel as see-through icon buttons over the
 * visualizer, so the backdrop shows through them. */
export function RadioStationActions({
  favorited,
  favoriteLabel,
  unfavoriteLabel,
  onToggleFavorite,
  channelSlug,
  openChannelLabel,
  editPlaylistLabel,
}: {
  favorited: boolean;
  favoriteLabel: string;
  unfavoriteLabel: string;
  onToggleFavorite: () => void;
  channelSlug: string;
  openChannelLabel: string;
  editPlaylistLabel?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <Tooltip content={favorited ? unfavoriteLabel : favoriteLabel} side="top">
        <Button
          size="icon"
          variant="ghost"
          className={overlayIconButtonClass}
          aria-label={favoriteLabel}
          aria-pressed={favorited}
          data-testid="radio-favorite-button"
          onClick={onToggleFavorite}
        >
          <HeartIcon
            size={18}
            aria-hidden
            className={
              favorited ? 'fill-accent-red text-accent-red' : undefined
            }
          />
        </Button>
      </Tooltip>
      <Tooltip content={openChannelLabel} side="top">
        {channelSlug === TAHTI_RADIO_SLUG ? (
          <ButtonLink
            to="/radio/station/$stationId"
            params={{ stationId: TAHTI_RADIO_SLUG }}
            size="icon"
            variant="ghost"
            className={overlayIconButtonClass}
            aria-label={openChannelLabel}
            data-testid="radio-open-channel"
          >
            <RadioTowerIcon size={18} aria-hidden />
          </ButtonLink>
        ) : (
          <ButtonLink
            to="/channel/$slug"
            params={{ slug: channelSlug }}
            search={{ view: 'channel' }}
            size="icon"
            variant="ghost"
            className={overlayIconButtonClass}
            aria-label={openChannelLabel}
            data-testid="radio-open-channel"
          >
            <RadioTowerIcon size={18} aria-hidden />
          </ButtonLink>
        )}
      </Tooltip>
      {editPlaylistLabel ? (
        <EditIconLink
          label={editPlaylistLabel}
          to="/admin/radio"
          search={{ tab: 'playlist' }}
          variant="ghost"
          className={overlayIconButtonClass}
          data-testid="radio-edit-playlist"
        />
      ) : null}
    </div>
  );
}
