import { beforeEach, describe, expect, it, vi } from 'vitest';

import { findStationArtwork } from './useSavedStationArtwork';

const radio = vi.hoisted(() => ({
  lookupStationByUrl: vi.fn(),
  searchStations: vi.fn(),
}));
vi.mock('../api/radio-sources', () => radio);

const station = { name: 'Heart 80s', streamUrl: 'https://example.com/heart' };

describe('findStationArtwork', () => {
  beforeEach(() => {
    radio.lookupStationByUrl.mockReset();
    radio.searchStations.mockReset();
  });

  it('uses the Radio Browser entry for the stream first', async () => {
    radio.lookupStationByUrl.mockResolvedValue({
      favicon: 'https://a/logo.png',
    });
    await expect(findStationArtwork(station)).resolves.toBe(
      'https://a/logo.png',
    );
    expect(radio.searchStations).not.toHaveBeenCalled();
  });

  it('falls back to a station with the same name', async () => {
    radio.lookupStationByUrl.mockResolvedValue(null);
    radio.searchStations.mockResolvedValue([
      { name: 'Radio Heart 80s', favicon: 'https://b/other.png' },
      { name: 'heart 80s ', favicon: 'https://c/heart.png' },
    ]);
    await expect(findStationArtwork(station)).resolves.toBe(
      'https://c/heart.png',
    );
  });

  it('gives up when nothing matches', async () => {
    radio.lookupStationByUrl.mockResolvedValue({ favicon: undefined });
    radio.searchStations.mockResolvedValue([
      { name: 'Other', favicon: 'https://x' },
    ]);
    await expect(findStationArtwork(station)).resolves.toBeNull();
  });
});
