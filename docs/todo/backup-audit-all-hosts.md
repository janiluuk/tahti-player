# Backup audit: every monitored host, rebuildable from scratch

**Status:** partial

Goal: every host Prometheus monitors (vimage, vimage2–7, tahti.local, pi4, pi5,
web) has consistent, verified, monitored backups that cover everything needed
to rebuild the same system on new hardware, user data included. Rule: **3-2-1**
(3 copies, 2 different machines/media, 1 offsite), every copy encrypted, every
job reports success to monitoring, every class restored at least once per
quarter. Companion: [cdn-tahti-local-migration.md](cdn-tahti-local-migration.md)
(object storage move).

## Done 2026-12-15

- **vimage6's own data is backed up** (was: nothing). `~/backups/backup-vimage6.sh`
  (cron 04:30, user jani) dumps MariaDB (`--all-databases`), takes SQLite
  `.backup` copies of Gitea and Grafana, saves crontab and container
  definitions, then runs restic (Docker image `vimage6-backup`) over mail
  (`~/infra/mail`: maildirs, state, config, certs, provisioner), `/opt/gitea`
  (repos, LFS, packages), `/opt/monitoring` (configs, dashboards; not the
  Prometheus/Loki data), Docker volumes (Roundcube, Caddy, sparkki pgdata),
  `/etc` and `~/.ssh`. Repo `~/backups/restic`, encrypted, keep 14 daily /
  8 weekly / 12 monthly, weekly `check --read-data-subset 5%`. First snapshot
  26.1 GiB, 304,985 files.
- **Second copy on another machine and disk:** vimage root pulls that repo at
  06:00 (`/usr/local/sbin/pull-vimage6-backup.sh`, `/etc/cron.d/vimage6-backup-pull`)
  to `/share/disk1/backups/vimage6-restic` with a key that vimage6 only allows
  `rrsync -ro ~/backups/restic`. Verified there: `restic check` clean, restored
  `gitea.db` passes `integrity_check`, all maildir files present.
- **vimage config and secrets are backed up** (was: not at all):
  `/usr/local/sbin/backup-vimage-config.sh` (cron 05:15) restic over `/srv`
  (stack.env files, compose; not data/node_modules/.git), `/etc`,
  `/usr/local`, `/root`, `/var/spool/cron` → `/share/disk2/backups/vimage-config-restic`,
  pushed to vimage6 `~/tahti-backups/vimage-config-restic`. Restored
  `stack.env` matches the live file.
- **Each repo's password lives on the other host too** (vimage6 →
  `/root/.config/restic/vimage6.pass` on vimage; vimage →
  `~/backups/vimage-config.pass` on vimage6). Still to do: copy both into the
  password manager.
- **giggi/sparkki off-host copies fixed:** `backup-other-services.sh` pushed to
  an absolute path under the rrsync-restricted key, so every push since
  2026-08-17 failed. Paths are relative now; copies on vimage6 are current.
- **Prometheus on vimage6 was gone** (no container since the outage): started
  again from `/opt/monitoring/docker-compose.yml`, history intact. Added
  `TahtiServiceBackupStale` (>26 h), `TahtiServiceBackupCritical` (>48 h)
  over `tahti_ops_backup_last_success_timestamp_seconds{service=…}` (tahti,
  giggi, sparkki, vimage6, vimage-config) and `TahtiBackupPullFailed`.
  **Prometheus has no Alertmanager**, so alerts only show in Prometheus/Grafana;
  nobody gets mail or a push yet.

## Done 2026-12-15 (second pass)

- **pi4:** `~/bin/stage-pi4-backup.sh` (cron 05:00) dumps mariadb-old and
  PhotoPrism's database (using PhotoPrism's own login, because the container's
  root password no longer works) and copies app configs (NPM + certs, Home
  Assistant, Ghost, Pi-hole, Guacamole, Grafana), `/opt` and `/etc` into
  `~/backup-staging`. vimage pulls that read-only into restic
  `/share/disk1/backups/pi4-restic`.
- **web.local SSD:** `/mnt/ssd/backups` (238 GB NVMe, write-only `-no-del`
  key). vimage `backup-extra-copies.sh` (cron 06:30) copies the pi4,
  tahti-data (Postgres dumps + MinIO mirror), vimage6 and vimage-config restic
  repos there, and copies pi4's repo to vimage6.
- **Alerts** go to ops@tahti.live through Alertmanager on vimage6 (verified).
- **MinIO local mirror** was missing 340 objects (MinIO refused reads under
  the nightly full re-copy); now incremental with retries (tahti-org#1281).
- **Restore drill** re-run: PASS.
- Scripts: tahti-org `ops/backups/` (#1281, #1282).

## Still open (needs the user)

- **Offsite:** nothing leaves the house. Every copy is on vimage, vimage6 or web.local.
  Needs a provider and credentials (Hetzner Storage Box / B2 / R2) for
  `restic copy` of all repos plus the Tahti MinIO mirror.
- **vimage7 (.106):** answers ping but resets ssh and every exporter port; the
  remote transcode/stem workers there can't be checked or backed up. Needs a
  console look.
- **Offsite (still):** web.local is a second machine in the same house, not
  offsite.
- **PhotoPrism originals:** `/mnt/storage` (the external photo disk) is not
  mounted on pi4, so the photos themselves aren't backed up; only the
  PhotoPrism database is.
- **Restic passwords** (`/root/.config/restic/*.pass` on vimage, copies on
  vimage6) belong in the user's password manager too.
- **Host-down alerts:** need the list of hosts that are meant to be off.
- pi5, web, vimage2/3/5 are unchanged.

## Findings (read-only survey, 2026-12-06)

### Already broken

| # | Finding | Impact |
| - | ------- | ------ |
| 1 | vimage rebooted 2026-12-05 20:35; Docker started before the `nofail` mount of `/share/disk2`, so `tahti-stack-minio-1` serves an empty directory under the mountpoint. | Production media outage (all covers/audio). Fix: `docker restart tahti-stack-minio-1`. Any host with `nofail` data mounts can repeat it. |
| 2 | `backup.sh minio` mirrors `audio covers recordings`, which are empty; the app's `tahti` bucket (13.1 GB of user uploads) is not in any backup. `minio-mirror` is 4 KB. | No backup of user media exists. |
| 3 | **vimage6 (192.168.2.105) is down** ("No route to host" since at least 2026-12-05). It is both the off-host backup target (`backup.sh` and `backup-other-services.sh` rsync pushes) **and** the Prometheus/Grafana/alerting host. | Every off-host copy is failing and no alert fires: the backup-age alert lives on the host that is down. |
| 4 | `tahti-dr` (offsite) has never been provisioned. | No offsite copy of anything. |
| 5 | Postgres dump → MinIO `backups/pg/` fails (`Bucket backups does not exist`, consequence of #1). | Second copy of DB dumps missing. |
| 6 | Weekly `backup.sh restore-test` last failed 2026-11-29 (Postgres "shutting down" in the temp container); quarterly `backup-drill.sh` crashes: `TEMP_CONTAINER: unbound variable` (line 210). | Restores are not proven. |
| 7 | Tahti Postgres dumps (729 MB) and the live MinIO data share **one disk** (`/share/disk2`, sde1). | One disk failure loses the DB backups and all media. |
| 8 | Alerts go to `ops@tahti.live`; the stack runs `mailhog`. Unverified that alert mail leaves the box. | Failures may be silent. |
| 9 | vimage4 and vimage7 (.103/.106) do not answer ping; vimage7 runs the remote transcode worker per tahti-org docs. | Unknown state. |

### Coverage per host

| Host | Role / what lives there | Backed up today | Missing |
| ---- | ----------------------- | --------------- | ------- |
| **vimage** .100 (Fedora 41) | Tahti stack (Postgres, Redis, MinIO, API, workers, orchestrator, Liquidsoap channels, Icecast, RTMP, Centrifugo, Alloy), Giggi prod + preprod (Postgres, Redis, uploads), sparkki, kellari WordPress (+MariaDB), stream-service (SRS, Caddy), searxng, NFS exports `/share`, `/share/photos` 520 GB | Tahti Postgres daily (local only); Giggi + sparkki DB + uploads daily (local only) | MinIO `tahti` bucket; Redis; `/srv/tahti/infra/stack.env` + secrets; Liquidsoap channel state; WordPress (`wordpress_*`, `linux-switch-wordpress-*`, `computer-upgrade-service_*` volumes); `verso`, `vire`, `invidious` Postgres; stream-service config; `/etc`, cron files, `/usr/local/sbin` scripts; `/share/photos` (user data, 520 GB); Giggi preprod (decide) |
| **tahti.local** .107 (Fedora 44) | New MinIO (empty), `thedaw`, exporters | nothing | compose + `stack.env.minio-remote`; `thedaw-data` volume; becomes primary object store |
| **pi4** (Debian 12, arm64) | **Edge**: Nginx Proxy Manager (all `*.tahti.live` and other domains, Let's Encrypt), cloudflare-ddns, duckdns, Pi-hole; Home Assistant; PhotoPrism (+MariaDB) with originals in `/mnt/storage/portainer/gallery/originals`; Ghost; Syncthing; flatnotes; snippet-box; Dashy; Prometheus | nothing (only Debian `dpkg-db-backup`) | NPM `/data` + `/etc/letsencrypt` (losing it takes every site down); HA `/opt/homeassistant/data`; PhotoPrism originals + DB (**irreplaceable photos**); Ghost content; Pi-hole config; all `/portainer/Files/AppData/Config`; compose definitions (Portainer stacks) |
| **pi5** .7 (Debian 12, arm64) | Funkwhale (Postgres, Redis, music), Jellyfin, *arr stack, beets, Invidious (Postgres), memos, MariaDB, Syncthing, Huginn, transmission; `/mnt/storage/Music` 331 GB, `/mnt/storage/portainer` 328 GB, `/mnt/media` 470 GB (94% full) | stale UrBackup dir (61 MB, last 2025-06) | Funkwhale DB + uploads; app configs (*arr, Jellyfin metadata, memos DB, Huginn); Music library (decide: irreplaceable or re-obtainable); compose definitions |
| **web** .10 (Debian 12, arm64) | nginx sites (dudeisland.eu, hominhlong.com, remidi.net, unts.dudeisland.eu, lab), PHP-FPM, MariaDB, Samba, NFS server | nothing | `/var/www`, MariaDB dump, `/etc/nginx`, Samba/NFS config, certbot certs |
| **vimage2** .101 (Fedora 43) | LocalAI (GPU), SwarmUI, Open WebUI, `/data` 1.2 TB, `/opt` 531 GB | nothing (`/mnt/backup` empty) | Open WebUI data (chats, users), SwarmUI/LocalAI config; models are re-downloadable (manifest only) |
| **vimage3** .102 (Fedora 43) | Forge (GPU), filebrowser, `/data` 663 GB (88%) | nothing | forge scripts + watchdog cron, `vimage3-soft-stabilize.sh`, outputs worth keeping (decide) |
| **vimage5** .104 (Fedora 41) | LocalAI, filebrowser, models 1.2 TB | nothing | configs only; models re-downloadable |
| **vimage6** .105 | Prometheus, Grafana, Loki?, blackbox, mail exporter, Postfix/Dovecot mail (`mail.tahti.live`, webmail)?, backup target | unknown (down) | must be surveyed once up; if it hosts mail, mailboxes are user data |
| **vimage4 / vimage7** | unknown / remote transcode worker | unknown (down) | survey once up |

## Data classes

- **A — irreplaceable user data:** Tahti Postgres + MinIO `tahti` bucket,
  Giggi/sparkki/WordPress/verso/vire DBs and uploads, PhotoPrism originals,
  `/share/photos`, Home Assistant, Funkwhale uploads, Open WebUI chats, mail
  (if on vimage6), Ghost content, websites on `web`. RPO ≤ 24 h (Tahti DB ≤ 1 h
  later), 3 copies, offsite, versioned.
- **B — rebuild-critical config and secrets:** compose files, `stack.env`,
  NPM DB + certs, `/etc` (fstab, systemd units, cron, sudoers, firewalld),
  Portainer stack definitions, Grafana dashboards/Prometheus rules (already
  partly in tahti-org `ops/monitoring`), DNS/DDNS settings, SSH host keys.
  Daily, 3 copies, offsite, plus as much as possible as code in git.
- **C — re-obtainable bulk:** AI models, movie/TV media, Docker images, HLS
  segments. Not backed up; keep a **manifest** (file list + sources) so a
  rebuild knows what to fetch. Music library on pi5: user decides A or C.

## Target design

- **One tool everywhere: restic** (single static binary for x86_64 and arm64,
  dedup, encryption, `restic check`, `forget --prune` retention, works with S3
  and SFTP). A systemd timer per host runs `/usr/local/sbin/host-backup`:
  1. pre-hooks dump every database to a staging dir from Docker labels
     (`backup.postgres=<db>`, `backup.mariadb=<db>`), using
     `pg_dump -Fc` / `mariadb-dump --single-transaction`; Redis `BGSAVE`.
  2. `restic backup` of class A + B paths from a per-host list kept in git.
  3. `restic forget --keep-daily 14 --keep-weekly 8 --keep-monthly 12 --prune`
     (weekly), `restic check --read-data-subset 5%` (weekly).
  4. writes `backup_last_success_timestamp_seconds{host,repo}`,
     `backup_bytes_added`, `backup_check_ok` to the node-exporter textfile
     collector (already deployed on every host) and pings an external
     dead-man's switch.
- **Repositories (3-2-1):**
  1. **tahti.local** MinIO bucket `restic` (EC:2 on 5 disks) — primary
     onsite repo for every host. Object lock / versioning so a compromised
     host key cannot delete history.
  2. **vimage `/share/disk1`** (880 GB, 36% used, separate disk from disk2) —
     second onsite repo, used for tahti.local's own data so the box never only
     backs up to itself. Later: vimage6 once it is back and healthy.
  3. **Offsite** (Hetzner HEL1 — replaces never-provisioned `tahti-dr`):
     nightly `restic copy` of every repo, plus the Tahti MinIO bucket via
     bucket replication/`mc mirror` to Hetzner MinIO. See org
     `docs/failover-home-hetzner.md`. Size today: class A+B ≈ 15–35 GB Tahti +
     ~1 GB other DBs + photos (PhotoPrism + `/share/photos`, ~0.5–0.9 TB to
     measure).
- **Tahti specific:** keep `backup.sh` for Postgres (dumps are the restore
  format the drill uses) but write them to tahti.local and the restic repos,
  not only `/share/disk2`; **`tahti` is in `MIRROR_BUCKETS`** (hotfix
  2026-12-06; local mirror running). Prefer MinIO replication to tahti.local
  per the CDN plan for the LAN copy; add WAL archiving (pgBackRest or
  `wal-g` to the MinIO repo) for ≤ 15 min RPO later.
- **Secrets:** a single age-encrypted secrets bundle (`stack.env` files,
  restic repo passwords, MinIO keys, NPM DB, SSH host keys, OAuth/Stripe
  keys) kept in the backups **and** offline in the password manager.
  Without the restic password nothing else matters; that password must not
  live only on the hosts.
- **Rebuild as code:** every compose project and host bootstrap (packages,
  fstab by UUID, systemd drop-ins, firewalld, cron/timers, exporters) in a
  `homelab` git repo (or tahti-org `ops/hosts/<host>/`), Portainer stacks
  exported to compose files. A host rebuild = install OS, run bootstrap,
  restore class A+B from restic, `docker compose up`.
- **Boot ordering (cause of today's outage):** on every host with `nofail`
  data mounts, a `docker.service` drop-in
  `[Unit] RequiresMountsFor=<data mounts>` and a check in the bootstrap that
  each container bind source is on the expected filesystem (`findmnt`).
  Hosts: vimage (`/share/disk1`, `/share/disk2`, `/share/photos`, `/opt`),
  tahti.local (`/mnt/minio/disk*`, `/mnt/fast`), pi4/pi5 (`/mnt/storage`,
  `/mnt/media`), vimage2/3/5 (`/data`, `/opt`).

## Monitoring and alerting

- Alert rules (Prometheus): `time() - backup_last_success_timestamp_seconds >
  26h` warn / `> 48h` critical per host and repo; `backup_check_ok == 0`;
  restore-drill age > 100 days; textfile metric missing for a host that is up.
- **Monitoring must not be a single host:** vimage6 is down and nothing told
  anyone. Move Prometheus + Alertmanager to tahti.local (or run a second
  Prometheus there scraping the same targets) and add an **external
  dead-man's switch** (healthchecks.io or similar): every backup job pings it,
  Alertmanager's watchdog alert pings it, it emails/pushes when pings stop.
- Alert delivery tested end to end (real mailbox and phone push), not mailhog.
- Grafana "Backups" dashboard: last success, size, duration, check status per
  host and repo; disk fill for repo targets (`/share/disk1`, tahti.local).
- Host-down alerts for vimage4/6/7 (they are down now and no alert was seen).

## Restore drills

- Weekly automated: restore latest Tahti Postgres dump into a throwaway
  container (fix `restore-test` and `backup-drill.sh` first), compare row
  counts of key tables; restore 20 random MinIO objects named in Postgres
  and compare checksums.
- Monthly automated per host: `restic restore` of one class B path to a temp
  dir and diff against live.
- Quarterly manual: full rebuild of one host from scratch on spare hardware or
  a VM (rotate: pi4 edge, web, a Giggi/WordPress DB, Tahti stack on
  tahti.local), timed against the RTO table; write the gaps into this file.

## Phases

### Phase 0 — stop the bleeding (today)

- [ ] `docker restart tahti-stack-minio-1` on vimage; verify media.
- [ ] Bring vimage6 back (or confirm it is retired) — it holds monitoring and
      the only off-host copies.
- [ ] One manual off-host copy right now of the irreplaceable set to
      tahti.local (`/mnt/minio` pool has 3.3 TiB free): Tahti `tahti` bucket +
      latest Postgres dump, Giggi/sparkki dumps + uploads, pi4 NPM data +
      letsencrypt, PhotoPrism originals.
- [ ] Fix `MIRROR_BUCKETS` (tahti-org `scripts/backup.sh`) and the
      `TEMP_CONTAINER` bug in `backup-drill.sh`; rerun restore-test.

### Phase 1 — inventory as data

- [ ] Script (`tahti-ops backup inventory`) that, per host over SSH, lists
      containers, their volumes/bind mounts with sizes, databases detected
      from images, cron/timers, and mounts; outputs a YAML per host into the
      homelab repo. Review it with the user to mark A/B/C per path.
- [ ] Survey vimage4, vimage6, vimage7 when reachable.
- [ ] Decide: pi5 Music library A or C; `/share/photos` vs PhotoPrism overlap;
      Giggi preprod and the old WordPress volumes keep or drop.

### Phase 2 — repositories

- [ ] tahti.local: `restic` bucket + per-host keys (one MinIO user per host,
      write-only policy where possible), versioning + object lock.
- [ ] vimage `/share/disk1/restic` (SFTP or rest-server) as second repo.
- [ ] Provision offsite (`tahti-dr`), budget from measured A+B size.
- [ ] Secrets bundle + restic passwords in the password manager.

### Phase 3 — agents per host

- [ ] `host-backup` script + systemd timer + DB pre-hooks, rolled out in this
      order: vimage (Tahti, Giggi, WordPress, others), pi4 (NPM, HA,
      PhotoPrism, Ghost), web, pi5, tahti.local, vimage2/3/5, vimage6 when back.
- [ ] Replace `backup-other-services.sh` once restic covers Giggi and sparkki.
- [ ] Docker mount-ordering drop-ins on every host.

### Phase 4 — monitoring and drills

- [ ] Textfile metrics, alert rules, Backups dashboard, dead-man's switch,
      second Prometheus/Alertmanager on tahti.local.
- [ ] Weekly/monthly drills automated; first quarterly host rebuild (pi4: it
      is the single point of failure for every public site).

### Phase 5 — documentation

- [ ] `ops/BACKUP.md` (tahti-org) rewritten around the new layout: RPO/RTO per
      class and host, where each copy lives, how to restore each service.
- [ ] Per-host rebuild runbook in the homelab repo.

## Decisions for the user

1. Offsite provider and budget (B2 vs UpCloud vs other).
2. Is the pi5 Music library and `/mnt/media` user data (back up) or re-obtainable
   (manifest only)?
3. vimage4/6/7: repair or retire; where monitoring lives long term.
4. Keep or drop Giggi preprod, old WordPress volumes, `invidious`, `verso`,
   `vire` databases in backups.
