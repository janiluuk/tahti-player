# track-visualizer-video-editor.md

**Status:** blocked

**Blocker:** Blocked on PulseForge licence/port decision (README claims MIT but no LICENSE file).

## What

A full-screen editor in tahti-web where a user makes an audio-reactive visualization video for one of their tracks. It builds on [PulseForge](https://github.com/TheAwaken1/PulseForge) and brings its features into Tahti.

Added to the roadmap 2026-09-26 at the user's request. Nothing is built or designed yet.

## What PulseForge brings (from its README, 2026-09-26)

- Stack: React + TypeScript, Vite, Zustand, PixiJS 8 / WebGL, Web Audio API with a custom FFT, Transformers.js Whisper, Tauri 2, and a Pinokio launcher. This lines up closely with tahti-web and the Tauri desktop app.
- Quick "Brand Visualizer" flow: background, logo and track, then a preview.
- Advanced layer editor: background, logo, spectra, particles, shaders, text, lyrics and spectrogram layers. Effects include bloom, colour grade, beat pixelate, glow, pulse, shake, chromatic aberration and vignette. Reactions can target the full mix, bass, mids, highs or detected beats.
- Lyrics: `.lrc` import, auto-timed `.txt`, Whisper alignment or transcription (local, or the OpenAI API).
- Deterministic, frame-perfect MP4 export (720p to 4K) from offline audio analysis.
- The project format is a JSON document: resolution, fps, assets by reference, an ordered layer stack, effects and audio. The README calls this JSON its only stable integration surface. There's no HTTP API.

## Open questions (decide before building)

- **Licence:** the README says MIT, but GitHub's API detects no licence file. Confirm before copying any code; ask the author to add `LICENSE` if needed.
- **Port vs vendor vs fork:** port the renderer and layers into a `@tahti-player/*` package, or vendor/fork it as-is? tahti-web UI rules still apply: chrome must use `@tahti-player/ui` components with Storybook stories.
- **Export path in the browser:** PulseForge writes MP4s through its local server into `output/`. For tahti-web, the options are WebCodecs + an MP4 muxer, ffmpeg.wasm, or a native (Tauri) path on desktop. Server-side rendering on the worker is a further option, with a cost and queue impact.
- **Where videos go:** download only, or upload to MinIO and attach to the track/release (would need `../tahti-org` API and schema changes; don't invent the shapes - inspect first).
- **Whisper:** is local Transformers.js Whisper acceptable (model download size, WebGPU availability)? The OpenAI API option needs a key and a privacy decision.
- **Entry point:** likely an action on the Studio sound page next to the existing editor routes (`/studio/sounds/$id/editor`, `/studio/editor`). Needs a design call.

## Licence and port/vendor findings (2026-09-27)

Checked with the GitHub API; no code was copied.

- **Licence:** the README ends with "## License — MIT", but the repo still has no `LICENSE` file and GitHub reports no licence. There are 11 commits: 10 by the Pinokio account and 1 by "gepeto" (an agent), so the copyright holder is the README's author (@TheAwakenOne619). MIT code can go into this AGPL-3.0-only repo if its copyright and permission notice is kept. **Before copying anything,** ask the author to add a `LICENSE` file (or confirm MIT in an issue we can link), and record the notice in a `THIRD_PARTY_NOTICES` entry plus a header on each ported file.
- **What the code is:** `app/` is a Vite + React 18 + Zustand + PixiJS 8 app with a Tauri 2 shell (about 620 KB of TypeScript). The parts worth reusing are self-contained modules: `audio/` (RealtimeAnalyzer, OfflineAnalyzer, BeatDetector, log bins, smoothing), `layers/` (14 layer types, 16 GLSL shader presets), `effects/` (10 post effects + registry), `renderer/` (PixiApp, SceneManager, ResourceManager), `project/` (JSON schema and persistence, `PROJECT_FORMAT.md`), `utils/lrc.ts` and `lyricsAlignment.ts`, and a Whisper worker on Transformers.js. The UI (`ui/`, 26 KB `LayersPanel`, inline styles plus a 25 KB `global.css`) doesn't fit tahti-web's rule that UI comes from `@tahti-player/ui`.
- **Export as built:** two paths. Desktop: the Tauri command `start_export` / `write_export_frame` pipes raw RGBA frames into a system `ffmpeg` process (`src-tauri/src/ffmpeg.rs`), which is deterministic and frame-perfect. Browser: `canvas.captureStream()` + `MediaRecorder` in real time (not deterministic), saved through the local dev server's `/api/save-export`. Neither uses WebCodecs.
- **Dependencies it would add to tahti-web:** `pixi.js` 8 (tahti-web renders visuals with `three` today) and `@huggingface/transformers` (only for lyrics transcription).

**Recommendation: port, don't vendor or fork.** Port `audio/`, `layers/`, `effects/`, `renderer/` and `project/` into a new `@tahti-player/visualizer-studio` package (logic only, MIT headers kept), and build the editor UI fresh from `@tahti-player/ui` with stories. A git fork or vendored copy would bring its UI, CSS and Pinokio launcher, and it would drift. Export: port the ffmpeg frame pipe into the player's Rust side for the desktop app (it already bundles Tauri; ffmpeg must be found or bundled). On the web, use WebCodecs + an MP4 muxer, keeping MediaRecorder as a fallback. Keep the PulseForge project JSON compatible so projects move between the two apps. Leave Whisper for a later phase (model download size).

Still the user's call: whether to go ahead once the licence is confirmed, and whether PixiJS alongside three.js is acceptable in tahti-web's bundle (lazy-loaded with the editor route, so it doesn't touch initial JS).

## WebCodecs export spike (2026-12-02)

Done outside the app (a throwaway page plus a Playwright runner; no code in the repo). Setup: a fixed 30 s, 48 kHz stereo clip synthesised from a seeded generator (kick, bass, hats, pad); offline analysis per frame (2048-point FFT, 64 log bands, RMS, decay smoothing); each frame drawn on a 1920×1080 `OffscreenCanvas` (2D: gradient, 64 bars, pulsing circle, 120 particles, timecode); `VideoFrame` with timestamp `f × 1e6 / 30`; `VideoEncoder` H.264 High `avc1.640028`, 8 Mbit/s, 30 fps, keyframe every 2 s, back-pressure at `encodeQueueSize > 4`; `AudioEncoder` AAC-LC `mp4a.40.2` 192 kbit/s (Opus when AAC is not offered), 1024-frame `AudioData` blocks; muxed with `mp4-muxer` 5.2.1 (`fastStart: 'in-memory'`, `ArrayBufferTarget`). Machine: Apple M1 Pro, 32 GB, macOS 26.6.1.

| Run | Encoder | Export time (in page) | Video stage | Audio stage | File | Browser process tree RSS (idle → peak) | Largest single process | JS heap peak |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Headless Chrome 158, `prefer-hardware` (3 runs) | H.264 + AAC | 5.5 s | 4.6 s | 0.3 s | 24.7 MB | 635 → 1252-1280 MB | 537-547 MB | 101 MB |
| Headless Chrome 158, `prefer-software` (2 runs) | H.264 + AAC | 5.8 / 7.3 s | 5.0 / 6.4 s | 0.3 s | 24.3 MB | 632 → 1221-1408 MB | 578-706 MB | 100-104 MB |
| Playwright Firefox 155 (headless, 1 run) | H.264 + Opus (no AAC encoder) | 5.7 s | 4.8 s (3.6 s of it drawing) | 0.3 s | 18.1 MB | 1019 → 1217 MB | 513 MB | n/a |

- About 5.5× faster than real time for 30 s at 1080p30; analysis of the clip is 0.5 s, Canvas 2D drawing about 0.2 s in Chrome. Memory added by the export is about 0.6-0.8 GB across Chrome's processes, most of it outside the JS heap (encoder and frame buffers); the finished file is held in memory until saved, so a 4K or long export should stream to a file (`FileSystemWritableFileStream` target) instead of `ArrayBufferTarget`.
- **Deterministic:** the rendered pixels (SHA-256 of frames 0, 450, 899) matched on every Chrome run, and the decoded video of two hardware runs had the same MD5 (`ffmpeg -f md5`). Files differed only in about 10 header bytes, the MP4 creation/modification times the muxer stamps; zero or fix those for byte-identical output. Hardware and software encodes differ from each other, so determinism holds per encoder, not across machines.
- `ffprobe`: H.264 High 1920×1080, 900 frames, 30.000 s; AAC-LC 48 kHz stereo, 30.08 s (encoder priming/padding; trim with an edit list if it matters). Plays and decodes cleanly with ffmpeg.
- **Browser support, tested here:** Chrome 158 (H.264 + AAC, hardware and software) and Playwright's Firefox 155 build (H.264 + Opus; AAC encoding is not offered). **Not tested:** Safari/WebKit (no WebKit build on this machine), Edge, mobile browsers, Linux/Windows. Plan for an Opus fallback in MP4 and a feature check (`VideoEncoder.isConfigSupported`, `AudioEncoder.isConfigSupported`) before offering export.
- Not measured: a WebGL/PixiJS layer stack (the 2D scene is cheap, so a heavy shader stack will dominate the frame time), 60 fps or 4K, and a mid-range phone.

## Plan (draft)

- [ ] Resolve the licence and the port/vendor decision. **2026-09-27:** findings and a port recommendation above; waiting on a `LICENSE` file from the author and the user's go-ahead.
- [ ] Spike: render one PulseForge-style layer stack with PixiJS from a Tahti track (stream URL through Web Audio), full screen, with play/pause.
- [ ] Editor UI: full-screen shell, layer list, per-layer properties and presets, all from `@tahti-player/ui` with stories.
- [ ] Save and load projects (PulseForge-compatible JSON), stored locally at first.
- [ ] Lyrics layer and Whisper alignment (optional phase).
- [ ] Upload the finished video and attach it to the track (needs a `../tahti-org` API change and the user's go-ahead).

## Related

- The existing player visualizers live in `packages/tahti-web/src/components/ChannelVisualizer.tsx` and `AudioEngine.tsx`.
- [`audio-editor-waveform-screenshot.md`](audio-editor-waveform-screenshot.md) covers the audio editor, which is a separate feature.

## Decision (user, 2026-12-05)

Write our own layers on PixiJS; do not port PulseForge. No licence needed. Start with the one-layer spike.
