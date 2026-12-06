# Admin plugin panel — phase 1 (read-only)

Next 50e slice `admin-plugin-panel-phase1-spec`. Spec only; no new API shapes.

## Goal

Give board/admins a read-only view of marketplace plugins: what the registry
lists, what this install has, and a coarse status. Phase 1 does not install,
enable, disable, or configure plugins.

## Surfaces

- Route: `/admin/plugins` (or an Admin → Platform → Plugins tab beside Add-ons
  review), behind board role.
- Data sources already in this monorepo / known siblings:
  - Catalog: `../tahti-registry` `plugins.json` (and themes) — same source as
    [`docs/agent/REGISTRY.md`](../../../docs/agent/REGISTRY.md).
  - Discovery widget installs / moderation: existing
    `GET /api/admin/addons` (response key `widgets`) already used by
    `AdminAddonsView` / `admin-addons.ts` — reuse those fields only.
  - Theme gallery / review: existing `GET /api/v1/themes/gallery`,
    `/api/admin/themes` (see `docs/API-REFERENCE.md`).
  - Desktop runtime install list: on-disk player `plugins.json` (local
    installs). Phase 1 web UI does not invent a desktop install sync API.
- Do not invent DTOs. Reuse registry listing fields (`id`, `name`, `version`,
  `downloadUrl`, category) and the installed / moderation fields the host or
  admin add-on routes already return. Categories without an existing list
  route stay catalog-only (“no install API yet”).

## Phase 1 UI

1. **Registry list** — every catalog row with name, version, category, and a
   link to the registry source / release tag.
2. **Installed** — mark which catalog ids are present locally (or “web-only
   widget” for in-app add-ons that are not marketplace zips).
3. **Status** — one of: `listed`, `installed`, `update available` (catalog
   version newer than installed), `unknown` (installed id not in catalog);
   for discovery widgets, also surface the existing moderation lifecycle
   values the add-ons API already returns (`DRAFT` / `PENDING` / `APPROVED` /
   `REJECTED` / `DISABLED`).

No actions in phase 1 except refresh / open registry URL.

## Out of scope (later phases)

Install, update, remove, enable/disable, Configure modals, sandboxed review,
bundle upload, metadata PATCH/DELETE, and any new admin write APIs. Broader
multi-category project:
[`docs/todo/admin-plugin-management-panel.md`](../../../docs/todo/admin-plugin-management-panel.md).

## Done when

This doc is accepted and a follow-up PR can implement the read-only view
without new contracts.
