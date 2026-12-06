import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { useDjPrefsStore } from '../../stores/djPrefsStore';
import { useMixReferenceStore } from '../../stores/mixReferenceStore';
import { usePlayerStore } from '../../stores/playerStore';
import { BpmCell } from './BpmCell';
import { KeyCell } from './KeyCell';

function playLocal(id: string) {
  act(() => {
    usePlayerStore.getState().play({
      id,
      kind: 'sound',
      title: 'Reference',
      artist: 'DJ',
      streamUrl: 'blob:x',
      protocol: 'https',
      sourceProvider: 'local',
      durationSec: 300,
    });
  });
}

describe('colour coding by key and tempo', () => {
  beforeEach(() => {
    act(() => {
      useDjPrefsStore.setState({
        keyNotation: 'camelot',
        bpmTolerance: 6,
        halfDouble: true,
        colorCoding: true,
      });
      useMixReferenceStore.setState({
        known: { 'local:ref': { bpm: 124, musicalKey: '8A' } },
      });
    });
    playLocal('local:ref');
  });

  afterEach(() => {
    act(() => {
      useDjPrefsStore.setState({ colorCoding: false });
      usePlayerStore.setState({ queue: [], currentId: null });
    });
  });

  it('marks keys that mix with the playing track', () => {
    render(<KeyCell value="9A" />);
    const cell = screen.getByText('9A').closest('[data-mix-relation]');
    expect(cell).toHaveAttribute('data-mix-relation', 'up');
    expect(cell).toHaveAttribute(
      'aria-description',
      'One step up the Camelot wheel from the playing track',
    );
  });

  it('leaves clashing keys unmarked but tinted', () => {
    render(<KeyCell value="2B" />);
    expect(screen.getByText('2B').closest('[data-mix-relation]')).toBeNull();
  });

  it('grades tempo against the playing track', () => {
    const { rerender } = render(<BpmCell value={126} hint="hint" />);
    expect(screen.getByText('126')).toHaveAttribute(
      'data-bpm-likeness',
      'match',
    );
    rerender(<BpmCell value={160} hint="hint" />);
    expect(screen.getByText('160')).toHaveAttribute('data-bpm-likeness', 'far');
  });

  it('does nothing while the option is off', () => {
    act(() => useDjPrefsStore.setState({ colorCoding: false }));
    render(<BpmCell value={126} hint="hint" />);
    expect(screen.getByText('126')).not.toHaveAttribute('data-bpm-likeness');
    render(<KeyCell value="9A" />);
    expect(screen.getByText('9A').closest('[data-mix-relation]')).toBeNull();
  });
});
