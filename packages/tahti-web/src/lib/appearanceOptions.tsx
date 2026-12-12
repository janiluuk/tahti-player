import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react';

import type { TFunction } from '@tahti-player/i18n';
import type { SelectableTile } from '@tahti-player/ui';

/** System / light / dark tiles for the colour mode pickers in onboarding
 * and sign-up. */
export function appearanceOptions(t: TFunction<'web'>): SelectableTile[] {
  return [
    {
      id: 'system',
      label: t('onboardingViewMore.system'),
      description: t('onboardingViewMore.followsYourDevice'),
      icon: <MonitorIcon size={18} aria-hidden />,
    },
    {
      id: 'light',
      label: t('onboardingViewMore.light'),
      description: t('onboardingViewMore.brightBackgroundAlwaysOn'),
      icon: <SunIcon size={18} aria-hidden />,
    },
    {
      id: 'dark',
      label: t('onboardingViewMore.dark'),
      description: t('onboardingViewMore.dimBackgroundAlwaysOn'),
      icon: <MoonIcon size={18} aria-hidden />,
    },
  ];
}
