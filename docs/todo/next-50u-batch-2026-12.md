# Next 50u (2026-12-12)

**Status:** partial

Partial leftovers after 50r/50s/50t, both repos. Player `feat/next-50u`, org `feat/next-50u`.

## Done

1. API allowlist: 13 AI DJ / reports entries removed; the 2026-12-08-2 tahti-org release serves them (875 paths served, 2 exceptions left).
2. Image renditions: 92/92 `.w384.webp` on yaniho; worker log shows the last run left `remaining` 101 (200 per night), so it clears on the next run; two leaves folded.
3. Release-track waveforms live on Hollow Bell; leaf folded.
4. Smart-link full-width layout live; leaf folded.
5. Embed tracks: hearthis player loads on the track page (`/t/<id>`), API carries `embedProvider`/`embedUri`.
6. Production: sessions return `ipAddress`/`countryCode`; event `gallery` is live; OAuth providers list is empty (no provider app configured yet).
7. Comment threads over two replies fold behind Show N more replies (en/fi, tests).
8. Report button target and dialog title translated (were English in Finnish).
9. Six more screen labels translated: annual report revisions, channel element editor, tracklist placement, visualizer tuning, station edit title, sidebar build age.
10. Artist page: the Stage / Albums / DJ sets / Gallery tab row moved right after releases and playlists, ahead of bio, shows, store and news (yaniho audit).
11. Org: Revelator submit answers 409 when an older account already uses the owner's display name (the only artist name a delivery sends); test.
12. Events spot-check written into `events-import-daily.md`.
13. What's new + 0.0.584.

## Left

1. [x] (applied 2026-12-12 with the user's go-ahead; images answer `public, max-age=31536000, immutable`) Ops: CDN `Cache-Control` on the production edge: `cdn.tahti.live` is Nginx Proxy Manager host 51 on pi4 (`/data/nginx/proxy_host/51.conf`, one `location /`, no Cache-Control). Add the `ops/cdn-cache-control.md` image rule as the host's advanced config; needs the user's go-ahead.
2. [x] (2026-12-12, prod DB over ssh: runs at 10:41 and 12:17 imported and cleaned; see next-50v) Ops: worker log for the daily events import (newest publish 2026-12-06).
3. [ ] Signed-in live checks (Devices place, listener world map, Fans chat, event post with banner): the agent doesn't sign in with passwords on production.
4. [ ] Carried: Facebook Pages list + token, yaniho write token, board impersonation turnaround target, `ops` list in next-50r.
