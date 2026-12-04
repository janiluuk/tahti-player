import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import { setEventListingHidden } from '../../api/admin/admin-event-listings';

/** Board only, on an imported city listing: take it off every public list
 * (the daily import never brings it back) or put it back. */
export function HideListingButton({ eventId }: { eventId: string }) {
  const { t } = useTranslation('web');
  const [hidden, setHidden] = useState(false);
  const [pending, setPending] = useState(false);

  const toggle = () => {
    const next = !hidden;
    setPending(true);
    void setEventListingHidden(eventId, next).then((result) => {
      setPending(false);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setHidden(next);
      toast.success(
        next ? t('eventSource.hiddenToast') : t('eventSource.shownToast'),
      );
    });
  };

  return (
    <div className="flex flex-col gap-1.5" data-testid="hide-listing">
      <div>
        <Button
          size="sm"
          variant="secondary"
          className="gap-1.5"
          disabled={pending}
          onClick={toggle}
        >
          {hidden ? (
            <EyeIcon size={15} aria-hidden />
          ) : (
            <EyeOffIcon size={15} aria-hidden />
          )}
          {hidden ? t('eventSource.showListing') : t('eventSource.hideListing')}
        </Button>
      </div>
      <p className="text-foreground-secondary text-xs" role="status">
        {hidden ? t('eventSource.hiddenNote') : t('eventSource.boardHint')}
      </p>
    </div>
  );
}
