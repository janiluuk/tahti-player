# Next 100l batch (2026-12-14)

**Status:** partial

One tahti-org PR and one tahti-player PR (branch `feat/next-100l` in both).

Shipped:

- OpenAPI: 40 routes that answer 204 or `{ ok: true }` now document it (`openApiNoContentResponse`, shared `OkResponseSchema`); success-schema gaps 213 → 173.
- Notices in the recipient's language: add-on review, payout sent (in-app + email), membership ended.
- Emails in the recipient's language: weekly recap, membership renewal reminder (now links to Settings → Account, not the legacy `/dashboard`), account suspended / reinstated.
- Sign-up: `POST /api/auth/register` takes optional `uiLocale` (`en` | `fi`), stores it and sends the verification email in it; tahti-web sends the visitor's pick, or `fi` when the app shows Finnish on auto, else `null` (keeps following the browser). Older APIs drop the unknown field (Fastify `removeAdditional`).
- Fixed alongside: `ImageReveal` covers stuck at opacity 0 after idle/refresh (#2378), API route allowlist (#2379), rights PR typecheck (tahti-org#1254) and Storybook queue count (#2377).

## Left

1. [ ] OpenAPI: 173 routes still lack a success schema; each needs a real response DTO (Prisma rows are sent as-is, and a Fastify response schema drops fields it does not list, so add them one route at a time with the route's tests).
2. [ ] OAuth sign-ups still verify in English (the provider callback carries no app language).
3. [ ] English-only mails left: beta application/approval (board-facing / legacy beta), governance meeting notice, account deletion request (to the board).
4. [ ] Reload jump on Listen reported 2026-12-14 ("scrolls to the middle on refresh"): not reproduced on the mock app or signed-out beta; re-check signed in on beta after #2378 deploys.
