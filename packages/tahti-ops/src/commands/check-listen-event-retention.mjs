/** Dry report for ListenEvent / Session retention windows. No DB apply. */

const WINDOW_DAYS = 90;

export async function checkListenEventRetention(args = []) {
  const dryRun = !args.includes('--apply');
  const lines = [
    `ListenEvent / Session retention window: ${WINDOW_DAYS} days`,
    'Download grant rows stay out of scope (see tahti-org listen-event-retention.md).',
    dryRun
      ? 'dry-run: would list rows older than the window; pass --apply only from an ops session with DB access (not implemented here).'
      : 'apply is not implemented in this repo; run the org retention worker from tahti-org when ready.',
  ];
  return { ok: true, output: lines.join('\n') };
}
