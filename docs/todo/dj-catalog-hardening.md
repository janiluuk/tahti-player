# DJ catalog and mobile playback

**Status:** partial

Desktop library key notation (musical, Camelot, Open Key), mixable-track search on the existing smart-playlist evaluate command, tap tempo, half/double BPM, a Prepare playlist (`P`), and copying the last listening session as a tracklist. Mobile: lock-screen seek and stop, reload a failed stream when the network returns, and safe-area padding on the shell and drawers. The user manual page is `packages/docs/user-manual/desktop/mixing.md`.

Hot cues (eight slots, set at the playhead, jump, clear with undo, waveform markers, in the backup), an analysis energy rating 1-10 (column, sort, smart-playlist field) and the beatgrid's first beat (estimated, drawn as bar lines, editable with undo) are in (`local_library/hot_cues.rs`, migration `0025`). Importers write cues through `hot_cues::write_hot_cues`.

Still open: Rekordbox/Serato/Traktor collection import. Not verified: energy and first-beat accuracy on real music (synthetic signals only), hot cue jumps in the running desktop app. Real-library check of mixable results is still manual.
