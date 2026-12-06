# CDN and object storage on tahti.local, with redundancy

**Status:** open

Move the object store behind `cdn.tahti.live` from vimage (192.168.2.100) to
the dedicated storage box **tahti.local (192.168.2.107)**, put a cache in front
of it, and give it a second live copy and an offsite copy so a single disk,
host or bad deploy can no longer empty production. Supersedes the "migrate /
cut over" half of tahti-org `docs/todo/tahti-local-onboarding.md` (disk prep
there is done).

## Why now (2026-12-06 incident)

- Every cover, banner, avatar and FLAC on production fails (`NoSuchBucket`,
  later `NoSuchKey`). Root cause, confirmed 2026-12-06: vimage rebooted
  2026-12-05 20:35; `tahti-stack-minio-1` started at 20:36, **before** the
  `nofail` mount of `/share/disk2` was in place, so its bind mount
  (`MINIO_DATA_DIR=/share/disk2/tahti-minio`, tahti-org#1188) points at the
  empty directory under the mountpoint. MinIO logged "Formatting 1st pool" and
  `minio-init` recreated the buckets there. The real data is intact on the
  disk (13.1 GB `tahti`, identical to the old `tahti-stack_stack_minio`
  volume, which also still exists). **Fix: `docker restart
  tahti-stack-minio-1`** (rebinds to the mounted disk). Prevent: systemd
  drop-in on vimage `docker.service` → `RequiresMountsFor=/share/disk1
  /share/disk2` (same on every host with `nofail` data mounts, see
  `backup-audit-all-hosts.md`).
- **The `tahti` bucket has never been backed up.** `scripts/backup.sh minio`
  mirrors `MIRROR_BUCKETS=(audio covers recordings)` only; the app stores
  everything (sound banners, `flac/`, `avatars/`, `archive/`, posts, press
  kits, collection covers) in `tahti`. The vimage6 copy and the never-provisioned
  `tahti-dr` alias inherit the same gap.
- `cdn.tahti.live` today: DNS → home IP 91.153.206.148 → Nginx Proxy Manager
  on **pi4.local** (proxy host 51, TLS, no cache) → MinIO on vimage `:19000`.
  One MinIO, one disk, no cache, a Raspberry Pi terminating TLS for every byte.

## Target

```
listener ──HTTPS──► pi4 NPM (host 51, TLS) ──► tahti.local :8080  nginx cache (RAM + /mnt/fast SSD)
                                                   │ miss / signed / writes
                                                   ▼
                                     tahti.local :9000  MinIO, 5 × 1.2 TB SAS, EC:2
                                                   │ bucket replication (async, versioned)
                                                   ▼
                                     vimage MinIO (/share/disk2/tahti-minio) — warm standby
                                                   │ nightly mc mirror (versioned)
                                                   ▼
                                     offsite (tahti-dr / vimage6)
api / workers / orchestrator ──LAN──► tahti.local :9000 (MINIO_ENDPOINT)
```

Public URLs do **not** change: `MINIO_PUBLIC_ENDPOINT` stays
`https://cdn.tahti.live`, so stored `bannerUrl`/`avatarUrl` values and
presigned URLs keep working through the cutover.

## tahti.local facts (ssh 2026-12-06)

- Fedora 44 Server, 2 × Xeon E5-2640 v4 (40 threads), 62 GiB RAM, 1 GbE
  (`eno1`; `eno2` unplugged).
- `/mnt/minio/disk{1..5}`: 5 × 1.2 TB 10k SAS (recycled, mixed vendors), XFS,
  fstab by UUID with `nofail`. `/mnt/fast`: 113 GB SATA SSD (Docker data root
  lives here: `/mnt/fast/docker`). Root LV 220 GB, 15% used.
- Running: `tahti-minio-remote-minio-1` (`quay.io/minio/minio:latest`, build
  2025-09-07, `server /data{1...5}`, EC:2, 3.3 TiB usable, 5/5 drives OK,
  **no buckets**), dozzle agent, node-exporter, cadvisor (unhealthy),
  docker-catalog-exporter, and an unrelated `thedaw` app on :8600.
- `jani` is in `docker`; `sudo` needs a password (the 2026-09 scoped sudoers
  file is gone), so host-level steps below are marked **(root)**.
- Reaches vimage MinIO `:19000` (health 200). vimage exports `/share` over NFS
  to `*`.

## Phase 0 — restore service and confirm the data (2026-12-06 findings)

Data on disk, read-only check 2026-12-06: `/share/disk2/tahti-minio` and the
old `tahti-stack_stack_minio` volume both hold `tahti` 13.1 GB (`raw` 7.9 GB,
`flac` 3.0 GB, `mp3` 1.8 GB, `release` 206 MB, `sound` 124 MB, avatars, posts,
press kits, collections), `backups` 1.6 GB, `hls-live`. `audio`, `covers`,
`recordings` are empty, which is why the MinIO backup mirror is 4 KB.

- [x] `docker restart tahti-stack-minio-1` on vimage (done earlier 2026-12-06);
      re-check 2026-12-06 evening: health 200, `cdn.tahti.live` avatar 200,
      `tahti` ~23 GB / thousands of objects on `/share/disk2/tahti-minio`.
- [x] Docker waits for data mounts: `RequiresMountsFor=/share/disk1
      /share/disk2` in `docker.service.d/disk-mounts.conf`.
- [x] Keep the old `tahti-stack_stack_minio` volume until the tahti.local seed
      and the DR copy are verified; it is the only second copy today
      (still present, 13.1 GB `tahti`).
- [~] Seed tahti.local from the live store (Phase 2): `mc mirror local/tahti
      → tahl/tahti` and backups started 2026-12-06; watch
      `/tmp/minio-seed-tahl-*.log` on vimage until counts match.
- [x] Hotfix (tahti-org): `MIRROR_BUCKETS` includes `tahti` (not `hls-live`);
      `assert-minio-dr.sh` requires app bucket `tahti` in the mirror list.
      Local disk mirror of `tahti` also started
      (`/share/disk2/tahti-backups/minio-mirror/tahti`).

## Phase 1 — harden tahti.local (one evening)

- [ ] **(root)** Restore a scoped sudoers file for `jani` (docker-less host
      ops: `systemctl`, `firewall-cmd`, `smartctl`, `xfs_*`, `mount`) or keep
      handing root steps to the user.
- [ ] **(root)** `firewalld`: allow `9000` only from 192.168.2.100 (vimage),
      .187 (vimage7 worker), pi4.local and 192.168.2.0/24 admin hosts; `9001`
      console and `8080` cache LAN-only; `7007` dozzle from vimage only.
- [ ] **(root)** XFS mounts `noatime,logbufs=8` on `/mnt/minio/*` and
      `/mnt/fast`; `mq-deadline` scheduler for the SAS disks (udev rule); keep
      `nofail` so a dead disk never blocks boot.
- [ ] **(root)** `smartd` mail/alert on reallocated/pending sectors (recycled
      disks), weekly short + monthly long self-test.
- [ ] MinIO compose (tahti-org `infra/docker-compose.minio-remote.yml`):
  - pin the image to the running digest instead of `:latest` (upstream
    stopped publishing community images in late 2025; a `pull` must never
    silently change the server). Track the decision of a source build vs.
    another S3 server separately.
  - `MINIO_STORAGE_CLASS_STANDARD=EC:2` explicit (survives 2 of 5 disks);
    revisit EC:3 only if capacity allows.
  - `GOMEMLIMIT` from 2 GiB to 8 GiB: the box has 62 GiB and nothing else
    heavy; MinIO's metadata cache and the page cache do the rest.
  - `MINIO_PROMETHEUS_AUTH_TYPE=public` on the LAN port, scraped by the
    existing Prometheus on vimage; alert on drives offline, heal backlog,
    replication lag/failures, free space < 20%.
  - `MINIO_SCANNER_SPEED=slow` (SAS disks, serving traffic first).
- [ ] Credentials: keep root `tahti` for admin only; create a service account
      for the app (`mc admin user svcacct add`) scoped to the buckets it uses,
      and a separate one for replication. `MINIO_ACCESS_KEY` /
      `MINIO_SECRET_KEY` in vimage `stack.env` move to the service account at
      cutover.
- [ ] Fix or drop the unhealthy cadvisor container.
- [ ] Network: plug `eno2` into the same switch and bond `eno1+eno2`
      (802.3ad if the switch does LACP, else `balance-alb`), or cable `eno2`
      directly to vimage for replication/backup traffic. 1 GbE is enough for
      serving today but a multi-TB seed or restore takes 3–4 h per TB.

## Phase 2 — buckets, policies, seed

- [ ] Create buckets on tahti.local the same way `minio-init` does on vimage
      (`tahti`, `audio`, `covers`, `hls-live`, `recordings`, `backups`) and set
      the same anonymous-download prefixes: `covers`, `hls-live`,
      `tahti/avatars`, `tahti/press-kit`, `tahti/posts`,
      `tahti/public-collection-covers`, `tahti/archive`, `tahti/sound`. CORS from
      `infra/stack/minio-cors-tahti.xml`. Make this a script
      (`scripts/init-minio-buckets.sh` takes an alias) instead of compose-only.
- [ ] `mc version enable` on `tahti`, `audio`, `covers`, `recordings` (needed
      for bucket replication, and protects against overwrite/delete bugs).
      Lifecycle: expire noncurrent versions after 30 days, abort incomplete
      multipart after 7 days. Leave `hls-live` unversioned (4 s segment churn)
      with its existing expiry.
- [ ] Seed: `mc mirror --preserve --overwrite <source>/<bucket> tahl/<bucket>`
      per bucket from the Phase 0 source; then `mc diff` and the 1% count check
      from `assert-minio-dr.sh`. Expect ~1 TB/3 h over 1 GbE.
- [ ] Verify with the public URLs from the incident (e.g. a yaniho banner and
      FLAC) through a temporary NPM test host before cutover.

## Phase 3 — cache in front (the "CDN" part)

An nginx (or OpenResty) container on tahti.local, `:8080`, upstream
`127.0.0.1:9000`:

- [ ] Cache only anonymous GETs of public prefixes (`/tahti/sound/`,
      `/tahti/avatars/`, `/tahti/archive/`, `/tahti/posts/`,
      `/tahti/press-kit/`, `/tahti/public-collection-covers/`, `/covers/`),
      including the `.w256/.w384/.w640/.w1280.webp` renditions. Key on
      `$uri` only.
- [ ] Never cache requests with `X-Amz-Signature` in the query (presigned audio,
      private covers) or any non-GET: pass straight through.
- [ ] Pass `Host` unchanged (`proxy_set_header Host $http_host`): presigned
      signatures cover the host header `cdn.tahti.live`. Keep
      `proxy_buffering on` for images, `proxy_buffering off` + `Range`
      passthrough for `flac/` and audio.
- [ ] Cache zone on `/mnt/fast` (`max_size=80g`, `inactive=30d`,
      `use_temp_path=off`), keys in RAM (`keys_zone=cdn:512m`), `proxy_cache_lock
      on`, `proxy_cache_use_stale error timeout updating` so the cache serves
      while MinIO restarts. Hot set stays in the 60 GB page cache anyway.
- [ ] Response headers for public objects: `Cache-Control: public,
      max-age=31536000, immutable` (object keys are content-addressed:
      `banner-<nanoid>.jpg`, renditions derive from them), so browsers and any
      later external CDN keep them. HLS playlists stay `no-cache`.
- [ ] `/healthz` on the cache that checks MinIO `/minio/health/cluster`.
- [ ] Later, if the home uplink becomes the ceiling: put a pull CDN (Bunny or
      similar) on `cdn.tahti.live` with this cache as origin; nothing in the app
      changes. Presigned audio stays origin-only.

## Phase 4 — cutover (short maintenance window)

- [ ] tahti-org: make the endpoint overridable — `MINIO_ENDPOINT:
      ${MINIO_ENDPOINT:-http://minio:9000}` in the `x-app-env` anchor of
      `infra/docker-compose.stack.yml` (it is hard-coded today) and the same in
      `stack.env.worker-remote` for vimage7.
- [ ] Freeze writes for the delta: put the API in read-only/maintenance or
      accept a final `mc mirror` of objects written during the seed
      (`--newer-than` the seed start).
- [ ] vimage `stack.env`: `MINIO_ENDPOINT=http://192.168.2.107:9000`, service
      account keys; recreate `api`, `worker*`, `orchestrator`, `cron-runner`.
      vimage7 `worker-transcode` same.
- [ ] NPM host 51 on pi4: upstream `192.168.2.107:8080` (back up DB + conf
      first, method in the pi4 memory note). Add `proxy_buffering off` for
      `/tahti/flac/` there too, and raise `client_max_body_size` if uploads go
      through `cdn.` (presigned PUT).
- [ ] Smoke: upload a banner in Studio, play a FLAC, open a public profile,
      start a live stream (HLS `hls-minio-sync` every 4 s now crosses the LAN;
      watch its latency).
- [ ] Rollback: flip `MINIO_ENDPOINT` and NPM upstream back; vimage's MinIO is
      the replica (Phase 5) so it is current.

## Phase 5 — redundancy

- [ ] **Live second copy:** MinIO bucket replication tahti.local → vimage
      MinIO (`/share/disk2/tahti-minio`, separate disk from vimage's root) for
      `tahti`, `audio`, `covers`, `recordings`: `mc replicate add --remote-bucket
      ... --replicate "delete,delete-marker,existing-objects"`. Async, seconds of
      lag, monitored via `mc replicate status`. vimage's MinIO becomes the warm
      standby used by the rollback step.
- [ ] **Failover:** manual runbook first (NPM upstream + `MINIO_ENDPOINT` back
      to vimage, writes resume there, re-seed tahti.local after). Automating it
      (NPM custom `upstream` with `backup` server) only for reads; never
      dual-write.
- [ ] **Point-in-time safety:** versioning (Phase 2) + 30-day noncurrent
      retention covers app bugs that overwrite or delete; replication of
      deletes is safe because versions survive.
- [ ] **Offsite:** `MIRROR_BUCKETS` now includes `tahti` (hotfix applied). The
      113 GB `/mnt/fast` SSD is too small for a full local mirror. LAN second
      copy = tahti.local (seed in progress). Offsite third copy =
      **Hetzner HEL1 MinIO** (see org `docs/failover-home-hetzner.md` /
      `docs/todo/home-hetzner-failover.md`), not UpCloud/`tahti-dr`
      placeholder — object-lock/retention on the DR side so a compromised key
      cannot wipe it.
- [ ] Postgres stays on vimage; the weekly `backup.sh restore-test` can move to
      tahti.local `/mnt/fast` (throwaway DB), as onboarding suggested.
- [ ] Monthly restore drill: pick 20 random keys from Postgres
      (`Sound.bannerUrl`, `Sound.audioKey`, avatars), fetch them from the DR
      copy, compare checksums. Script it in `scripts/assert-minio-dr.sh --sample`.

## Phase 6 — cleanup and docs

- [ ] After 14 days without rollback: stop vimage's `minio` serving role (keep
      it as replica target), drop the `minio` healthcheck dependency for app
      containers on vimage, remove the dead `stack_minio` volume only after the
      DR copy is verified.
- [ ] Update `ops/BACKUP.md` RPO/RTO table (tahti.local primary, vimage replica,
      DR offsite), `docs/ARCHITECTURE.md`, tahti-org
      `docs/todo/tahti-local-onboarding.md` (fold), and the pi4 NPM note.
- [ ] `tahti-ops check minio-dr --strict` in the nightly cron with alerting.

## Decisions for the user

1. Accept EC:2 (3.3 TiB usable, survives 2 disk failures) on recycled disks.
2. Offsite target for the DR copy: UpCloud object storage (`tahti-dr`, already
   named in BACKUP.md) or B2/other.
3. External pull CDN now or only when the uplink saturates.
4. Maintenance window for Phase 4 (read-only API for the final delta).
