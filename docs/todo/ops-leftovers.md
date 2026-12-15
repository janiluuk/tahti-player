# Ops leftovers (servers, DNS, secrets)

**Status:** open

Collected 2026-12-14 (Next 100t) from the closed `partial` todos. Each needs server, DNS or account access, or a go-ahead to touch production data.

## Mail and monitoring

- [ ] DKIM: `mailo` / `k1` / `default` `._domainkey` CNAME to the apex (only `mail._domainkey` has a key) with DMARC `p=quarantine`; point the Mailgun selector at Mailgun's DKIM host, then send one real signup to Gmail and Outlook.
- [ ] Log retention: Loki on vimage6 keeps 30 days since 2026-12-15 (`compactor.retention_enabled` + `limits_config.retention_period: 720h`; old config in `loki.yml.bak-20261215`). Docker json-file logs are still only size-capped (5 × 20 MB per container), with no age limit.

## Storage and backups

- [ ] `MINIO_PUBLIC_COLLECTION_COVERS=1` + `migrate:public-collection-covers --apply` (also makes DJ-set covers stop expiring in cached pages, OG images and RSS).
- [ ] `EVENT_RETENTION_APPLY=1` after a dry run shows sane counts.
- [ ] vimage7 transcode worker runs month-old code (image built 2026-11-19, not a git checkout): it takes media-lane jobs despite `--queues=transcode` and never registers in Admin → Workers, so `tahti-temp-transcode` on vimage is still the only registered transcode worker. Redeploy with `REMOTE_HOST=vimage7 scripts/deploy_worker_remote.sh` from a clean tahti-org main (needs the owner's go-ahead; it rsyncs with --delete and rebuilds the images), check that `vimage7-transcode` shows online, then remove `tahti-temp-transcode` on vimage.

## Secrets and sign-in

- [ ] Google and Facebook OAuth apps + secrets, then the web flow end to end (real redirects, cookies, `returnTo` with a query).
- [ ] hCaptcha: production web build has an empty sitekey and the API holds the local-stack placeholder secret (checked 2026-12-15), so signup works but is not bot-protected; set repo var `HCAPTCHA_SITEKEY` and a real `HCAPTCHA_SECRET` together.
- [ ] Auth refresh tokens: flip `VITE_AUTH_PREFER_TOKENS` / `VITE_AUTH_DROP_COOKIE_SESSION` on beta, then prod, after the owner's go-ahead.
- [ ] `TURBO_TOKEN` secret for tahti-player's Turbo remote cache.

## Importers and radio

- [ ] Discord events: bot + `DISCORD_BOT_TOKEN` / `DISCORD_EVENT_GUILDS` / `DISCORD_EVENT_CHANNELS` / `DISCORD_SOURCE_TOKENS` in `stack.env`, then a live import.
- [ ] Facebook events: `FACEBOOK_EVENT_PAGES` + `FACEBOOK_GRAPH_TOKEN` (a Page token from someone who manages the pages).
- [ ] AI DJ: tahti-org#1235 and the request queue (tahti-org#1266) are on main. vimage cannot reach `192.168.2.101:8181` (checked 2026-12-15, TCP connect fails), so set `AI_DJ_LOCALAI_HOSTS` to a reachable LocalAI host or run `worker-transcode` with the AI DJ env on a LAN host that reaches it; then turn it on for tahti-radio with review and listen to the first approved clips.

## Yaniho / hearthis.at (needs the owner's go-ahead)

- [ ] 7 embeds left (4 DJ_SET, 3 TRACK): needs a yaniho write token (the one in `~/.config/tahti-import` is read-only), then `tahti hearthis import-embeds`.
- [ ] Live import of the 12 missing album playlists.
- [ ] Re-fetch hearthis.at artwork for the three preset-banner sets (`cmsxkpd4u0007h67mzeu0dlbl`, `cmsxkpflq000bh67m59fobaha`, `cmt4xu6l40020oyp6kc1iglxl`) or let the owner pick covers; owner sets style "DJ set" on `sets` and `yaniho-2026-sets`.
- [ ] One live run each of `tahti hearthis release` and `tahti hearthis collection` (dry run, then real) after the product defaults are confirmed.
