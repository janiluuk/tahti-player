# Exclude yaniho from all charts

**Status:** open

## Goal

User `yaniho` must not appear on any public or Discover charts / top-lists
(tracks, artists, buckets). Owner catalog still works for that account;
only ranking surfaces hide them.

## Notes

- Tahti Selects already excludes `yaniho` via
  `TAHTI_SELECTS_EXCLUDED_USERNAMES` in `@tahti/shared`
  (`packages/shared/src/tahti-selects.ts`). Reuse or generalize that list
  for charts rather than hard-coding a second constant.
- Likely touch: `../tahti-org` `apps/api/src/routes/top-lists/` (queries +
  tests in `top-lists.test.ts`). Confirm no other chart endpoints
  (Discover widgets, admin dashboards that list “top artists”) still
  surface the user.
- Prefer a shared exclusion helper used by Selects + top-lists so future
  exclusions stay in one place.

## Done when

Production charts never list yaniho or their sounds; unit/integration
coverage proves the filter; What’s new only if listeners notice a quieter
chart row.
