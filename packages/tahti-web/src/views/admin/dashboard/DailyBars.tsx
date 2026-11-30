import { statToneClasses, type StatTone } from '@tahti-player/ui';

import type { AdminDailyPoint } from '../../../api/admin';

type Props = {
  series: AdminDailyPoint[];
  tone: StatTone;
  label: string;
};

export function DailyBars({ series, tone, label }: Props) {
  const max = Math.max(1, ...series.map((point) => point.count));
  return (
    <div role="img" aria-label={label} className="flex h-14 items-end gap-px">
      {series.map((point) => (
        <div
          key={point.date}
          title={`${point.date}: ${point.count}`}
          className={`min-w-px flex-1 rounded-sm ${statToneClasses[tone].fill} ${point.count === 0 ? 'opacity-25' : ''}`}
          style={{
            height: `${Math.max(point.count === 0 ? 4 : 8, (point.count / max) * 100)}%`,
          }}
        />
      ))}
    </div>
  );
}
