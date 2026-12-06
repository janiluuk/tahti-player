import { HeartIcon, RadioIcon, RadioTowerIcon } from 'lucide-react';

import { Button, ButtonLink, EditIconLink, Tooltip } from '@tahti-player/ui';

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
  onBackToRadio,
  backToRadioLabel,
}: {
  favorited: boolean;
  favoriteLabel: string;
  unfavoriteLabel: string;
  onToggleFavorite: () => void;
  channelSlug: string;
  openChannelLabel: string;
  editPlaylistLabel?: string;
  /** Only passed while something other than the official programming
   * plays; the button does not exist otherwise. */
  onBackToRadio?: () => void;
  backToRadioLabel?: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      {onBackToRadio && backToRadioLabel ? (
        <Tooltip content={backToRadioLabel} side="top">
          <Button
            size="icon"
            variant="ghost"
            className={overlayIconButtonClass}
            aria-label={backToRadioLabel}
            data-testid="radio-back-to-rotation"
            onClick={onBackToRadio}
          >
            <RadioIcon size={18} aria-hidden />
          </Button>
        </Tooltip>
      ) : null}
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
        <ButtonLink
          to="/channel/$slug"
          params={{ slug: channelSlug }}
          search={
            channelSlug === 'tahti-radio'
              ? { view: 'channel', calendar: true }
              : { view: 'channel' }
          }
          size="icon"
          variant="ghost"
          className={overlayIconButtonClass}
          aria-label={openChannelLabel}
        >
          <RadioTowerIcon size={18} aria-hidden />
        </ButtonLink>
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
