import { MapPinIcon } from 'lucide-react';
import { useMemo, type FC } from 'react';

import { useTranslation } from '@tahti-player/i18n';

import { dateLocaleTag } from '../lib/locale';
import { PageEmpty } from './PageStates';
import worldCountryPaths from './worldCountryPaths.json';

export type ListenerGeoPoint = {
  countryCode: string;
  displayName: string;
  count: number;
};

type WorldCountry = {
  code: string;
  d: string;
  cx: number;
  cy: number;
};

const MAP_WIDTH = worldCountryPaths.width;
const VIEW_Y = 12;
const VIEW_HEIGHT = 388;
const COUNTRIES = (worldCountryPaths.countries as WorldCountry[]).filter(
  (country) => country.code !== 'AQ',
);
const COUNTRY_BY_CODE = new Map(
  COUNTRIES.map((country) => [country.code, country]),
);
const MAX_COUNTRIES = 10;

const HEAT_TIERS = [
  {
    min: 0.75,
    path: 'fill-accent-orange stroke-accent-orange/65',
    swatch: 'bg-accent-orange',
    fill: 'fill-accent-orange',
    pin: 'text-accent-orange',
  },
  {
    min: 0.45,
    path: 'fill-accent-yellow stroke-accent-yellow/55',
    swatch: 'bg-accent-yellow',
    fill: 'fill-accent-yellow',
    pin: 'text-accent-yellow',
  },
  {
    min: 0.2,
    path: 'fill-accent-green stroke-accent-green/50',
    swatch: 'bg-accent-green',
    fill: 'fill-accent-green',
    pin: 'text-accent-green',
  },
  {
    min: 0,
    path: 'fill-accent-cyan stroke-accent-cyan/45',
    swatch: 'bg-accent-cyan',
    fill: 'fill-accent-cyan',
    pin: 'text-accent-cyan',
  },
] as const;

function heatTier(ratio: number) {
  return HEAT_TIERS.find((tier) => ratio >= tier.min) ?? HEAT_TIERS[3];
}

export type ListenerWorldMapProps = {
  data: ListenerGeoPoint[];
  loading?: boolean;
  countLabel?: string;
  compact?: boolean;
};

export const ListenerWorldMap: FC<ListenerWorldMapProps> = ({
  data,
  loading = false,
  countLabel = 'listeners',
  compact = false,
}) => {
  const { t } = useTranslation(['web', 'listen']);
  const maxCount = Math.max(1, ...data.map((point) => point.count));
  const countsByCode = useMemo(() => {
    const map = new Map<string, ListenerGeoPoint>();
    for (const point of data) {
      map.set(point.countryCode, point);
    }
    return map;
  }, [data]);
  const topCountries = useMemo(
    () => [...data].sort((first, second) => second.count - first.count),
    [data],
  );
  const rankedLimit = compact ? 5 : MAX_COUNTRIES;

  return (
    <div
      className={
        compact
          ? 'grid gap-3 sm:grid-cols-[minmax(0,1fr)_10.5rem] sm:items-start'
          : 'grid gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(13rem,0.85fr)] lg:items-start'
      }
      aria-busy={loading}
    >
      <div className="flex flex-col gap-2">
        <div
          className="border-border bg-background relative overflow-hidden rounded-xl border"
          role="img"
          aria-label={t('listen:listenerWorldMap.listenerWorldMap')}
        >
          <svg
            viewBox={`0 ${VIEW_Y} ${MAP_WIDTH} ${VIEW_HEIGHT}`}
            className={
              compact
                ? 'aspect-[1000/388] max-h-48 w-full'
                : 'aspect-[1000/388] w-full'
            }
            preserveAspectRatio="xMidYMid meet"
          >
            <rect
              x={0}
              y={VIEW_Y}
              width={MAP_WIDTH}
              height={VIEW_HEIGHT}
              className="fill-background-secondary/55"
            />
            <g
              strokeWidth={0.55}
              strokeLinejoin="round"
              className="stroke-border/80"
            >
              {COUNTRIES.map((country) => {
                const point = countsByCode.get(country.code);
                if (!point) {
                  return (
                    <path
                      key={country.code}
                      d={country.d}
                      className="fill-background stroke-border/70"
                    />
                  );
                }
                const tier = heatTier(point.count / maxCount);
                return (
                  <path key={country.code} d={country.d} className={tier.path}>
                    <title>
                      {point.displayName}:{' '}
                      {point.count.toLocaleString(dateLocaleTag())} {countLabel}
                    </title>
                  </path>
                );
              })}
            </g>
            {topCountries.slice(0, rankedLimit).map((point) => {
              const country = COUNTRY_BY_CODE.get(point.countryCode);
              if (!country) {
                return null;
              }
              if (country.cy < VIEW_Y || country.cy > VIEW_Y + VIEW_HEIGHT) {
                return null;
              }
              const tier = heatTier(point.count / maxCount);
              return (
                <circle
                  key={`dot-${point.countryCode}`}
                  cx={country.cx}
                  cy={country.cy}
                  r={compact ? 2.4 : 3}
                  className={`${tier.fill} stroke-background`}
                  strokeWidth={1.2}
                >
                  <title>
                    {point.displayName}:{' '}
                    {point.count.toLocaleString(dateLocaleTag())} {countLabel}
                  </title>
                </circle>
              );
            })}
          </svg>
          {loading ? (
            <div className="bg-background/70 absolute inset-0 flex items-center justify-center text-sm font-medium">
              {t('listen:listenerWorldMap.updatingMap')}
            </div>
          ) : null}
        </div>
        <div
          className="text-foreground-secondary flex items-center gap-2 text-xs"
          aria-hidden={topCountries.length === 0}
        >
          <span>{t('listen:listenerWorldMap.fewer')}</span>
          <div className="flex items-center gap-1">
            {[...HEAT_TIERS].reverse().map((tier) => (
              <span
                key={tier.min}
                className={`border-border size-2.5 rounded-sm border ${tier.swatch}`}
              />
            ))}
          </div>
          <span>{t('listen:listenerWorldMap.more')}</span>
        </div>
      </div>

      {topCountries.length === 0 ? (
        <PageEmpty title={t('empties.noListenerLocations')} />
      ) : (
        <ol className="flex flex-col gap-1">
          {topCountries.slice(0, rankedLimit).map((point, index) => {
            const tier = heatTier(point.count / maxCount);
            return (
              <li
                key={point.countryCode}
                className={`border-border flex items-center gap-2 rounded-lg border text-sm ${compact ? 'px-2 py-1' : 'px-3 py-2'}`}
              >
                <span className="text-foreground-secondary w-5 shrink-0 text-xs tabular-nums">
                  {index + 1}
                </span>
                <span
                  className={`size-2.5 shrink-0 rounded-sm ${tier.swatch}`}
                  aria-hidden
                />
                <MapPinIcon size={14} aria-hidden className={tier.pin} />
                <span className="min-w-0 flex-1 truncate">
                  {point.displayName}
                </span>
                <strong className="tabular-nums">
                  {point.count.toLocaleString(dateLocaleTag())}
                </strong>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
};
