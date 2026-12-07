import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ThemeController } from './ThemeController';

describe('ThemeController following', () => {
  it('stays usable and drops the emphasis on both sides while following', () => {
    const onThemeChange = vi.fn();
    render(
      <ThemeController
        isDark={false}
        following
        showLabels
        onThemeChange={onThemeChange}
      />,
    );
    const toggle = screen.getByRole('switch', { name: 'Toggle theme' });
    expect(toggle).not.toBeDisabled();
    expect(screen.getByText('Light')).not.toHaveClass('font-medium');
    expect(screen.getByText('Dark')).not.toHaveClass('font-medium');
    fireEvent.click(toggle);
    expect(onThemeChange).toHaveBeenCalledWith(true);
  });
});
