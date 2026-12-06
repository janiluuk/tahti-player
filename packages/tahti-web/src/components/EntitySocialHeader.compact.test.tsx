import { render, screen } from '@testing-library/react';
import { UsersIcon } from 'lucide-react';
import { describe, expect, it } from 'vitest';

import { EntitySocialHeader } from './EntitySocialHeader';

const stats = [
  { key: 'followers', label: 'Followers', value: 3, icon: UsersIcon },
];

describe('EntitySocialHeader compactOnPhone', () => {
  it('shrinks the image, moves the actions to their own row and lets the counts wrap on phones', () => {
    render(
      <EntitySocialHeader
        title="Aurora"
        imageUrl="https://example.com/a.png"
        roundImage
        stats={stats}
        actions={<span>Follow</span>}
        compactOnPhone
      />,
    );

    expect(screen.getByTestId('entity-social-header')).toHaveClass(
      'max-sm:p-4',
    );
    expect(screen.getByTestId('entity-social-header-actions')).toHaveClass(
      'max-sm:basis-full',
    );
    expect(screen.getByTestId('entity-social-stats')).toHaveClass('flex-wrap');
    expect(screen.getByTestId('entity-social-stats')).not.toHaveClass(
      'max-sm:flex-nowrap',
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Aurora' }),
    ).toHaveClass('text-xl');
  });

  it('puts a header with artwork on the theme surface with a larger cover and smaller title', () => {
    render(
      <EntitySocialHeader
        title="Aurora"
        imageUrl="https://example.com/a.png"
      />,
    );

    const header = screen.getByTestId('entity-social-header');
    expect(header).toHaveClass('bg-background-secondary', 'text-foreground');
    expect(header).not.toHaveClass('bg-primary');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Aurora' }),
    ).toHaveClass('text-xl', 'sm:text-2xl');
  });

  it('keeps the primary fill when there is no artwork', () => {
    render(<EntitySocialHeader title="Aurora" />);

    expect(screen.getByTestId('entity-social-header')).toHaveClass(
      'bg-primary',
    );
  });

  it('leaves the phone layout alone by default', () => {
    render(
      <EntitySocialHeader
        title="Aurora"
        stats={stats}
        actions={<span>Follow</span>}
      />,
    );

    expect(screen.getByTestId('entity-social-header')).not.toHaveClass(
      'max-sm:p-4',
    );
    expect(screen.getByTestId('entity-social-stats')).toHaveClass('flex-wrap');
    expect(screen.getByTestId('entity-social-stats')).not.toHaveClass(
      'max-sm:flex-nowrap',
    );
  });
});
