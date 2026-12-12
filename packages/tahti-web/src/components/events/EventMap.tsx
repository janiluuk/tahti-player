import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { XIcon } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import type { CalendarEvent } from '../../api/event-calendar';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import {
  groupEventsByPlace,
  type EventPlaceGroup,
} from '../../lib/eventPlaces';
import { EventBrowseRow } from './EventBrowseRow';
import { EventMapPreview } from './EventMapPreview';

/** Room for the events of a clicked spot beside the map. */
const SIDE_LIST_QUERY = '(min-width: 1280px)';
const FINLAND_BOUNDS: L.LatLngBoundsExpression = [
  [59.7, 19.5],
  [70.1, 31.6],
];

const PLACE_BUTTONS = 12;
const PREVIEW_CLOSE_MS = 250;

type Hovered = { key: string; x: number; y: number };

function markerRadius(count: number) {
  return Math.min(26, 9 + Math.sqrt(count) * 4);
}

/** Events on a street map, one pin per venue (or per town when only the
 * town is known) sized by its event count; picking a pin lists its events
 * under the map. The busiest places also get buttons. Tiles come from
 * OpenStreetMap, so the map only loads when this view is opened. */
export function EventMap<T extends CalendarEvent>({
  events,
  renderEvent,
}: {
  events: T[];
  renderEvent: (event: T) => ReactNode;
}) {
  const { t } = useTranslation(['web', 'discover']);
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const { groups, unplaced } = useMemo(
    () => groupEventsByPlace(events),
    [events],
  );
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [venuesOpen, setVenuesOpen] = useState(false);
  const [hovered, setHovered] = useState<Hovered | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keepPreview = useCallback(() => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }, []);
  const closePreviewSoon = useCallback(() => {
    keepPreview();
    closeTimer.current = setTimeout(() => setHovered(null), PREVIEW_CLOSE_MS);
  }, [keepPreview]);
  useEffect(() => keepPreview, [keepPreview]);
  const hoveredGroup = hovered
    ? (groups.find((group) => group.key === hovered.key) ?? null)
    : null;
  const selected =
    groups.find((group) => group.key === selectedKey) ?? groups[0] ?? null;
  const wide = useMediaQuery(SIDE_LIST_QUERY);
  const beside = wide && selectedKey !== null && selected !== null;
  useEffect(() => {
    map.current?.invalidateSize();
  }, [beside]);
  const buttons = useMemo(() => {
    const top = groups.slice(0, PLACE_BUTTONS);
    return selected && !top.includes(selected) ? [...top, selected] : top;
  }, [groups, selected]);

  useEffect(() => {
    if (!container.current) {
      return;
    }
    const created = L.map(container.current, {
      scrollWheelZoom: false,
      attributionControl: true,
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(created);
    created.fitBounds(FINLAND_BOUNDS);
    layer.current = L.layerGroup().addTo(created);
    map.current = created;
    return () => {
      created.remove();
      map.current = null;
      layer.current = null;
    };
  }, []);

  useEffect(() => {
    const target = layer.current;
    const current = map.current;
    if (!target || !current) {
      return;
    }
    target.clearLayers();
    for (const group of groups) {
      const marker = L.circleMarker(group.at, {
        radius: markerRadius(group.events.length),
        className:
          group.key === selected?.key
            ? 'tahti-event-map-pin tahti-event-map-pin-selected'
            : 'tahti-event-map-pin',
      })
        .on('mouseover', () => {
          keepPreview();
          const point = current.latLngToContainerPoint(group.at);
          setHovered({ key: group.key, x: point.x, y: point.y });
        })
        .on('mouseout', closePreviewSoon)
        .on('click', () => setSelectedKey(group.key));
      marker.addTo(target);
    }
    if (groups.length > 0 && !selectedKey) {
      const bounds = L.latLngBounds(groups.map((group) => group.at));
      current.fitBounds(bounds.pad(0.3), { maxZoom: 11, animate: false });
    }
  }, [groups, selected?.key, selectedKey, keepPreview, closePreviewSoon]);

  const list = selected ? (
    <EventBrowseRow events={selected.events}>
      <ul
        data-testid="event-map-list"
        className={
          beside
            ? 'flex flex-col gap-4'
            : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
        }
      >
        {(selected.events as T[]).map((event) => (
          <li key={event.id} className="min-w-0">
            {renderEvent(event)}
          </li>
        ))}
      </ul>
    </EventBrowseRow>
  ) : null;

  return (
    <section className="flex flex-col gap-4" data-testid="event-map">
      <div
        className={
          beside
            ? 'grid grid-cols-[minmax(0,1fr)_24rem] items-start gap-4'
            : undefined
        }
      >
        <div className="relative">
          <div
            ref={container}
            role="region"
            aria-label={t('discover:eventMap.label')}
            className="border-border z-0 h-[min(60vh,30rem)] w-full overflow-hidden rounded-xl border"
          />
          {hovered && hoveredGroup ? (
            <EventMapPreview
              group={hoveredGroup}
              x={hovered.x}
              y={hovered.y}
              onPointerEnter={keepPreview}
              onPointerLeave={closePreviewSoon}
              onShowAll={() => {
                setSelectedKey(hoveredGroup.key);
                setHovered(null);
              }}
            />
          ) : null}
        </div>
        {beside && selected ? (
          <aside
            data-testid="event-map-side"
            aria-label={t('discover:eventMap.sideList', {
              place: selected.name,
            })}
            className="flex h-[min(60vh,30rem)] min-w-0 flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="min-w-0 truncate text-sm font-semibold">
                {t('discover:eventMap.pin', {
                  place: selected.name,
                  count: selected.events.length,
                })}
              </h3>
              <Button
                size="icon-sm"
                variant="text"
                aria-label={t('discover:eventMap.closeSide')}
                data-testid="event-map-side-close"
                onClick={() => setSelectedKey(null)}
              >
                <XIcon size={16} aria-hidden />
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">{list}</div>
          </aside>
        ) : null}
      </div>
      {groups.length > 0 ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="self-start"
          aria-expanded={venuesOpen}
          aria-controls="event-map-venues"
          data-testid="event-map-show-venues"
          onClick={() => setVenuesOpen((open) => !open)}
        >
          {venuesOpen
            ? t('discover:eventMap.hideVenues')
            : t('discover:eventMap.showVenues')}
        </Button>
      ) : null}
      {groups.length > 0 && venuesOpen ? (
        <div
          id="event-map-venues"
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={t('discover:eventMap.places')}
        >
          {buttons.map((group: EventPlaceGroup) => (
            <Button
              key={group.key}
              size="sm"
              variant={group.key === selected?.key ? 'default' : 'secondary'}
              aria-pressed={group.key === selected?.key}
              data-testid="event-map-place"
              onClick={() => {
                setSelectedKey(group.key);
                map.current?.flyTo(group.at, group.exact ? 15 : 12, {
                  duration: 0.6,
                });
              }}
            >
              {t('discover:eventMap.pin', {
                place: group.name,
                count: group.events.length,
              })}
            </Button>
          ))}
        </div>
      ) : null}
      {unplaced > 0 ? (
        <p
          className="text-foreground-secondary text-xs"
          data-testid="event-map-unplaced"
        >
          {t('discover:eventMap.unplaced', { count: unplaced })}
        </p>
      ) : null}
      {beside ? null : list}
    </section>
  );
}

export default EventMap;
