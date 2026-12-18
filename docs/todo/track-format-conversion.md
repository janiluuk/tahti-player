# Convert tracks to a lower format

**Status:** partial

Request (2026-12-16): in the desktop app, convert tracks to a lower format. In the web app, encode in the browser. Example: WAV is offered as FLAC, MP3 320 or AAC.

## Rule

Only offer targets that are a lower tier than the source. Tiers: uncompressed (`wav`, `aiff`) > lossless compressed (`flac`) > lossy (`mp3`, `aac`, `m4a`, `ogg`). So WAV → FLAC, MP3 320, AAC; FLAC → MP3 320, AAC; lossy sources offer nothing. Shared rule: `packages/tahti-web/src/lib/audioConversion.ts`; desktop mirrors it in `local_library/convert.rs`.

## Done

- Desktop: `local_library/convert.rs` decodes with symphonia, writes FLAC (flacenc, STREAMINFO fixed to a fixed block size with a PADDING block so lofty can add tags), MP3 320 (mp3lame-encoder), and AAC via ffmpeg when installed. Writes next to the source, copies tags for FLAC/MP3, imports the result. Commands `library_convert_capabilities` and `library_convert_track`; tests in `convert_tests.rs`.
- Desktop UI: "Convert" icon button on each available track row in the library table and "Convert…" action in `TrackInspectorDialog`; hidden when the format has no lower tier. AAC is hidden with a notice when ffmpeg is missing.
- Web: "Convert…" in the track row menu on downloadable channel tracks. `WebTrackConvertDialog` loads the source via gates and `fetchPublicSoundDownload`, reads the format from the filename, decodes with `decodeAudioData`, then encodes in the browser: `flacEncoder.ts` (pure TypeScript FLAC with `VORBIS_COMMENT` title/artist/album tags, verified against `flac -t` and ffmpeg decode), lamejs for MP3 320 (with UTF-16LE ID3v2.3 title/artist/album tags via `audioTags.ts`), WebCodecs AAC-LC wrapped in ADTS for AAC.
- Storybook `Tahti/Media/TrackConvertDialog`, i18n en/fi `web.trackConvert`, What's new (Library), unit tests.

## Open

- [ ] Check AAC output in a real browser (WebCodecs `mp4a.40.2`); Chromium headless is the only checked engine. Firefox and older Safari hide AAC.
- [ ] Desktop: manual pass of the row action and the inspector action.
- [ ] Web: the signed download URL must allow a cross-origin `fetch`; not verified against production.

## Known limits

- AAC on desktop needs ffmpeg on the machine (no pure-Rust AAC encoder).
- Browser FLAC is 24-bit, fixed 4096-sample blocks, no MD5 in STREAMINFO.
