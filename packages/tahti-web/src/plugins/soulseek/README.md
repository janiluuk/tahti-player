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
| `soulseek_search`          | One FileSearch; collects audio results from peers for 8 s (max 300)                       |
| `soulseek_download`        | QueueUpload → accept the peer's TransferRequest → receive the file, then import it         |
| `soulseek_cancel_download` | Stops a download by the caller's id and removes the partial file                           |

The test returns `{ ok: true } | { ok: false, error }`; `error` is a code
(`invalid-password`, `invalid-username`, `rejected:<reason>`, `unreachable`,
`timeout`, `protocol`, `missing-credentials`, `keychain:<message>`) that
`soulseekTestError` maps to copy. The Soulseek server registers an unknown
username on first sign-in and signs out other sessions of the same user.

## Search and download

Settings → Add-ons → Soulseek → **Search Soulseek** (shown once enabled) opens
`SoulseekSearchDialog`. The protocol lives in `soulseek_protocol.rs` (wire
format) and `soulseek_session.rs` (one signed-in session per search or
download: server connection, a listener on the listen port, outbound peer
connections). Peers that cannot reach the listen port are reached through
the server's ConnectToPeer + PierceFirewall. Downloads land in
`<Music>/Soulseek` (`" (2)"` suffix instead of overwriting), then go through
`local_library::import_paths`. Progress events: `soulseek://download-progress`
`{ id, received, total }`.

One session at a time (a second sign-in drops the first), so a search or
download while another runs fails with `busy`. Error codes: `disabled`,
`busy`, `query-too-short`, `server-closed`, `peer-unreachable`,
`denied:<reason>`, `timeout`, `cancelled`, `incomplete`, `listen-port:<msg>`,
`io:<msg>`, plus the sign-in codes above; `soulseekTransferError` maps them.

Tested against an in-process fake server and peer
(`soulseek_session_tests.rs`: direct and firewalled search, download, denied
upload, cancel, name collisions). Not yet tried against the real network or
in the running desktop app; no resume, no upload/sharing, no NAT port mapping.

## Store listing

The card is an in-app add-on, not a marketplace zip, so there is no
`tahti-registry` row; see `docs/agent/REGISTRY.md`.
