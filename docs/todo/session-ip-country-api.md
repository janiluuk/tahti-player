# Devices: IP address and country from the API

**Status:** blocked

Web side shipped in 0.0.549: Settings → Security → Devices shows `countryCode` (as a localised country name) and `ipAddress` on each row when `/api/me/sessions` returns them. The API does not store or return them yet, so live rows show no location. Blocked on approval to edit `../tahti-org`.

## Plan (tahti-org)

- [ ] `Session`: add `ipAddress String?`, `countryCode String?` plus a migration (`core."Session"`).
- [ ] `createSession(prisma, userId, { deviceLabel, ip })` stores `ip` and `countryFromIp(ip)` (`apps/api/src/lib/geoip.ts`, already used by listen stats). Pass `request.ip` from `startLoginSession`, setup-password and reset-password.
- [ ] `GET /api/me/sessions` returns `ipAddress` and `countryCode`; for the current session with no stored IP (older sessions), fall back to `request.ip`.
- [ ] `AuthSessionListItemSchema` in `@tahti/shared`: optional nullable `ipAddress`, `countryCode` (length 2).
- [ ] Privacy page: mention that sign-in IP and country are kept with the session, for the account owner's device list, and deleted when the session ends.

## Done when

A real sign-in on tahti.live shows its country and IP under Devices.
