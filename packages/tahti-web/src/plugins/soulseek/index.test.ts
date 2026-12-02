import { describe, expect, it } from 'vitest';

import {
  parseSoulseekListenPort,
  SOULSEEK_ADDON_ID,
  soulseekTestError,
  validateSoulseekUsername,
} from './index';

describe('soulseek add-on settings', () => {
  it('has a stable add-on id', () => {
    expect(SOULSEEK_ADDON_ID).toBe('soulseek');
  });

  it('requires a username of at most 30 characters', () => {
    expect(validateSoulseekUsername('  ')).toBe('usernameRequired');
    expect(validateSoulseekUsername('x'.repeat(31))).toBe('usernameTooLong');
    expect(validateSoulseekUsername(' listener ')).toBeNull();
  });

  it('accepts listen ports from 1024 to 65535 only', () => {
    expect(parseSoulseekListenPort('2234')).toBe(2234);
    expect(parseSoulseekListenPort('80')).toBeNull();
    expect(parseSoulseekListenPort('70000')).toBeNull();
    expect(parseSoulseekListenPort('22a')).toBeNull();
    expect(parseSoulseekListenPort('')).toBeNull();
  });

  it('maps native test error codes to copy keys', () => {
    expect(soulseekTestError('invalid-password')).toEqual({
      key: 'invalidPassword',
    });
    expect(soulseekTestError('rejected:INVALIDVERSION')).toEqual({
      key: 'rejected',
      detail: 'INVALIDVERSION',
    });
    expect(soulseekTestError('keychain:No OS keychain is available')).toEqual({
      key: 'keychain',
      detail: 'No OS keychain is available',
    });
    expect(soulseekTestError('something else')).toEqual({
      key: 'unknown',
      detail: 'something else',
    });
  });
});
