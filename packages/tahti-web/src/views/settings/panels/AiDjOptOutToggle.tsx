import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';

import { fetchAiDjOptOut, setAiDjOptOut } from '../../../api/ai-dj';
import { SettingsToggle } from '../SettingsFields';

/** The artist's switch for the AI DJ talking about them on Tahti stations.
 * Shown as "let the AI DJ…", so on means not opted out. Hidden until read. */
export function AiDjOptOutToggle() {
  const { t } = useTranslation('web');
  const [optOut, setOptOut] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchAiDjOptOut().then((res) => {
      if (!cancelled) {
        setOptOut(res.data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (optOut === null) {
    return null;
  }

  return (
    <SettingsToggle
      label={t('aiDj.optOutLabel')}
      help={t('aiDj.optOutHelp')}
      value={!optOut}
      onChange={(allowed) => {
        const previous = optOut;
        setOptOut(!allowed);
        void setAiDjOptOut(!allowed).then((result) => {
          if (!result.ok) {
            setOptOut(previous);
            toast.error(result.error);
            return;
          }
          toast.success(allowed ? t('aiDj.optInSaved') : t('aiDj.optOutSaved'));
        });
      }}
    />
  );
}
