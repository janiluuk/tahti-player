// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { DEFAULT_ENABLED_STATION_IDS } from '../content/radioStations';
import {
  LATEST_NEWS_BLOCK_ID,
  mergeBlockOrder,
  useListenerWidgetsStore,
  widgetBlockId,
} from './listenerWidgetsStore';

describe('listener widgets store', () => {
  beforeEach(() => {
    localStorage.clear();
    useListenerWidgetsStore.setState({
      installedTypeIds: [],
      instances: [],
      enabledStationIds: [],
      stationOverrides: {},
      savedBrowserStations: [],
      listenOrder: [],
      hiddenListenBlockIds: [],
    });
  });

  it('puts a newly added widget first on Listen', () => {
    const store = useListenerWidgetsStore.getState();
    useListenerWidgetsStore.setState({ listenOrder: ['radio', 'news'] });
    store.addInstance('youtube', 'https://youtu.be/x', 'Clip');
    const { instances, listenOrder } = useListenerWidgetsStore.getState();
    expect(listenOrder).toEqual([
      widgetBlockId(instances[0]!.id),
      'radio',
      'news',
    ]);
  });

  it('puts the merged Latest News block first when a feed is added', () => {
    const store = useListenerWidgetsStore.getState();
    useListenerWidgetsStore.setState({ listenOrder: ['radio'] });
    store.addInstance('news', 'https://example.com/feed.xml', 'News');
    expect(useListenerWidgetsStore.getState().listenOrder).toEqual([
      LATEST_NEWS_BLOCK_ID,
      'radio',
    ]);
  });

  it('keeps the Listen order and unhides the radio row when a station is saved', () => {
    useListenerWidgetsStore.setState({
      listenOrder: ['news', 'radio'],
      hiddenListenBlockIds: ['radio', 'trending'],
      savedBrowserStations: [
        { id: 'old', name: 'Old', streamUrl: 'https://old.example/s' },
      ],
    });
    useListenerWidgetsStore.getState().addSavedBrowserStation({
      id: 'new',
      name: 'New',
      streamUrl: 'https://new.example/s',
    });
    const next = useListenerWidgetsStore.getState();
    expect(next.listenOrder).toEqual(['news', 'radio']);
    expect(next.hiddenListenBlockIds).toEqual(['trending']);
    expect(next.savedBrowserStations.map((station) => station.id)).toEqual([
      'new',
      'old',
    ]);
  });

  it('drops the retired saved-stations block from a persisted layout', async () => {
    localStorage.setItem(
      'tahti-web-listener-widgets',
      JSON.stringify({
        version: 3,
        state: {
          listenOrder: [widgetBlockId('browser-stations'), 'radio'],
          hiddenListenBlockIds: [widgetBlockId('browser-stations')],
        },
      }),
    );
    await useListenerWidgetsStore.persist.rehydrate();
    const next = useListenerWidgetsStore.getState();
    expect(next.listenOrder).toEqual(['radio']);
    expect(next.hiddenListenBlockIds).toEqual([]);
  });

  it('keeps hidden blocks in place when the visible order is saved', () => {
    useListenerWidgetsStore.setState({
      listenOrder: ['radio', 'recent', 'news', 'trending'],
    });
    useListenerWidgetsStore
      .getState()
      .setListenOrder(['news', 'radio', 'trending']);
    expect(useListenerWidgetsStore.getState().listenOrder).toEqual([
      'news',
      'radio',
      'recent',
      'trending',
    ]);
  });

  it('merges unknown ids after their default neighbour', () => {
    expect(mergeBlockOrder(['c', 'a'], ['a', 'b', 'c', 'd'])).toEqual([
      'c',
      'd',
      'a',
      'b',
    ]);
    expect(mergeBlockOrder(['b'], ['a', 'b'])).toEqual(['a', 'b']);
  });

  it('uninstalling a type removes its embeds from Listen', () => {
    const store = useListenerWidgetsStore.getState();
    store.installType('youtube');
    store.addInstance(
      'youtube',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      'YouTube',
    );
    store.addInstance(
      'spotify',
      'https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6',
      'Spotify',
    );

    useListenerWidgetsStore.getState().uninstallType('youtube');

    const next = useListenerWidgetsStore.getState();
    expect(next.installedTypeIds).not.toContain('youtube');
    expect(next.instances.map((instance) => instance.typeId)).toEqual([
      'spotify',
    ]);
  });

  it('removing the last instance of a type also uninstalls it', () => {
    const store = useListenerWidgetsStore.getState();
    store.installType('spotify');
    store.addInstance(
      'spotify',
      'https://open.spotify.com/playlist/2esDahb3pYLC84NF3bWx98',
      'Spotify',
    );
    const id = useListenerWidgetsStore.getState().instances[0]!.id;

    useListenerWidgetsStore.getState().removeInstance(id);

    const next = useListenerWidgetsStore.getState();
    expect(next.instances).toHaveLength(0);
    expect(next.installedTypeIds).not.toContain('spotify');
  });

  it('removing one of several instances keeps the type installed', () => {
    const store = useListenerWidgetsStore.getState();
    store.installType('spotify');
    store.addInstance('spotify', 'https://open.spotify.com/playlist/aaa', 'A');
    store.addInstance('spotify', 'https://open.spotify.com/playlist/bbb', 'B');
    const firstId = useListenerWidgetsStore.getState().instances[0]!.id;

    useListenerWidgetsStore.getState().removeInstance(firstId);

    const next = useListenerWidgetsStore.getState();
    expect(next.instances).toHaveLength(1);
    expect(next.installedTypeIds).toContain('spotify');
  });

  it('favorites install and uninstall do not touch other embeds', () => {
    const store = useListenerWidgetsStore.getState();
    store.installType('favorites');
    store.installType('bandcamp');
    store.addInstance(
      'bandcamp',
      'https://bandcamp.com/EmbeddedPlayer/album=1234567890/size=large/',
      'Bandcamp',
    );

    useListenerWidgetsStore.getState().uninstallType('favorites');

    const next = useListenerWidgetsStore.getState();
    expect(next.installedTypeIds).toEqual(['bandcamp']);
    expect(next.instances).toHaveLength(1);
  });

  it('adds a station saved via URL with extended fields, without duplicating', () => {
    const store = useListenerWidgetsStore.getState();
    store.addSavedBrowserStation({
      id: 'https://stream.example.fi/radio.mp3',
      name: 'Example FM',
      streamUrl: 'https://stream.example.fi/radio.mp3',
      favicon: 'https://example.fi/favicon.ico',
      country: 'Finland',
      homepage: 'https://example.fi',
      countryCode: 'FI',
      description: 'A cozy Finnish station',
      programmingUrl: 'https://example.fi/schedule',
    });

    let stations = useListenerWidgetsStore.getState().savedBrowserStations;
    expect(stations).toHaveLength(1);
    expect(stations[0]).toMatchObject({
      id: 'https://stream.example.fi/radio.mp3',
      name: 'Example FM',
      homepage: 'https://example.fi',
      countryCode: 'FI',
      description: 'A cozy Finnish station',
      programmingUrl: 'https://example.fi/schedule',
    });

    useListenerWidgetsStore.getState().addSavedBrowserStation({
      id: 'https://stream.example.fi/radio.mp3',
      name: 'Example FM',
      streamUrl: 'https://stream.example.fi/radio.mp3',
      description: 'Updated description',
    });

    stations = useListenerWidgetsStore.getState().savedBrowserStations;
    expect(stations).toHaveLength(1);
    expect(stations[0]?.description).toBe('Updated description');
    expect(stations[0]?.homepage).toBe('https://example.fi');
  });

  it('adding a station saved by matching stream URL merges into the existing entry', () => {
    const store = useListenerWidgetsStore.getState();
    store.addSavedBrowserStation({
      id: 'station-uuid-1',
      name: 'Example FM',
      streamUrl: 'https://stream.example.fi/radio.mp3',
    });

    store.addSavedBrowserStation({
      id: 'https://stream.example.fi/radio.mp3',
      name: 'Example FM',
      streamUrl: 'https://stream.example.fi/radio.mp3',
      description: 'Added later',
    });

    const stations = useListenerWidgetsStore.getState().savedBrowserStations;
    expect(stations).toHaveLength(1);
    expect(stations[0]?.description).toBe('Added later');
  });

  it('stores a news feed with thumbnail and page surfaces', () => {
    const store = useListenerWidgetsStore.getState();
    store.installType('news');
    store.addInstance('news', 'https://example.com/rss.xml', 'Desk news', {
      thumbnailUrl: 'https://cdn.example/mark.png',
      surfaces: ['feed'],
    });

    const instance = useListenerWidgetsStore.getState().instances[0];
    expect(instance).toMatchObject({
      typeId: 'news',
      input: 'https://example.com/rss.xml',
      label: 'Desk news',
      thumbnailUrl: 'https://cdn.example/mark.png',
      surfaces: ['feed'],
    });
  });

  it('switches Christmas FM and Heart 80s on once for saved station lists', () => {
    const migrate = useListenerWidgetsStore.persist.getOptions().migrate;
    const upgraded = migrate?.(
      { enabledStationIds: ['ylex', 'heart-80s'] },
      6,
    ) as { enabledStationIds: string[] };
    expect(upgraded.enabledStationIds).toEqual([
      'ylex',
      'heart-80s',
      'christmas-fm',
    ]);
    const current = migrate?.({ enabledStationIds: ['ylex'] }, 7) as {
      enabledStationIds: string[];
    };
    expect(current.enabledStationIds).toEqual(['ylex']);
  });

  it('turns every default station on for new visitors', () => {
    expect(DEFAULT_ENABLED_STATION_IDS).toEqual(
      expect.arrayContaining(['christmas-fm', 'heart-80s', 'jouluradio']),
    );
  });

  it('drops the retired Coming up block from saved Listen orders', () => {
    const migrate = useListenerWidgetsStore.persist.getOptions().migrate;
    const upgraded = migrate?.(
      {
        enabledStationIds: ['x'],
        listenOrder: ['trending', 'coming-up', 'new-tracks'],
        hiddenListenBlockIds: ['coming-up', 'radio'],
      },
      4,
    ) as { listenOrder: string[]; hiddenListenBlockIds: string[] };
    expect(upgraded.listenOrder).toEqual(['trending', 'new-tracks']);
    expect(upgraded.hiddenListenBlockIds).toEqual(['radio']);
  });

  it('folds the retired Recently played block into Tahti Selects in saved layouts', () => {
    const migrate = useListenerWidgetsStore.persist.getOptions().migrate;
    const upgraded = migrate?.(
      {
        enabledStationIds: ['x'],
        listenOrder: ['radio', 'recently-played', 'trending', 'selects'],
        hiddenListenBlockIds: ['recently-played'],
      },
      5,
    ) as { listenOrder: string[]; hiddenListenBlockIds: string[] };
    expect(upgraded.listenOrder).toEqual(['radio', 'selects', 'trending']);
    expect(upgraded.hiddenListenBlockIds).toEqual(['selects']);
  });

  it('moves saved Discover news feeds to Feed when upgrading', () => {
    const migrate = useListenerWidgetsStore.persist.getOptions().migrate;
    const upgraded = migrate?.(
      {
        enabledStationIds: ['x'],
        instances: [
          {
            id: 'n1',
            typeId: 'news',
            input: 'https://example.com/rss.xml',
            label: 'Tahti News',
            addedAt: '2026-11-01T00:00:00.000Z',
            surfaces: ['listen', 'discover'],
          },
          {
            id: 'n2',
            typeId: 'news',
            input: 'https://example.com/b.xml',
            label: 'Other',
            addedAt: '2026-11-01T00:00:00.000Z',
          },
        ],
      },
      2,
    ) as { instances: Array<{ surfaces?: string[] }> };
    expect(upgraded.instances[0].surfaces).toEqual(['listen', 'feed']);
    expect(upgraded.instances[1].surfaces).toBeUndefined();
  });

  it('hides a Listen section without deleting the widget', () => {
    const store = useListenerWidgetsStore.getState();
    store.addInstance('youtube', 'https://youtu.be/x', 'Clip');
    const id = useListenerWidgetsStore.getState().instances[0]?.id;
    store.hideListenBlock(widgetBlockId(id!));
    expect(useListenerWidgetsStore.getState().instances).toHaveLength(1);
    store.resetListenLayout();
    expect(useListenerWidgetsStore.getState().hiddenListenBlockIds).toEqual([]);
    expect(useListenerWidgetsStore.getState().listenOrder).toEqual([]);
    expect(useListenerWidgetsStore.getState().instances).toHaveLength(1);
  });
});
