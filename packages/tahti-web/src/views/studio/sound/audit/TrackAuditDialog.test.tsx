// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { TrackAuditMetrics } from '../../../../lib/trackAudit';
import { TrackAuditDialog } from './TrackAuditDialog';
import type { TrackAuditState } from './useTrackAudit';

const metrics: TrackAuditMetrics = {
  durationSec: 11,
  sampleRate: 48000,
  channels: 2,
  integratedLufs: -21,
  loudnessRangeLu: 8,
  monoCorrelation: 0.8,
  monoDropDb: 1,
  truePeakDbtp: -6,
  samplePeakDbfs: -6,
  clippedSamples: 0,
  dcOffset: 0,
  leadingSilenceSec: 2,
  trailingSilenceSec: 0,
  startLevelDbfs: -40,
  endLevelDbfs: -10,
};

const hook = vi.hoisted(() => ({
  state: { status: 'idle' } as TrackAuditState,
  audit: vi.fn(),
  previewFixes: vi.fn(),
}));

vi.mock('./useTrackAudit', () => ({
  useTrackAudit: () => ({
    state: hook.state,
    audit: hook.audit,
    preview: null,
    previewing: false,
    previewFixes: hook.previewFixes,
  }),
}));

const ready = (): TrackAuditState => ({
  status: 'ready',
  analysis: {
    metrics,
    peaks: [10, 200, 120],
    buffer: { duration: 11, sampleRate: 48000 } as AudioBuffer,
  },
});

const loadSource = () => Promise.resolve('https://cdn.example/track.wav');

describe('TrackAuditDialog', () => {
  beforeEach(() => {
    hook.audit.mockClear();
    hook.previewFixes.mockClear();
  });

  it('starts the analysis when it opens', () => {
    hook.state = { status: 'loading' };
    render(
      <TrackAuditDialog
        isOpen
        onClose={() => undefined}
        loadSource={loadSource}
        applying={false}
        onApply={() => undefined}
      />,
    );
    expect(hook.audit).toHaveBeenCalledWith(loadSource);
    expect(screen.getByText('Listening to your track…')).toBeInTheDocument();
  });

  it('lists issues in plain language, pre-ticks their fixes and applies the chosen ones', () => {
    hook.state = ready();
    const onApply = vi.fn();
    render(
      <TrackAuditDialog
        isOpen
        onClose={() => undefined}
        loadSource={loadSource}
        applying={false}
        onApply={onApply}
      />,
    );
    const issues = within(screen.getByTestId('track-audit-issues'));
    expect(
      issues.getByText('Quieter than most streaming music: raise by 7 dB'),
    ).toBeInTheDocument();
    expect(
      issues.getByText('2 s of silence before the music starts'),
    ).toBeInTheDocument();
    expect(issues.getByText('Ends abruptly and may click')).toBeInTheDocument();
    expect(screen.getByTestId('track-audit-compare')).toBeInTheDocument();
    expect(screen.getByTestId('track-audit-wave-a')).toBeInTheDocument();
    expect(hook.previewFixes).toHaveBeenLastCalledWith(
      new Set(['normalize', 'trim', 'fade-out']),
    );

    fireEvent.click(issues.getByLabelText('Add a short fade-out'));
    expect(hook.previewFixes).toHaveBeenLastCalledWith(
      new Set(['normalize', 'trim']),
    );
    fireEvent.click(screen.getByTestId('track-audit-apply'));
    expect(onApply).toHaveBeenCalledWith(
      new Set(['normalize', 'trim']),
      metrics,
    );
    expect(screen.getByTestId('track-audit-apply')).toHaveTextContent(
      'Apply 2 fixes as a new version',
    );
  });

  it('says a clean track is ready and offers nothing to apply', () => {
    hook.state = {
      status: 'ready',
      analysis: {
        ...(ready() as Extract<TrackAuditState, { status: 'ready' }>).analysis,
        metrics: {
          ...metrics,
          integratedLufs: -14,
          leadingSilenceSec: 0,
          endLevelDbfs: -50,
        },
      },
    };
    render(
      <TrackAuditDialog
        isOpen
        onClose={() => undefined}
        loadSource={loadSource}
        applying={false}
        onApply={() => undefined}
      />,
    );
    expect(screen.getByTestId('track-audit-clean')).toBeInTheDocument();
    expect(screen.queryByTestId('track-audit-apply')).toBeNull();
  });
});
