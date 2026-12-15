import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import {
  DEFAULT_ENABLED_STATION_IDS,
  STATIONS_ADDED_IN_V7,
  type RadioStation,
} from '../content/radioStations';
import { webT } from '../lib/webT';

export const NEWS_WIDGET_TYPE_ID = 'news';

export type ListenerWidgetSurface = 'listen' | 'feed';

/** Listen page block ids for user-added widgets; built-in sections use
 * their own ids (see ListenView). */
export const widgetBlockId = (id: string) => `widget:${id}`;
export const isWidgetBlockId = (id: string) => id.startsWith('widget:');
/** ListenView's built-in radio stations row, which also lists the Radio
 * Browser stations the listener saved. */
export const RADIO_BLOCK_ID = 'radio';
/** Retired block id that persisted orders and hidden lists may still name;
 * the v4 migration strips it. */
const RETIRED_BROWSER_STATIONS_BLOCK_ID = widgetBlockId('browser-stations');
/** Upcoming events moved from Listen to Discover; the v5 migration strips
 * the old Listen block id. */
const RETIRED_COMING_UP_BLOCK_ID = 'coming-up';
const SELECTS_BLOCK_ID = 'selects';
const RETIRED_RECENTLY_PLAYED_BLOCK_ID = 'recently-played';
export const FAVORITES_BLOCK_ID = widgetBlockId('favorites');
export const LATEST_NEWS_BLOCK_ID = widgetBlockId('latest-news');

const LISTEN_BLOCK_LABEL_KEYS: Record<string, string> = {
  selects: 'listen.tahtiSelects',
  'new-releases': 'listen.newReleases',
  'on-air': 'listen.liveAndReplays',
  trending: 'listen.trending',
  'new-tracks': 'listen.newTracks',
  'new-dj-sets': 'listen.newDjSets',
  [RADIO_BLOCK_ID]: 'nav.radio',
  'disco-widgets': 'listen.communityWidgets',
  [FAVORITES_BLOCK_ID]: 'listenerWidgetsSectionMore.favorites',
  [LATEST_NEWS_BLOCK_ID]: 'listenerWidgetsSectionMore.latestNews',
};

export function listenBlockLabel(
  id: string,
  instances: ListenerWidgetInstance[] = [],
): string {
  const translate = webT();
  const key = LISTEN_BLOCK_LABEL_KEYS[id];
  if (key) {
    return translate(key as 'nav.radio');
  }
  if (isWidgetBlockId(id)) {
    const instanceId = id.slice('widget:'.length);
    return (
      instances.find((instance) => instance.id === instanceId)?.label ?? id
    );
  }
  return id;
}

const toFront = (order: string[], id: string) => [
  id,
  ...order.filter((item) => item !== id),
];

/** A newly saved station shows up in the radio row, so that row comes back
 * if it was taken off Listen. */
const showRadioRow = (s: { hiddenListenBlockIds: string[] }) => ({
  hiddenListenBlockIds: s.hiddenListenBlockIds.filter(
    (id) => id !== RADIO_BLOCK_ID,
  ),
});

/** `order` first, then every id it lacks from `fallback`, each placed right
 * after the nearest id before it in `fallback` (or first when none is). */
export function mergeBlockOrder(order: string[], fallback: string[]): string[] {
  const result = [...order];
  fallback.forEach((id, index) => {
    if (result.includes(id)) {
      return;
    }
    const before = fallback
      .slice(0, index)
      .reverse()
      .find((item) => result.includes(item));
    result.splice(before === undefined ? 0 : result.indexOf(before) + 1, 0, id);
  });
  return result;
}

/** Radio Browser stations saved onto Listen tiles (not the curated catalog). */
export type SavedBrowserStation = {
  id: string;
  name: string;
  streamUrl: string;
  favicon?: string;
  country?: string;
  homepage?: string;
  countryCode?: string;
  description?: string;
  programmingUrl?: string;
};

/** One user-added external embed — see src/content/listenerWidgets.ts.
 * `news` instances store an RSS URL in `input` plus optional thumbnail
 * and which pages they appear on. */
export type ListenerWidgetInstance = {
  id: string;
  typeId: string;
  input: string;
  label: string;
  addedAt: string;
  thumbnailUrl?: string;
  surfaces?: ListenerWidgetSurface[];
};

export function widgetSurfaces(
  instance: ListenerWidgetInstance,
): ListenerWidgetSurface[] {
  return instance.surfaces ?? ['listen', 'feed'];
}

export function newsWidgetsOn(
  instances: ListenerWidgetInstance[],
  surface: ListenerWidgetSurface,
): ListenerWidgetInstance[] {
  return instances.filter(
    (instance) =>
      instance.typeId === NEWS_WIDGET_TYPE_ID &&
      widgetSurfaces(instance).includes(surface),
  );
}

type ListenerWidgetsState = {
  /** Widget types (SoundCloud, Spotify, YouTube) the user has "installed" from the
   * store — gates whether the add-instance form is shown. */
  installedTypeIds: string[];
  instances: ListenerWidgetInstance[];
  /** RADIO_STATIONS ids the user has enabled from the store. */
  enabledStationIds: string[];
  stationOverrides: Record<string, Partial<RadioStation>>;
  /** Radio Browser directory stations, listed in the radio stations row. */
  savedBrowserStations: SavedBrowserStation[];
  /** Listen page block order set from the Order toggle; new widgets go first. */
  listenOrder: string[];
  /** Sections taken off Listen. Settings (embeds, stations) stay. */
  hiddenListenBlockIds: string[];
  setListenOrder: (ids: string[]) => void;
  hideListenBlock: (id: string) => void;
  showListenBlock: (id: string) => void;
  resetListenLayout: () => void;
  installType: (typeId: string) => void;
  uninstallType: (typeId: string) => void;
  addInstance: (
    typeId: string,
    input: string,
    label: string,
    extras?: Pick<ListenerWidgetInstance, 'thumbnailUrl' | 'surfaces'>,
  ) => void;
  removeInstance: (id: string) => void;
  toggleStation: (stationId: string) => void;
  updateStation: (stationId: string, patch: Partial<RadioStation>) => void;
  toggleSavedBrowserStation: (station: SavedBrowserStation) => void;
  addSavedBrowserStation: (station: SavedBrowserStation) => void;
  removeSavedBrowserStation: (id: string) => void;
};

export const useListenerWidgetsStore = create<ListenerWidgetsState>()(
  persist(
    (set) => ({
      installedTypeIds: [],
      instances: [],
      enabledStationIds: [...DEFAULT_ENABLED_STATION_IDS],
      stationOverrides: {},
      savedBrowserStations: [],
      listenOrder: [],
      hiddenListenBlockIds: [],
      setListenOrder: (ids) =>
        set((s) => ({ listenOrder: mergeBlockOrder(ids, s.listenOrder) })),
      hideListenBlock: (id) =>
        set((s) =>
          s.hiddenListenBlockIds.includes(id)
            ? s
            : { hiddenListenBlockIds: [...s.hiddenListenBlockIds, id] },
        ),
      showListenBlock: (id) =>
        set((s) => ({
          hiddenListenBlockIds: s.hiddenListenBlockIds.filter(
            (item) => item !== id,
          ),
        })),
      resetListenLayout: () =>
        set({ listenOrder: [], hiddenListenBlockIds: [] }),
      installType: (typeId) =>
        set((s) =>
          s.installedTypeIds.includes(typeId)
            ? s
            : {
                installedTypeIds: [...s.installedTypeIds, typeId],
                listenOrder:
                  typeId === 'favorites'
                    ? toFront(s.listenOrder, FAVORITES_BLOCK_ID)
                    : s.listenOrder,
              },
        ),
      uninstallType: (typeId) =>
        set((s) => ({
          installedTypeIds: s.installedTypeIds.filter((id) => id !== typeId),
          instances: s.instances.filter((i) => i.typeId !== typeId),
        })),
      addInstance: (typeId, input, label, extras) =>
        set((s) => {
          const id = crypto.randomUUID();
          return {
            instances: [
              {
                id,
                typeId,
                input,
                label,
                addedAt: new Date().toISOString(),
                thumbnailUrl: extras?.thumbnailUrl,
                surfaces: extras?.surfaces,
              },
              ...s.instances,
            ],
            listenOrder: toFront(
              s.listenOrder,
              typeId === NEWS_WIDGET_TYPE_ID
                ? LATEST_NEWS_BLOCK_ID
                : widgetBlockId(id),
            ),
          };
        }),
      removeInstance: (id) =>
        set((s) => {
          const removed = s.instances.find((i) => i.id === id);
          const instances = s.instances.filter((i) => i.id !== id);
          if (!removed) {
            return { instances };
          }
          // Favorites has no instances — only Uninstall clears it. For
          // embed/news types, removing the last instance from Listen also
          // uninstalls so the store does not show a dead "Installed" row.
          if (removed.typeId === 'favorites') {
            return { instances };
          }
          const stillHasType = instances.some(
            (i) => i.typeId === removed.typeId,
          );
          if (stillHasType) {
            return { instances };
          }
          return {
            instances,
            installedTypeIds: s.installedTypeIds.filter(
              (typeId) => typeId !== removed.typeId,
            ),
          };
        }),
      toggleStation: (stationId) =>
        set((s) => ({
          enabledStationIds: s.enabledStationIds.includes(stationId)
            ? s.enabledStationIds.filter((id) => id !== stationId)
            : [stationId, ...s.enabledStationIds],
        })),
      updateStation: (stationId, patch) =>
        set((s) => ({
          stationOverrides: {
            ...s.stationOverrides,
            [stationId]: { ...s.stationOverrides[stationId], ...patch },
          },
        })),
      toggleSavedBrowserStation: (station) =>
        set((s) => {
          const exists = s.savedBrowserStations.some(
            (item) => item.id === station.id,
          );
          if (exists) {
            return {
              savedBrowserStations: s.savedBrowserStations.filter(
                (item) => item.id !== station.id,
              ),
            };
          }
          return {
            savedBrowserStations: [station, ...s.savedBrowserStations],
            ...showRadioRow(s),
          };
        }),
      addSavedBrowserStation: (station) =>
        set((s) => {
          const existingIndex = s.savedBrowserStations.findIndex(
            (item) =>
              item.id === station.id || item.streamUrl === station.streamUrl,
          );
          if (existingIndex === -1) {
            return {
              savedBrowserStations: [station, ...s.savedBrowserStations],
              ...showRadioRow(s),
            };
          }
          const next = [...s.savedBrowserStations];
          next[existingIndex] = { ...next[existingIndex], ...station };
          return { savedBrowserStations: next };
        }),
      removeSavedBrowserStation: (id) =>
        set((s) => ({
          savedBrowserStations: s.savedBrowserStations.filter(
            (item) => item.id !== id,
          ),
        })),
    }),
    {
      name: 'tahti-web-listener-widgets',
      version: 7,
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<ListenerWidgetsState>;
        if (
          version < 7 &&
          version >= 2 &&
          Array.isArray(state.enabledStationIds)
        ) {
          state.enabledStationIds = [
            ...new Set([...state.enabledStationIds, ...STATIONS_ADDED_IN_V7]),
          ];
        }
        if (version < 6) {
          const swap = (ids: string[]) => [
            ...new Set(
              ids.map((id) =>
                id === RETIRED_RECENTLY_PLAYED_BLOCK_ID ? SELECTS_BLOCK_ID : id,
              ),
            ),
          ];
          if (Array.isArray(state.listenOrder)) {
            state.listenOrder = swap(state.listenOrder);
          }
          if (Array.isArray(state.hiddenListenBlockIds)) {
            state.hiddenListenBlockIds = swap(state.hiddenListenBlockIds);
          }
        }
        if (version < 5) {
          const live = (id: string) => id !== RETIRED_COMING_UP_BLOCK_ID;
          if (Array.isArray(state.listenOrder)) {
            state.listenOrder = state.listenOrder.filter(live);
          }
          if (Array.isArray(state.hiddenListenBlockIds)) {
            state.hiddenListenBlockIds =
              state.hiddenListenBlockIds.filter(live);
          }
        }
        if (version < 4) {
          const live = (id: string) => id !== RETIRED_BROWSER_STATIONS_BLOCK_ID;
          if (Array.isArray(state.listenOrder)) {
            state.listenOrder = state.listenOrder.filter(live);
          }
          if (Array.isArray(state.hiddenListenBlockIds)) {
            state.hiddenListenBlockIds =
              state.hiddenListenBlockIds.filter(live);
          }
        }
        if (version < 3 && Array.isArray(state.instances)) {
          state.instances = state.instances.map((instance) =>
            instance.surfaces
              ? {
                  ...instance,
                  surfaces: [
                    ...new Set(
                      (instance.surfaces as string[]).map((surface) =>
                        surface === 'discover' ? 'feed' : surface,
                      ),
                    ),
                  ] as ListenerWidgetSurface[],
                }
              : instance,
          );
        }
        if (
          version < 2 &&
          (!Array.isArray(state.enabledStationIds) ||
            state.enabledStationIds.length === 0)
        ) {
          state.enabledStationIds = [...DEFAULT_ENABLED_STATION_IDS];
        }
        return state as ListenerWidgetsState;
      },
    },
  ),
);
