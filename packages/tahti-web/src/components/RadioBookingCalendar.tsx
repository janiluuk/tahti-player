import { Link, useNavigate } from '@tanstack/react-router';
import {
  CalendarDaysIcon,
  CalendarPlusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  MessageCircleIcon,
  MicIcon,
  UserIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  Dialog,
  EditIconLink,
  ImageReveal,
  Input,
  Tooltip,
} from '@tahti-player/ui';

import {
  createEpisode,
  createShowBooking,
  createShowSeries,
  fetchShowBookings,
  fetchShowSeries,
  type ShowType,
  type StudioShowBooking,
  type StudioShowSeries,
} from '../api/shows';
import { dateLocaleTag } from '../lib/locale';
import { useAuthStore } from '../stores/authStore';
import {
  BroadcastDetailsFields,
  type BroadcastDetailsValues,
} from './BroadcastDetailsFields';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
  PageLoading,
} from './PageStates';

function weekdayLabels(): string[] {
  const locale = dateLocaleTag();
  return Array.from({ length: 7 }, (_, index) =>
    new Date(2024, 0, 1 + index).toLocaleDateString(locale, {
      weekday: 'short',
    }),
  );
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function isSameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString();
}

/** Monday-first 6-week grid covering the given month. */
function monthGridDays(monthCursor: Date): Date[] {
  const first = startOfMonth(monthCursor);
  const firstWeekday = (first.getDay() + 6) % 7; // 0 = Monday
  const gridStart = new Date(first);
  gridStart.setDate(first.getDate() - firstWeekday);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    return d;
  });
}

function combineDateAndTime(date: Date, timeHHMM: string): Date | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeHHMM);
  if (!match) {
    return null;
  }
  const d = new Date(date);
  d.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return d;
}

function formatTimeRange(startAt: string, endAt: string): string {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleTimeString(dateLocaleTag(), {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
  return `${fmt(startAt)}–${fmt(endAt)}`;
}

export function RadioBookingCalendar({
  isOpen,
  onClose,
  onBooked,
  scope = 'all',
}: {
  isOpen: boolean;
  onClose: () => void;
  onBooked?: () => void;
  scope?: 'all' | 'mine';
}) {
  const { t } = useTranslation('web');
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [monthCursor, setMonthCursor] = useState(() =>
    startOfMonth(new Date()),
  );
  const [bookings, setBookings] = useState<StudioShowBooking[]>([]);
  const [onlyMine, setOnlyMine] = useState(scope === 'mine');
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [startTime, setStartTime] = useState('20:00');
  const [durationHours, setDurationHours] = useState<1 | 2>(1);
  const [note, setNote] = useState('');
  const [showDescription, setShowDescription] = useState('');
  const [showCoverUrl, setShowCoverUrl] = useState('');
  const [newShowMode, setNewShowMode] = useState<'SINGLE' | 'SERIES'>('SERIES');
  const [showType, setShowType] = useState<ShowType>('LIVE_SET');
  const [shows, setShows] = useState<StudioShowSeries[]>([]);
  const [showsError, setShowsError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedShowId, setSelectedShowId] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [bookingFormOpen, setBookingFormOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] =
    useState<StudioShowBooking | null>(null);

  const days = useMemo(() => monthGridDays(monthCursor), [monthCursor]);

  const reload = () => {
    setLoading(true);
    const from = days[0]!.toISOString();
    const to = new Date(
      days[days.length - 1]!.getTime() + 24 * 3600_000,
    ).toISOString();
    void fetchShowBookings(from, to).then((r) => {
      setBookings(r.data);
      setLoadError(r.meta.source === 'api' ? (r.meta.reason ?? null) : null);
      setLoading(false);
    });
  };

  const loadShows = () => {
    void fetchShowSeries().then((result) => {
      setShows(result.data);
      setShowsError(
        result.meta.source === 'api' ? (result.meta.reason ?? null) : null,
      );
    });
  };

  useEffect(() => {
    if (isOpen) {
      reload();
      if (user?.channel) {
        loadShows();
      }
    }
  }, [isOpen, monthCursor, scope, user?.channel]);

  const selectShow = (showId: string) => {
    setSelectedShowId(showId);
    const show = shows.find((candidate) => candidate.id === showId);
    if (!show) {
      setShowDescription('');
      setShowCoverUrl('');
      setNewShowMode('SERIES');
      return;
    }
    setShowType(show.showType);
    setDurationHours(show.intervalHours);
    setNote(show.title);
    setShowDescription(show.description);
    setShowCoverUrl(show.coverUrl ?? '');
    setNewShowMode(show.mode ?? 'SERIES');
  };

  const bookingsByDay = useMemo(() => {
    const map = new Map<string, StudioShowBooking[]>();
    for (const b of onlyMine ? bookings.filter((x) => x.isMine) : bookings) {
      const key = new Date(b.startAt).toDateString();
      const list = map.get(key) ?? [];
      list.push(b);
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.startAt.localeCompare(b.startAt));
    }
    return map;
  }, [bookings, onlyMine]);

  const today = new Date();
  const selectedKey = selectedDate.toDateString();
  const selectedBookings = bookingsByDay.get(selectedKey) ?? [];
  const endOfSelectedDay = new Date(selectedDate);
  endOfSelectedDay.setHours(23, 59, 59, 999);
  const isPastDay = endOfSelectedDay.getTime() < Date.now();

  const book = async () => {
    setMsg(null);
    const start = combineDateAndTime(selectedDate, startTime);
    if (!start) {
      setMsg(i18n.t('web:batch51.enterValidStartTime'));
      return;
    }
    const end = new Date(start.getTime() + durationHours * 3600_000);
    setBusy(true);
    let selectedShow = shows.find((show) => show.id === selectedShowId);
    if (!selectedShow) {
      if (!note.trim()) {
        setBusy(false);
        setMsg(i18n.t('web:batch51.enterShowName'));
        return;
      }
      const created = await createShowSeries({
        title: note.trim(),
        description: showDescription.trim(),
        coverUrl: showCoverUrl.trim() || null,
        mode: newShowMode,
        showType,
        intervalHours: durationHours,
      });
      if (!created.ok) {
        setBusy(false);
        setMsg(created.error);
        return;
      }
      selectedShow = created.data;
      setShows((current) => [created.data, ...current]);
    }
    const r = await createShowBooking({
      startAt: start.toISOString(),
      endAt: end.toISOString(),
      note: selectedShow.title,
      showType: selectedShow.showType,
    });
    setBusy(false);
    if (!r.ok) {
      setMsg(r.error);
      return;
    }
    if (selectedShow) {
      const episode = await createEpisode({
        showId: selectedShow.id,
        source: 'broadcast',
        slotStartAt: r.data.startAt,
        slotEndAt: r.data.endAt,
        bookingId: r.data.id,
      });
      if (!episode.ok) {
        setMsg(
          t('radioBookingCalendarBatch35.episodeNotPrepared', {
            error: episode.error,
          }),
        );
        reload();
        onBooked?.();
        return;
      }
      setNote('');
      setShowDescription('');
      setShowCoverUrl('');
      setSelectedShowId('');
      reload();
      onBooked?.();
      setBookingFormOpen(false);
      onClose();
      void navigate({
        to: '/studio/shows/episodes/$episodeId',
        params: { episodeId: episode.data.id },
      });
      return;
    }
    setNote('');
    setMsg(
      t('radioBookingCalendarBatch35.booked', {
        hours: durationHours,
        when: start.toLocaleString(dateLocaleTag(), {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }),
      }),
    );
    reload();
    onBooked?.();
  };

  return (
    <>
      <Dialog.Root isOpen={isOpen} onClose={onClose} className="max-w-2xl">
        <div className="flex items-center gap-2 pr-8">
          <Dialog.Title>
            {onlyMine
              ? t('radioBookingCalendarStates.myChannelSchedule')
              : t('radioBookingCalendarStates.tahtiRadioSchedule')}
          </Dialog.Title>
          {user ? (
            <Button
              size="sm"
              variant={onlyMine ? 'default' : 'secondary'}
              className="gap-1.5"
              aria-pressed={onlyMine}
              data-testid="radio-calendar-only-mine"
              onClick={() => setOnlyMine((value) => !value)}
            >
              <UserIcon size={14} aria-hidden />
              {t('radioBookingCalendarStates.onlyMyShows')}
            </Button>
          ) : null}
          <Tooltip content={t('bookingCalendar.openFullCalendar')} side="top">
            <ButtonLink
              to="/schedule"
              onClick={onClose}
              size="icon-sm"
              variant="text"
              aria-label={t('bookingCalendar.openFullCalendar')}
            >
              <CalendarDaysIcon size={16} aria-hidden />
            </ButtonLink>
          </Tooltip>
        </div>
        <Dialog.Description>
          {onlyMine
            ? t('radioBookingCalendarStates.yourBookedSlotsAndShows')
            : t('radioBookingCalendarStates.communitySlotCalendarBookTime')}
        </Dialog.Description>

        <div className="mt-4 flex items-center justify-between">
          <Tooltip content={t('bookingCalendar.previousMonth')} side="top">
            <Button
              size="icon-sm"
              variant="text"
              aria-label={t('bookingCalendar.previousMonth')}
              onClick={() =>
                setMonthCursor(
                  (m) => new Date(m.getFullYear(), m.getMonth() - 1, 1),
                )
              }
            >
              <ChevronLeftIcon size={16} aria-hidden />
            </Button>
          </Tooltip>
          <div className="text-sm font-semibold">
            {monthCursor.toLocaleDateString(dateLocaleTag(), {
              month: 'long',
              year: 'numeric',
            })}
          </div>
          {user && (
            <Tooltip content={t('bookingCalendar.bookASlot')} side="top">
              <Button
                size="icon-sm"
                variant="secondary"
                aria-label={t('bookingCalendar.bookASlot')}
                onClick={() => setBookingFormOpen(true)}
              >
                <CalendarPlusIcon size={15} aria-hidden />
              </Button>
            </Tooltip>
          )}
          <Tooltip content={t('bookingCalendar.nextMonth')} side="top">
            <Button
              size="icon-sm"
              variant="text"
              aria-label={t('bookingCalendar.nextMonth')}
              onClick={() =>
                setMonthCursor(
                  (m) => new Date(m.getFullYear(), m.getMonth() + 1, 1),
                )
              }
            >
              <ChevronRightIcon size={16} aria-hidden />
            </Button>
          </Tooltip>
        </div>

        <div className="mt-3 grid grid-cols-7 gap-1">
          {weekdayLabels().map((label, index) => (
            <div
              key={index}
              className="text-foreground-secondary py-1 text-center text-[11px] font-semibold tracking-wide uppercase"
            >
              {label}
            </div>
          ))}
          {days.map((day) => {
            const inMonth = day.getMonth() === monthCursor.getMonth();
            const dayBookings = bookingsByDay.get(day.toDateString()) ?? [];
            const isToday = isSameDay(day, today);
            const isSelected = isSameDay(day, selectedDate);
            return (
              <Button
                variant="plain"
                size="flexible"
                key={day.toISOString()}
                type="button"
                onClick={() => setSelectedDate(day)}
                className={`flex flex-col items-center gap-1 rounded-md py-1.5 text-sm whitespace-normal active:scale-100 ${
                  isSelected
                    ? 'bg-primary text-primary-foreground'
                    : inMonth
                      ? 'hover:bg-background-secondary'
                      : 'text-foreground-secondary hover:bg-background-secondary opacity-40'
                } ${isToday && !isSelected ? 'ring-primary ring-1' : ''}`}
              >
                <span className="tabular-nums">{day.getDate()}</span>
                <span
                  className={`h-1 w-1 rounded-full ${
                    dayBookings.length > 0
                      ? isSelected
                        ? 'bg-background'
                        : 'bg-primary'
                      : 'bg-transparent'
                  }`}
                />
              </Button>
            );
          })}
        </div>

        <div className="border-border mt-4 flex flex-col gap-3 border-t pt-3">
          <div className="text-sm font-semibold">
            {selectedDate.toLocaleDateString(dateLocaleTag(), {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </div>

          {loading ? (
            <PageLoading label={t('loading.loading')} />
          ) : loadError && bookings.length === 0 ? (
            <PageError
              title={t('loadErrors.couldNotLoadBookings')}
              description={loadError}
              onRetry={reload}
            />
          ) : selectedBookings.length === 0 ? (
            <PageEmpty title={t('empties.noSlotsBooked')} />
          ) : (
            <ul className="flex flex-col gap-1.5">
              {selectedBookings.map((b) => (
                <li
                  key={b.id}
                  className="border-border flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm"
                >
                  {b.showType === 'TALK' ? (
                    <MessageCircleIcon
                      size={14}
                      aria-hidden
                      className="text-foreground-secondary shrink-0"
                    />
                  ) : (
                    <MicIcon
                      size={14}
                      aria-hidden
                      className="text-foreground-secondary shrink-0"
                    />
                  )}
                  <span className="text-foreground-secondary shrink-0 tabular-nums">
                    {formatTimeRange(b.startAt, b.endAt)}
                  </span>
                  <Button
                    variant="plain"
                    size="flexible"
                    type="button"
                    onClick={() => setSelectedBooking(b)}
                    className="inline-block min-w-0 flex-1 truncate rounded-none text-left font-medium hover:underline active:scale-100"
                  >
                    {b.showTitle ?? b.note ?? b.displayName}
                    {b.episodeNumber != null
                      ? ` · ${t('radioBookingCalendarBatch35.episode', { number: b.episodeNumber })}`
                      : ''}
                    {b.isMine
                      ? ` (${t('radioBookingCalendarBatch35.you')})`
                      : ''}
                  </Button>
                </li>
              ))}
            </ul>
          )}

          {!user ? (
            <p className="text-foreground-secondary text-sm">
              <Link
                to="/login"
                onClick={onClose}
                className="text-foreground underline-offset-2 hover:underline"
              >
                {t('bookingCalendar.signIn')}
              </Link>{' '}
              {t('radioBookingCalendarBatch35.toBookASlot')}
            </p>
          ) : isPastDay ? (
            <p className="text-foreground-secondary text-sm">
              {t('bookingCalendar.pickADayFromToday')}
            </p>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setBookingFormOpen(true)}
            >
              <CalendarPlusIcon size={15} aria-hidden className="mr-1.5" />
              {t('bookingCalendar.bookASlot')}
            </Button>
          )}

          {msg && (
            <p className="text-sm" role="status">
              {msg}
            </p>
          )}
        </div>

        <Dialog.Actions>
          <Dialog.Close>{t('bookingCalendar.close')}</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Root>

      <Dialog.Root
        isOpen={selectedBooking !== null}
        onClose={() => setSelectedBooking(null)}
        className="max-w-xl"
      >
        {selectedBooking ? (
          <>
            {selectedBooking.coverUrl ? (
              <div className="border-border bg-background-secondary relative -mx-6 -mt-6 mb-5 h-40 overflow-hidden border-b">
                <ImageReveal
                  src={selectedBooking.coverUrl}
                  alt=""
                  className="h-full w-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              </div>
            ) : null}
            <Dialog.Title>
              {selectedBooking.showTitle ??
                selectedBooking.note ??
                selectedBooking.displayName}
            </Dialog.Title>
            <Dialog.Description>
              {selectedBooking.displayName}
              {selectedBooking.episodeNumber != null
                ? ` · ${t('radioBookingCalendarBatch35.episode', { number: selectedBooking.episodeNumber })}`
                : ''}
            </Dialog.Description>
            <div className="mt-4 flex flex-col gap-3 text-sm">
              <div>
                <span className="text-foreground-secondary block text-xs uppercase">
                  {t('bookingCalendar.when')}
                </span>
                {new Date(selectedBooking.startAt).toLocaleDateString(
                  dateLocaleTag(),
                  {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  },
                )}{' '}
                {formatTimeRange(
                  selectedBooking.startAt,
                  selectedBooking.endAt,
                )}
              </div>
              {selectedBooking.showDescription ? (
                <p className="text-foreground-secondary leading-relaxed">
                  {selectedBooking.showDescription}
                </p>
              ) : null}
            </div>
            <Dialog.Actions>
              {selectedBooking.isMine && selectedBooking.showId ? (
                <EditIconLink
                  label={t('bookingCalendar.editShow')}
                  to="/studio/shows/$id"
                  params={{ id: selectedBooking.showId }}
                  onClick={() => {
                    setSelectedBooking(null);
                    onClose();
                  }}
                  search={{ edit: true }}
                />
              ) : (
                <ButtonLink
                  to="/radio/show/$channelSlug"
                  params={{ channelSlug: selectedBooking.channelSlug }}
                  onClick={() => {
                    setSelectedBooking(null);
                    onClose();
                  }}
                  variant="secondary"
                >
                  {t('bookingCalendar.openShow')}
                </ButtonLink>
              )}
              <Dialog.Close>{t('bookingCalendar.close')}</Dialog.Close>
            </Dialog.Actions>
          </>
        ) : null}
      </Dialog.Root>

      <Dialog.Root
        isOpen={bookingFormOpen}
        onClose={() => setBookingFormOpen(false)}
        className="max-w-3xl"
      >
        <Dialog.Title>{t('bookingCalendar.bookATahtiRadioSlot')}</Dialog.Title>
        <Dialog.Description>
          {t('radioBookingCalendarBatch35.addShowDetails', {
            date: selectedDate.toLocaleDateString(dateLocaleTag(), {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            }),
          })}
        </Dialog.Description>
        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void book();
          }}
        >
          <Input
            type="time"
            label={t('bookingCalendar.start')}
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
          />
          {showsError ? (
            <PageErrorBanner
              title={t('loadErrors.couldNotLoadYourShows')}
              description={showsError}
              onRetry={loadShows}
            />
          ) : null}
          <BroadcastDetailsFields
            values={
              {
                title: note,
                description: showDescription,
                coverUrl: showCoverUrl,
                mode: newShowMode,
                showType,
                durationHours,
              } satisfies BroadcastDetailsValues
            }
            shows={shows}
            selectedShowId={selectedShowId}
            episodeNumber={
              shows.find((show) => show.id === selectedShowId)
                ?.nextEpisodeNumber ?? 1
            }
            onShowChange={selectShow}
            onChange={(values) => {
              setNote(values.title);
              setShowDescription(values.description);
              setShowCoverUrl(values.coverUrl);
              setNewShowMode(values.mode);
              setShowType(values.showType);
              setDurationHours(values.durationHours);
            }}
          />
          {msg && (
            <p className="text-sm" role="status">
              {msg}
            </p>
          )}
          <Dialog.Actions>
            <Dialog.Close>{t('bookingCalendar.cancel')}</Dialog.Close>
            <Button size="sm" type="submit" disabled={busy}>
              {busy
                ? t('radioScheduleViewStates.booking')
                : t('radioBookingCalendarBatch35.bookSlot', {
                    hours: durationHours,
                  })}
            </Button>
          </Dialog.Actions>
        </form>
      </Dialog.Root>
    </>
  );
}
