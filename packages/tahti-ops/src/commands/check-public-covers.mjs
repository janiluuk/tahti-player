/** Dry guidance for collections still on presigned cover URLs. No prod apply. */

export async function checkPublicCovers(args = []) {
  const lines = [
    'Public collection covers should be plain URLs (like avatars), not ?X-Amz-… presigned.',
    'Org flag: MINIO_PUBLIC_COLLECTION_COVERS=1 (tahti-org public-collection-cover-urls).',
    'Dry check ideas:',
    '  curl -sS "$API/api/v1/u/yaniho/profile" | jq -r \'.collections[]?.coverUrl // empty\' | grep -c X-Amz || true',
    '  Prefer client helper preferPublicCoverUrl when the API already returns a public URL.',
    'Migrate legacy keys (org, dry by default):',
    '  pnpm --filter @tahti/api migrate:public-collection-covers -- --dry-run',
    '  pnpm tahti-ops check public-cover-migrate',
    args.includes('--apply')
      ? 'apply is not implemented here; enable the org flag + migrate keys on the server.'
      : 'dry-run: guidance only.',
  ];
  return { ok: true, output: lines.join('\n') };
}
