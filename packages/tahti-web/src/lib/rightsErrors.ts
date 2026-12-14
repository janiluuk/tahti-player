import { RequestJsonError } from '../api/request-json';
import { webT } from './webT';

/** The copyright-check refusals the API sends (`RIGHTS_HELD`,
 * `RIGHTS_CHECKING`), in the app language; null for anything else. */
export function rightsErrorMessage(err: unknown): string | null {
  if (!(err instanceof RequestJsonError)) {
    return null;
  }
  if (err.code === 'RIGHTS_HELD') {
    return webT()('rightsErrors.held');
  }
  if (err.code === 'RIGHTS_CHECKING') {
    return webT()('rightsErrors.checking');
  }
  return null;
}
