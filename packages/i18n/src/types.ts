import type { resources } from './i18n';
import type adminEnglish from './locales/admin/en_US.json';
import type listenEnglish from './locales/listen/en_US.json';
import type studioEnglish from './locales/studio/en_US.json';

type BundledResources = (typeof resources)['en_US'];

interface Resources extends BundledResources {
  admin: typeof adminEnglish;
  listen: typeof listenEnglish;
  studio: typeof studioEnglish;
}

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: Resources;
  }
}
