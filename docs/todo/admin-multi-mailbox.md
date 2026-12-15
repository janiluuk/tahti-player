# Admin multi-mailbox reader & public address audit

**Status:** partial

## Done

- Audited all publicly exposed `@tahti.live` addresses in `tahti-web` (`support@`, `legal@`, `tietosuoja@`, `tech@`, `hallitus@`): all are included in `SUPPORT_MAIL_ALIASES` and routed to the shared support IMAP box.
- Added a multi-select mailbox filter bar (`All` + toggle per address) and recipient (`→ {row.to}`) display to `MailTab.tsx` (#2428).

## Left

- Add multi-IMAP-account config & endpoints in `../tahti-org` (`apps/api/src/routes/admin/mail.ts` + `lib/support-imap.ts`) so separate IMAP accounts (beyond the shared alias box) can be read and replied to from Admin → Mail.
