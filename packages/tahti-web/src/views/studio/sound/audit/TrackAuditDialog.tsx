import { CheckCircle2Icon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Alert, Button, Checkbox, cn, Dialog } from '@tahti-player/ui';

import { PageLoading } from '../../../../components/PageStates';
import { formatNumber } from '../../../../lib/locale';
import {
  auditIssues,
  fixFor,
  type TrackAuditFix,
  type TrackAuditIssue,
  type TrackAuditMetrics,
} from '../../../../lib/trackAudit';
import { TrackAuditComparison } from './TrackAuditComparison';
import { useTrackAudit } from './useTrackAudit';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  loadSource: () => Promise<string>;
  applying: boolean;
  onApply: (fixes: Set<TrackAuditFix>, metrics: TrackAuditMetrics) => void;
};

function useIssueText() {
  const { t } = useTranslation(['studio']);
  return (issue: TrackAuditIssue): string => {
    switch (issue.kind) {
      case 'too-quiet':
        return t('studio:trackAudit.issue.tooQuiet', {
          gain: formatNumber(issue.gainDb),
        });
      case 'too-loud':
        return t('studio:trackAudit.issue.tooLoud', {
          gain: formatNumber(Math.abs(issue.gainDb)),
        });
      case 'peaks-hot':
        return t('studio:trackAudit.issue.peaksHot', {
          peak: formatNumber(issue.truePeakDbtp),
        });
      case 'clipping':
        return t('studio:trackAudit.issue.clipping', {
          count: issue.clippedSamples,
        });
      case 'dc-offset':
        return t('studio:trackAudit.issue.dcOffset');
      case 'leading-silence':
        return t('studio:trackAudit.issue.leadingSilence', {
          seconds: formatNumber(issue.seconds),
        });
      case 'trailing-silence':
        return t('studio:trackAudit.issue.trailingSilence', {
          seconds: formatNumber(issue.seconds),
        });
      case 'abrupt-start':
        return t('studio:trackAudit.issue.abruptStart');
      case 'abrupt-end':
        return t('studio:trackAudit.issue.abruptEnd');
      case 'over-compressed':
        return t('studio:trackAudit.issue.overCompressed', {
          range: formatNumber(issue.rangeLu),
        });
      case 'wide-dynamics':
        return t('studio:trackAudit.issue.wideDynamics', {
          range: formatNumber(issue.rangeLu),
        });
      case 'mono-cancels':
        return t('studio:trackAudit.issue.monoCancels', {
          drop: formatNumber(issue.dropDb),
        });
      case 'low-sample-rate':
        return t('studio:trackAudit.issue.lowSampleRate', {
          rate: issue.sampleRate,
        });
    }
  };
}

function percentText(percent: number): string {
  return percent < 0.01
    ? '< 0.01'
    : formatNumber(Math.round(percent * 100) / 100);
}

function isSevere(issue: TrackAuditIssue): boolean {
  return issue.kind === 'clipping' && issue.heavy;
}

/** Measures a track's loudness, peaks and edges in the browser and offers
 * the matching quick fixes as one new version. */
export function TrackAuditDialog({
  isOpen,
  onClose,
  loadSource,
  applying,
  onApply,
}: Props) {
  const { t } = useTranslation(['web', 'studio']);
  const issueText = useIssueText();
  const { state, audit, preview, previewing, previewFixes } = useTrackAudit();
  const [chosen, setChosen] = useState<Set<TrackAuditFix>>(new Set());

  useEffect(() => {
    if (isOpen) {
      void audit(loadSource);
    }
  }, [isOpen, loadSource, audit]);

  const issues = useMemo(
    () => (state.status === 'ready' ? auditIssues(state.analysis.metrics) : []),
    [state],
  );

  useEffect(() => {
    setChosen(
      new Set(
        issues.map(fixFor).filter((fix): fix is TrackAuditFix => fix !== null),
      ),
    );
  }, [issues]);

  useEffect(() => {
    if (state.status === 'ready') {
      void previewFixes(chosen);
    }
  }, [chosen, state.status, previewFixes]);

  const toggle = (fix: TrackAuditFix, on: boolean) =>
    setChosen((current) => {
      const next = new Set(current);
      if (on) {
        next.add(fix);
      } else {
        next.delete(fix);
      }
      return next;
    });

  const shownFixes = new Set<TrackAuditFix>();
  const heavyClipping = issues.find(
    (issue): issue is Extract<TrackAuditIssue, { kind: 'clipping' }> =>
      issue.kind === 'clipping' && issue.heavy,
  );

  return (
    <Dialog.Root isOpen={isOpen} onClose={onClose} className="max-w-2xl">
      <Dialog.Title>{t('studio:trackAudit.title')}</Dialog.Title>
      <Dialog.Description>
        {t('studio:trackAudit.description')}
      </Dialog.Description>
      <div className="flex flex-col gap-4" data-testid="track-audit">
        {state.status === 'loading' || state.status === 'idle' ? (
          <PageLoading label={t('studio:trackAudit.analysing')} />
        ) : state.status === 'error' ? (
          <Alert tone="error">{state.message}</Alert>
        ) : issues.length === 0 ? (
          <p
            role="status"
            className="flex items-center gap-2 text-sm font-medium"
            data-testid="track-audit-clean"
          >
            <CheckCircle2Icon size={18} aria-hidden className="text-success" />
            {t('studio:trackAudit.clean')}
          </p>
        ) : (
          <>
            {heavyClipping ? (
              <Alert tone="error" data-testid="track-audit-heavy-clipping">
                <p className="font-semibold">
                  {t('studio:trackAudit.heavyClipping.title')}
                </p>
                <p className="mt-1">
                  {t('studio:trackAudit.heavyClipping.body', {
                    count: heavyClipping.clippedSamples,
                    events: heavyClipping.clipEvents,
                    percent: percentText(heavyClipping.percent),
                  })}
                </p>
              </Alert>
            ) : null}
            <ul
              className="flex flex-col gap-3"
              data-testid="track-audit-issues"
            >
              {issues.map((issue) => {
                const fix = fixFor(issue);
                const first = fix !== null && !shownFixes.has(fix);
                if (fix) {
                  shownFixes.add(fix);
                }
                return (
                  <li
                    key={issue.kind}
                    data-severity={isSevere(issue) ? 'bad' : 'warn'}
                    className={cn(
                      'flex flex-col gap-1.5 border-l-4 pl-3 text-sm',
                      isSevere(issue)
                        ? 'border-accent-red'
                        : 'border-accent-yellow',
                    )}
                  >
                    <span>{issueText(issue)}</span>
                    {fix && first ? (
                      <Checkbox
                        label={t(`studio:trackAudit.fix.${fix}`)}
                        checked={chosen.has(fix)}
                        onChange={(on) => toggle(fix, on)}
                      />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {state.status === 'ready' ? (
          <TrackAuditComparison
            analysis={state.analysis}
            preview={chosen.size > 0 ? preview : null}
            previewing={previewing}
          />
        ) : null}
      </div>
      <Dialog.Actions>
        <Button variant="secondary" onClick={onClose}>
          {t('actions.close')}
        </Button>
        {state.status === 'ready' && issues.length > 0 ? (
          <Button
            disabled={applying || chosen.size === 0}
            onClick={() => onApply(chosen, state.analysis.metrics)}
            data-testid="track-audit-apply"
          >
            {applying
              ? t('studio:trackAudit.applying')
              : t('studio:trackAudit.apply', { count: chosen.size })}
          </Button>
        ) : null}
      </Dialog.Actions>
    </Dialog.Root>
  );
}
