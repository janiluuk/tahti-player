import { useContentLocale } from '../lib/contentLocale';
import { PrivacyEn } from './legal/PrivacyEn';
import { PrivacyFi } from './legal/PrivacyFi';

export function PrivacyView() {
  return useContentLocale() === 'fi' ? <PrivacyFi /> : <PrivacyEn />;
}
