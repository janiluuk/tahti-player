/** Report how to run org openapi gap-audit. No invent fixes. */

export async function checkOpenapiGaps(args = []) {
  const lines = [
    'OpenAPI handler vs schema gaps live in tahti-org:',
    '  pnpm --filter @tahti/api openapi:gap-audit',
    'Triage note (next-50j): docs/todo/openapi-gap-triage-50j.md in tahti-org.',
    args.includes('--apply')
      ? 'apply is not implemented; fix gaps in the org package when touching a route.'
      : 'dry-run: guidance only.',
  ];
  return { ok: true, output: lines.join('\n') };
}
