import {
  Link,
  useNavigate,
  useParams,
  useSearch,
} from '@tanstack/react-router';
import { CalendarPlusIcon } from 'lucide-react';
import { lazy, Suspense, useEffect, useLayoutEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button } from '@tahti-player/ui';

import { fetchPublicRadioSlots, type PublicRadioSlot } from '../../api/shows';
import { useOpenedOnce } from '../../hooks/useOpenedOnce';
import { dateLocaleTag } from '../../lib/locale';
import { webT } from '../../lib/webT';
import { useAuthStore } from '../../stores/authStore';
import { PageEmpty, PageError } from '../PageStates';

const RadioBookingCalendar = lazy(() =>
  import('../RadioBookingCalendar').then((m) => ({
    default: m.RadioBookingCalendar,
  })),
);

export const PROGRAMMING_DAYS = 7;

type Day = { key: string; label: string; slots: PublicRadioSlot[] };

type ChannelSearch = {
  edit?: boolean;
  view?: 'channel';
  calendar?: boolean | string;
};

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(dateLocaleTag(), {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
}

/** Groups slots by the local day they start on, in order, skipping days
 * with nothing booked. */
export function groupSlotsByDay(
  slots: readonly PublicRadioSlot[],
  now: Date,
): Day[] {
  const today = dayKey(now);
  const days = new Map<string, Day>();
  for (const slot of [...slots].sort((a, b) =>
    a.startAt.localeCompare(b.startAt),
  )) {
    const start = new Date(slot.startAt);
    const key = dayKey(start);
    const day = days.get(key) ?? {
      key,
      label:
        key === today
          ? webT()('date.today')
          : start.toLocaleDateString(dateLocaleTag(), {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            }),
      slots: [],
    };
    day.slots.push(slot);
    days.set(key, day);
  }
  return [...days.values()];
}

function calendarFlagSet(calendar: ChannelSearch['calendar']): boolean {
  return calendar === true || calendar === 'true';
}

/** Opens the schedule once from `?calendar=true`, then drops that flag so
 * later remounts of the Programming block (layout / nav settle) do not keep
 * reopening the modal and stalling the channel page. */
function useCalendarDeepLink(): [boolean, (open: boolean) => void] {
  const navigate = useNavigate();
  const { slug } = useParams({ strict: false }) as { slug?: string };
  const search = useSearch({ strict: false }) as ChannelSearch;
  const [calendarOpen, setCalendarOpen] = useState(() =>
    calendarFlagSet(search.calendar),
  );

  useLayoutEffect(() => {
    if (!calendarFlagSet(search.calendar)) {
      return;
    }
    const nextSearch: { edit?: boolean; view?: 'channel' } = {};
    if (search.edit) {
      nextSearch.edit = true;
    }
    if (search.view === 'channel') {
      nextSearch.view = 'channel';
    }
    void navigate({
      to: '/channel/$slug',
      params: { slug: slug ?? 'tahti-radio' },
      search: nextSearch,
      replace: true,
    });
  }, [navigate, search.calendar, search.edit, search.view, slug]);

  return [calendarOpen, setCalendarOpen];
}

/** The week ahead of booked live shows on Tahti Radio, for its channel
 * page's Programming block. Signed-in listeners can book a show from the
 * empty week in the same calendar Radio uses. */
export function RadioProgrammingGrid({ nowMs }: { nowMs?: number }) {
  const user = useAuthStore((s) => s.user);
  const [calendarOpen, setCalendarOpen] = useCalendarDeepLink();
  const calendarOpened = useOpenedOnce(calendarOpen);
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <>
      <ProgrammingWeek
        nowMs={nowMs}
        reloadKey={reloadKey}
        onBook={user ? () => setCalendarOpen(true) : undefined}
      />
      {calendarOpened ? (
        <Suspense fallback={null}>
          <RadioBookingCalendar
            isOpen={calendarOpen}
            onClose={() => setCalendarOpen(false)}
            onBooked={() => setReloadKey((key) => key + 1)}
          />
        </Suspense>
      ) : null}
    </>
  );
}

function ProgrammingWeek({
  nowMs,
  reloadKey,
  onBook,
}: {
  nowMs?: number;
  reloadKey: number;
  onBook?: () => void;
}) {
  const { t } = useTranslation(['web', 'channel']);
  const [state, setState] = useState<
    | { status: 'loading' }
    | { status: 'error' }
    | { status: 'ready'; days: Day[]; nowMs: number }
  >({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    const start = new Date(nowMs ?? Date.now());
    const end = new Date(start.getTime() + PROGRAMMING_DAYS * 86_400_000);
    void fetchPublicRadioSlots(start.toISOString(), end.toISOString()).then(
      (result) => {
        if (cancelled) {
          return;
        }
        if (result.meta.source === 'api' && result.meta.reason) {
          setState({ status: 'error' });
          return;
        }
        setState({
          status: 'ready',
          days: groupSlotsByDay(result.data, start),
          nowMs: start.getTime(),
        });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [nowMs, reloadKey]);

  if (state.status === 'loading') {
    return (
      <p className="text-foreground-secondary text-sm" role="status">
        {t('channel:radioProgrammingGrid.loadingThisWeekAposS')}
      </p>
    );
  }
  if (state.status === 'error') {
    return <PageError title={t('loadErrors.thisWeekSShowsCouldnT')} />;
  }
  if (state.days.length === 0) {
    return (
      <PageEmpty
        title={t('channel:radioProgrammingGridLabels.noLiveShowsBookedIn', {
          PROGRAMMING_DAYS,
        })}
        action={
          onBook ? (
            <Button size="sm" variant="secondary" onClick={onBook}>
              <CalendarPlusIcon size={16} aria-hidden />
              {t('emptyActions.bookShow')}
            </Button>
          ) : undefined
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-3" data-testid="radio-programming-grid">
      {state.days.map((day) => (
        <section key={day.key} aria-label={day.label}>
          <h3 className="text-foreground-secondary mb-1 text-xs font-semibold tracking-wide uppercase">
            {day.label}
          </h3>
          <ul className="flex flex-col gap-1">
            {day.slots.map((slot) => {
              const onAir =
                new Date(slot.startAt).getTime() <= state.nowMs &&
                new Date(slot.endAt).getTime() > state.nowMs;
              return (
                <li
                  key={slot.id}
                  className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm"
                >
                  <span className="w-28 shrink-0 tabular-nums">
                    {formatTime(slot.startAt)}–{formatTime(slot.endAt)}
                  </span>
                  {slot.artist.channelSlug ? (
                    <Link
                      to="/radio/show/$channelSlug"
                      params={{ channelSlug: slot.artist.channelSlug }}
                      className="font-semibold underline-offset-2 hover:underline"
                    >
                      {slot.artist.displayName}
                    </Link>
                  ) : (
                    <span className="font-semibold">
                      {slot.artist.displayName}
                    </span>
                  )}
                  <span className="text-foreground-secondary text-xs">
                    {slot.note ||
                      (slot.showType === 'TALK'
                        ? t('channel:radioProgrammingGridStates.talkShow')
                        : t('channel:radioProgrammingGridStates.liveSet'))}
                  </span>
                  {onAir ? (
                    <Badge variant="pill" color="red">
                      {t('channel:radioProgrammingGrid.onAir')}
                    </Badge>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
