import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useThemeStore } from '../plugins/themes';
import { NORD_THEME_ID } from '../plugins/themes/presets';
import { SignupThemeGuide } from './SignupThemeGuide';

describe('SignupThemeGuide', () => {
  beforeEach(() => {
    useThemeStore.getState().init();
    useThemeStore.getState().setColorMode('system');
  });

  it('walks through light or dark, then a starter theme applied right away', async () => {
    render(<SignupThemeGuide />);
    fireEvent.click(screen.getByRole('button', { name: 'Choose a look' }));
    fireEvent.click(screen.getByRole('radio', { name: /Dark/ }));
    expect(useThemeStore.getState().colorMode).toBe('dark');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(screen.getAllByRole('radio')).toHaveLength(6));
    fireEvent.click(screen.getByRole('radio', { name: /Nord/ }));
    expect(useThemeStore.getState().themeId).toBe(NORD_THEME_ID);
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByRole('status')).toHaveTextContent('Settings → Themes');
  });

  it('can be skipped after the first step', () => {
    render(<SignupThemeGuide />);
    fireEvent.click(screen.getByRole('button', { name: 'Choose a look' }));
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(screen.getByRole('status')).toBeTruthy();
  });
});
