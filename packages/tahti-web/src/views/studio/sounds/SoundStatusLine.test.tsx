// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { StudioSound } from '../../../api/studio-types';
import { SoundStatusLine, SoundStatusPill } from './SoundsAmbientList';

function sound(overrides: Partial<StudioSound> = {}): StudioSound {
  return {
    id: 'sound-1',
    title: 'Northern Lights - Live Set',
    status: 'READY',
    createdAt: '2026-11-09T12:00:00.000Z',
    durationSec: 3720,
    ...overrides,
  } as StudioSound;
}

describe('SoundStatusLine', () => {
  afterEach(cleanup);

  it('leaves the raw READY status and the length out of the line', () => {
    render(<SoundStatusLine item={sound()} />);
    const line = screen.getByText(/Uploaded/);
    expect(line.textContent).not.toMatch(/READY|1 h 2 min/);
    expect(line.textContent).toMatch(/^Uploaded \S/);
  });

  it('leaves processing to the waveform bar, with no word or pill in the line', () => {
    render(<SoundStatusLine item={sound({ status: 'PROCESSING' })} />);
    expect(screen.queryByText(/Processing/)).toBeNull();
    expect(screen.queryByTestId('sound-status-pill')).toBeNull();
  });

  it('puts the Private pill next to the upload date, and none for a public track', () => {
    const { rerender } = render(
      <SoundStatusLine item={sound({ isPublic: false })} />,
    );
    expect(screen.getByTestId('sound-status-pill')).toHaveTextContent(
      'Private',
    );
    rerender(<SoundStatusLine item={sound({ isPublic: true })} />);
    expect(screen.queryByTestId('sound-status-pill')).toBeNull();
  });

  it('explains a track held by the copyright check', () => {
    render(
      <SoundStatusLine
        item={sound({ status: 'PROCESSING', rightsState: 'HELD' })}
      />,
    );
    expect(screen.getByTestId('sound-status-pill')).toHaveTextContent(
      'Not released',
    );
    expect(
      screen.getByText(/matches a recording that is already out/),
    ).toBeInTheDocument();
  });

  it('leaves the date to the clock in the stats when asked', () => {
    const { container } = render(
      <SoundStatusLine item={sound()} showUploaded={false} />,
    );
    expect(container.textContent).not.toMatch(/Uploaded|2026/);
  });
});

describe('SoundStatusPill', () => {
  afterEach(cleanup);

  it.each([
    [{ status: 'PROCESSING' }, 'processing', 'Processing'],
    [{ status: 'PENDING' }, 'processing', 'Processing'],
    [{ status: 'ERROR' }, 'failed', 'Processing failed'],
    [{ status: 'READY', isPublic: false }, 'private', 'Private'],
    [
      { status: 'PROCESSING', rightsState: 'CHECKING' },
      'rights-checking',
      'Checking rights',
    ],
    [
      { status: 'PROCESSING', rightsState: 'HELD' },
      'rights-held',
      'Not released',
    ],
  ] as const)('%o shows a %s pill', (overrides, status, text) => {
    render(<SoundStatusPill item={sound(overrides as Partial<StudioSound>)} />);
    const pill = screen.getByTestId('sound-status-pill');
    expect(pill).toHaveAttribute('data-status', status);
    expect(pill).toHaveTextContent(text);
  });

  it('shows no pill for a public, ready track', () => {
    render(<SoundStatusPill item={sound({ isPublic: true })} />);
    expect(screen.queryByTestId('sound-status-pill')).toBeNull();
  });
});
