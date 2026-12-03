import { cleanup, render, screen } from '@testing-library/react';

import { SettingsSectionBody } from './SettingsPanels';

describe('SettingsSectionBody', () => {
  afterEach(cleanup);

  it('shows an accessible fallback while a section loads', async () => {
    render(<SettingsSectionBody section="playback" />);

    expect(screen.getByLabelText('Loading settings…')).toBeInTheDocument();
    // The section is a lazy chunk; on a loaded machine evaluating it can take
    // longer than findBy's default second.
    expect(
      await screen.findByRole('tab', { name: 'Queue' }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Loading settings…'),
    ).not.toBeInTheDocument();
  });
});
