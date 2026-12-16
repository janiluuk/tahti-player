# Desktop app vs web app gap map (2026-12-14)

**Status:** open

## Architecture baseline

`packages/player/src/main.tsx` mounts `tahti-web` (`mountTahtiApp`) inside the Tauri 2 webview and injects native bridges onto `globalThis`:
`__TAHTI_NATIVE_CAPABILITIES__`, `__TAHTI_NATIVE_LIBRARY__`, `__TAHTI_NATIVE_MCP__`, `__TAHTI_NATIVE_MPD__`, `__TAHTI_NATIVE_JAM__`, `__TAHTI_NATIVE_DISCORD__`, `__TAHTI_NATIVE_UPDATER__`, and `__TAHTI_NATIVE_AUTH_STORAGE__`.

Core Listen, Discover, Channel, Library (cloud), Studio, Governance, and Admin views are 100% shared. Every gap below is a verified capability or UX difference between `packages/player` + `src-tauri` and browser `packages/tahti-web`.

---

## 1. In Desktop app, missing in Web app

### Inherently native (keep desktop-only, document clearly in UI)
- **Local file library & filesystem tools** (`DesktopLibraryPanel`, `/library/files?kind=local`): watched folders, OS file/folder pickers, native drag-and-drop paths, reveal in Finder/Explorer, audio tag writing (`tag_writer`), file organization (`organize`), duplicate file hashing, SQLite backup/restore, artwork backfill, missing-track relinking.
- **Native desktop integrations** (`IntegrationsPanel` → Desktop app section):
  - **Soulseek P2P** search and download (`SoulseekAddonCard`, `soulseek_session.rs`).
  - **Provider set-to-native-library downloads** (`provider_import.rs`).
  - **MPD server** (`mpd/`) for external MPD clients.
  - **MCP server** (`mcp/`) for local AI/tool control.
  - **LAN Tahti Jam HTTP server** (`http_api/`, serves `/remote` phone controller on LAN ports 4120–4129). *(Web has cloud `/jam/$code` sessions instead.)*
  - **Discord Rich Presence** (`discord/`).
- **OS keychain & native updater**: refresh tokens stored in OS keychain (`auth_keychain.rs`); Tauri auto-updater (`desktopUpdater.ts`, `tauri-plugin-updater`); persistent window geometry (`tauri-plugin-window-state`).

### Bridgeable on Web (product/UX parity gaps)
- [ ] **Web DJ / catalog tools for cloud & Studio tracks**: BPM/key/loudness analysis, hot cues, memory cues, beatgrid/first-beat editor, mixable-tracks matcher, and smart playlists (`HotCuePads`, `MemoryCueList`, `FirstBeatEditor`, `MixableTracksSection`, `SmartPlaylists`) currently gate on `getNativeLibrary()?.analysis` and only work on desktop local files. Decide which ones should also work on cloud/Studio tracks in the browser.
- [x] **Playlist import/export on Web**: browser-side `.m3u`/`.m3u8` importer in Studio → Collections (`WebM3uImportDialog` + `m3uPlaylistImport.ts`) matches entries against Studio sounds and creates a Tahti cloud playlist. (iTunes/Rekordbox/Traktor/Serato/Engine XML/DB imports stay desktop-only.)
- [ ] **Web offline listening**: the web app installs (192/512/maskable icons) and shows an offline page when a load fails (2026-12-15); it does not cache the app or music for offline use.
- [ ] **Clearer web discoverability of desktop-only features**: On web, `/library/local` silently redirects to `/library/favorites` and desktop integrations disappear from Settings without explaining what the desktop app adds. Decide if a subtle "Get the desktop app" note belongs in Library → Files / Settings → Integrations. Blocked on a download page: tahti-web has no desktop download route and there is no public desktop release yet (2026-12-15).

---

## 2. In Web app (or expected of a desktop app), missing or degraded in Desktop

- [ ] **No OS deep-link handler (`tahti://` / Universal Links)**: `packages/player/src-tauri/src/lib.rs` does not register `tauri-plugin-deep-link`. OAuth callbacks, email verification links, and shared `tahti.live` links open in the system browser instead of handing back to the desktop app.
- [ ] **No system tray or background playback**: Closing the window exits the app; there is no tray icon, minimize-to-tray, or tray playback controls.
- [ ] **No global media / keyboard shortcuts**: `tauri-plugin-global-shortcut` is not registered, so hardware media keys / global play-pause-next shortcuts rely solely on webview `navigator.mediaSession` support (inconsistent across Linux/Windows/macOS webviews).
- [ ] **macOS code signing & notarization**: `packages/player/src-tauri/tauri.conf.json` still uses `"signingIdentity": "-"` (ad-hoc signing), which triggers Gatekeeper warnings on macOS.
- [ ] **Cross-platform verification**: Linux is the only tested desktop OS; macOS and Windows builds, updater flows, asset-protocol local playback, and keychain fallback still need real-hardware passes (see also `library-platform-validation.md` and `desktop-release-baseline.md`).

---

## 3. Unwired / dead Rust backend code in `packages/player/src-tauri`

Registered in `packages/player/src-tauri/src/lib.rs` and exported to `bindings.ts`, but **zero callers** in `packages/player/src` or `packages/tahti-web/src`:

- [ ] **Local SQLite `history` module** (`history::init_history`, `history_record_event`, `history_fetch`, `history_delete_range`, `history_hourly_listening_time`, `history_daily_listening_time`, `history_first_play_at`, `history_top_artists`, `history_top_albums`, `history_top_tracks`): initialized on every desktop startup, never called from UI. Either wire local-library play history into `/library/history` or remove the dead Nuclear leftover.
- [ ] **`ytdlp` & `ytdlp_setup` commands** (`ytdlp_search`, `ytdlp_get_stream`, `ytdlp_get_playlist`, `ytdlp_ensure_installed`): registered in `lib.rs`, never invoked from frontend. Remove if out of scope for Tahti, or wire behind a plugin/feature flag. Checked 2026-12-15: the plugin SDK still exposes `YtdlpAPI` (`packages/plugin-sdk/src/api/ytdlp.ts`), but tahti-web never passes it a host, so `ytdlp.available` is false for every plugin in the desktop app. Needs a product call: wire a host (YouTube playback through plugins) or drop the Rust commands and the SDK API together.
- [ ] **`stream_server` (`init_stream_server`, `stream_server_port`), `logging::get_startup_logs`, `commands::is_flatpak`**: initialized/registered in `lib.rs` with zero frontend callers. `stream_server` is the yt-dlp stream proxy (binds `127.0.0.1:9100-9109`, adds a browser User-Agent for YouTube CDN URLs); nothing else in Rust uses it, so it goes or stays with the yt-dlp call above. Wire `get_startup_logs` into Settings → About / Diagnostics if useful for bug reports.
