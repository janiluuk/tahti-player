import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { InlineError, SegmentedControl } from '@tahti-player/ui';

import {
  LISTENING_PARTY_SLOW_MODE_OPTIONS,
  setListeningPartyChatSlowMode,
  type ListeningPartySlowModeSec,
} from '../../api/listening-parties';

/** The host's slow mode switch for the party chat. */
export function ListeningPartySlowModeControl({
  partyId,
  value,
  onChange,
}: {
  partyId: string;
  value: number;
  onChange: (seconds: number) => void;
}) {
  const { t } = useTranslation(['web', 'community']);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const options = LISTENING_PARTY_SLOW_MODE_OPTIONS.map((seconds) => ({
    id: String(seconds),
    label:
      seconds === 0
        ? t('community:listeningPartyChatText.slowModeOff')
        : t('community:listeningPartyChatText.slowModeSeconds', { seconds }),
  }));

  async function choose(id: string) {
    const seconds = Number(id) as ListeningPartySlowModeSec;
    if (saving || seconds === value) {
      return;
    }
    setSaving(true);
    setFailed(false);
    const result = await setListeningPartyChatSlowMode(partyId, seconds);
    setSaving(false);
    if (result.ok) {
      onChange(result.data.chatSlowModeSec);
    } else {
      setFailed(true);
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">
          {t('community:listeningPartyChatText.slowMode')}
        </span>
        <SegmentedControl
          aria-label={t('community:listeningPartyChatText.slowMode')}
          options={options}
          value={String(value)}
          onChange={(id) => void choose(id)}
        />
      </div>
      <p className="text-foreground-secondary text-xs">
        {t('community:listeningPartyChatText.slowModeHint')}
      </p>
      {failed ? (
        <InlineError>
          {t('community:listeningPartyChatText.slowModeNotSaved')}
        </InlineError>
      ) : null}
    </div>
  );
}
