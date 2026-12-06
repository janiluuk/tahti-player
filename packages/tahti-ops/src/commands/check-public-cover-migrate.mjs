/** Dry wrap for org migrate-public-collection-covers. No prod apply. */

export function publicCoverMigrateHelpText(apply = false) {
  return [
    'Migrate public collection covers from collections/… → public-collection-covers/…',
    'Org script (default dry-run):',
    '  pnpm --filter @tahti/api migrate:public-collection-covers -- --dry-run',
    '  pnpm --filter @tahti/api migrate:public-collection-covers -- --limit 50',
    'Details: requires MINIO_PUBLIC_COLLECTION_COVERS=1 and an anonymous-read',
    'prefix on public-collection-covers/ before any --apply on the API host.',
    apply
      ? 'apply still runs only in tahti-org with --apply after those gates.'
      : 'dry-run: guidance only (this check does not talk to MinIO).',
  ].join('\n');
}

export async function checkPublicCoverMigrate(args = []) {
  const apply = args.includes('--apply');
  return { ok: true, output: publicCoverMigrateHelpText(apply) };
}
