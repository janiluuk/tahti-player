import {
  AudioLinesIcon,
  DownloadIcon,
  ExternalLinkIcon,
  RadioTowerIcon,
  UsersIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { i18n } from '@tahti-player/i18n';

import { fetchGrantEstimate, type GrantEstimate } from '../../../api/revenue';
import {
  fetchChannelEgressStats,
  fetchChannelLiveStats,
  fetchListenerGeo,
  fetchStatsListening,
  fetchStatsPlays,
  fetchStatsPlaysHourly,
  fetchStatsSummary,
  fetchStatsTopCountries,
  fetchStatsTopLists,
  fetchStatsTopTracks,
  type ChannelEgressStats,
  type ChannelLiveStats,
  type ListenerGeoPoint,
  type StatsListening,
  type StatsPlays,
  type StatsPlaysRange,
  type StatsSummary,
  type StatsTopCountry,
  type StatsTopListBucket,
  type StatsTopListDimension,
  type StatsTopListSort,
  type StatsTopTrack,
} from '../../../api/studio-extras';
import { dateLocaleTag } from '../../../lib/locale';
import { STUDIO_METRIC_TONES } from './metricTones';

export const HEATMAP_DAY_THRESHOLD = 30;

const EMPTY_SUMMARY: StatsSummary = {
  playsToday: 0,
  playsTotal: 0,
  downloadsToday: 0,
  downloadsTotal: 0,
  followerCount: 0,
};

const EMPTY_PLAYS: StatsPlays = {
  totalPlays: 0,
  totalDownloads: 0,
  totalSmartLinkClicks: 0,
  daily: [],
};

const EMPTY_EGRESS: ChannelEgressStats = {
  windowDays: 30,
  liveHlsBytes: 0,
  estimatedLiveHlsBytes: 0,
};

const EMPTY_LIVE: ChannelLiveStats = {
  windowDays: 14,
  totalLiveSeconds: 0,
  totalBroadcasts: 0,
  peakDailyListeners: 0,
};

const formatBarLabel = (value: string, totalDays: number) => {
  const date = new Date(`${value}T12:00:00Z`);
  if (totalDays <= 7) {
    return date.toLocaleDateString(dateLocaleTag(), { weekday: 'short' });
  }
  if (totalDays <= 14) {
    return date.toLocaleDateString(dateLocaleTag(), {
      month: 'short',
      day: 'numeric',
    });
  }
  return String(date.getUTCDate());
};

/** Loads and derives every number shown on the Stats view. */
export function useStatsData() {
  const [range, setRange] = useState<StatsPlaysRange>('30');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [appliedCustom, setAppliedCustom] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [summary, setSummary] = useState<StatsSummary>(EMPTY_SUMMARY);
  const [plays, setPlays] = useState<StatsPlays>(EMPTY_PLAYS);
  const [tracks, setTracks] = useState<StatsTopTrack[]>([]);
  const [countries, setCountries] = useState<StatsTopCountry[]>([]);
  const [topLists, setTopLists] = useState<StatsTopListBucket[]>([]);
  const [topListDimension, setTopListDimension] =
    useState<StatsTopListDimension>('type');
  const [topListSort, setTopListSort] = useState<StatsTopListSort>('desc');
  const [listenerGeo, setListenerGeo] = useState<ListenerGeoPoint[]>([]);
  const [egress, setEgress] = useState<ChannelEgressStats>(EMPTY_EGRESS);
  const [live, setLive] = useState<ChannelLiveStats>(EMPTY_LIVE);
  const [grant, setGrant] = useState<GrantEstimate | null>(null);
  const [listening, setListening] = useState<StatsListening | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [hourly, setHourly] = useState<number[]>([]);
  const [hourlyLoading, setHourlyLoading] = useState(false);

  const playsQueryReady =
    range !== 'custom' || Boolean(appliedCustom?.from && appliedCustom?.to);

  // Top tracks/countries support the same ranges (including custom from/to)
  // as the plays chart. Top lists are a separate, coarser-grained system
  // (week/month/half_year/all_time buckets) with no day-level or custom-range
  // support — "Custom" and "1 day" fall back to a month bucket there (and the
  // panel title says so).
  const topTracksQuery =
    range === 'custom' && appliedCustom
      ? {
          range: 'custom' as const,
          from: appliedCustom.from,
          to: appliedCustom.to,
        }
      : range;
  const topListRange = range === 'custom' || range === '1' ? '30' : range;

  const topRangeLabel =
    range === 'custom' && appliedCustom
      ? `${appliedCustom.from} to ${appliedCustom.to}`
      : range === '1'
        ? '1 day'
        : range === '7'
          ? '7 days'
          : range === '30'
            ? '30 days'
            : 'all time';

  // Everything except the top lists: re-fetched only when the range changes.
  useEffect(() => {
    if (!playsQueryReady) {
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    const geoPeriod =
      range === '1' || range === '7' ? '7d' : range === '30' ? '30d' : 'all';
    Promise.all([
      fetchStatsSummary(),
      fetchStatsPlays(
        range === 'custom' && appliedCustom
          ? { range: 'custom', from: appliedCustom.from, to: appliedCustom.to }
          : range,
      ),
      fetchStatsTopTracks(topTracksQuery),
      fetchStatsTopCountries(topTracksQuery),
      fetchListenerGeo(geoPeriod),
      fetchChannelEgressStats(),
      fetchChannelLiveStats(),
      fetchGrantEstimate(),
      fetchStatsListening(
        range === 'custom' && appliedCustom
          ? { range: 'custom', from: appliedCustom.from, to: appliedCustom.to }
          : { range },
      ),
    ])
      .then(
        ([
          summaryResult,
          playsResult,
          tracksResult,
          countriesResult,
          listenerGeoResult,
          egressResult,
          liveResult,
          grantResult,
          listeningResult,
        ]) => {
          if (cancelled) {
            return;
          }
          const failed = [
            summaryResult,
            playsResult,
            egressResult,
            liveResult,
          ].find(
            (result) => result.meta.source === 'api' && result.meta.reason,
          );
          if (failed) {
            setLoadError(
              failed.meta.reason ??
                i18n.t('studio:studioStringsBatch38.couldNotLoadStats'),
            );
            return;
          }
          setSummary(summaryResult.data);
          setPlays(playsResult.data);
          setTracks(tracksResult.data);
          setCountries(countriesResult.data);
          setListenerGeo(listenerGeoResult.data);
          setEgress(egressResult.data);
          setLive(liveResult.data);
          setGrant(grantResult.data);
          setListening(listeningResult.data);
        },
      )
      .catch(() => {
        if (!cancelled) {
          setLoadError(i18n.t('studio:studioStringsBatch38.couldNotLoadStats'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [range, appliedCustom, playsQueryReady, reloadKey]);

  // The top lists alone re-fetch when their dimension or sort changes.
  useEffect(() => {
    let cancelled = false;
    fetchStatsTopLists(topListRange, topListDimension, topListSort)
      .then((result) => {
        if (!cancelled) {
          setTopLists(result.data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          toast.error(i18n.t('studio:toasts.couldNotLoadTopLists'));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [topListRange, topListDimension, topListSort]);

  useEffect(() => {
    if (!selectedDay) {
      setHourly([]);
      return;
    }
    let cancelled = false;
    setHourlyLoading(true);
    fetchStatsPlaysHourly(selectedDay)
      .then((result) => {
        if (!cancelled) {
          setHourly(result.data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          toast.error(i18n.t('studio:toasts.couldNotLoadHourlyBreakdown'));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setHourlyLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDay]);

  const busiestDay = useMemo(
    () =>
      plays.daily.length > 0
        ? plays.daily.reduce((best, day) =>
            day.plays > best.plays ? day : best,
          )
        : null,
    [plays.daily],
  );
  const deliveredBytes = egress.liveHlsBytes || egress.estimatedLiveHlsBytes;
  const minutesListened = Math.round((deliveredBytes * 8) / 192_000 / 60);
  const minutesStreamed = Math.round(live.totalLiveSeconds / 60);
  const useHeatmap = plays.daily.length > HEATMAP_DAY_THRESHOLD;
  const chartLabels = useMemo(
    () =>
      plays.daily.map((day) => formatBarLabel(day.date, plays.daily.length)),
    [plays.daily],
  );
  const chartValues = useMemo(
    () => plays.daily.map((day) => day.plays),
    [plays.daily],
  );
  const heatmapDays = useMemo(
    () => plays.daily.map((day) => ({ date: day.date, value: day.plays })),
    [plays.daily],
  );

  const engagementEntries = [
    {
      id: 'free-downloads',
      label: i18n.t('studio:studioStatsText.freeDownloads'),
      sublabel: `${grant?.freeDownloads ?? 0} × 1`,
      value: grant?.freeDownloads ?? 0,
    },
    {
      id: 'paid-downloads',
      label: i18n.t('studio:studioStatsText.paidDownloads'),
      sublabel: `${grant?.paidDownloads ?? 0} × 5`,
      value: (grant?.paidDownloads ?? 0) * 5,
    },
    {
      id: 'fan-subs',
      label: i18n.t('studio:studioStatsText.fanSubscriptions'),
      sublabel: `€${grant?.fanSubEuros ?? 0} × 1`,
      value: grant?.fanSubEuros ?? 0,
    },
  ];

  const keyMetrics = [
    {
      label: i18n.t('studio:studioStatsText.plays'),
      value: plays.totalPlays,
      note: i18n.t('studio:studioStatsText.today', {
        value: summary.playsToday.toLocaleString(dateLocaleTag()),
      }),
      icon: AudioLinesIcon,
      tone: STUDIO_METRIC_TONES.plays,
    },
    {
      label: i18n.t('studio:studioStatsText.downloads'),
      value: plays.totalDownloads,
      note: i18n.t('studio:studioStatsText.today', {
        value: summary.downloadsToday.toLocaleString(dateLocaleTag()),
      }),
      icon: DownloadIcon,
      tone: STUDIO_METRIC_TONES.downloads,
    },
    {
      label: i18n.t('studio:studioStatsText.smartLinkClicks'),
      value: plays.totalSmartLinkClicks ?? 0,
      note: i18n.t('studio:studioStatsText.selectedPeriod'),
      icon: ExternalLinkIcon,
      tone: STUDIO_METRIC_TONES.smartLinkClicks,
    },
    {
      label: i18n.t('studio:studioStatsText.followers'),
      value: summary.followerCount,
      note: i18n.t('studio:studioStatsText.currentAudience'),
      icon: UsersIcon,
      tone: STUDIO_METRIC_TONES.followers,
    },
    listening
      ? {
          label: i18n.t('studio:studioStatsText.minutesListened'),
          value: listening.minutes,
          note: i18n.t('studio:studioStatsText.listensAverage', {
            listens: listening.listens.toLocaleString(dateLocaleTag()),
            minutes: listening.averageMinutes.toLocaleString(dateLocaleTag()),
          }),
          icon: UsersIcon,
          tone: STUDIO_METRIC_TONES.minutesListened,
        }
      : {
          label: i18n.t('studio:studioStatsText.minutesListened'),
          value: minutesListened,
          note: i18n.t('studio:studioStatsText.estimatedDelivery', {
            days: egress.windowDays,
          }),
          icon: UsersIcon,
          tone: STUDIO_METRIC_TONES.minutesListened,
        },
    {
      label: i18n.t('studio:studioStatsText.minutesStreamed'),
      value: minutesStreamed,
      note: i18n.t('studio:studioStatsText.broadcastsIn', {
        count: live.totalBroadcasts,
        days: live.windowDays,
      }),
      icon: RadioTowerIcon,
      tone: STUDIO_METRIC_TONES.minutesStreamed,
    },
  ];

  const reload = () => setReloadKey((key) => key + 1);

  const openDay = (date: string) => setSelectedDay(date);

  const applyCustomRange = () => {
    if (!customFrom || !customTo || customTo < customFrom) {
      return;
    }
    setAppliedCustom({ from: customFrom, to: customTo });
    setRange('custom');
  };

  return {
    range,
    setRange,
    customFrom,
    setCustomFrom,
    customTo,
    setCustomTo,
    appliedCustom,
    summary,
    plays,
    tracks,
    countries,
    topLists,
    topListDimension,
    setTopListDimension,
    topListSort,
    setTopListSort,
    listenerGeo,
    egress,
    live,
    grant,
    loading,
    loadError,
    reload,
    selectedDay,
    setSelectedDay,
    hourly,
    hourlyLoading,
    topRangeLabel,
    busiestDay,
    minutesListened,
    minutesStreamed,
    useHeatmap,
    chartLabels,
    chartValues,
    heatmapDays,
    engagementEntries,
    keyMetrics,
    openDay,
    applyCustomRange,
  };
}

export type StatsData = ReturnType<typeof useStatsData>;
