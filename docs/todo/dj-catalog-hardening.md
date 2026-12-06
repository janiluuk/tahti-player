# DJ catalog and mobile playback

**Status:** partial

Desktop library key notation (musical, Camelot, Open Key), mixable-track search on the existing smart-playlist evaluate command, tap tempo, half/double BPM, a Prepare playlist (`P`), and copying the last listening session as a tracklist. Mobile: lock-screen seek and stop, reload a failed stream when the network returns, and safe-area padding on the shell and drawers. The user manual page is `packages/docs/user-manual/desktop/mixing.md`.

Hot cues (eight slots, set at the playhead, jump, clear with undo, waveform markers, in the backup), an analysis energy rating 1-10 (column, sort, smart-playlist field) and the beatgrid's first beat (estimated, drawn as bar lines, editable with undo) are in (`local_library/hot_cues.rs`, migration `0025`).

Rekordbox XML, Traktor NML and Serato (`_Serato_` folder: database V2, crates, `Serato Markers2` cues in MP3/AIFF/WAV/FLAC tags) collection import ship through the iTunes import pipeline (Settings → Library). Playlist files from Native Instruments through Pioneer (M3U, M3U8, PLS, Traktor `.nml`, Rekordbox XML, VirtualDJ `.vdjfolder` and `database.xml`, or a folder of them) use the same pipeline via Import playlist files. Imported hot cues on pads A-H go through `dj_cues::store_imported_cues` into `hot_cues::write_hot_cues` with `FillEmptySlots`, so cues set in Tahti win and a re-import writes nothing; the result reports stored and skipped cues.

Memory cues and saved loops (any number per track, `local_library/memory_cues.rs`, migration `0026`) are stored by the same importers (one per position, so a re-import adds nothing), listed under the hot cues in the track details with jump, loop playback, add at the playhead and remove with undo, and carried in the backup.

Saved loops follow the audio element clock via `requestAnimationFrame` (with a tight overshoot window) instead of the throttled progress store. Fixture coverage: Traktor/Rekordbox/Serato unit paths plus empty playlist NML edge (next-50k `tracklistImport.test`). Not verified on hardware: energy and first-beat accuracy on real music (synthetic signals only), hot cue jumps and loop feel in the running desktop app, the DJ importers against real exports. Real-library check of mixable results is still manual.
