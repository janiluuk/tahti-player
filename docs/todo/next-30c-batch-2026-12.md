# Next 30c batch (2026-12)

**Status:** partial

Cross-repo batch after Next 30b (0.0.517). Org half: `../tahti-org` branch
`feat/next-30c-slices` (tahti-org#1180); player half: branch
`feat/next-30c-slices` (#2244). Slices were picked from the open rows of
`next-30b-batch-2026-12.md`, the user's 2026-12-04 request for more events
added daily, and a reverse route diff (org routes no tahti-web code calls)
plus an org-vs-web notification type diff.

## A. Events: more, added daily (user request 2026-12-04)

1. [x] `events-import-auto-publish` (org) — imports go live, `EVENTS_IMPORT_PUBLISH` off keeps drafts; earlier upcoming drafts published
2. [x] `events-import-espoo-instance` (org) — Espoo's own Linked Events API as a source
3. [x] `events-import-concert-keywords` (org) — concerts and gigs besides music
4. [x] `events-import-not-a-show-filter` (org) — exhibitions, courses, workshops, 3+ day spans skipped
5. [x] `events-import-cap-400` (org) — dry run: 400 imported, 126 left for the next day
6. [x] `events-import-loose-dedupe` (org) — other cities' copies fold by title, place and night
7. [x] `events-imported-from-dto` (org) — `importedFrom` + `hosted=all|artists|listings`
8. [x] `events-source-label` — cards, calendar and event page name the city calendar
9. [x] `events-hosted-filter` — Discover → Events "Who posted it"; Coming up artists first
10. [ ] `events-import-decision-fold` — DECISIONS entry, fold events-import todos

## B. Pattern-fraud appeals (API without UI)

11. [ ] `appeal-filed-board-notice` (org)
12. [ ] `appeal-resolved-artist-notice` (org)
13. [ ] `appeal-studio-form` — file an appeal and see its status
14. [ ] `appeal-admin-inbox` — board list + resolve
15. [ ] `appeal-notification-kinds` — web kinds and links for the two notices

## C. Notification types the web did not know

16. [ ] `notification-kinds-moderation` — ACCOUNT_RESTRICTED, CONTENT_REMOVED_BY_BOARD, CONTENT_REPORTED, BOARD_ACCOUNT_CHANGE
17. [ ] `notification-kinds-support` — SUPPORT_TICKET, SUPPORT_REPLY, ADDON_REVIEWED, MISSED_LIVE_SHOW_FLAGGED

## D. Other API without UI

18. [ ] `channel-fallback-collection-picker` — Studio Channel → Radio: which collection the 24/7 rotation plays
19. [ ] `hearthis-sets-import` — Import wizard lists hearthis.at Sets and their tracks

## E. Next 30b leftovers

20. [ ] `discover-chart-empty-state-copy`
21. [ ] `admin-top-lists-exclusion-note` (org + web)
22. [ ] `openapi-zod-uploads-prepare` (org)
23. [ ] `openapi-zod-listen-heartbeat` (org)
24. [ ] `openapi-public-spec-gap-triage` (org)
25. [ ] `vitest-testcontext-second-consumer` (org)
26. [ ] `listen-event-retention-design` (org)
27. [ ] `track-comment-bubbles-fold`

## F. Wrap-up

28. [ ] `next-30b-map-fold` — tick 30b rows done here
29. [ ] `next-30c-version-bump` — tahti-web version + What's new
30. [ ] `next-30c-batch-map` — this file + INDEX row
