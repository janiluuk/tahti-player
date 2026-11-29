// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WidgetCard } from './WidgetCard';

describe('WidgetCard header', () => {
  afterEach(cleanup);

  it('uses the 18px Listen section heading and wraps long titles instead of truncating', () => {
    render(
      <WidgetCard
        id="tahti-selects"
        title="Loved by the community this month"
        subtitle="Picked for the Tahti Selects rotation"
        loading={false}
        items={[]}
        emptyMessage="Nothing yet"
        canMoveUp={false}
        canMoveDown={false}
        onMove={vi.fn()}
        onRemove={vi.fn()}
      />,
    );
    const heading = screen.getByRole('heading', {
      level: 2,
      name: 'Loved by the community this month',
    });
    expect(heading.className).toContain('text-lg');
    expect(heading.className).toContain('line-clamp-2');
    expect(heading.className).not.toContain('truncate');
    const subtitle = screen.getByText('Picked for the Tahti Selects rotation');
    expect(subtitle.className).not.toContain('truncate');
  });

  it('shows move and remove only while the layout is being edited', () => {
    const onMove = vi.fn();
    const onRemove = vi.fn();
    const card = (editing: boolean) => (
      <WidgetCard
        id="tahti-selects"
        title="Tahti Selects"
        loading={false}
        items={[]}
        emptyMessage="Nothing yet"
        canMoveUp={false}
        canMoveDown
        onMove={onMove}
        onRemove={onRemove}
        editing={editing}
      />
    );
    const { rerender } = render(card(false));
    expect(screen.queryByRole('button', { name: 'Move later' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Remove widget' })).toBeNull();

    rerender(card(true));
    expect(screen.getByRole('button', { name: 'Move earlier' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Move later' }));
    expect(onMove).toHaveBeenCalledWith('tahti-selects', 'down');
    fireEvent.click(screen.getByRole('button', { name: 'Remove widget' }));
    expect(onRemove).toHaveBeenCalledWith('tahti-selects');
  });
});
