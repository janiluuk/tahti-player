# Auth cookie → token cutover

Build flags and local overrides for moving browsers off the legacy session
cookie onto JWT access tokens + the refresh cookie. Detail and history:
[`docs/todo/auth-refresh-tokens.md`](../../../docs/todo/auth-refresh-tokens.md).
Code: `src/lib/authTokenPreference.ts`, `src/api/client-request.ts`,
`src/api/client-auth.ts`. Mock e2e: `e2e/use-cases-auth-prefer-tokens.spec.ts`.

## Flags (both off by default)

| Flag | Build env | localStorage override | Effect |
| --- | --- | --- | --- |
| Prefer tokens | `VITE_AUTH_PREFER_TOKENS=1` | `tahti.auth.preferTokens` = `1` / `0` | Bearer first; on 401 retry once with the session cookie |
| Drop cookie | `VITE_AUTH_DROP_COOKIE_SESSION=1` | `tahti.auth.dropCookieSession` = `1` / `0` | Only while prefer-tokens is on: no cookie retry; `/me` skipped without an access token |

LocalStorage wins over the build flag. Clear the key (or set `null` via
`setPreferTokenAuth` / `setDropCookieSession`) to return to the build default.

## Rollout order (owner go-ahead each step)

1. **Beta prefer-tokens** — ship a beta build with `VITE_AUTH_PREFER_TOKENS=1`. Watch `/api/auth/me` and API 401 rates for a day. Visitors keep working via the cookie fallback.
2. **Beta drop-cookie** — add `VITE_AUTH_DROP_COOKIE_SESSION=1` on beta only after step 1 is calm. Anyone with only a legacy cookie signs in once more.
3. **Production prefer-tokens** — same as step 1 on production.
4. **Production drop-cookie** — same as step 2 on production.
5. **Remove the cookie path** — delete the retry / legacy session branch in `requestJson` and `/me` once every client is on tokens (separate change; not this doc).

## Rollback

- Prefer-tokens only: rebuild without `VITE_AUTH_PREFER_TOKENS`, or set
  `localStorage['tahti.auth.preferTokens'] = '0'` for one session.
- Drop-cookie: clear `tahti.auth.dropCookieSession` or rebuild without
  `VITE_AUTH_DROP_COOKIE_SESSION`. Prefer-tokens can stay on.
- Raw `fetch` call sites still send cookies until the allowlist shrinks
  (`raw-fetch-eslint-ban-new` / next-50f `raw-fetch-allowlist-shrink`).

## Local smoke

```bash
# Prefer-tokens + cookie fallback (mock app)
# In DevTools: localStorage.setItem('tahti.auth.preferTokens','1')
pnpm --filter @tahti-player/tahti-web exec playwright test e2e/use-cases-auth-prefer-tokens.spec.ts
```
