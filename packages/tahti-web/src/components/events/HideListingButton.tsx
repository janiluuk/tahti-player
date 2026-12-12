import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, HelpTip, Tooltip } from '@tahti-player/ui';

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

  const label = hidden
    ? t('eventSource.showListing')
    : t('eventSource.hideListing');
  return (
    <span
      className="inline-flex items-center gap-1"
      data-testid="hide-listing"
      data-hidden={hidden || undefined}
    >
      <Tooltip content={label}>
        <Button
          size="icon-sm"
          variant="text"
          aria-label={label}
          aria-pressed={hidden}
          disabled={pending}
          onClick={toggle}
        >
          {hidden ? (
            <EyeIcon size={15} aria-hidden />
          ) : (
            <EyeOffIcon size={15} aria-hidden />
          )}
        </Button>
      </Tooltip>
      <HelpTip
        label={t('eventSource.hideListingHelp')}
        content={
          hidden ? t('eventSource.hiddenNote') : t('eventSource.boardHint')
        }
      />
    </span>
  );
}
