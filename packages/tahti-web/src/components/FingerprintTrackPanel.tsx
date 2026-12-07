import { CheckCircle2Icon, FingerprintIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError } from '@tahti-player/ui';

import type { FingerprintMatch, StudioReleaseTrack } from '../api/studio-types';
import { acoustIdProvider } from '../plugins/fingerprinting';
import { PageEmpty } from './PageStates';

function MatchSummary({ match }: { match: FingerprintMatch }) {
  return (
    <p className="text-sm">
      Matches “{match.title ?? 'an unnamed recording'}”
      {match.artist ? ` by ${match.artist}` : ''} —{' '}
      {Math.round(match.score * 100)}% confidence.
    </p>
  );
}

export function FingerprintTrackPanel({
  releaseId,
  track,
  onUpdated,
}: {
  releaseId: string;
  track: StudioReleaseTrack;
  onUpdated: (match: FingerprintMatch | null) => void;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [busy, setBusy] = useState<'refingerprint' | 'check' | null>(null);
  const [checkResult, setCheckResult] = useState<
    FingerprintMatch | 'none' | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  const handleRefingerprint = async () => {
    setError(null);
    setCheckResult(null);
    setBusy('refingerprint');
    const result = await acoustIdProvider.match(releaseId, track.id);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onUpdated(result.data.match);
  };

  const handleCheck = async () => {
    setError(null);
    setBusy('check');
    const result = await acoustIdProvider.check(releaseId, track.id);
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCheckResult(result.data.match ?? 'none');
  };

  return (
    <div
      role="group"
      aria-label={t('studio:fingerprintTrackPanelLabels.fingerprintingTitle', {
        title: track.title,
      })}
      className="border-border flex flex-col gap-3 rounded-md border-(length:--border-width) p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">{track.title}</span>
        {track.fingerprintMatch ? (
          <span className="text-accent-yellow-strong flex items-center gap-1.5 text-xs">
            <FingerprintIcon size={14} aria-hidden />
            {t('studio:fingerprintTrackPanel.matchOnFile')}
          </span>
        ) : (
          <span className="text-foreground-secondary flex items-center gap-1.5 text-xs">
            <CheckCircle2Icon size={14} aria-hidden />
            {t('studio:fingerprintTrackPanel.noMatchOnFile')}
          </span>
        )}
      </div>

      {track.fingerprintMatch && (
        <MatchSummary match={track.fingerprintMatch} />
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={busy !== null}
          onClick={() => void handleRefingerprint()}
        >
          <FingerprintIcon size={14} aria-hidden className="mr-1.5" />
          {busy === 'refingerprint'
            ? t('studio:fingerprintTrackPanelStates.fingerprinting')
            : t('studio:fingerprintTrackPanelStates.reFingerprint')}
        </Button>
        <Button
          size="sm"
          variant="text"
          disabled={busy !== null}
          onClick={() => void handleCheck()}
        >
          <SearchIcon size={14} aria-hidden className="mr-1.5" />
          {busy === 'check'
            ? t('studio:fingerprintTrackPanelStates.checking')
            : t('studio:fingerprintTrackPanelStates.checkForAMatch')}
        </Button>
      </div>

      {checkResult === 'none' && (
        <PageEmpty title={t('empties.fingerprintNoMatch')} />
      )}
      {checkResult && checkResult !== 'none' && (
        <div className="border-border bg-background rounded-md border-(length:--border-width) p-3">
          <p className="text-foreground-secondary mb-1 text-xs uppercase">
            {t('studio:fingerprintTrackPanel.previewOnlyNotSaved')}
          </p>
          <MatchSummary match={checkResult} />
        </div>
      )}
      {error && <InlineError>{error}</InlineError>}
    </div>
  );
}
