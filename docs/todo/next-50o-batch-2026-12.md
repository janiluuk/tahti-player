# Next 50o (2026-12-06)

**Status:** partial

"continue with the 50 slices". The open Next 50 rows left on INDEX are live
checks or product calls, so this batch takes code-only work. One PR, one
commit per group.

## Map

A. Leaves carried on this branch
1. [x] `top-nav-keep-playing` — e2e regression, leaf folded
2. [x] `processing-status-i18n` — leaf folded

B. Raw `fetch` → `requestJson` (auth-refresh-tokens leftover: sites that call our own API)
3-8. one slice per site (listed in the PR as shipped)

C. Sweeps after Radio moved into Listen and the title-then-tabs headers
9-38. crawler (390 / 768 / 1280 px, listener + board artist): text overflow,
controls past the edge, one-word columns, heading order; axe on every route.
One slice per fixed finding.

D. Studio filter audit (studio-sounds-redesign leftover)
39-43. other Studio lists get the Tracks filter chrome where they diverge

E. Journeys for this cycle's features
44-50. radio calendar Only my shows; Open channel → calendar; `/radio?tab=` → Listen;
private pill only for private tracks; artwork-tinted header on a track page;
Listen title + radio section; Library/Discover headers

## Left

Filled in at the end.
