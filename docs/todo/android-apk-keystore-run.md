# Android APK: keystore and first signed run

**Status:** blocked

Slice 33 of [next-40.md](next-40.md). Kind: ops. Parent: [android-apk-release.md](android-apk-release.md).

Keystore secrets exist (set 2026-11-09). Now blocked on Rust code that does not compile for Android.

## Scope

- [ ] Add the four `ANDROID_KEYSTORE_*` repository secrets and run **Android APK** on a real tag.
- [ ] Then set `ANDROID_RELEASES_ENABLED=true`.

## Done when

A signed APK from CI.

## Decision (user, 2026-12-05)

Agent generates a new Android release keystore and stores it as repo secrets; the user keeps a backup copy.

## 2026-12-05 run

Did not generate a new keystore: all four `ANDROID_KEYSTORE_*` / `ANDROID_KEY_*` secrets already exist (2026-11-09), and replacing them would change the signing key.
Ran **Android APK** on `player@1.47.439` with `publish=false` (run 47555374449). SDK setup now passes (the 2026-11-09 failures were there). It fails at "Build, sign and verify APK" with 11 rustc errors in desktop-only code that is not gated for mobile:
- `src/local_library/roots.rs:369, 427`: `blocking_pick_folder` (dialog plugin, desktop only)
- `src/ytdlp_setup.rs:32, 55`: mismatched types
- `src/lib.rs:238`: `tauri_plugin_process` not available on Android

- [ ] Gate these behind `#[cfg(desktop)]` (and the plugin dependency behind a desktop target in Cargo.toml), check with `cargo check --target aarch64-linux-android`, then rerun the workflow.
