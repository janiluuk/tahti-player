// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { applyLocale } from '../../../lib/locale';
import { usePlaybackPrefsStore } from '../../../stores/playbackPrefsStore';
import { PlaybackPanel } from './PlaybackPanel';

describe('PlaybackPanel volume normalization', () => {
  afterEach(() => {
    cleanup();
    globalThis.__TAHTI_NATIVE_LIBRARY__ = undefined;
    usePlaybackPrefsStore.setState({ normalization: 'off' });
  });

  it('is hidden without the desktop library', () => {
    render(<PlaybackPanel />);
    expect(screen.queryByText('Volume normalization')).toBeNull();
  });

  it('switches the mode in the desktop app', () => {
    globalThis.__TAHTI_NATIVE_LIBRARY__ = {
      analysis: {},
    } as unknown as typeof globalThis.__TAHTI_NATIVE_LIBRARY__;
    render(<PlaybackPanel />);

    fireEvent.click(screen.getByRole('radio', { name: 'Album' }));

    expect(usePlaybackPrefsStore.getState().normalization).toBe('album');
  });
});

describe('PlaybackPanel in Finnish', () => {
  afterEach(async () => {
    cleanup();
    await applyLocale('en_US');
  });

  it('translates the section titles and queue controls', async () => {
    await applyLocale('fi_FI');
    render(<PlaybackPanel />);

    expect(screen.getByRole('tab', { name: 'Ulostulo' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Jono' }));
    expect(screen.getByText('Satunnaistoisto')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Toista jono' })).toBeTruthy();
  });
});

describe('PlaybackPanel subtabs', () => {
  afterEach(() => {
    cleanup();
    usePlaybackPrefsStore.setState({ fullPlayerTitleTransition: 'fade' });
  });

  it('keeps each group of settings on its own tab', () => {
    render(<PlaybackPanel />);
    expect(screen.getByText('Volume')).toBeTruthy();
    expect(screen.queryByText('Shuffle')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Queue' }));
    expect(screen.getByText('Shuffle')).toBeTruthy();
    expect(screen.queryByText('Volume')).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Radio' }));
    expect(
      screen.getByText('Let channels start playing on their own'),
    ).toBeTruthy();
  });

  it('changes the full-screen player title transition under Player', async () => {
    render(<PlaybackPanel />);
    fireEvent.click(screen.getByRole('tab', { name: 'Player' }));
    await userEvent.click(
      screen.getByRole('button', { name: /Full-screen title change/ }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'Slide sideways' }),
    );
    expect(usePlaybackPrefsStore.getState().fullPlayerTitleTransition).toBe(
      'slide-side',
    );
  });
});
