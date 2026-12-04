import { afterEach, describe, expect, it } from 'vitest';

import { prefersLightNetwork } from './networkHints';

function setConnection(value: unknown) {
  Object.defineProperty(navigator, 'connection', {
    configurable: true,
    value,
  });
}

afterEach(() => {
  setConnection(undefined);
});

describe('prefersLightNetwork', () => {
  it('is false without the Network Information API', () => {
    setConnection(undefined);
    expect(prefersLightNetwork()).toBe(false);
  });

  it('is true when the visitor saves data', () => {
    setConnection({ saveData: true, effectiveType: '4g' });
    expect(prefersLightNetwork()).toBe(true);
  });

  it('is true on 2G and 3G, false on 4G', () => {
    for (const effectiveType of ['slow-2g', '2g', '3g']) {
      setConnection({ effectiveType });
      expect(prefersLightNetwork()).toBe(true);
    }
    setConnection({ effectiveType: '4g' });
    expect(prefersLightNetwork()).toBe(false);
  });
});
