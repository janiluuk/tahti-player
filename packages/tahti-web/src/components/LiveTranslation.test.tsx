// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { i18n } from '@tahti-player/i18n';

import { LiveTranslation } from './LiveTranslation';

describe('LiveTranslation', () => {
  afterEach(async () => {
    await act(async () => {
      await i18n.changeLanguage('en_US');
    });
  });

  it('follows a language change after it was rendered', async () => {
    render(<LiveTranslation i18nKey="batch52.finishProfile" />);
    expect(screen.getByText('Finish setting up your profile?')).toBeTruthy();
    await act(async () => {
      await i18n.changeLanguage('fi_FI');
    });
    expect(screen.getByText('Viimeistelläänkö profiili?')).toBeTruthy();
  });
});
