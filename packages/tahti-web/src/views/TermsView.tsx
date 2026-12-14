import { useContentLocale } from '../lib/contentLocale';
import { TermsEn } from './legal/TermsEn';
import { TermsFi } from './legal/TermsFi';

export function TermsView() {
  return useContentLocale() === 'fi' ? <TermsFi /> : <TermsEn />;
}
