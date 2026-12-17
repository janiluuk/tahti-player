import { CheckIcon, PaletteIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import type { AdvancedTheme } from '@tahti-player/themes';
import { Button, SelectableTiles, type SelectableTile } from '@tahti-player/ui';

import { appearanceOptions } from '../lib/appearanceOptions';
import {
  getPresetTheme,
  loadCommunityThemes,
  useThemeStore,
  type ColorMode,
} from '../plugins/themes';
import {
  COTTON_CANDY_THEME_ID,
  DRACULA_THEME_ID,
  GRUVBOX_THEME_ID,
  NORD_THEME_ID,
  NUCLEAR_GREEN_THEME_ID,
  TAHTI_BLUE_THEME_ID,
} from '../plugins/themes/presets';

/** Starter themes, in the order they are offered. Some are community presets,
 * which load with the guide rather than in the main bundle. */
const STARTER_THEME_IDS = [
  GRUVBOX_THEME_ID,
  TAHTI_BLUE_THEME_ID,
  NUCLEAR_GREEN_THEME_ID,
  DRACULA_THEME_ID,
  NORD_THEME_ID,
  COTTON_CANDY_THEME_ID,
];

type Step = 'intro' | 'mode' | 'theme' | 'done';

function Swatches({ colors }: { colors: string[] }) {
  return (
    <span className="flex shrink-0 gap-0.5" aria-hidden>
      {colors.slice(0, 4).map((color) => (
        <span
          key={color}
          className="border-border size-3 rounded-full border"
          style={{ background: color }}
        />
      ))}
    </span>
  );
}

/** Guided look picker on the sign-up confirmation: light or dark, then one
 * of a few starter themes, each applied straight away so the app behind the
 * dialog shows it. Skippable; Settings → Themes has the full list. */
export function SignupThemeGuide() {
  const { t } = useTranslation('web');
  const colorMode = useThemeStore((s) => s.colorMode);
  const setColorMode = useThemeStore((s) => s.setColorMode);
  const themeId = useThemeStore((s) => s.themeId);
  const setTheme = useThemeStore((s) => s.setTheme);
  const [step, setStep] = useState<Step>('intro');
  const [starterThemes, setStarterThemes] = useState<[string, AdvancedTheme][]>(
    [],
  );

  useEffect(() => {
    let alive = true;
    void loadCommunityThemes().then(() => {
      if (!alive) {
        return;
      }
      setStarterThemes(
        STARTER_THEME_IDS.flatMap((id): [string, AdvancedTheme][] => {
          const theme = getPresetTheme(id);
          return theme ? [[id, theme]] : [];
        }),
      );
    });
    return () => {
      alive = false;
    };
  }, []);

  const themeTiles: SelectableTile[] = starterThemes.map(([id, theme]) => ({
    id,
    label: theme.name,
    icon: <Swatches colors={[...(theme.palette ?? [])]} />,
  }));

  return (
    <section
      className="border-border flex flex-col gap-3 rounded-lg border p-3 text-left"
      aria-labelledby="signup-theme-guide-title"
      data-testid="signup-theme-guide"
    >
      <h3
        id="signup-theme-guide-title"
        className="flex items-center gap-2 text-sm font-semibold"
      >
        <PaletteIcon size={16} aria-hidden />
        {t('signupThemeGuide.title')}
      </h3>
      {step === 'intro' ? (
        <>
          <p className="text-foreground-secondary text-sm">
            {t('signupThemeGuide.intro')}
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="self-start"
            onClick={() => setStep('mode')}
          >
            {t('signupThemeGuide.start')}
          </Button>
        </>
      ) : null}
      {step === 'mode' ? (
        <>
          <p className="text-foreground-secondary text-sm">
            {t('signupThemeGuide.modeStep')}
          </p>
          <SelectableTiles
            aria-label={t('signupThemeGuide.modeLabel')}
            items={appearanceOptions(t)}
            selected={colorMode}
            onChange={(id) => setColorMode(id as ColorMode)}
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="text" onClick={() => setStep('done')}>
              {t('signupThemeGuide.skip')}
            </Button>
            <Button size="sm" onClick={() => setStep('theme')}>
              {t('signupThemeGuide.next')}
            </Button>
          </div>
        </>
      ) : null}
      {step === 'theme' ? (
        <>
          <p className="text-foreground-secondary text-sm">
            {t('signupThemeGuide.themeStep')}
          </p>
          <SelectableTiles
            aria-label={t('signupThemeGuide.themeLabel')}
            items={themeTiles}
            selected={themeId}
            onChange={(id) => setTheme(id)}
            className="sm:grid-cols-2"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="text" onClick={() => setStep('mode')}>
              {t('signupThemeGuide.back')}
            </Button>
            <Button size="sm" onClick={() => setStep('done')}>
              {t('signupThemeGuide.done')}
            </Button>
          </div>
        </>
      ) : null}
      {step === 'done' ? (
        <p
          className="text-foreground-secondary flex items-center gap-2 text-sm"
          role="status"
        >
          <CheckIcon size={16} aria-hidden />
          {t('signupThemeGuide.saved')}
        </p>
      ) : null}
    </section>
  );
}
