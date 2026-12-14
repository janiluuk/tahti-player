# Next 100m batch (2026-12-14)

**Status:** partial

Stacked on Next 100l (branch `feat/next-100m` in tahti-org and tahti-player, each based on `feat/next-100l`).

Shipped:

- Governance meeting notice email in each member's `uiLocale`: Helsinki time written out (`ti 12.1.2027 klo 18.00 (Suomen aikaa)` / `Tue 12 Jan 2027, 18:00 (Helsinki time)`) instead of a UTC ISO string, meeting kind in words instead of `GENERAL`, agenda escaped.
- Social sign-up language: `/api/auth/oauth/:provider/start?uiLocale=en|fi` rides in the signed state cookie; a newly created account stores it and gets its verification email in it. tahti-web adds it from `signUpUiLocale()` (shared with password sign-up).
- OpenAPI: `openApiMediaResponse(mediaType)` documents non-JSON bodies; 18 routes (OG pages, sitemaps, RSS, iCalendar, press kit zip, add-on bundle). Success-schema gaps 173 → 155.

## Left

1. [ ] Remaining OpenAPI success schemas (155): JSON routes that send Prisma rows need a real DTO each; binary routes that stream (`/api/me/sound/:id/editor/stream`, radio submission audio, cover proxies) set their type in a helper the codemod cannot see.
