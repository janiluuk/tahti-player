import { cleanup, render, screen } from '@testing-library/react';

import { SettingsSectionBody } from './SettingsPanels';

describe('SettingsSectionBody', () => {
  afterEach(cleanup);

  it('shows an accessible fallback while a section loads', async () => {
    render(<SettingsSectionBody section="general" />);

    expect(screen.getByLabelText('Loading settings…')).toBeInTheDocument();
    expect(
      await screen.findByRole('button', {
        name: /Full-screen title change/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Loading settings…'),
    ).not.toBeInTheDocument();
  });
});
