import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  FilterChips,
  Input,
  Select,
  Textarea,
  type SelectOption,
} from '@tahti-player/ui';

import type { CollectionTrackSortMode } from '../../../api/studio-types';
import { StudioPanel } from '../../../components/StudioPanel';
import { collectionStyles } from '../../../content/collectionStyles';
import type { CollectionEditState } from './useCollectionEditState';

function trackOrderOptions(t: TFunction<['web', 'studio']>): SelectOption[] {
  return [
    {
      id: 'MANUAL',
      label: t('studio:collectionEditDetailsPanel.manualTracklistOrder'),
    },
    { id: 'TIME_DESC', label: t('sortSounds.mode.NEWEST') },
    { id: 'TIME', label: t('studio:collectionEditDetailsPanel.oldestFirst') },
    { id: 'NAME', label: t('studio:collectionEditDetailsPanel.titleAZ') },
    { id: 'NAME_DESC', label: t('sortSounds.mode.TITLE_DESC') },
  ];
}

export function DetailsPanel({
  state,
  showVisibility = false,
}: {
  state: CollectionEditState;
  showVisibility?: boolean;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const {
    name,
    setName,
    releaseDate,
    setReleaseDate,
    genres,
    setGenres,
    trackSortMode,
    setTrackSortMode,
    style,
    setStyle,
    description,
    setDescription,
    visibility,
    setVisibility,
  } = state;

  return (
    <StudioPanel title={t('studio:collectionDetails.details')}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={t('studio:collectionDetails.title')}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          label={t('studio:collectionDetails.releaseDate')}
          type="date"
          value={releaseDate}
          onChange={(event) => setReleaseDate(event.target.value)}
        />
        <Input
          label={t('studio:collectionDetails.genres')}
          value={genres}
          placeholder={t('studio:collectionDetails.electronicAmbient')}
          onChange={(event) => setGenres(event.target.value)}
        />
        <div className="flex flex-col gap-1 text-sm">
          <span
            className="text-foreground-secondary text-xs uppercase"
            aria-hidden
          >
            {t('studio:collectionDetails.style')}
          </span>
          <FilterChips
            aria-label={t('studio:collectionDetails.style')}
            items={collectionStyles(t)}
            selected={style}
            onChange={setStyle}
          />
        </div>
        <Select
          label={t('studio:collectionDetails.trackOrder')}
          description={t('studio:collectionDetails.howTracksAreOrderedOn')}
          value={trackSortMode}
          onValueChange={(value) =>
            setTrackSortMode(value as CollectionTrackSortMode)
          }
          options={trackOrderOptions(t)}
        />
        <Textarea
          label={t('studio:collectionDetails.description')}
          fieldClassName="sm:col-span-2"
          tone="secondary"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
        {showVisibility ? (
          <section className="border-border bg-background-secondary/30 flex flex-col gap-3 rounded-lg border p-3 sm:col-span-2">
            <Select
              label={t('studio:collectionDetails.visibility')}
              description={t('studio:collectionDetails.chooseWhoCanFindThis')}
              value={visibility}
              onValueChange={(value) =>
                setVisibility(value as typeof visibility)
              }
              options={[
                { id: 'PUBLIC', label: t('studio:detailsPanel.public') },
                {
                  id: 'UNLISTED',
                  label: t('studio:detailsPanel.unlistedDirectLinkOnly'),
                },
                {
                  id: 'PRIVATE',
                  label: t('studio:detailsPanel.privateOnlyYou'),
                },
              ]}
            />
          </section>
        ) : null}
      </div>
    </StudioPanel>
  );
}

export function SharingPanel({ state }: { state: CollectionEditState }) {
  const { t } = useTranslation(['web', 'studio']);
  const { visibility, setVisibility } = state;
  return (
    <StudioPanel title={t('studio:collectionDetails.visibility')}>
      <Select
        label={t('studio:collectionDetails.visibility')}
        description={t('studio:collectionDetails.chooseWhoCanFindThis')}
        value={visibility}
        onValueChange={(value) => setVisibility(value as typeof visibility)}
        options={[
          { id: 'PUBLIC', label: t('studio:detailsPanel.public') },
          {
            id: 'UNLISTED',
            label: t('studio:detailsPanel.unlistedDirectLinkOnly'),
          },
          { id: 'PRIVATE', label: t('studio:detailsPanel.privateOnlyYou') },
        ]}
      />
    </StudioPanel>
  );
}
