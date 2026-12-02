# Soulseek add-on (desktop only)

Settings → Add-ons → Import → **Soulseek**. Rendered only in the desktop app
(`hasNativePlayer()`); the browser cannot open the TCP connections Soulseek
needs, and Tahti servers never relay searches or peer-to-peer traffic.

## Configure lifecycle

Host-rendered, per `docs/DECISIONS.md` (2026-10-05) and
`lib/configureLifecycle.ts`: settings → **Test connection** → **Save** →
**Enable**. Save waits for a passing test of the values on screen; any edit
asks for a new test. Enable waits for saved settings that passed a test in
this dialog. Saving a different username or password turns the add-on off.

## Native bridge

`TahtiNativeLibrary.soulseek` (`lib/native-library/soulseek.ts`), wired in
`packages/player/src/main.tsx` to `packages/player/src-tauri/src/soulseek.rs`:

| Command                    | Does                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------ |
| `soulseek_settings_get`    | Username, listen port, enabled, whether a password is saved                                |
| `soulseek_settings_save`   | Saves; password goes to the OS keychain, the rest to `soulseek.json` in the app config dir |
| `soulseek_set_enabled`     | Refuses without a saved username and password                                              |
| `soulseek_test_connection` | Signs in to `server.slsknet.org:2242` once (Login, code 1) and disconnects                 |

The test returns `{ ok: true } | { ok: false, error }`; `error` is a code
(`invalid-password`, `invalid-username`, `rejected:<reason>`, `unreachable`,
`timeout`, `protocol`, `missing-credentials`, `keychain:<message>`) that
`soulseekTestError` maps to copy. The Soulseek server registers an unknown
username on first sign-in and signs out other sessions of the same user.

Search, download and import into the native library are later slices
(`docs/todo/desktop-pro-library.md`, Phase 7).

## Store listing

The card is an in-app add-on, not a marketplace zip, so there is no
`tahti-registry` row; see `docs/agent/REGISTRY.md`.
