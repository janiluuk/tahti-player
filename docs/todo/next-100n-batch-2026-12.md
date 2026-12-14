# Next 100n batch (2026-12-14)

**Status:** partial

One tahti-org PR (branch `feat/next-100n`) and one tahti-player PR (branch `feat/next-100n`).

Shipped:

- Account deletion requests notify every board member (`SUPPORT_TICKET` notice to `/admin/moderation/support`), in their language.
- OpenAPI: 43 more routes document their success response (bare 204s and `{ ok: true }` routes that had no schema block, multi-line returns, small ok DTOs for radio, Selects, playback-failed, feature-request vote withdrawal, internal featured toggle). Gaps 155 → 112.
- Admin → Moderation → Radio submissions shows the submission note, so a track pulled by the missing-audio checker says why it is back.

## Left

1. [ ] Remaining OpenAPI success schemas (112): routes that send Prisma rows need a real DTO each, one at a time with the route's tests; streaming routes set their type in a helper.
