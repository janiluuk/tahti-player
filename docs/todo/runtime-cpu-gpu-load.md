# Runtime CPU/GPU load: the computer works hard while the site is open

**Status:** partial

Reported 2026-12-16: using the site makes the computer "go crazy" (fans, heat, lag). Earlier perf audits (`perf-ux-audit-2026-12`, `frontend-perf-audit-2`) measured load size only. This one is about steady-state work after load.

## Measurement (2026-12-16)

Method: `pnpm build:e2e-mock`, `vite preview --mode e2e-mock`, Playwright Chromium 1440×900 (swiftshader GL), 2.5 s settle then 8 s idle per route. CDP `Performance.getMetrics` gives main-thread busy time. `SystemInfo.getProcessInfo` gives per-process CPU. Wrapped `requestAnimationFrame` counts frames. Script: scratchpad `perf/runtime.mjs` (re-create from this description).

| Route | main thread | renderer CPU | GPU process CPU | rAF/s | canvases |
| --- | --- | --- | --- | --- | --- |
| `/`, `/listen`, `/radio` | ~1.8 % | ~3 % | **~1240 %** | 20 | 1 (three.js) |
| `/listen` playing / full player | 2–3 % | 3–4 % | **~1280 %** | 17 | 1 |
| `/discover`, `/events`, `/search`, `/schedule`, `/themes`, `/about` | ≤0.4 % | ≤1.8 % | ~0 % | 0 | 0 |

Software GL inflates the GPU figure. On real hardware, the same work shows up as the discrete GPU waking and the fans spinning up. The pattern is clear either way: **one WebGL hero visualizer accounts for nearly all of the steady-state load**. JS, style and layout are not the problem. Node count (~1.7k) and running CSS animations (1–3) are low.

## Root cause

- `RadioVisualizerHero` (Listen home, Radio, Radio player widget) mounts `ChannelVisualizer` → `VisualizerHost` (`@tahti-player/visualizer`, "orb" etc.). The canvas is 1158×438 CSS px at DPR up to 1.5–2, about 1.7k×660 device px.
- It animates **when nothing is playing**. `suspended={offscreen || !resolvedAudioReactive}` ignores playback. `ThreeVisualizer` falls back to a sine "level" while paused, so it keeps drawing.
- `powerPreference: 'high-performance'` in `ThreeVisualizer.tsx` and `visualizer/src/quantumLattice.ts` asks for the discrete GPU on dual-GPU laptops.
- The software-WebGL and slow-frame guards (`hasSoftwareWebGL`, `useBackdropFramesSlow`) only apply when `backdrop` is set, and the hero isn't a backdrop.
- During mode rotation (`radioVisualizerRotation`), a ghost `ChannelVisualizer` crossfades, so two WebGL contexts render at once.

## Shipped on `perf/visualizer-idle` (0.0.649)

Steps 1–3: `ChannelVisualizer` passes `still` (nothing playing) and `lowPower` (everything except the full-screen player and Jam) to `ThreeVisualizer` and `VisualizerHost`. `@tahti-player/visualizer` has `createFrameBudget` (hold one frame while still, fps cap) in cymatics, the 2D advanced modes (now also behind `createRenderGate`) and quantum lattice. Low power means low-power GPU preference, no MSAA, DPR ≤ 1.5, 24–30 fps. Low-power surfaces on software GL show the still gradient. Picker/store/Themes previews pass `animateWhenIdle`. Probe after: idle `/`, `/listen`, `/radio` GPU process 1240 % → 1.5 %.

## Shipped: no frames while held still (2026-12-16)

`createFrameBudget` has `held()`. Cymatics, the advanced 2D modes and quantum lattice cancel their next frame once the still frame is drawn, and restart on `still` turning false or a resize (the advanced modes' canvas resize clears it, so it wakes too). The idle frames on Listen and Radio came from `CymaticsVisualizer`, not the Three.js orb. Probe on the mock app: idle `/` and `/radio` 60 → 0 rAF/s; radio playing 18–19 rAF/s, same as master; paused again 0.

Probe note: headless Chromium reports SwiftShader, so low-power surfaces show the still gradient and request nothing. Spoof the renderer in an init script (`getParameter` for `RENDERER` 0x1F01 and `UNMASKED_RENDERER_WEBGL` 0x9246 → a hardware GPU name) to measure the real loops; group `requestAnimationFrame` callers by stack to see which loop asks for frames.

## Shipped: one fade, no second build (2026-12-16)

`RadioVisualizerHero` keys each visualizer by mode, so on a switch the outgoing instance stays mounted and takes `tahti-radio-ghost` for 760 ms instead of a fresh `ChannelVisualizer` being built for the old mode. Probe on the mock app, one switch while playing: master created 2 WebGL contexts and its ghost had no canvas yet 400 ms in (it faded nothing); the branch created none for the fade and the old scene is drawn fading out. Two contexts still render during the 760 ms fade; a CSS snapshot would need `preserveDrawingBuffer` and was not worth it.

## Shipped: audit of other surfaces (2026-12-16)

Probe signed in on the mock app (renderer spoofed), 7 s per route: `/`, `/radio`, `/discover`, `/feed`, `/events`, `/library`, `/library/collections`, `/chat`, `/studio`, `/settings`, a channel, an artist profile, a track, a release and a station page. Only the artist profile, track and release pages requested frames while idle: 60 rAF/s from `startVisibleRenderLoop` behind `ThreeVisualizer`, which skipped drawing while held still but kept asking. `render` can now return `'idle'` to stop the loop, and the returned stop function has `wake`, which `ThreeVisualizer` calls when `still` turns false (a resize or coming back on screen wakes it too). After: all fifteen routes at 0 rAF/s idle; the track page animates while playing and drops back to 0 on pause. CSS: the only infinite animations left are the small live dots and below-the-fold image skeletons on a channel page (lazy images not yet loaded), none with blur.

## Shipped: idle-frames guard (2026-12-16)

`e2e/use-cases-idle-frames.spec.ts` runs in the mock e2e job (the `use-cases-*` glob). With WebGL spoofed to a hardware GPU it fails when Listen, Radio, Discover or Events (signed out), or an artist, track or release page (signed in), requests more than 2 animation frames a second while nothing plays, and names the loop that asked. Checked both ways: passes on this branch, fails on the code before the idle fixes (`/u/tahti {"lib/visibleRenderLoop.ts":60}`).

## Shipped: Animated visuals setting (2026-12-16)

Settings → Themes → Animated visuals (`playbackPrefsStore.animatedVisuals`): While music plays (default), Always, Off (still picture). `ChannelVisualizer` reads it through `useVisualsStill` for every non-full-quality stage; the full-screen player and Jam keep their own rule. Under the default, a battery that is not charging and at 20 % or less (`navigator.getBattery`, Chromium only) also holds the visuals still. Mock app: Off with the radio playing, Listen requests 0 frames.

## Left

1. [ ] **Playing cost (needs a design call):** measured 2026-12-16 on the mock app, radio playing, `CymaticsVisualizer` in low power (30 fps cap, 1158×438 canvas at DPR 1), GPU-process CPU under SwiftShader: master ~1075 %, bloom blur targets at half resolution ~1114 % (no gain: the blur mips are already small; the cost is the full-resolution blend and copy), bloom off ~762 % (−30 %), but the purple glow around the orb goes away. Options: drop bloom in low power (look change, needs the owner's OK), or replace it with a cheap additive sprite halo. Re-measure on a real GPU at DPR 1.5–2 before deciding, where the blur's fill rate matters more than under SwiftShader.

## Verify

Re-run the probe after each step, on the mock build and on beta.tahti.live, on a real laptop with a GPU monitor (`intel_gpu_top` / `nvidia-smi` / Activity Monitor). Expect idle Listen near the `/discover` row.
