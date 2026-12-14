import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MessageCircleIcon,
  MicIcon,
  RadioIcon,
  RadioTowerIcon,
} from 'lucide-react';
import { Fragment, useEffect, useMemo, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  ButtonLink,
  FilterChips,
  HorizontalScroll,
  InlineError,
  Input,
  TabLabel,
  Tabs,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import {
  cancelShowBooking,
  createShowBooking,
  fetchRadioCalendar,
  fetchShowBookings,
  SHOW_SLOT_MAX_HOURS,
  updateShowBooking,
  type ShowType,
  type StudioShowBooking,
} from '../api/shows';
import { PageEmpty, PageError } from '../components/PageStates';
import { cn } from '../lib/cn';
import { dateLocaleTag } from '../lib/locale';
import {
  addDays,
  atHour,
  buildBookingGrid,
  filterBookingsForStation,
  isGreenRoomWindow,
  nextSelectionOnCellClick,
  SCHEDULE_HOURS,
  selectionRange,
  startOfLocalDay,
  weekDays,
  weekLabel,
  weekRangeIso,
  type ScheduleSelection,
  type StationFilter,
} from '../lib/radioSchedule';
import { useAuthStore } from '../stores/authStore';
import { useChannelSetupModalStore } from '../stores/channelSetupModalStore';
import {
  bookingTitle,
  formatHour,
  RadioScheduleBookingDialog,
} from './RadioScheduleBookingDialog';

function isToday(day: Date): boolean {
  return day.toDateString() === new Date().toDateString();
}

export function RadioScheduleView() {
  const { t } = useTranslation(['web', 'radio']);
  const user = useAuthStore((s) => s.user);
  const openChannelSetup = useChannelSetupModalStore((s) => s.open);
  const ownChannelSlug = user?.channel?.slug ?? null;
  const signedIn = Boolean(user);

  const [station, setStation] = useState<StationFilter>('radio');
  const search = useSearch({ strict: false }) as { station?: StationFilter };
  const navigate = useNavigate({ from: '/schedule' });
  const [weekStart, setWeekStart] = useState(() => startOfLocalDay(new Date()));
  const [bookings, setBookings] = useState<StudioShowBooking[]>([]);
  const [upcomingBookings, setUpcomingBookings] = useState<StudioShowBooking[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [weekError, setWeekError] = useState<string | null>(null);
  const [weekAttempt, setWeekAttempt] = useState(0);
  const [selection, setSelection] = useState<ScheduleSelection | null>(null);
  const [note, setNote] = useState('');
  const [showType, setShowType] = useState<ShowType>('LIVE_SET');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] =
    useState<StudioShowBooking | null>(null);
  const [cancelConfirming, setCancelConfirming] = useState(false);
  const [editNote, setEditNote] = useState('');
  const [editShowType, setEditShowType] = useState<ShowType>('LIVE_SET');

  useEffect(() => {
    const nextStation = search.station ?? (ownChannelSlug ? 'mine' : 'radio');
    setStation(nextStation === 'mine' && ownChannelSlug ? 'mine' : 'radio');
  }, [ownChannelSlug, search.station]);

  const days = useMemo(() => weekDays(weekStart), [weekStart]);

  useEffect(() => {
    setLoading(true);
    setSelection(null);
    setError(null);
    setMessage(null);
    const { from, to } = weekRangeIso(weekStart);
    let cancelled = false;
    void fetchRadioCalendar(from, to, { signedIn }).then((r) => {
      if (cancelled) {
        return;
      }
      setBookings(r.data);
      setWeekError(r.meta.source === 'api' ? (r.meta.reason ?? null) : null);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [weekStart, weekAttempt, signedIn]);

  useEffect(() => {
    if (!ownChannelSlug) {
      setUpcomingBookings([]);
      return;
    }
    const from = new Date();
    const to = new Date(from.getTime() + 14 * 24 * 60 * 60 * 1000);
    let cancelled = false;
    void fetchShowBookings(from.toISOString(), to.toISOString()).then(
      (result) => {
        if (cancelled) {
          return;
        }
        setUpcomingBookings(
          result.data
            .filter(
              (booking) =>
                booking.channelSlug === ownChannelSlug || booking.isMine,
            )
            .filter((booking) => {
              const endMs = new Date(booking.endAt).getTime();
              const startMs = new Date(booking.startAt).getTime();
              if (Number.isNaN(endMs) || Number.isNaN(startMs)) {
                return false;
              }
              // Still upcoming or on air — drop long-overdue slots.
              return endMs > Date.now();
            })
            .sort((left, right) => left.startAt.localeCompare(right.startAt)),
        );
      },
    );
    return () => {
      cancelled = true;
    };
  }, [ownChannelSlug]);

  function changeStation(nextStation: StationFilter) {
    setStation(nextStation);
    void navigate({
      search: (previous) => ({ ...previous, station: nextStation }),
      replace: true,
    });
  }

  const stationTabs: StationFilter[] = ownChannelSlug
    ? ['radio', 'mine']
    : ['radio'];

  const visibleBookings = useMemo(
    () => filterBookingsForStation(bookings, station, ownChannelSlug),
    [bookings, station, ownChannelSlug],
  );

  const grid = useMemo(
    () => buildBookingGrid(days, visibleBookings),
    [days, visibleBookings],
  );

  // Bookings imminent, live, or just wrapped up — surfaced as a direct link
  // into that artist's green room rather than making a viewer hunt for it on
  // the artist's page.
  const greenRoomBookings = useMemo(
    () => visibleBookings.filter((b) => isGreenRoomWindow(b)),
    [visibleBookings],
  );

  function bookingAt(day: Date, hour: number): StudioShowBooking | undefined {
    return grid.get(`${day.toDateString()}-${hour}`);
  }

  function cancelBooking(id: string) {
    setError(null);
    setMessage(null);
    setBusy(true);
    void cancelShowBooking(id).then((res) => {
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setBookings((prev) => prev.filter((b) => b.id !== id));
      setMessage(t('radio:radioScheduleViewBatch33.bookingCancelled'));
      setSelectedBooking(null);
      setCancelConfirming(false);
    });
  }

  function saveBookingEdits() {
    if (!selectedBooking) {
      return;
    }
    setError(null);
    setBusy(true);
    void updateShowBooking(selectedBooking.id, {
      note: editNote.trim() || null,
      showType: editShowType,
    }).then((res) => {
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setBookings((prev) =>
        prev.map((b) => (b.id === res.data.id ? res.data : b)),
      );
      setSelectedBooking(res.data);
      setMessage(t('radio:radioScheduleViewBatch33.bookingUpdated'));
    });
  }

  function onCellClick(day: Date, hour: number) {
    const existing = bookingAt(day, hour);
    if (existing) {
      if (existing.isMine) {
        setSelectedBooking(existing);
        setEditNote(existing.note ?? '');
        setEditShowType(existing.showType);
      }
      return;
    }
    if (!ownChannelSlug) {
      return;
    }
    if (atHour(day, hour).getTime() <= Date.now()) {
      return;
    }
    setError(null);
    setMessage(null);
    setSelection((current) =>
      nextSelectionOnCellClick(current, day, hour, SHOW_SLOT_MAX_HOURS),
    );
  }

  function extendSelection() {
    if (!selection || selection.hours >= SHOW_SLOT_MAX_HOURS) {
      return;
    }
    const nextHour = selection.startHour + selection.hours;
    if (nextHour > 23 || bookingAt(selection.day, nextHour)) {
      return;
    }
    setSelection({ ...selection, hours: (selection.hours + 1) as 1 | 2 });
  }

  function confirmBooking() {
    if (!selection) {
      return;
    }
    setError(null);
    setBusy(true);
    const { startAt, endAt } = selectionRange(selection);
    void createShowBooking({
      startAt,
      endAt,
      note: note.trim() || undefined,
      showType,
    }).then((res) => {
      setBusy(false);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setBookings((prev) => [...prev, res.data]);
      setSelection(null);
      setNote('');
      setShowType('LIVE_SET');
      setMessage(t('radio:radioScheduleViewBatch33.slotBooked'));
    });
  }

  return (
    <ViewShell
      title={t('radio:radioSchedule.schedule')}
      classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
    >
      {greenRoomBookings.length > 0 ? (
        <div className="border-border bg-primary/10 flex flex-col gap-2 rounded-lg border p-3">
          {greenRoomBookings.map((b) => (
            <div
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-2 text-sm"
            >
              <span>
                <strong>{bookingTitle(b)}</strong>{' '}
                {new Date(b.startAt).getTime() <= Date.now()
                  ? t('radio:radioScheduleViewBatch33.byNameLiveNow', {
                      name: b.displayName,
                    })
                  : t('radio:radioScheduleViewBatch33.byNameStartingSoon', {
                      name: b.displayName,
                    })}
              </span>
              <Tooltip content={t('radio:radioSchedule.greenRoom')} side="top">
                <ButtonLink
                  to="/u/$username/green-room"
                  params={{ username: b.username }}
                  size="icon-sm"
                  variant="secondary"
                  aria-label={t(
                    'radio:radioScheduleViewLabels.openDisplaynameSGreenRoom',
                    { displayName: b.displayName },
                  )}
                >
                  <MicIcon size={16} aria-hidden />
                </ButtonLink>
              </Tooltip>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {ownChannelSlug ? (
          <aside className="border-primary/30 bg-primary/10 shrink-0 rounded-xl border p-4 lg:w-64">
            <div className="text-primary-strong mb-3 font-mono text-xs font-semibold tracking-wider uppercase">
              {t('radio:radioSchedule.yourNextTwoWeeks')}
            </div>
            {upcomingBookings.length === 0 ? (
              <PageEmpty title={t('empties.noUpcomingShows')} />
            ) : (
              <ul className="flex flex-col gap-2">
                {upcomingBookings.map((booking) => (
                  <li key={booking.id}>
                    <Button
                      variant="plain"
                      size="flexible"
                      type="button"
                      className="hover:bg-background-secondary inline-block w-full rounded-md p-2 text-left text-sm whitespace-normal transition-colors active:scale-100"
                      onClick={() => {
                        setSelectedBooking(booking);
                        setEditNote(booking.note ?? '');
                        setEditShowType(booking.showType);
                      }}
                    >
                      <span className="block truncate font-semibold">
                        {bookingTitle(booking)}
                      </span>
                      <span className="text-foreground-secondary block text-xs">
                        {new Date(booking.startAt).toLocaleDateString(
                          undefined,
                          {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          },
                        )}{' '}
                        {formatHour(new Date(booking.startAt).getHours())}
                      </span>
                      <span className="text-foreground-secondary block truncate text-xs">
                        {booking.channelSlug}
                      </span>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <Tabs.Root
              selectedIndex={Math.max(0, stationTabs.indexOf(station))}
              onChange={(index) => {
                const next = stationTabs[index];
                if (next) {
                  changeStation(next);
                }
              }}
            >
              <Tabs.List className="w-fit">
                {stationTabs.map((item) => (
                  <Tabs.Tab key={item}>
                    <TabLabel
                      icon={
                        item === 'radio' ? (
                          <RadioIcon size={14} />
                        ) : (
                          <RadioTowerIcon size={14} />
                        )
                      }
                    >
                      {item === 'radio'
                        ? t('radioScheduleViewStates.tahtiRadio')
                        : t('radioScheduleViewStates.myChannel')}
                    </TabLabel>
                  </Tabs.Tab>
                ))}
              </Tabs.List>
            </Tabs.Root>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <Tooltip
                content={t('radio:radioSchedule.previousWeek')}
                side="top"
              >
                <Button
                  size="icon-sm"
                  variant="secondary"
                  aria-label={t('radio:radioSchedule.previousWeek')}
                  disabled={busy}
                  onClick={() => setWeekStart((w) => addDays(w, -7))}
                >
                  <ChevronLeftIcon size={16} aria-hidden />
                </Button>
              </Tooltip>
              <span className="text-sm font-semibold tabular-nums">
                {weekLabel(days)}
              </span>
              <Tooltip content={t('radio:radioSchedule.nextWeek')} side="top">
                <Button
                  size="icon-sm"
                  variant="secondary"
                  aria-label={t('radio:radioSchedule.nextWeek')}
                  disabled={busy}
                  onClick={() => setWeekStart((w) => addDays(w, 7))}
                >
                  <ChevronRightIcon size={16} aria-hidden />
                </Button>
              </Tooltip>
              {weekStart.toDateString() !==
              startOfLocalDay(new Date()).toDateString() ? (
                <Button
                  size="sm"
                  variant="text"
                  onClick={() => setWeekStart(startOfLocalDay(new Date()))}
                >
                  {t('radio:radioSchedule.thisWeek')}
                </Button>
              ) : null}
            </div>
          </div>

          <div
            className="flex flex-wrap items-center gap-2"
            data-testid="schedule-legend"
          >
            {ownChannelSlug ? (
              <Badge variant="pill" color="orange">
                {t('radio:radioSchedule.legendYours')}
              </Badge>
            ) : null}
            <Badge variant="pill" color="purple">
              <MicIcon size={11} aria-hidden className="mr-1 inline" />
              {t('radio:radioScheduleView.liveSet')}
            </Badge>
            <Badge variant="pill" color="blue">
              <MessageCircleIcon
                size={11}
                aria-hidden
                className="mr-1 inline"
              />
              {t('radio:radioScheduleView.talk')}
            </Badge>
          </div>

          {weekError ? (
            <PageError
              title={t('loadErrors.couldNotLoadThisWeekS')}
              description={weekError}
              onRetry={() => setWeekAttempt((n) => n + 1)}
            />
          ) : (
            <HorizontalScroll
              label={t('radio:radioSchedule.weeklySchedule')}
              className="border-border rounded-xl border"
            >
              <div className="grid min-w-[46.5rem] grid-cols-[4.5rem_repeat(7,minmax(6rem,1fr))]">
                <div className="border-border bg-background-secondary/40 border-r border-b" />
                {days.map((day) => (
                  <div
                    key={day.toISOString()}
                    className={cn(
                      'border-border flex flex-col items-center border-b px-2 py-2 text-xs',
                      isToday(day)
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-accent-cyan/10',
                    )}
                    aria-current={isToday(day) ? 'date' : undefined}
                  >
                    <span className="font-semibold">
                      {day.toLocaleDateString(dateLocaleTag(), {
                        weekday: 'short',
                      })}
                    </span>
                    <span
                      className={
                        isToday(day) ? '' : 'text-foreground-secondary'
                      }
                    >
                      {day.toLocaleDateString(dateLocaleTag(), {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                ))}

                {SCHEDULE_HOURS.map((hour) => (
                  <Fragment key={hour}>
                    <div className="border-border text-foreground-secondary flex items-center justify-end border-r px-2 py-1.5 text-xs tabular-nums">
                      {formatHour(hour)}
                    </div>
                    {days.map((day) => {
                      const cellStart = atHour(day, hour);
                      const isPast = cellStart.getTime() <= Date.now();
                      const booking = bookingAt(day, hour);
                      const isSelected = Boolean(
                        selection &&
                        selection.day.toDateString() === day.toDateString() &&
                        hour >= selection.startHour &&
                        hour < selection.startHour + selection.hours,
                      );
                      return (
                        <Button
                          variant="plain"
                          size="flexible"
                          key={`${day.toISOString()}-${hour}`}
                          type="button"
                          disabled={loading || (isPast && !booking?.isMine)}
                          onClick={() => onCellClick(day, hour)}
                          aria-label={
                            booking
                              ? t(
                                  booking.isMine
                                    ? 'radio:radioScheduleViewBatch33.bookedCellMine'
                                    : 'radio:radioScheduleViewBatch33.bookedCell',
                                  {
                                    title: bookingTitle(booking),
                                    name: booking.displayName,
                                  },
                                )
                              : t(
                                  isPast
                                    ? 'radio:radioScheduleViewBatch33.slotUnavailable'
                                    : 'radio:radioScheduleViewBatch33.slotAvailable',
                                  {
                                    date: day.toLocaleDateString(
                                      dateLocaleTag(),
                                      {
                                        weekday: 'long',
                                        month: 'long',
                                        day: 'numeric',
                                      },
                                    ),
                                    time: formatHour(hour),
                                  },
                                )
                          }
                          className={cn(
                            'border-border inline-block h-8 rounded-none border-r border-b px-1.5 text-left text-[11px] whitespace-normal transition-colors active:scale-100 disabled:opacity-100',
                            booking
                              ? booking.isMine
                                ? 'bg-primary/25 text-foreground hover:bg-primary/35 font-semibold'
                                : booking.showType === 'TALK'
                                  ? 'bg-accent-blue/20 text-accent-blue-strong cursor-default'
                                  : 'bg-accent-purple/20 text-accent-purple-strong cursor-default'
                              : isPast
                                ? 'bg-foreground/[0.04] cursor-not-allowed'
                                : isToday(day)
                                  ? 'bg-primary/[0.06] hover:bg-accent-green/20'
                                  : 'hover:bg-accent-green/20',
                            isSelected && 'ring-primary ring-2 ring-inset',
                          )}
                        >
                          {booking ? (
                            <span className="flex items-center gap-1 truncate">
                              {booking.showType === 'TALK' ? (
                                <MessageCircleIcon
                                  size={11}
                                  aria-hidden
                                  className="shrink-0"
                                />
                              ) : (
                                <MicIcon
                                  size={11}
                                  aria-hidden
                                  className="shrink-0"
                                />
                              )}
                              <span className="truncate">
                                {booking.displayName}
                              </span>
                            </span>
                          ) : null}
                        </Button>
                      );
                    })}
                  </Fragment>
                ))}
              </div>
            </HorizontalScroll>
          )}
        </div>
      </div>

      {selection ? (
        <form
          className="border-border bg-background-secondary/40 flex flex-wrap items-center gap-3 rounded-lg border p-3"
          onSubmit={(event) => {
            event.preventDefault();
            confirmBooking();
          }}
        >
          <div className="text-sm">
            <strong>
              {selection.day.toLocaleDateString(dateLocaleTag(), {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
              {', '}
              {formatHour(selection.startHour)}–
              {formatHour(selection.startHour + selection.hours)}
            </strong>
            <span className="text-foreground-secondary">
              {' '}
              ({selection.hours}h)
            </span>
          </div>
          {selection.hours < SHOW_SLOT_MAX_HOURS ? (
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={extendSelection}
            >
              {t('radio:radioScheduleViewBatch33.addHour')}
            </Button>
          ) : null}
          <FilterChips
            items={[
              { id: 'LIVE_SET', label: t('radio:radioScheduleView.liveSet') },
              { id: 'TALK', label: t('radio:radioScheduleView.talk') },
            ]}
            selected={showType}
            onChange={(id) => setShowType(id as ShowType)}
            aria-label={t('radio:radioSchedule.showType')}
          />
          <Input
            aria-label={t('radio:radioSchedule.note')}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              showType === 'TALK'
                ? t('radio:radioScheduleViewBatch33.notePlaceholderTalk')
                : t('radio:radioScheduleViewBatch33.notePlaceholderSet')
            }
            className="min-w-0 flex-1 sm:min-w-48"
          />
          <Button size="sm" disabled={busy} type="submit">
            {busy
              ? t('radioScheduleViewStates.booking')
              : t('radioScheduleViewStates.confirmBooking')}
          </Button>
          <Button
            size="sm"
            variant="text"
            disabled={busy}
            onClick={() => setSelection(null)}
          >
            {t('radio:radioSchedule.cancel')}
          </Button>
        </form>
      ) : !user ? (
        <p className="text-foreground-secondary text-sm">
          <Link
            to="/login"
            className="text-foreground underline-offset-2 hover:underline"
          >
            {t('radio:radioSchedule.signIn')}
          </Link>{' '}
          {t('radio:radioScheduleViewBatch33.toBookSlot')}
        </p>
      ) : !ownChannelSlug ? (
        <p className="text-foreground-secondary text-sm">
          <Button
            type="button"
            variant="text"
            size="flexible"
            onClick={openChannelSetup}
            className="text-foreground p-0 underline-offset-2 hover:underline"
          >
            {t('radio:radioSchedule.setUpAChannel')}
          </Button>{' '}
          {t('radio:radioScheduleViewBatch33.toBookSlot')}
        </p>
      ) : null}

      {message ? (
        <p className="text-sm" role="status">
          {message}
        </p>
      ) : null}
      {error ? <InlineError>{error}</InlineError> : null}

      <RadioScheduleBookingDialog
        booking={selectedBooking}
        busy={busy}
        cancelConfirming={cancelConfirming}
        onCancelConfirmingChange={setCancelConfirming}
        editNote={editNote}
        onEditNoteChange={setEditNote}
        editShowType={editShowType}
        onEditShowTypeChange={setEditShowType}
        onClose={() => {
          if (!busy) {
            setSelectedBooking(null);
            setCancelConfirming(false);
          }
        }}
        onCancelBooking={cancelBooking}
        onSave={saveBookingEdits}
      />
    </ViewShell>
  );
}
