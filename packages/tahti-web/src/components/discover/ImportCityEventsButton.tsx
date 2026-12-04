import { DownloadCloudIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import { importCityEventsNow } from '../../api/admin/admin-event-listings';

/** Board only: run the city event import now instead of waiting for the
 * nightly run. */
export function ImportCityEventsButton() {
  const { t } = useTranslation('web');
  const [pending, setPending] = useState(false);
  return (
    <Button
      size="sm"
      variant="secondary"
      className="gap-1.5"
      disabled={pending}
      onClick={() => {
        setPending(true);
        void importCityEventsNow().then((result) => {
          setPending(false);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success(t('eventSource.importQueued'));
        });
      }}
    >
      <DownloadCloudIcon size={15} aria-hidden />
      {t('eventSource.importNow')}
    </Button>
  );
}
