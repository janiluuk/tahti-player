import { ArrowRightIcon, XIcon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, ButtonLink, Tooltip } from '@tahti-player/ui';

const READ_KEY = 'tahti-web-welcome-read';
const SESSION_DISMISS_KEY = 'tahti-web-welcome-session-dismissed';

function readFlag(storage: Storage, key: string): boolean {
  try {
    return storage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeFlag(storage: Storage, key: string) {
  try {
    storage.setItem(key, '1');
  } catch {
    // ignore
  }
}

export function hasReadWelcomeStrip(): boolean {
  if (typeof localStorage === 'undefined') {
    return false;
  }
  return readFlag(localStorage, READ_KEY);
}

/** First-visit introduction on Listen for signed-out visitors. Stays at the
 * top until a CTA is opened (“read”). Closing with X only hides it for this
 * browser session, so it returns next visit if still unread. */
export function WelcomeStrip() {
  const { t } = useTranslation(['web', 'listen']);
  const [hidden, setHidden] = useState(() => {
    if (typeof localStorage === 'undefined') {
      return true;
    }
    if (hasReadWelcomeStrip()) {
      return true;
    }
    if (typeof sessionStorage !== 'undefined') {
      return readFlag(sessionStorage, SESSION_DISMISS_KEY);
    }
    return false;
  });
  if (hidden) {
    return null;
  }
  const markRead = () => {
    writeFlag(localStorage, READ_KEY);
    setHidden(true);
  };
  const dismissSession = () => {
    if (typeof sessionStorage !== 'undefined') {
      writeFlag(sessionStorage, SESSION_DISMISS_KEY);
    }
    setHidden(true);
  };
  return (
    <section
      aria-labelledby="welcome-strip-title"
      data-testid="listen-welcome"
      className="border-border bg-background-secondary/40 relative rounded-[var(--radius-card)] border-(length:--border-width) p-5 pr-12 sm:p-6 sm:pr-14"
    >
      <Tooltip
        content={t('listen:welcomeStrip.hideThisIntroduction')}
        side="left"
      >
        <Button
          size="icon-sm"
          variant="text"
          className="absolute top-3 right-3"
          aria-label={t('listen:welcomeStrip.hideThisIntroduction')}
          onClick={dismissSession}
        >
          <XIcon size={16} aria-hidden />
        </Button>
      </Tooltip>
      <h2
        id="welcome-strip-title"
        className="font-display text-xl font-bold tracking-tight sm:text-2xl"
      >
        {t('listen:welcomeStrip.independentMusicLive')}
      </h2>
      <p className="text-foreground-secondary mt-2 max-w-2xl text-sm leading-relaxed">
        {t('listen:welcomeStrip.tahtiIsNonprofitBroadcastingFor')}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <ButtonLink to="/join" size="sm" className="gap-1.5" onClick={markRead}>
          {t('listen:welcomeStrip.joinFree')}
          <ArrowRightIcon size={15} aria-hidden />
        </ButtonLink>
        <ButtonLink
          to="/for-artists"
          size="sm"
          variant="secondary"
          onClick={markRead}
        >
          {t('listen:welcomeStrip.tahtiForArtists')}
        </ButtonLink>
        <ButtonLink
          to="/what-is-it"
          size="sm"
          variant="text"
          onClick={markRead}
        >
          {t('listen:welcomeStrip.whatIsTahti')}
        </ButtonLink>
      </div>
    </section>
  );
}
