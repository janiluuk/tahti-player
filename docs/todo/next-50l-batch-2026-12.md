# Next 50l batch (2026-12-06)

**Status:** partial

Engineering batch after Next 50k (`feat/next-50k-partials` / 0.0.548). Prefer
finishing **partial** INDEX leaves with PR-sized code/tests/docs, then the
cheap product leftovers from help/news/events/radio. **Cross-repo OK** (player
`feat/next-50l-partials` + org `feat/next-50l-org`). Skip pure ops / live-only /
hardware / owner-pick DECISIONS already deferred in 50h–50k.

Do not re-open: Grafana 502 live, CDN openresty live apply, retention prod
apply, OAuth secrets, pulseforge / pixi, desktop hardware-only, IMAP deploy,
public-cover `--apply`.

## A. Product leftovers (help / news / events / radio)

1. [x] `fi-mita-taalla-tapahtuu` — `fromTahti` / `latestNewsMergesTheseFeeds` → **Mitä täällä tapahtuu?**
2. [x] `news-open-cover-mock` — mock “Tahti is open…” gets `imageUrl` from artwork presets
3. [x] `news-governing-members-post` — mock **Looking for governing members**
4. [x] `help-feedback-article` — Help Center feedback framing under support
5. [x] `help-feedback-form-wire` — topics + inbox wiring via `submitSupportTicket`
6. [x] `e2e-help-feedback-admin-inbox` — Help submit → Admin Support shows ticket
7. [x] `upcoming-events-idle-advance` — carousel advances after 20s inactivity
8. [x] `beta-artist-avatar-presets` — org `vary-beta-artist-pages` sets `User.avatarUrl` (org PR)
9. [x] `radio-now-playing-marquee` — `MarqueeText` for long radio titles
10. [x] `whats-new-help-news-events` — What’s new + version bump (0.0.549)

## B. Finish partial INDEX leaves (code / tests / docs)

11. [ ] `raw-fetch-allowlist-shrink-batch5` — one more API module → `requestJson`
12. [ ] `raw-fetch-allowlist-shrink-batch6` — next cohesive subset
13. [ ] `auth-refresh-tokens-allowlist-note` — sync leaf after shrink
14. [ ] `i18n-web-residual-group-sweep-50l` — move one residual `web` group
15. [ ] `i18n-fi-parity-50l` — fi catalogs for keys moved in 14
16. [ ] `bundle-budget-remeasure-post-50k` — note next master `web-dist` in perf leaves
17. [ ] `studio-sounds-home-unify-skip-note` — defer home unify in redesign leaf
18. [ ] `yaniho-dj-set-series-style` — Studio DJ set series chrome/hint (no live apply)
19. [ ] `discover-events-gallery-client-doc` — slim leftover to deploy + live post
20. [ ] `image-original-recrop-cors-doc` — point leftover at minio-cors checks

## C. Org (code / dry scripts)

21. [x] `org-vary-beta-avatar-unit` — dry assert for avatar preset rotation (org PR)
22. [ ] `org-news-seed-governing-members` — dry seed helper for governing post
23. [ ] `org-support-contact-feedback-assert` — contact → admin tickets vitest
24. [ ] `org-openapi-support-contact-schema` — keep OpenAPI honest if fields change
25. [ ] `org-csrf-report-mode-env-comment` — stack.env.example comment only
26. [ ] `org-retention-worker-spike-doc` — short design note (no prod sweep)

## D. Listen / Studio / Discover polish

27. [ ] `home-news-fromTahti-story` — assert Finnish `fromTahti` when locale=fi
28. [ ] `admin-news-cover-preview` — thumbnail when `imageUrl` set
29. [ ] `help-hub-feedback-nav` — Help hub surfaces feedback entry
30. [ ] `upcoming-events-story-autoplay-note` — Storybook idle auto-advance note
31. [ ] `radio-overlay-story-marquee` — Storybook long-title state
32. [ ] `channel-blocks-empty-cta-regression` — keep empty CTA lock if fragile

## E. E2E / Storybook / CI

33. [ ] `e2e-upcoming-events-idle-advance` — vitest fake timers (prefer over flaky e2e)
34. [ ] `e2e-help-hub-feedback-visible` — Help Center feedback entry
35. [ ] `storybook-play-census-ci` — carry if still open
36. [ ] `axe-help-feedback-route` — `/help/support` in axe suite if needed
37. [ ] `view-catalog-help-feedback-row` — VIEW-CATALOG if surface changes
38. [ ] `ci-journeys-timings-drift-watch` — note when to refresh timings.json

## F. Hygiene folds

39. [ ] `fold-next-50k-shipped-rows` — INDEX + map after 50k merges
40. [ ] `fold-admin-support-mail-ops-only` — IMAP/ops-only leftover
41. [ ] `fold-seo-artist-deploy-leftover` — post-deploy QA only
42. [ ] `fold-listings-news-opening-post` — admin-auth live leftover wording
43. [ ] `fold-selects-rotation-live-only` — prod confirm only
44. [ ] `sync-perf-ux-50l` — CDN/cover apply stay flagged
45. [ ] `sync-auth-refresh-50l` — raw-fetch progress; prefer-tokens still off

## G. Ops DX (dry only)

46. [ ] `tahti-ops-vary-beta-avatars-help` — document dry avatar pass
47. [ ] `tahti-ops-news-seed-dry` — dry helper/docs for news seed
48. [ ] `beta-content-cleanup-dry-extend` — extend dry-list if gaps remain

## H. Leaf sync + map

49. [ ] `mark-next-50k-partial-carry` — live/ops stay on INDEX leaves
50. [x] `index-next-50l-row` — INDEX row for this file

## Leftovers (not this PR)

- Live/ops: public-cover apply, CDN Cache-Control, SEO curl, IMAP, gallery deploy,
  Android keystore, desktop hardware, Selects Fill→Replace on prod.
- Owner-pick DECISIONS: board track-edit, embed downloads, channel redesign,
  visualizer pick, pulseforge.
- Auth flag rollout still owner go-ahead.
