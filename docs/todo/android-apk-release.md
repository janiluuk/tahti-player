# Streamlined Android APK release

**Status:** partial

## Done

- [x] `tahti-ops desktop android release [--target …]` (`pnpm build:android:release`): build, zipalign, apksigner sign and verify, APK and `.sha256` in `artifacts/android`; clear errors for missing signing variables, keystore, SDK, build-tools and NDK; `--dry-run`.
- [x] `.github/workflows/release-android.yml`: manual (`workflow_dispatch`) or reusable (`workflow_call`) build of an existing `player@X.Y.Z` tag, artifact upload, publish to the GitHub Release only when asked.
- [x] `release-player.yml` calls it after the desktop release when `ANDROID_RELEASES_ENABLED` is `true` (replaces the disabled inline job).
- [x] Docs in `packages/tahti-ops/README.md`; unit tests in `packages/tahti-ops/src/android-release.test.ts`.

## Left

- [ ] Add the repository secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`) and run **Android APK** once on a real tag. Blocked on the release keystore (owner).
- [ ] A real local signed build on a machine with the SDK, NDK and keystore.
- [ ] Set `ANDROID_RELEASES_ENABLED=true` once the manual run works.

## Unsigned CI vs keystore (next-50i / 30k)

Desktop-only Rust gates (`#[cfg(desktop)]`) keep the Android APK workflow compiling without a keystore. Unsigned/debug CI can stay green; the signed release path above still needs owner secrets + one real tag run.

Next 30k: the Android APK workflow runs `keytool -list` right after decoding `ANDROID_KEYSTORE_BASE64`, so a password/keystore mismatch fails in seconds instead of after the full release build.
