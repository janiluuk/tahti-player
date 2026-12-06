/** Dry hint for leftover city-events fill — no prod import. */

export async function checkEventsImport(args = []) {
  const apply = args.includes('--apply');
  const lines = [
    'City events import leftover fill (org worker import-helsinki-music-events).',
    'Dry guidance only from this check:',
    '  Prefer the nightly worker; board can POST /api/admin/events/import.',
    '  Spot-check Discover → Events after a few nights before raising caps.',
    apply
      ? 'apply is owner-side on the API/worker host — this command does not run it.'
      : 'dry-run: no API calls.',
  ];
  return { ok: true, output: lines.join('\n') };
}
