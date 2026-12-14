import { useId, useState, type ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button, InlineError, Input } from '@tahti-player/ui';

import {
  cancelVenueBroadcast,
  createVenueBroadcast,
  type MyVenue,
  type VenueBroadcast,
} from '../../api/venues-manage';
import { formatScheduleWindow } from '../../lib/scheduleTime';
import { ConfirmDialog } from '../ConfirmDialog';
import { PageEmpty } from '../PageStates';
import { RestrictionNotice } from '../RestrictionNotice';

function formatShow(show: VenueBroadcast): string {
  return formatScheduleWindow(show.startAt, show.endAt, ' ');
}

function toIso(local: string): string | null {
  if (!local) {
    return null;
  }
  const date = new Date(local);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Upcoming shows at a venue and a form to book one
 * (POST /api/v1/venues/:slug/broadcasts). */
const SHOW_STATE_COLOR = {
  SCHEDULED: 'blue',
  LIVE: 'red',
  ENDED: 'secondary',
  CANCELED: 'secondary',
} as const;

function ShowStatePill({ state }: { state: VenueBroadcast['state'] }) {
  const { t } = useTranslation(['web', 'discover']);
  const labels: Record<keyof typeof SHOW_STATE_COLOR, string> = {
    SCHEDULED: t('discover:venueShowsSection.stateScheduled'),
    LIVE: t('discover:venueShowsSection.stateLive'),
    ENDED: t('discover:venueShowsSection.stateEnded'),
    CANCELED: t('discover:venueShowsSection.stateCanceled'),
  };
  if (!(state in SHOW_STATE_COLOR)) {
    return null;
  }
  const known = state as keyof typeof SHOW_STATE_COLOR;
  return (
    <Badge variant="pill" color={SHOW_STATE_COLOR[known]}>
      {labels[known]}
    </Badge>
  );
}

export function VenueShowsSection({
  venue,
  onChanged,
  actions,
}: {
  venue: MyVenue;
  onChanged: () => void;
  /** Extra venue actions shown on the same row as "Book a show". */
  actions?: ReactNode;
}) {
  const { t } = useTranslation(['web', 'discover']);
  const headingId = useId();
  const [booking, setBooking] = useState(false);
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<VenueBroadcast | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const shows = venue.broadcasts.filter(
    (show) => show.state === 'SCHEDULED' || show.state === 'LIVE',
  );

  const submit = () => {
    const start = toIso(startAt);
    const end = toIso(endAt);
    if (!start) {
      setError(t('discover:venueShowsSectionBatch34.chooseStart'));
      return;
    }
    if (end && end <= start) {
      setError(t('discover:venueShowsSectionBatch34.endAfterStart'));
      return;
    }
    setBusy(true);
    setError(null);
    void createVenueBroadcast(venue.slug, {
      startAt: start,
      ...(end ? { endAt: end } : {}),
      ...(description.trim() ? { description: description.trim() } : {}),
    }).then((result) => {
      setBusy(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBooking(false);
      setStartAt('');
      setEndAt('');
      setDescription('');
      onChanged();
    });
  };

  const cancelShow = (show: VenueBroadcast) => {
    setCancelling(null);
    setCancelError(null);
    void cancelVenueBroadcast(venue.slug, show.id).then((result) => {
      if (!result.ok) {
        setCancelError(result.error);
        return;
      }
      onChanged();
    });
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h3 id={headingId} className="text-sm font-semibold">
        {t('discover:venueShowsSection.upcomingShows')}
      </h3>
      {shows.length === 0 ? (
        <PageEmpty title={t('empties.noVenueShows')} />
      ) : (
        <ul className="divide-border divide-y">
          {shows.map((show) => (
            <li
              key={show.id}
              className="flex items-start justify-between gap-2 py-1.5 text-sm"
            >
              <div className="flex flex-col">
                <span className="flex flex-wrap items-center gap-2 font-medium">
                  {formatShow(show)}
                  <ShowStatePill state={show.state} />
                </span>
                {show.description ? (
                  <span className="text-foreground-secondary text-xs">
                    {show.description}
                  </span>
                ) : null}
              </div>
              {show.state === 'SCHEDULED' ? (
                <Button
                  size="sm"
                  variant="secondary"
                  aria-label={t(
                    'discover:venueShowsSectionBatch34.cancelShowOn',
                    {
                      when: formatShow(show),
                    },
                  )}
                  onClick={() => setCancelling(show)}
                >
                  {t('discover:venueShowsSection.cancelShow')}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {cancelError ? <InlineError>{cancelError}</InlineError> : null}
      <ConfirmDialog
        destructive
        isOpen={cancelling !== null}
        title={t('discover:venueShowsSection.cancelThisShow')}
        description={
          cancelling
            ? t('discover:venueShowsSectionBatch34.cancelDescription', {
                when: formatShow(cancelling),
              })
            : ''
        }
        confirmLabel={t('discover:venueShowsSection.cancelShow')}
        cancelLabel={t('discover:venueShowsSectionBatch34.keepIt')}
        onCancel={() => setCancelling(null)}
        onConfirm={() => {
          if (cancelling) {
            cancelShow(cancelling);
          }
        }}
      />
      {booking ? <RestrictionNotice type="LIVE_SHOW_BOOKING" /> : null}
      {booking ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Input
            label={t('discover:venueShowsSection.starts')}
            type="datetime-local"
            value={startAt}
            onChange={(e) => setStartAt(e.target.value)}
          />
          <Input
            label={t('discover:venueShowsSection.endsOptional')}
            type="datetime-local"
            value={endAt}
            onChange={(e) => setEndAt(e.target.value)}
          />
          <Input
            label={t('discover:venueShowsSection.whatIsOnOptional')}
            value={description}
            maxLength={500}
            onChange={(e) => setDescription(e.target.value)}
          />
          {error ? <InlineError>{error}</InlineError> : null}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={busy}>
              {busy
                ? t('discover:venueShowsSectionStates.booking')
                : t('discover:venueShowsSectionStates.bookTheShow')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => {
                setBooking(false);
                setError(null);
              }}
            >
              {t('discover:venueShowsSection.cancel')}
            </Button>
          </div>
        </form>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {booking ? null : (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setBooking(true)}
          >
            {t('discover:venueShowsSection.bookAShow')}
          </Button>
        )}
        {actions}
      </div>
    </section>
  );
}
