import { useTranslation } from '@tahti-player/i18n';
import { Dialog, InlineLoader, ListeningClock } from '@tahti-player/ui';

import { dateLocaleTag } from '../../../lib/locale';
import { formatDate } from './helpers';
import type { StatsData } from './useStatsData';

export function HourlyDialog({ state }: { state: StatsData }) {
  const { t } = useTranslation(['web', 'studio']);
  const { selectedDay, setSelectedDay, hourlyLoading, hourly } = state;

  return (
    <Dialog.Root
      isOpen={Boolean(selectedDay)}
      onClose={() => setSelectedDay(null)}
      className="max-w-2xl"
    >
      <Dialog.Title>
        {selectedDay
          ? t('studio:hourlyDialogBatch32.titleWithDate', {
              date: formatDate(selectedDay),
            })
          : t('studio:hourlyDialogBatch32.title')}
      </Dialog.Title>
      <Dialog.Description>
        {t('studio:hourlyDialog.distributionOfPlaysAcrossThe')}
      </Dialog.Description>
      <div className="mt-4 min-h-48">
        {hourlyLoading ? (
          <InlineLoader label={t('studio:hourlyDialog.loadingHours')} />
        ) : (
          <ListeningClock
            values={hourly}
            labels={{
              busiestHour: t('library.busiestHour'),
              busiestHourValue: t(
                'studio:hourlyDialogBatch32.busiestHourValue',
              ),
            }}
            formatValue={(value) =>
              t('studio:hourlyDialogBatch32.playsValue', {
                count: value,
                formatted: value.toLocaleString(dateLocaleTag()),
              })
            }
            formatHour={(hour) => `${String(hour).padStart(2, '0')}:00`}
          />
        )}
      </div>
      <Dialog.Actions>
        <Dialog.Close>{t('studio:hourlyDialog.close')}</Dialog.Close>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
