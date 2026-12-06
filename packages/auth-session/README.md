# `@tahti-player/auth-session`

Framework-free access-token holder with single-flight refresh. Used by
`tahti-web` (cookie refresh) and available to desktop/CLI hosts via storage
adapters.

## Storage adapters

| Adapter | Use |
| --- | --- |
| `createBrowserCookieStorage` | Web / Tauri webview — refresh cookie only |
| `createMemoryStorage` | Tests |
| `createNodeConfigFileStorage(path)` from `@tahti-player/auth-session/node` | Node CLI config file (`0600`); keep off the browser entry |
| `createInjectedStorage({ getRefreshToken, setRefreshToken })` | Desktop OS keychain (or any host bridge) |

Desktop: wire `createInjectedStorage` to a Tauri keychain plugin and call
`authSession.start()` so `focus` / `online` retry a pending restore after
sleep/wake. Covered by `AuthSession.restore.test.ts` (offline cold start keeps
the refresh token; focus/online after the network returns signs back in) and
the desktop cases in `packages/tahti-web/src/api/auth-session-client.test.ts`.
