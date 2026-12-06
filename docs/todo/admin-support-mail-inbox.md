# Admin support mail inbox

**Status:** partial

## Goal

Board / admin can read and reply to customer email from the admin panel. All public `@tahti.live` contact addresses land in one mailbox for now.

## Done in tree

1. Expanded `ops/mail/tahti-aliases.example` + EMAIL.md (hello, support, hi, help, info, press, tech, legal, tietosuoja, hallitus, ops, admin, board → `jani@tahti.live`).
2. tahti-org: IMAP-backed `/api/admin/mail/*` (status, list, read, reply) gated by `requireBoard`; `SUPPORT_IMAP_*` config; soft-empty when unset.
3. tahti-web: Admin Inbox tab **Mail** (default) with mock data; replies as `support@tahti.live`.
4. What's new `0.0.529`.

## Left

- Apply aliases on vimage6 from the example file.
- Set `SUPPORT_IMAP_*` on the API host and redeploy.
- Live board check: open `/admin/moderation/mail`, read + reply.
