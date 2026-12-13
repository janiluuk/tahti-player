import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { SelectableTiles, type SelectableTile } from '@tahti-player/ui';

import { channelVizPack, channelVizPacks } from '../../lib/channelVizPacks';
import { visualizerModeLabel } from '../../lib/visualizerModeLabel';
import { Eyebrow } from '../tahti/Eyebrow';

const NO_PACK = 'none';

function packTiles(t: TFunction<['web', 'channel']>): SelectableTile[] {
  return [
    {
      id: NO_PACK,
      label: t('channel:channelVizPackPickerBatch34.noPack'),
      description: t('channel:channelVizPackPickerBatch34.noPackDescription'),
    },
    ...channelVizPacks(t as TFunction<'web'>).map((pack) => ({
      id: pack.id,
      label: pack.label,
      description: `${pack.description} ${pack.modes
        .map((mode) => visualizerModeLabel(t as TFunction<'web'>, mode))
        .join(' · ')}`,
    })),
  ];
}

type Props = {
  value: string | null;
  onChange: (packId: string | null) => void;
  disabled?: boolean;
};

/** Channel-night viz pack: replaces the preset with a rotating set of
 * Advanced/Cymatics scenes, and listeners see its name on the channel. */
export function ChannelVizPackPicker({ value, onChange, disabled }: Props) {
  const { t } = useTranslation(['web', 'channel']);
  const selected = channelVizPack(value)?.id ?? NO_PACK;

  return (
    <section
      className="flex flex-col gap-2"
      data-testid="channel-viz-pack-picker"
    >
      <Eyebrow>{t('channel:channelVizPackPicker.showPack')}</Eyebrow>
      <p className="text-foreground-secondary text-xs">
        {t('channel:channelVizPackPicker.listenersSeeThePackName')}
      </p>
      <SelectableTiles
        aria-label={t('channel:channelVizPackPicker.visualizerPack')}
        className="sm:grid-cols-2"
        items={packTiles(t)}
        selected={selected}
        disabled={disabled}
        onChange={(id) => onChange(id === NO_PACK ? null : id)}
      />
    </section>
  );
}
