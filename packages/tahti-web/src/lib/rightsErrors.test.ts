import { describe, expect, it } from 'vitest';

import { RequestJsonError } from '../api/request-json';
import { rightsErrorMessage } from './rightsErrors';

describe('rightsErrorMessage', () => {
  it('explains a copyright hold and a pending check', () => {
    expect(
      rightsErrorMessage(new RequestJsonError('x', 409, 'RIGHTS_HELD')),
    ).toMatch(/matches a recording that is already out/);
    expect(
      rightsErrorMessage(new RequestJsonError('x', 409, 'RIGHTS_CHECKING')),
    ).toMatch(/still being checked/);
  });

  it('leaves other errors alone', () => {
    expect(
      rightsErrorMessage(new RequestJsonError('x', 409, 'OTHER')),
    ).toBeNull();
    expect(rightsErrorMessage(new Error('x'))).toBeNull();
  });
});
