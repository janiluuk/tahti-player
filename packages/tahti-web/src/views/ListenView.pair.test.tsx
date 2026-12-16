import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { pairListenBlocks } from './ListenView';

const block = (id: string) => ({
  id,
  label: id,
  content: <section data-testid={`block-${id}`}>{id}</section>,
});

describe('pairListenBlocks', () => {
  it('puts new tracks and new DJ sets in one row where the first one sits', () => {
    const blocks = [
      block('trending'),
      block('new-dj-sets'),
      block('radio'),
      block('new-tracks'),
    ];
    const paired = pairListenBlocks(blocks, 'new-tracks', 'new-dj-sets');
    expect(paired.map((item) => item.id)).toEqual([
      'trending',
      'new-dj-sets',
      'radio',
    ]);
    render(<>{paired[1].content}</>);
    const pair = screen.getByTestId('listen-new-music-pair');
    expect(pair.children[0]).toHaveAttribute(
      'data-testid',
      'block-new-dj-sets',
    );
    expect(pair.children[1]).toHaveAttribute('data-testid', 'block-new-tracks');
  });

  it('leaves the blocks alone when one of them is hidden', () => {
    const blocks = [block('trending'), block('new-tracks')];
    expect(pairListenBlocks(blocks, 'new-tracks', 'new-dj-sets')).toBe(blocks);
  });
});
