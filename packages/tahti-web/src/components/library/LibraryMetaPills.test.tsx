// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  formatFileSize,
  LibraryMetaPills,
  libraryStatusPill,
} from './LibraryMetaPills';

const t = ((key: string) => key) as never;

describe('LibraryMetaPills', () => {
  it('renders each fact as its own pill', () => {
    render(
      <LibraryMetaPills
        pills={[
          { id: 'type', label: 'Track', color: 'blue' },
          { id: 'status', label: 'Ready', color: 'green' },
        ]}
      />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('Ready')).toBeTruthy();
  });

  it('renders nothing without pills', () => {
    const { container } = render(<LibraryMetaPills pills={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('colours a status by its state', () => {
    expect(libraryStatusPill('READY', t)?.color).toBe('green');
    expect(libraryStatusPill('PROCESSING', t)?.color).toBe('yellow');
    expect(libraryStatusPill('ERROR', t)?.color).toBe('red');
    expect(libraryStatusPill(null, t)).toBeNull();
  });

  it('formats sizes in KB and MB', () => {
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(3 * 1024 * 1024)).toBe('3.0 MB');
    expect(formatFileSize(null)).toBeNull();
  });
});
