# Next 30c batch (2026-12)

**Status:** partial

Cross-repo batch after Next 30b (0.0.517 → 0.0.518). Org half: `../tahti-org`
branch `feat/next-30c-slices` (tahti-org#1180, merged) and `feat/next-30c-slices-2` (tahti-org#1181); player half: branch
`feat/next-30c-slices` (#2244). Slices came from the open rows of
`next-30b-batch-2026-12.md`, the user's 2026-12-04 request for more events
added daily, and a reverse route diff (org routes no tahti-web code calls).
Fold into HISTORY (entry already written) and delete this file once #1181
and #2244 merge; the only thing left after that is the production run in
[events-import-daily.md](events-import-daily.md).

## A. Events: more, added daily (user request 2026-12-04)

1. [x] `events-import-auto-publish` (org) — published on import; `EVENTS_IMPORT_PUBLISH=off` keeps drafts; earlier drafts published
2. [x] `events-import-espoo-instance` (org) — Espoo's own Linked Events API
3. [x] `events-import-concert-keywords` (org) — concerts and gigs besides music
4. [x] `events-import-not-a-show-filter` (org) — exhibitions, courses, workshops, 3+ day spans skipped
5. [x] `events-import-cap-400` (org) — dry run: 400 imported, 126 for the next day
6. [x] `events-import-loose-dedupe` (org) — other cities' copies fold
7. [x] `events-imported-from-dto` (org) — `importedFrom` + `hosted=`
8. [x] `events-source-label` — cards, calendar and event page name the city calendar
9. [x] `events-hosted-filter` — Who posted it filter; Coming up artists first
10. [x] `events-import-decision-fold` — DECISIONS 2026-12-04; curated-label todo folded
11. [x] `events-import-venue-link` (org) — listings link to verified venues
12. [x] `events-listing-hide` (org + web) — board hides a listing; never republished
13. [x] `events-import-run-now` (org + web) — board runs the import from Discover → Events

## B. Pattern-fraud appeals (API had no UI)

14. [x] `appeal-filed-board-notice` (org)
15. [x] `appeal-resolved-artist-notice` (org)
16. [x] `appeal-studio-form` — `/studio/appeals`
17. [x] `appeal-admin-inbox` — Inbox → Appeals
18. [x] `appeal-notification-kinds` — outcome under Money

## C. Other API/web disagreements

19. [x] `channel-linked-collection-notice` — Channel → Radio names a linked collection that overrides the rotation

## D. Next 30b leftovers

20. [x] `discover-chart-empty-state-copy`
21. [x] `admin-top-lists-exclusion-note` (org + web)
22. [x] `openapi-zod-uploads-prepare` (org)
23. [x] `openapi-zod-listen-heartbeat` (org)
24. [x] `openapi-public-spec-gap-triage` (org)
25. [x] `vitest-testcontext-second-consumer` (org)
26. [x] `listen-event-retention-design` (org)
27. [x] `track-comment-bubbles-fold`

## E. Wrap-up

28. [x] `next-30b-map-fold` — 30b rows done here ticked
29. [x] `next-30c-version-bump` — tahti-web 0.0.518 + What's new
30. [x] `next-30c-batch-map` — this file + INDEX row

Checked and dropped: org notification types the web "didn't know" (both
sides file them under Other, so nothing was wrong) and hearthis.at Sets
(the import wizard already lists them through hearthis.at's public API).
