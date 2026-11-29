# UI performance audit (sluggish, worst on non-accelerated Firefox)

**Status:** partial

Requested 2026-11-24. First pass in tahti-web 0.0.475 (#2165), measured in Chromium with `--disable-gpu`, software compositing, SwiftShader WebGL and 4x CPU throttle:

| Issue | Before | After |
| ----- | ------ | ----- |
| Channel backdrop visualizer drew a page-tall WebGL canvas (1220x4147) | `/channel/yaniho` idle 12.3 fps | 60 fps (screen-sized fixed canvas) |
| Listen/Discover gateway aurora page-tall canvas | 10.9 / 13.1 fps | 60 / 60 fps |
| Background visualizers on software WebGL | full-window CPU redraw | still gradient (renderer name check, cached) |
| Endless hue-drift filter on visualizer canvases | channel scroll paint 2337 ms / 2.6 s | 157 ms |
| Section fade-ins left `filter: blur(0)` (fill-mode both) | Listen scroll paint 504 ms | 122 ms |
| Full-screen player blur over a plain background | 22.6 fps | 60 fps |
| Full-screen glow/water ambience without GPU | 10.4 / 30.5 fps | 60 / 60 fps (held still) |
| Queued rows pulsing forever | 500 ms style work / 5 s | 4 ms |
| Track table re-rendered every progress tick | 685 ms script / 5 s | 55 ms |
| Settings / Add-ons loaded every panel and closed group | 137.1 / 39.7 KB initial chunks | 15.3 / 10.0 KB initial chunks |
| Repeated ambient cards sampled the same cover separately | one image + canvas per card | one shared in-flight sample, cached for the session |

Event page without a GPU (Storybook `evt-mock-guest`, SwiftShader, 4x CPU throttle): 60 fps idle and scrolling at desktop and 390 px, p95 16.8 ms; the banner goes still on SwiftShader (2026-11-25).

## Left


- [ ] Firefox software paint on a real low-end or software-WebGL machine. Headless Firefox 155 on an M1 with `layers.acceleration.disabled` / `gfx.webrender.software` runs ~120 fps on EventView, `/`, `/discover`, `/channel/yaniho`, but WebGL still reports "Apple M1", so the no-GPU check does not trigger and `/channel/yaniho` keeps a live WebGL canvas (2026-11-25).
