# Broadcast ingest reachable from the internet (OBS and Traktor)

**Status:** blocked (needs a router port forward the user controls)

## What the audit found (2026-12-15)

Audit of going live from an artist's point of view, with OBS and with Traktor.

- **Nobody has ever gone live on production.** `channel."Broadcast"` holds
  2724 sessions, all `source = ICECAST`, none with `wentLiveAt` (last
  started 2026-11-24).
- **OBS cannot connect.** Studio shows `rtmp://tahti.live/live`; vimage
  listens on 1935 (`tahti-stack-rtmp-ingest-1`), but 1935 times out from
  outside (check-host.net, three countries). The router forwards only 80/443
  (to pi4 Nginx Proxy Manager).
- **Traktor cannot connect.** Studio shows
  `https://ingest-icecast.tahti.live` (`ICECAST_PUBLIC_URL` /
  `ICECAST_INGEST_HOSTS` in `/srv/tahti/infra/stack.env`). Traktor speaks
  plain Icecast only (no TLS, no redirects); plain HTTP on 80 is redirected
  to HTTPS by NPM, and Icecast's own port (vimage 18100) is not forwarded.
  An nginx HTTP proxy is not a fix either: source clients stream without a
  Content-Length, which nginx's HTTP proxy does not pass through.
- Multistream works for audio-only sources: the orchestrator muxes the live
  audio with a cover-art video (`services/orchestrator/src/liquidsoap.ts`),
  so Traktor sets can go to YouTube/Twitch. OBS video never reaches Tahti or
  the destinations (live input is audio pulled by `input.http`).

## To unblock (user)

1. Router: forward TCP **1935** → vimage (RTMP for OBS).
2. Router: forward TCP **8000** → vimage **18100** (Icecast for Traktor,
   Mixxx, butt), or to pi4 with an NPM *Stream* (TCP) host to vimage:18100.

## Then (agent)

- Set `ICECAST_PUBLIC_URL` / `ICECAST_INGEST_HOSTS` to
  `http://ingest-icecast.tahti.live:8000` in `stack.env` and recreate the
  API, so Studio's Traktor fields show port 8000.
- Verify from outside: `ffmpeg -re -i test.mp3 -c:a libvorbis -f ogg
  icecast://source:<pass>@ingest-icecast.tahti.live:8000/<mount>` and an
  RTMP push to `rtmp://tahti.live/live/<key>`; Go live; confirm
  `wentLiveAt` is set and the channel plays.

## Shipped with the audit (tahti-player)

Go live → Stream credentials: remembered OBS / Traktor / Other app picker
with per-app fields and steps (Traktor gets Address, Port, Mount path apart);
Destinations: a tick per platform plus "Remember my choices for next
broadcasts" (off = ticks go back after the broadcast ends); the Go live
confirmation names the platforms it also goes to.
