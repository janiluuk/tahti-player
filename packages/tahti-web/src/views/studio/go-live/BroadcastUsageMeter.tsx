import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Alert, Button, Meter } from '@tahti-player/ui';

import type { BroadcastUsage } from '../../../api/broadcast';
import { studioT } from '../../../lib/webT';
import { useSettingsModalStore } from '../../../stores/settingsModalStore';

export function formatLiveTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds / 60));
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  const t = studioT();
  if (hours === 0) {
    return t('studio:liveTimeBatch35.minutes', { m: minutes });
  }
  return minutes
    ? t('studio:liveTimeBatch35.hoursMinutes', { h: hours, m: minutes })
    : t('studio:liveTimeBatch35.hours', { h: hours });
}

export function usageWarning(
  usage: BroadcastUsage,
  t: TFunction<['web', 'studio']>,
): string | null {
  const level = usage.blocked ? 'blocked' : (usage.warningLevel ?? 'none');
  if (level === 'blocked') {
    return t('studio:broadcastUsageMeterBatch30.blocked');
  }
  if (level === 'grace' || usage.inGrace) {
    const grace = usage.graceSeconds ?? 0;
    return grace > 0
      ? t('studio:broadcastUsageMeterBatch30.graceSecondsLeft', {
          count: grace,
        })
      : t('studio:broadcastUsageMeterBatch30.graceWrappingUp');
  }
  if (level === '45m' || level === '55m') {
    const left =
      usage.secondsRemaining == null
        ? null
        : formatLiveTime(usage.secondsRemaining);
    return left
      ? t('studio:broadcastUsageMeterBatch30.onlyLeft', { left })
      : t('studio:broadcastUsageMeterBatch30.closeToCap');
  }
  return null;
}

export function BroadcastUsageMeter({ usage }: { usage: BroadcastUsage }) {
  const { t } = useTranslation(['web', 'studio']);
  if (usage.unlimited) {
    return null;
  }
  const warning = usageWarning(usage, t);
  const exhausted = usage.blocked || usage.inGrace;
  const used = formatLiveTime(usage.secondsUsed);
  const cap = formatLiveTime(usage.weeklyCapSeconds);

  return (
    <div className="flex flex-col gap-2" data-testid="broadcast-usage">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="text-foreground-secondary">
          {t('studio:broadcastUsageMeter.weeklyLiveTime')}
        </span>
        <span className="text-foreground tabular-nums">
          {t('studio:broadcastUsageMeterBatch30.usedOfCap', { used, cap })}
        </span>
      </div>
      <Meter
        value={usage.secondsUsed}
        max={usage.weeklyCapSeconds}
        aria-label={t('studio:broadcastUsageMeterLabels.weeklyLiveTimeUsedOf', {
          used,
          cap,
        })}
        barClassName={
          exhausted ? 'bg-accent-red' : warning ? 'bg-accent-yellow' : undefined
        }
      />
      {warning || usage.showUpgradeCta ? (
        <Alert tone={exhausted ? 'error' : warning ? 'warning' : 'info'}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {warning ??
                t('studio:broadcastUsageMeterBatch30.membershipUnlimited')}
            </span>
            {usage.showUpgradeCta ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => useSettingsModalStore.getState().open('account')}
              >
                {t('studio:broadcastUsageMeter.getUnlimitedLiveTime')}
              </Button>
            ) : null}
          </div>
        </Alert>
      ) : null}
    </div>
  );
}
