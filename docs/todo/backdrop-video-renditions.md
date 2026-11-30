# Background videos: device-friendly copies and video effects

**Status:** partial

Requested 2026-11-30: scale uploaded background videos so they play well on every device, and add Three.js video visualizers that can enhance the video, with or without audio reaction.

## Contract

For an uploaded video `K` under `channel-backdrops/`, the tahti-org worker writes `K.h720.mp4` and `K.h1080.mp4`: H.264, yuv420p, no audio, at most 30 fps, faststart. It also writes `K.poster.jpg`. Clients derive these URLs from the public URL of the original.

## tahti-player (branch `feat/backdrop-video-renditions`)

- `src/lib/backdropVideo.ts`: `<source>` order, which is the copy for the screen (1080 only on wide screens with fast, non-saving connections), then 720, then the original. Also the poster URL. Only plain public URLs on `MEDIA_ORIGIN` are rewritten. A missing copy falls through to the next source.
- `components/BackdropVideo.tsx`: shows the poster, pauses when off screen or in a background tab, and draws the optional effect. Used by `ChannelPageBackdrop`, `EntitySocialHeader` and `ChannelBackdropCard`. The designer's own preview (`VideoOrImageField`) still plays the local file.
- Video effects: `lib/videoEffects.ts` (stored as a `videofx:<ID>` key in `visualSettings`, so no API change is needed), `plugins/videoEffects/shaders.ts`, and `components/visuals/VideoEffectCanvas.tsx`. The canvas is one full-screen shader quad over a `VideoTexture`, capped at 30 fps with pixel ratio 1, and renders only while visible.
  - Effects: Chroma drift, Kaleidoscope, Mosaic, Edge glow, Liquid.
  - Audio reaction uses the player analyser (`lib/audioLevel.ts`, shared with `ThreeVisualizer`). When it is off, the effect runs a slow idle motion.
  - Effects are skipped for reduced motion and for videos hosted outside Tahti, because the CDN sends CORS headers and other hosts may not.
- Channel Designer: `VideoEffectControls` sits below the background video field (effect, intensity, speed, audio reaction).

## tahti-org (branch `feat/backdrop-video-renditions`, worktree `../tahti-org-videos`)

- `/api/me/channel/video-background/complete` checks the size and queues `transcode-backdrop-video`. The worker job (transcode lane) writes the copies, and the `backdrop-video-backfill` subtask in `media-daily-sweeps` handles existing videos.

## Left

- [ ] Review, push and open PRs in both repos; deploy tahti-org.
- [ ] Check on a real phone (iOS Safari, Android Chrome) that the 720 copy plays inline and the effects hold 30 fps.
- [ ] Sound and collection gallery backgrounds that use `videoBackgroundUrl` outside `channel-backdrops/` are not transcoded yet.
