import { describe, expect, it } from 'vitest';

import { grantStateLabel } from './grantState';

describe('grantStateLabel', () => {
  it('names known grant states and passes unknown ones through', () => {
    expect(grantStateLabel('PAID')).toBe('Paid');
    expect(grantStateLabel('UNCLAIMED')).toBe('Unclaimed');
    expect(grantStateLabel('LATER')).toBe('LATER');
  });
});
