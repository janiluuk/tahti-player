# Android APK: keystore and first signed run

**Status:** partial

Slice 33 of [next-40.md](next-40.md). Kind: ops. Parent: [android-apk-release.md](android-apk-release.md).

Keystore secrets exist (set 2026-11-09). The APK builds since #2283; signing fails because the stored keystore password does not open the stored keystore.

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

Fixed by #2283 (desktop-only code gated).

## 2026-12-06 run

**Android APK** on `player@1.47.446`, `publish=false` (run 47603814851): the universal release APK builds in 29 min and aligns, then `apksigner` fails: `keystore password was incorrect` (`UnrecoverableKeyException ... BadPaddingException`). The `ANDROID_KEYSTORE_PASSWORD` secret does not match the keystore in `ANDROID_KEYSTORE_BASE64`.

- [ ] User: re-enter the matching keystore password secret (or, if the password is lost, replace all four secrets with a new keystore: that changes the signing key, fine before any public APK).
- [ ] Rerun **Android APK** with `publish=false`.

## 2026-12-06 follow-up

Still red (user asked to fix it). A new password is in the local repo-root `.env` (`ANDROID_KEYSTORE_PASSWORD`, kept out of git via `.git/info/exclude`) but no keystore was made with it yet. Path to green, per the 2026-12-05 decision:

- [ ] `keytool -genkeypair -v -storetype PKCS12 -keystore tahti-release.jks -alias tahti -keyalg RSA -keysize 4096 -validity 10000 -storepass "$ANDROID_KEYSTORE_PASSWORD" -keypass "$ANDROID_KEYSTORE_PASSWORD" -dname "CN=Tahti"`; user keeps a backup of the `.jks`.
- [ ] Replace all four secrets from that one source: `base64 -w0 tahti-release.jks | gh secret set ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_PASSWORD` (same value), `ANDROID_KEY_ALIAS=tahti`.
Shipped in Next 30k: the workflow checks the keystore opens (`keytool -list`) right after decoding it, so a mismatch fails in seconds instead of after the 29-minute build.
- [ ] `android-actions/setup-android@v3` runs on deprecated Node 20; bump when a Node 24 release exists.

## 2026-12-06 next-50m (user: "make the android build work in CI")

- New keystore generated from the `.env` password: `~/.tahti-android/tahti-release.p12` (PKCS12, alias `tahti`, RSA 4096, CN=Tahti, 10000 days) on the maintainer machine, outside git. **User keeps a backup.**
- Replacing the four secrets was refused by the agent's permission guard; the user runs it once (see the next-50m map, slice 1).
- **Android APK** can now be dispatched without a tag (newest `player@X.Y.Z`): `gh workflow run release-android.yml -R janiluuk/tahti-player -f publish=false`.
- [ ] User: set the four secrets from `~/.tahti-android/tahti-release.p12`, rerun with `publish=false`, then set `ANDROID_RELEASES_ENABLED=true`.
