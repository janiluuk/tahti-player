/** Dry wrap for org migrate-public-collection-covers. No prod apply. */

export async function checkPublicCoverMigrate(args = []) {
  const apply = args.includes('--apply');
  const lines = [
    'Migrate public collection covers from collections/… → public-collection-covers/…',
    'Org script (default dry-run):',
    '  pnpm --filter @tahti/api migrate:public-collection-covers -- --dry-run',
    '  pnpm --filter @tahti/api migrate:public-collection-covers -- --limit 50',
    apply
      ? 'apply still runs only in tahti-org with --apply after MINIO_PUBLIC_COLLECTION_COVERS=1 + anonymous-read prefix.'
      : 'dry-run: guidance only (this check does not talk to MinIO).',
  ];
  return { ok: true, output: lines.join('\n') };
}
