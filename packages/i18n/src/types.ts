import type { resources } from './i18n';
import type accountEnglish from './locales/account/en_US.json';
import type adminEnglish from './locales/admin/en_US.json';
import type channelEnglish from './locales/channel/en_US.json';
import type communityEnglish from './locales/community/en_US.json';
import type discoverEnglish from './locales/discover/en_US.json';
import type governanceEnglish from './locales/governance/en_US.json';
import type helpEnglish from './locales/help/en_US.json';
import type libraryEnglish from './locales/library/en_US.json';
import type listenEnglish from './locales/listen/en_US.json';
import type radioEnglish from './locales/radio/en_US.json';
import type settingsEnglish from './locales/settings/en_US.json';
import type studioEnglish from './locales/studio/en_US.json';

type BundledResources = (typeof resources)['en_US'];

interface Resources extends BundledResources {
  account: typeof accountEnglish;
  admin: typeof adminEnglish;
  channel: typeof channelEnglish;
  community: typeof communityEnglish;
  discover: typeof discoverEnglish;
  governance: typeof governanceEnglish;
  help: typeof helpEnglish;
  library: typeof libraryEnglish;
  listen: typeof listenEnglish;
  radio: typeof radioEnglish;
  settings: typeof settingsEnglish;
  studio: typeof studioEnglish;
}

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: Resources;
  }
}
