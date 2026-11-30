import {
  videoEffectFromJson,
  videoEffectFromMap,
  withVideoEffect,
} from './videoEffects';

describe('video effect settings', () => {
  it('reads the effect and its tuning from the visual settings map', () => {
    expect(
      videoEffectFromJson(
        JSON.stringify({
          AURORA: { speed: 0.5 },
          'videofx:KALEIDOSCOPE': { intensity: 1.5, audioReactive: false },
        }),
      ),
    ).toEqual({
      id: 'KALEIDOSCOPE',
      intensity: 1.5,
      speed: 1,
      audioReactive: false,
    });
  });

  it('ignores unknown effects and broken JSON', () => {
    expect(videoEffectFromMap({ 'videofx:NOPE': {} })).toBeNull();
    expect(videoEffectFromJson('{not json')).toBeNull();
    expect(videoEffectFromJson(null)).toBeNull();
  });

  it('replaces the previous effect and keeps other settings', () => {
    const map = withVideoEffect(
      { AURORA: { speed: 0.5 }, 'videofx:MOSAIC': {}, 'pack:calm': {} },
      { id: 'LIQUID', intensity: 0.8, speed: 1.2, audioReactive: true },
    );
    expect(map).toEqual({
      AURORA: { speed: 0.5 },
      'pack:calm': {},
      'videofx:LIQUID': { intensity: 0.8, speed: 1.2, audioReactive: true },
    });
    expect(withVideoEffect(map, null)).toEqual({
      AURORA: { speed: 0.5 },
      'pack:calm': {},
    });
  });
});
