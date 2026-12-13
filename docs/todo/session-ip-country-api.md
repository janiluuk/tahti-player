# Devices: IP address and country from the API

**Status:** partial

Web side shipped in 0.0.550: Settings → Security → Devices shows `countryCode` (as a localised country name) and `ipAddress` on each row when `/api/me/sessions` returns them. Privacy policy (0.0.573) documents that sign-in IP and country stay with the session and are deleted when it ends.

## Done (tahti-org `feat/session-ip-country`)

- [x] `Session`: `ipAddress` / `countryCode` + migration
- [x] `createSession` stores IP + `countryFromIp` from login, TOTP, OAuth, setup-password, reset-password
- [x] `GET /api/me/sessions` returns both; current session without stored IP falls back to `request.ip`
- [x] `AuthSessionListItemSchema` optional nullable fields
- [x] Privacy page mentions device sign-in IP/country

## Left

- [x] Merge + deploy tahti-org (`tahti-org#1228`, confirmed live in `next-50u`: prod sessions return `ipAddress`/`countryCode`)
- [ ] Live sign-in on tahti.live shows country and IP under Devices
