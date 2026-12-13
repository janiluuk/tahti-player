import {
  BotIcon,
  CircleHelpIcon,
  MonitorIcon,
  SmartphoneIcon,
  TabletIcon,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { ShareList, Toggle } from '@tahti-player/ui';

import {
  fetchStatsAudience,
  type StatsAudience,
  type StatsAudienceDimension,
  type StatsAudienceWindow,
} from '../../../api/studio-extras';
import { PageError, PageLoading } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { formatPercent } from '../../../lib/locale';

function dimensions(
  t: TFunction<['web', 'studio']>,
): { id: StatsAudienceDimension; title: string }[] {
  return [
    { id: 'browser', title: t('studio:audienceBreakdownMore.browser') },
    { id: 'os', title: t('studio:audienceBreakdownMore.osVersions') },
    { id: 'deviceType', title: t('studio:audienceBreakdownMore.deviceType') },
    {
      id: 'deviceVendor',
      title: t('studio:audienceBreakdownMore.deviceCompany'),
    },
    { id: 'surface', title: t('studio:audienceBreakdownMore.listenedOn') },
  ];
}

function surfaceLabels(
  t: TFunction<['web', 'studio']>,
): Record<string, string> {
  return {
    CHANNEL_PAGE: t('studio:studioStringsBatch37.surfaceChannelPage'),
    TAHTI_RADIO: 'Tahti Radio',
    ARTIST_PROFILE: t('studio:studioStringsBatch37.surfaceArtistProfile'),
    DISCOVER: t('studio:studioStringsBatch37.surfaceDiscover'),
    LIBRARY: t('studio:studioStringsBatch37.surfaceLibrary'),
    EMBED: t('studio:studioStringsBatch37.surfaceEmbeds'),
    OTHER: t('studio:studioStringsBatch37.surfaceElsewhere'),
  };
}

const DEVICE_ICONS: Record<string, ReactNode> = {
  Desktop: <MonitorIcon size={14} />,
  Smartphone: <SmartphoneIcon size={14} />,
  Tablet: <TabletIcon size={14} />,
  Bot: <BotIcon size={14} />,
  Unknown: <CircleHelpIcon size={14} />,
};

export function AudienceBreakdown({
  window,
}: {
  window: Omit<StatsAudienceWindow, 'includeBots'>;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [ignoreBots, setIgnoreBots] = useState(true);
  const [audience, setAudience] = useState<
    Partial<Record<StatsAudienceDimension, StatsAudience>>
  >({});
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [reloadKey, setReloadKey] = useState(0);
  const { range, from, to, soundId } = window;

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    const query = { range, from, to, soundId, includeBots: !ignoreBots };
    void Promise.all(
      dimensions(t).map(({ id }) => fetchStatsAudience(id, query)),
    ).then((results) => {
      if (cancelled) {
        return;
      }
      if (
        results.some(
          (result) => result.meta.source === 'api' && result.meta.reason,
        )
      ) {
        setStatus('error');
        return;
      }
      setAudience(
        Object.fromEntries(
          results.map((result) => [result.data.dimension, result.data]),
        ),
      );
      setStatus('ready');
    });
    return () => {
      cancelled = true;
    };
  }, [range, from, to, soundId, ignoreBots, reloadKey]);

  const total = audience.browser?.total ?? 0;
  const minBucket = audience.browser?.minBucket ?? 5;

  return (
    <StudioPanel
      title={t('studio:audienceBreakdown.audience')}
      description={t('studio:audienceBreakdownLabels.sharesOfListensInThis', {
        minBucket,
      })}
      action={
        <Toggle
          label={t('studio:audienceBreakdown.ignoreBotTraffic')}
          showLabel
          checked={ignoreBots}
          onChange={setIgnoreBots}
        />
      }
    >
      {status === 'loading' ? (
        <PageLoading label={t('studio:loading.loadingAudience')} />
      ) : status === 'error' ? (
        <PageError
          title={t('studio:loadErrors.couldNotLoadTheAudienceBreakdown')}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      ) : total === 0 ? (
        <p className="text-foreground-secondary text-sm">
          {t('studio:audienceBreakdown.theBreakdownFillsInAs')}
        </p>
      ) : (
        <div
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          data-testid="stats-audience"
        >
          {dimensions(t).map(({ id, title }) => (
            <ShareList
              formatShare={formatPercent}
              key={id}
              title={title}
              headingLevel={3}
              items={(audience[id]?.items ?? []).map((item) => ({
                id: item.name,
                label:
                  id === 'surface'
                    ? (surfaceLabels(t)[item.name] ?? item.name)
                    : item.name,
                share: item.share,
                icon: id === 'deviceType' ? DEVICE_ICONS[item.name] : undefined,
              }))}
            />
          ))}
        </div>
      )}
    </StudioPanel>
  );
}
