# DJ catalog and mobile playback

**Status:** partial

Desktop library key notation (musical, Camelot, Open Key), mixable-track search on the existing smart-playlist evaluate command, tap tempo, half/double BPM, a Prepare playlist (`P`), and copying the last listening session as a tracklist. Mobile: lock-screen seek and stop, reload a failed stream when the network returns, and safe-area padding on the shell and drawers. The user manual page is `packages/docs/user-manual/desktop/mixing.md`.

Rekordbox XML, Traktor NML and Serato (`_Serato_` folder: database V2, crates, `Serato Markers2` cues in MP3/AIFF/WAV/FLAC tags) collection import ship through the iTunes import pipeline (Settings → Library). Their cue points are parsed but handed to `dj_cues::store_imported_cues`, which accepts and drops them until the hot-cue store exists; wire that one function to it.

Still open: hot-cue storage (and wiring `store_imported_cues`), beatgrid, energy. Real-library check of mixable results and of the three importers against real exports is still manual.
