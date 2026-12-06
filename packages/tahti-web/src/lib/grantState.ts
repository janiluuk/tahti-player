import { webT } from './webT';

export function grantStateLabel(state: string): string {
  const t = webT();
  switch (state) {
    case 'PENDING':
      return t('grantStates.PENDING');
    case 'CONFIRMED':
      return t('grantStates.CONFIRMED');
    case 'PAID':
      return t('grantStates.PAID');
    case 'UNCLAIMED':
      return t('grantStates.UNCLAIMED');
    default:
      return state;
  }
}
