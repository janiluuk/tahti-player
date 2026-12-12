import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as http from './http';
import {
  clearStationProgrammeCache,
  fetchStationNowPlaying,
  fetchStationProgramme,
  formatStationProgramme,
} from './radio-now-playing';
import * as sources from './radio-sources';

describe('station now playing', () => {
  beforeEach(() => {
    clearStationProgrammeCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('joins the programme and the track', () => {
    expect(
      formatStationProgramme({
        title: 'CADIA',
        artist: 'Bloc Party — Positive Tension',
      }),
    ).toBe('CADIA · Bloc Party — Positive Tension');
    expect(formatStationProgramme({ title: null, artist: 'Viivi' })).toBe(
      'Viivi',
    );
    expect(formatStationProgramme({ title: ' ', artist: null })).toBeNull();
    expect(formatStationProgramme(null)).toBeNull();
  });

  it('asks the API once per page within 20 seconds', async () => {
    const get = vi
      .spyOn(http, 'getJson')
      .mockResolvedValue({ title: 'Usa', artist: 'Viivi' });
    const url = 'https://www.radioplay.fi/nrj';
    expect(await fetchStationProgramme(url)).toBe('Usa · Viivi');
    expect(await fetchStationProgramme(url)).toBe('Usa · Viivi');
    expect(get).toHaveBeenCalledTimes(1);
    expect(get.mock.calls[0]?.[0]).toBe(
      `/api/v1/internet-radio/now-playing?url=${encodeURIComponent(url)}`,
    );
  });

  it('stops asking about a page the API has no parser for', async () => {
    vi.useFakeTimers();
    try {
      const url = 'https://www.supla.fi/suomipop';
      const get = vi
        .spyOn(http, 'getJson')
        .mockRejectedValue(
          new Error(
            `/api/v1/internet-radio/now-playing?url=${encodeURIComponent(url)} → 404`,
          ),
        );
      expect(await fetchStationProgramme(url)).toBeNull();
      vi.advanceTimersByTime(60_000);
      expect(await fetchStationProgramme(url)).toBeNull();
      expect(get).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('asks again after a server error', async () => {
    vi.useFakeTimers();
    try {
      const get = vi
        .spyOn(http, 'getJson')
        .mockRejectedValueOnce(new Error('/api/v1/x → 502'))
        .mockResolvedValueOnce({ title: 'Show', artist: null });
      const url = 'https://www.radioplay.fi/nova';
      expect(await fetchStationProgramme(url)).toBeNull();
      vi.advanceTimersByTime(21_000);
      expect(await fetchStationProgramme(url)).toBe('Show');
      expect(get).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('asks the API again once 20 seconds have passed', async () => {
    vi.useFakeTimers();
    try {
      const get = vi
        .spyOn(http, 'getJson')
        .mockResolvedValueOnce({ title: 'Show', artist: 'Wilco — Poor Places' })
        .mockResolvedValueOnce({ title: 'Show', artist: 'Porches — Wobble' });
      const url = 'https://www.radiohelsinki.fi/ohjelmakartta/';
      expect(await fetchStationProgramme(url)).toBe(
        'Show · Wilco — Poor Places',
      );
      vi.advanceTimersByTime(19_000);
      expect(await fetchStationProgramme(url)).toBe(
        'Show · Wilco — Poor Places',
      );
      vi.advanceTimersByTime(2_000);
      expect(await fetchStationProgramme(url)).toBe('Show · Porches — Wobble');
      expect(get).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('falls back to the title the stream announces', async () => {
    vi.spyOn(http, 'getJson').mockRejectedValue(new Error('404'));
    const icy = vi
      .spyOn(sources, 'readIcyStreamTitle')
      .mockResolvedValue('Stream Title');
    expect(
      await fetchStationNowPlaying({
        programmingUrl: 'https://www.radiorock.fi/',
        streamUrl: 'https://example.test/stream',
      }),
    ).toBe('Stream Title');
    expect(icy).toHaveBeenCalledWith('https://example.test/stream');
  });

  it('shares one stream read per station within 25 seconds', async () => {
    vi.useFakeTimers();
    try {
      const icy = vi
        .spyOn(sources, 'readIcyStreamTitle')
        .mockResolvedValue('Stream Title');
      const station = { streamUrl: 'https://example.test/rock' };
      await Promise.all([
        fetchStationNowPlaying(station),
        fetchStationNowPlaying(station),
      ]);
      expect(icy).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(24_000);
      await fetchStationNowPlaying(station);
      expect(icy).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(2_000);
      await fetchStationNowPlaying(station);
      expect(icy).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('prefers the programme page over the stream title', async () => {
    vi.spyOn(http, 'getJson').mockResolvedValue({
      title: 'CADIA',
      artist: null,
    });
    const icy = vi.spyOn(sources, 'readIcyStreamTitle');
    expect(
      await fetchStationNowPlaying({
        programmingUrl: 'https://www.radiohelsinki.fi/ohjelmakartta/',
        streamUrl: 'https://example.test/stream',
      }),
    ).toBe('CADIA');
    expect(icy).not.toHaveBeenCalled();
  });
});

describe('formatStationProgramme entities', () => {
  it('shows apostrophes instead of HTML codes', () => {
    expect(
      formatStationProgramme({
        title: 'Mit\u00e4 t\u00e4\u00e4ll\u00e4 tapahtuu',
        artist: 'Star&#039;s Revenge \u2014 Don&rsquo;t Worry',
      }),
    ).toBe(
      "Mit\u00e4 t\u00e4\u00e4ll\u00e4 tapahtuu \u00b7 Star's Revenge \u2014 Don\u2019t Worry",
    );
  });
});
