import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { MultiSelectMenuButton } from './MultiSelectMenuButton';

const options = [
  { id: 'track', label: 'Track' },
  { id: 'clip', label: 'Clip' },
  { id: 'set', label: 'DJ Set' },
] as const;

describe('MultiSelectMenuButton', () => {
  it('starts on All and toggles options without closing', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(
      <MultiSelectMenuButton
        label="Types"
        allLabel="All types"
        options={options}
        value={[]}
        onChange={onChange}
      />,
    );
    const trigger = screen.getByRole('button', { name: 'Types (All types)' });
    expect(trigger).not.toHaveAttribute('aria-pressed');
    await user.click(trigger);
    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Track' }));
    expect(onChange).toHaveBeenCalledWith(['track']);
    expect(
      screen.getByRole('menuitemcheckbox', { name: 'Clip' }),
    ).toBeInTheDocument();

    rerender(
      <MultiSelectMenuButton
        label="Types"
        allLabel="All types"
        options={options}
        value={['track']}
        onChange={onChange}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Types (Track)' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });
});
