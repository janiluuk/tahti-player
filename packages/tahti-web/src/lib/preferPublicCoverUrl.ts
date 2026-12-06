/** Prefer a non-presigned cover URL when the API already returns one. */
export function preferPublicCoverUrl(
  primary: string | null | undefined,
  fallback?: string | null | undefined,
): string | null {
  const candidates = [primary, fallback].filter(
    (value): value is string => typeof value === 'string' && value.length > 0,
  );
  if (candidates.length === 0) {
    return null;
  }
  const publicUrl = candidates.find((url) => !/[?&]X-Amz-/i.test(url));
  return publicUrl ?? candidates[0] ?? null;
}
