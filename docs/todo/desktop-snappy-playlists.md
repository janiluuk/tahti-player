# Desktop library: snappy lists and playlist files

**Status:** partial

Settings → Library imports playlist files from Native Instruments through Pioneer (M3U, M3U8, PLS, Traktor `.nml`, Rekordbox XML, Rekordbox unencrypted `master.db` / Pioneer Library folder, VirtualDJ `.vdjfolder` and `database.xml`, Engine DJ’s `m.db` / Engine Library folder, and a folder of those, keeping subfolders). The track list runs its count and its page at the same time, catalog rows isolate their paint, and Artists / Albums / Folders (and other) facet lists virtualize once they grow past a few dozen rows.

Left: a scroll check in the release desktop app on this machine.

## Scroll harness (next-50i)

`tahti-ops` / desktop release scroll harness from next-50e (`desktop-release-scroll-harness`) covers virtualized facet frame timing. Extend that harness when re-checking release scroll; do not invent a second runner.
