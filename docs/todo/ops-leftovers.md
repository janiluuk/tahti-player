# Ops leftovers (servers, DNS, secrets)

**Status:** open

Collected 2026-12-14 (Next 100t) from the closed `partial` todos. Each needs server, DNS or account access, or a go-ahead to touch production data.

## Mail and monitoring

- [ ] Check `~/infra/mail/mail-logs/cert-renew.log` on vimage6 after the 2026-12-15 03:17 cron run (crontab `17 3 1,15 * *`, still in place; the cert had expired 2026-09-03 because the log folder was not writable; renewed by hand to 2027-03-14, IMAPS serves that cert). The last log line is "Another instance of Certbot is already running" from the manual run on 2026-12-14 16:28; the script runs under `set -e`, so a repeat of that would skip the cert copy and the mailserver restart.
- [ ] `ops/EMAIL.md` still lists the old home IP (91.154.165.175); MX resolves to 91.152.4.230.
- [ ] DKIM: `mailo` / `k1` / `default` `._domainkey` CNAME to the apex (only `mail._domainkey` has a key) with DMARC `p=quarantine`; point the Mailgun selector at Mailgun's DKIM host, then send one real signup to Gmail and Outlook.
- [ ] Support inbox: set `SUPPORT_IMAP_*` on the API host to the `jani@tahti.live` mailbox password the owner set on 2026-12-14, redeploy, read and reply from `/admin/moderation/mail`. (All 13 public @tahti.live aliases exist on vimage6 since 2026-12-14.)
- [ ] Log retention: Docker json-file logs are size-capped (5 × 20 MB per container) with no age limit. Loki on vimage6 (`monitoring-loki`, config `/opt/monitoring/loki/config/loki.yml`) has no retention at all (checked 2026-12-15: no `compactor`, no `retention_period`; 985 MB in `/opt/monitoring/loki/data`), while the privacy page promises 30 days for server logs. Fix: `compactor: { working_directory: /loki/compactor, retention_enabled: true, delete_request_store: filesystem }` and `limits_config.retention_period: 720h`, then restart Loki; this deletes everything older than 30 days, so it waits for the owner's go-ahead.

## Storage and backups

- [ ] Remove the leaked `tahti-restore-test-*` containers; after tahti-org#1042 run `sudo /srv/tahti/scripts/backup.sh vimage6` once and check `status`; the local MinIO mirror folder is empty.
- [ ] `MINIO_PUBLIC_COLLECTION_COVERS=1` + `migrate:public-collection-covers --apply` (also makes DJ-set covers stop expiring in cached pages, OG images and RSS).
- [ ] MinIO CORS assert on prod needs `mc` (`tahti-ops check minio-cors`).
- [ ] `EVENT_RETENTION_APPLY=1` after a dry run shows sane counts.
- [ ] vimage7 is back (2026-12-14: nvidia-container-toolkit installed, stem separator on the GPU, transcode worker taking jobs); remove the temporary transcode worker on vimage.

## Secrets and sign-in

- [ ] Google and Facebook OAuth apps + secrets, then the web flow end to end (real redirects, cookies, `returnTo` with a query).
- [ ] hCaptcha: production web build has an empty sitekey, so signup is not bot-protected; pair a real sitekey and secret.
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
