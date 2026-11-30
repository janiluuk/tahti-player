import {
  ActivityIcon,
  CheckCircle2Icon,
  HeadphonesIcon,
  MusicIcon,
  TimerIcon,
  UploadIcon,
  UserPlusIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { StatTile, type StatTone } from '@tahti-player/ui';

import {
  fetchAdminAdoptionStats,
  formatHours,
  formatRate,
  trendOf,
  type AdminAdoptionStats,
  type Trend,
} from '../../../api/admin';
import { PageEmpty, PageLoading } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { DailyBars } from './DailyBars';

const DAYS = 30;

const ADOPTION_TONES = {
  registrations: 'blue',
  uploads: 'green',
  health: 'purple',
  listens: 'orange',
} as const satisfies Record<string, StatTone>;

function formatCount(value: number): string {
  return value.toLocaleString('fi-FI');
}

function trendText(
  t: TFunction<'web'>,
  trend: Trend,
  scope: { kind: 'week' } | { kind: 'period'; days: number },
): string {
  const percent = trend.percent === null ? '' : String(trend.percent);
  const days = scope.kind === 'period' ? scope.days : 7;
  const prefix = scope.kind === 'week' ? 'trend' : 'period';
  if (trend.direction === 'flat' || trend.direction === 'none') {
    return t(`adoptionStatsPanel.${prefix}Flat`, { days });
  }
  if (trend.percent === null) {
    return t(`adoptionStatsPanel.${prefix}New`, { days });
  }
  return t(
    `adoptionStatsPanel.${prefix}${trend.direction === 'up' ? 'Up' : 'Down'}`,
    { percent, days },
  );
}

export function AdoptionStatsPanel() {
  const { t } = useTranslation('web');
  const [stats, setStats] = useState<AdminAdoptionStats | null | undefined>();

  useEffect(() => {
    let cancelled = false;
    void fetchAdminAdoptionStats(DAYS).then((result) => {
      if (!cancelled) {
        setStats(result);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (stats === undefined) {
    return (
      <StudioPanel title={t('adoptionStatsPanel.title')}>
        <PageLoading label={t('adoptionStatsPanel.loading')} />
      </StudioPanel>
    );
  }

  if (stats === null) {
    return (
      <StudioPanel title={t('adoptionStatsPanel.title')}>
        <PageEmpty title={t('adoptionStatsPanel.unavailable')} />
      </StudioPanel>
    );
  }

  const { registrations, uploads, uploaders, funnel, activation, listens } =
    stats;
  const days = stats.days;
  const failureRate =
    uploads.period > 0 ? uploads.failedInPeriod / uploads.period : null;
  const funnelSteps = [
    ['funnelRegistered', funnel.registered],
    ['funnelVerified', funnel.verified],
    ['funnelUploaded', funnel.uploaded],
    ['funnelPublished', funnel.published],
  ] as const;

  return (
    <StudioPanel title={t('adoptionStatsPanel.title')}>
      <div className="flex flex-col gap-6" data-testid="admin-adoption-stats">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label={t('adoptionStatsPanel.registrations7d')}
            tone={ADOPTION_TONES.registrations}
            icon={<UserPlusIcon size={16} />}
            value={formatCount(registrations.last7d)}
            sublabel={`${trendText(
              t,
              trendOf(registrations.last7d, registrations.previous7d),
              { kind: 'week' },
            )} · ${t('adoptionStatsPanel.accountsTotal', {
              total: formatCount(registrations.total),
            })}`}
          />
          <StatTile
            label={t('adoptionStatsPanel.registrationsPeriod', { days })}
            tone={ADOPTION_TONES.registrations}
            icon={<UserPlusIcon size={16} />}
            value={formatCount(registrations.period)}
            sublabel={trendText(
              t,
              trendOf(registrations.period, registrations.previousPeriod),
              { kind: 'period', days },
            )}
          />
          <StatTile
            label={t('adoptionStatsPanel.uploads7d')}
            tone={ADOPTION_TONES.uploads}
            icon={<UploadIcon size={16} />}
            value={formatCount(uploads.last7d)}
            sublabel={`${trendText(
              t,
              trendOf(uploads.last7d, uploads.previous7d),
              { kind: 'week' },
            )} · ${t('adoptionStatsPanel.tracksTotal', {
              total: formatCount(uploads.total),
            })}`}
          />
          <StatTile
            label={t('adoptionStatsPanel.uploadsPeriod', { days })}
            tone={ADOPTION_TONES.uploads}
            icon={<UploadIcon size={16} />}
            value={formatCount(uploads.period)}
            sublabel={trendText(
              t,
              trendOf(uploads.period, uploads.previousPeriod),
              { kind: 'period', days },
            )}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <span className="text-foreground-secondary text-xs uppercase">
              {t('adoptionStatsPanel.registrationsPerDay')}
            </span>
            <DailyBars
              series={registrations.series}
              tone={ADOPTION_TONES.registrations}
              label={t('adoptionStatsPanel.dailyBars', {
                label: t('adoptionStatsPanel.registrationsPerDay'),
                total: registrations.period,
                days,
              })}
            />
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-foreground-secondary text-xs uppercase">
              {t('adoptionStatsPanel.uploadsPerDay')}
            </span>
            <DailyBars
              series={uploads.series}
              tone={ADOPTION_TONES.uploads}
              label={t('adoptionStatsPanel.dailyBars', {
                label: t('adoptionStatsPanel.uploadsPerDay'),
                total: uploads.period,
                days,
              })}
            />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold">
            {t('adoptionStatsPanel.healthTitle')}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatTile
              label={t('adoptionStatsPanel.verified')}
              tone={ADOPTION_TONES.health}
              icon={<CheckCircle2Icon size={16} />}
              value={formatRate(stats.verificationRate)}
              sublabel={t('adoptionStatsPanel.verifiedHint', {
                total: formatCount(funnel.registered),
              })}
            />
            <StatTile
              label={t('adoptionStatsPanel.activation')}
              tone={ADOPTION_TONES.health}
              icon={<ActivityIcon size={16} />}
              value={formatRate(activation.rate)}
              sublabel={t('adoptionStatsPanel.activationHint', {
                uploaded: formatCount(activation.uploadedWithin7d),
                cohort: formatCount(activation.cohortSize),
              })}
            />
            <StatTile
              label={t('adoptionStatsPanel.timeToFirst')}
              tone={ADOPTION_TONES.health}
              icon={<TimerIcon size={16} />}
              value={formatHours(activation.medianHoursToFirstUpload)}
              sublabel={t('adoptionStatsPanel.timeToFirstHint', { days })}
            />
            <StatTile
              label={t('adoptionStatsPanel.activeUploaders')}
              tone={ADOPTION_TONES.uploads}
              icon={<MusicIcon size={16} />}
              value={formatCount(uploaders.activeInPeriod)}
              sublabel={t('adoptionStatsPanel.activeUploadersHint', {
                fresh: formatCount(uploaders.newInPeriod),
                repeat: formatCount(uploaders.repeatInPeriod),
              })}
            />
            <StatTile
              label={t('adoptionStatsPanel.failures')}
              tone={ADOPTION_TONES.uploads}
              icon={<UploadIcon size={16} />}
              value={formatRate(failureRate)}
              sublabel={t('adoptionStatsPanel.failuresHint', {
                failed: formatCount(uploads.failedInPeriod),
                uploads: formatCount(uploads.period),
              })}
            />
            <StatTile
              label={t('adoptionStatsPanel.privateShare')}
              tone={ADOPTION_TONES.uploads}
              icon={<UploadIcon size={16} />}
              value={formatRate(
                uploads.period > 0
                  ? uploads.privateInPeriod / uploads.period
                  : null,
              )}
              sublabel={t('adoptionStatsPanel.privateShareHint', {
                private: formatCount(uploads.privateInPeriod),
                uploads: formatCount(uploads.period),
              })}
            />
            <StatTile
              label={t('adoptionStatsPanel.listens')}
              tone={ADOPTION_TONES.listens}
              icon={<HeadphonesIcon size={16} />}
              value={formatCount(listens.last7d)}
              sublabel={trendText(
                t,
                trendOf(listens.last7d, listens.previous7d),
                { kind: 'week' },
              )}
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">
            {t('adoptionStatsPanel.funnelTitle', { days })}
          </h3>
          <ol className="grid gap-2 sm:grid-cols-4">
            {funnelSteps.map(([key, value]) => (
              <li
                key={key}
                className="border-border bg-background-secondary/35 rounded-lg border p-3"
              >
                <div className="text-foreground-secondary text-xs">
                  {t(`adoptionStatsPanel.${key}`)}
                </div>
                <div className="text-xl font-bold">{formatCount(value)}</div>
                <div className="text-foreground-secondary text-xs">
                  {formatRate(
                    funnel.registered > 0 ? value / funnel.registered : null,
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </StudioPanel>
  );
}
