# `beta.tahti.live` 301 to the apex: runbook

Settled 2026-10-28, restated 2026-12-03 ([`docs/DECISIONS.md`](../../../docs/DECISIONS.md)): `beta.tahti.live` has no deployment of its own. It sends every request to `https://tahti.live` with a `301` until a preprod copy of production exists. `app.tahti.live` does the same.

## Where the redirect lives

| Layer | Detail |
| ----- | ------ |
| `nginx.conf` in the tahti-web container | `if ($host = beta.tahti.live)` returns `301 https://tahti.live$request_uri`. Same for `app.tahti.live` and for `X-Forwarded-Host: app.tahti.live`. |
| Nginx Proxy Manager (Pi4) | Proxy Host **#61** (`beta.tahti.live`) forwards to the same upstream as the apex (`vimage:15180`). Not the old pi4 `:15180` copy. |
| DNS | `beta.tahti.live` aliases `tahti.live`. |
| TLS | The `*.tahti.live` wildcard certificate covers it. |

## Check it

```bash
curl -sI https://beta.tahti.live/studio?x=1 | grep -iE '^(HTTP|location)'
```

Expect `HTTP/2 301` and `location: https://tahti.live/studio?x=1`. The path and query survive. Run the same for `app.tahti.live`. A `200` means NPM serves something else or points at a stale upstream; check Proxy Host #61 first.

## Why it is a redirect, not a second deployment

- One indexable origin: sitemaps, share links and OG images use the apex.
- A separate host meant a separate sign-in; one host removes that confusion.
- Anything that needs a preview environment (a real preprod, not a hostname) is a separate decision and gets its own row in `docs/DECISIONS.md`.

## Change or remove it

1. Edit the `if ($host = ...)` blocks in `nginx.conf` and the `map` above them.
2. Run `pnpm --filter @tahti-player/tahti-web test` (the deploy config tests read `nginx.conf`).
3. Deploy with `pnpm deploy:web`, then run the check above.
4. To bring a real beta back: give it its own container and port, repoint Proxy Host #61 at it, drop the `beta.tahti.live` block, and add a DECISIONS row that supersedes the 2026-10-28 one.

## Roll back a bad change to the redirect

Redeploy the previous ref ([`README.md`](README.md) → Rolling back). Nothing else holds state.
