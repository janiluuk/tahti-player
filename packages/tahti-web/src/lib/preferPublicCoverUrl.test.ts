import { describe, expect, it } from 'vitest';

import { preferPublicCoverUrl } from './preferPublicCoverUrl';

describe('preferPublicCoverUrl', () => {
  it('prefers a plain public URL over a presigned twin', () => {
    expect(
      preferPublicCoverUrl(
        'https://cdn.example/cover.jpg?X-Amz-Signature=abc',
        'https://cdn.example/cover.jpg',
      ),
    ).toBe('https://cdn.example/cover.jpg');
  });

  it('keeps a sole presigned URL rather than inventing a public one', () => {
    expect(
      preferPublicCoverUrl('https://cdn.example/cover.jpg?X-Amz-Signature=abc'),
    ).toBe('https://cdn.example/cover.jpg?X-Amz-Signature=abc');
  });

  it('returns null when nothing is provided', () => {
    expect(preferPublicCoverUrl(null, undefined)).toBeNull();
  });
});
