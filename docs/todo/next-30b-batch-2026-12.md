# Next 30b batch (2026-12)

**Status:** partial

Follow-on after Next 30 (`next-30-batch-2026-12.md` / 0.0.512). Finishes the
org OpenAPI / TestContext / private-HLS leftovers, excludes yaniho from charts,
and opens the next engineering map. Org half: `../tahti-org` branch
`feat/next-30b-slices` (`docs/todo/next-30b-org-slices.md`).

## A. Finish Next 30 leftovers (org)

1. [x] `openapi-zod-route-gap-audit` (org) — `openapi-route-gaps` + `openapi:gap-audit`
2. [x] `openapi-zod-one-route` (org) — `openApiBody` on `/api/me/posts` writes
3. [x] `vitest-shared-testcontext` (org) — `withArtistApi` + posts OpenAPI test
4. [x] `private-hls-signed-get-spike` (org) — `docs/technical/private-hls-signed-get-spike.md`

## B. Charts / discover hygiene

5. [x] `exclude-yaniho-from-charts` (org) — `PUBLIC_RANKING_EXCLUDED_USERNAMES` on top-lists, loved, admin buckets
6. [x] `ranking-exclusion-shared-const` (org) — Selects list aliases the same constant
7. [x] `charts-exclusion-whats-new` — What's new (Listen) for quieter charts
8. [ ] `discover-chart-empty-state-copy` — when a filtered chart is empty, say so plainly (product copy)
9. [ ] `admin-top-lists-exclusion-note` — board UI mentions the shared exclusion list

## C. OpenAPI / API docs

10. [x] `support-contact-openapi-body` (org)
11. [x] `soundcloud-profile-import` — Import wizard lists downloadable tracks for a saved SoundCloud handle (e.g. yani-ho); org `GET /api/me/soundcloud/by-username`
12. [ ] `openapi-zod-uploads-prepare` (org) — next undocumented body after the audit
12. [ ] `openapi-zod-listen-heartbeat` (org)
13. [ ] `openapi-public-spec-gap-triage` (org) — triage `--spec` output into intentional vs fix

## D. Auth / media follow-ups

14. [x] `go-live-private-hls-spike-link` (org) — go-live todo points at the spike
15. [ ] `private-hls-secure-link-prototype` (org) — implement option A from the spike
16. [ ] `csrf-report-mode-prod-enable` (org) — ops: flip report mode after the playbook

## E. Todo / CI hygiene (player)

17. [x] `fold-next-30-leftovers` — next-30 map marked complete for org leftovers
18. [x] `fold-exclude-yaniho-todo` — leaf folded into HISTORY
19. [x] `fold-ci-journeys-own-workflow` — decision + workflow already on master
20. [x] `next-30b-batch-map` — this file + INDEX row

## F. Studio / Listen polish

21. [ ] `track-comment-bubbles-fold` — fold when #2241 merges
22. [ ] `listener-world-map-live-check` — Studio visual check left on compact map
23. [ ] `track-hero-storybook-check` — Storybook visual check left on track hero
24. [ ] `image-recrop-post-images` — post image re-crop parity (org + web)
25. [ ] `beta-content-cleanup-run` — remove test releases from the front page

## G. Retention / ops

26. [ ] `listen-event-retention-design` (org) — design pass before the sweep (Download rows)
27. [ ] `minio-cors-prod-assert` (org) — run assert script on production host
28. [ ] `minio-dr-prod-assert` (org) — run DR assert on production host

## H. DX

29. [ ] `vitest-testcontext-second-consumer` (org) — migrate one more route suite to `withArtistApi`
30. [x] `next-30b-version-bump` — tahti-web 0.0.517 + What's new entry
