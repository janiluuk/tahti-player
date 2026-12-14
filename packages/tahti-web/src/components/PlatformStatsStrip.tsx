import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { StatTile } from '@tahti-player/ui';

import { fetchPlatformStats, type PlatformStats } from '../api/platform-stats';
import { formatNumber } from '../lib/locale';
import { formatBytes } from '../lib/storageFormat';

function storageLabel(bytes: number): string {
  return bytes >= 1024 ** 4
    ? `${(bytes / 1024 ** 4).toFixed(1)} TB`
    : formatBytes(bytes);
}

export function PlatformStatsStrip() {
  const { t } = useTranslation(['web', 'help']);
  const [stats, setStats] = useState<PlatformStats | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchPlatformStats().then((result) => {
      if (!cancelled) {
        setStats(result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!stats || stats.activeArtists === 0) {
    return null;
  }

  return (
    <section
      aria-label={t('help:platformStats.tahtiInNumbers')}
      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
    >
      <StatTile
        label={t('help:platformStats.broadcastingArtists')}
        value={formatNumber(stats.activeArtists)}
      />
      <StatTile
        label={t('help:platformStats.broadcastsThisMonth')}
        value={formatNumber(stats.broadcastsThisMonth)}
      />
      <StatTile
        label={t('help:platformStats.hoursOnAir')}
        value={formatNumber(stats.totalHours)}
      />
      <StatTile
        label={t('help:platformStats.musicStored')}
        value={storageLabel(stats.totalStorageBytes)}
      />
    </section>
  );
}
