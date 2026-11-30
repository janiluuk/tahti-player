# iTunes XML import: preview and commit dialog

**Status:** open

Slice 20 of [next-40.md](next-40.md). Kind: build. Parent: [desktop-pro-library.md](desktop-pro-library.md).

The native parser (#177) has no UI yet.

## Scope

- [ ] Add Settings → Library → Import iTunes library: pick the XML, show a preview with counts (tracks found, resolved, missing, unsupported format) before anything is written.
- [ ] Ask for a path remap when the old drive or root prefix does not exist; store the confirmed mapping.
- [ ] Report unresolved tracks in a list instead of dropping them; re-import is idempotent.

## Done when

Dialog story and a test with the Unicode-path fixture; commit changes nothing until confirmed.
