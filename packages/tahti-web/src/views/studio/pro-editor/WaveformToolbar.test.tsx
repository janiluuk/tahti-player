import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { WaveformToolbar, type ToolbarProps } from './WaveformToolbar';

function props(): ToolbarProps {
  const flags = {
    playing: false,
    hasSelection: true,
    hasCuts: false,
    isZoomed: false,
    canUndo: false,
    canRedo: false,
    snapToZero: false,
    skipCuts: false,
  };
  const handlers = Object.fromEntries(
    [
      'onTogglePlay',
      'onPreviewSelection',
      'onUndo',
      'onRedo',
      'onCut',
      'onTrim',
      'onTrimSilence',
      'onFadeIn',
      'onFadeOut',
      'onClearCuts',
      'onClearSelection',
      'onSelectionStart',
      'onSelectionEnd',
      'onAddMarker',
      'onZoomIn',
      'onZoomOut',
      'onZoomToSelection',
      'onZoomFit',
      'onSnapChange',
      'onSkipCutsChange',
    ].map((name) => [name, vi.fn()]),
  );
  return { ...flags, ...handlers } as ToolbarProps;
}

describe('WaveformToolbar', () => {
  it('folds selection, fade and marker tools behind More tools on phones', () => {
    render(<WaveformToolbar {...props()} />);
    const more = screen.getByTestId('waveform-toolbar-more');
    const fades = screen.getByRole('group', { name: 'Fades' });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    expect(fades.className).toContain('max-sm:hidden');
    fireEvent.click(more);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    expect(more).toHaveTextContent('Fewer tools');
    expect(fades.className).not.toContain('max-sm:hidden');
  });
});
