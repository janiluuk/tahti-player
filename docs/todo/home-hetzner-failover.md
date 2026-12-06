# Home → Hetzner failover (player side)

**Status:** open

Org owns compute/DNS/MinIO DR (sibling `tahti-org`):
`docs/todo/home-hetzner-failover.md`, `docs/failover-home-hetzner.md`,
`docs/running-costs.md`, `ops/ARCHITECTURE.md`.

## Player assumptions (must stay true)

- [x] Documented: public media URLs use `https://cdn.tahti.live` —
      `MINIO_PUBLIC_ENDPOINT` unchanged across home ↔ Hetzner flip.
- [ ] After org HEL1 is live: smoke Listen + Studio upload against DR hostname
      (`dr-api.…`) without changing SPA build flags.
- [ ] No SPA hard-coding of home LAN IPs for media.

## Blocked on

MinIO Phase 0–4 on home ([cdn-tahti-local-migration.md](cdn-tahti-local-migration.md))
and org HEL1 provision.
