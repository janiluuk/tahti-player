import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import {
  EventLineupField,
  lineupForApi,
  type EventLineupDraft,
} from './EventLineupField';

function Harness({ onRows }: { onRows: (rows: EventLineupDraft[]) => void }) {
  const [rows, setRows] = useState<EventLineupDraft[]>([]);
  return (
    <EventLineupField
      value={rows}
      onChange={(next) => {
        setRows(next);
        onRows(next);
      }}
    />
  );
}

describe('EventLineupField', () => {
  it('adds, fills and removes lineup rows', () => {
    let latest: EventLineupDraft[] = [];
    render(<Harness onRows={(rows) => (latest = rows)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add to lineup' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), {
      target: { value: 'Aurora Drift' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Link (optional)' }), {
      target: { value: 'https://aurora.example' },
    });
    expect(latest).toEqual([
      { name: 'Aurora Drift', url: 'https://aurora.example' },
    ]);
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Aurora Drift' }),
    );
    expect(latest).toEqual([]);
  });

  it('sends trimmed names, drops empty rows and non-web links', () => {
    expect(
      lineupForApi([
        { name: '  Aurora  ', url: ' https://a.example ' },
        { name: '', url: 'https://empty.example' },
        { name: 'Guest', url: 'not a link' },
      ]),
    ).toEqual([
      { name: 'Aurora', url: 'https://a.example' },
      { name: 'Guest', url: null },
    ]);
  });
});
