import { describe, expect, it } from 'vitest';

import { describeDevice } from './deviceLabel';

describe('describeDevice', () => {
  it('names the browser and system of a user agent', () => {
    expect(
      describeDevice(
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/153.0.8010.12 Safari/537.36',
      ),
    ).toEqual({ kind: 'browser', browser: 'Chrome', os: 'Linux' });
    expect(
      describeDevice(
        'Mozilla/5.0 (X11; Linux x86_64; rv:162.0) Gecko/20100101 Firefox/162.0',
      ),
    ).toEqual({ kind: 'browser', browser: 'Firefox', os: 'Linux' });
    expect(
      describeDevice(
        'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36',
      ),
    ).toEqual({ kind: 'browser', browser: 'Chrome', os: 'Android' });
    expect(
      describeDevice(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      ),
    ).toEqual({ kind: 'browser', browser: 'Safari', os: 'iOS' });
    expect(
      describeDevice(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0',
      ),
    ).toEqual({ kind: 'browser', browser: 'Edge', os: 'Windows' });
  });

  it('recognises scripts and keeps names people gave', () => {
    expect(describeDevice('node')).toEqual({ kind: 'commandLine' });
    expect(describeDevice('iPhone')).toEqual({
      kind: 'label',
      label: 'iPhone',
    });
  });
});
