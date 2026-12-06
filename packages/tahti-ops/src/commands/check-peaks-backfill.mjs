/** Dry wrap for worker backfill:row-peaks. No enqueue from this check. */

export async function checkPeaksBackfill(args = []) {
  const lines = [
    'READY sounds missing row peaks: org worker script (dry-run first).',
    '  pnpm --filter @tahti/worker backfill:row-peaks -- --dry-run',
    '  pnpm --filter @tahti/worker backfill:row-peaks -- --limit 500',
    'Also: pnpm tahti-ops recover peaks --dry-run (editorPeaks gap audit).',
    args.includes('--apply') || args.includes('--enqueue')
      ? 'apply/enqueue are not run from tahti-ops check; use the worker/recover commands on the host.'
      : 'dry-run: guidance only.',
  ];
  return { ok: true, output: lines.join('\n') };
}
