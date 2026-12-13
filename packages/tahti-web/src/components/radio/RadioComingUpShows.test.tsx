// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RadioComingUpShows } from './RadioComingUpShows';

describe('RadioComingUpShows', () => {
  it('lists the next airings and hides when there are none', () => {
    const { rerender } = render(
      <RadioComingUpShows
        airings={[
          {
            showId: 's1',
            name: 'Mitä täällä tapahtuu',
            description: 'Mellow guitars',
            coverUrl: null,
            startsAt: '2026-12-17T18:00:00.000Z',
            endsAt: '2026-12-17T20:00:00.000Z',
          },
        ]}
      />,
    );
    expect(screen.getByTestId('radio-coming-up')).toHaveTextContent(
      'Mitä täällä tapahtuu',
    );
    rerender(<RadioComingUpShows airings={[]} />);
    expect(screen.queryByTestId('radio-coming-up')).toBeNull();
  });
});
