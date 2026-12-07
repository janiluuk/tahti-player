# New-sign-in email only from a new city or country

**Status:** open

Requested 2026-12-07: send the "New sign-in to your Tahti account" notice for a
login from a new device only when that login comes from a city or country the
account has not signed in from before. A new browser at home stays quiet.

## Where it lives (tahti-org)

- `apps/api/src/lib/sign-in-notice.ts` `recordSignIn`: today it emails when the
  `deviceLabel` was never seen in this user's `USER_LOGIN` audit rows (first
  sign-in sends nothing), then writes the `USER_LOGIN` audit row with
  `{ username, deviceLabel }`.
- `apps/api/src/lib/geoip.ts`: geoip-lite lookup (`{ country, city }`), skips
  private ranges. City data is in the lazily loaded database.
- Copy: `packages/shared/src/account-email-copy.ts` kind `new-sign-in`.

## Plan

1. Pass the request IP into `recordSignIn` (all callers: password login, 2FA
   finish, OAuth, refresh-token device login) and store `country` and `city`
   (never the raw IP) in the `USER_LOGIN` audit meta.
2. Send only when the device is new AND (country not seen before OR city not
   seen before for that country). Unknown location (private IP, lookup miss):
   fall back to today's device-only rule, so a failed lookup never hides a
   real new sign-in.
3. Older rows without location: treat as "seen nowhere"; for the first
   location-aware login after deploy, compare only against rows that have a
   location, and stay quiet if there are none yet (avoids a burst of emails).
4. Mention the place in the email ("from Helsinki, Finland") in en + fi.
5. Tests in `sign-in-notice.test.ts`: same city new device (no email), new
   city same country (email), new country (email), unknown location (device
   rule), first-ever sign-in (no email).
6. Note the change in What's new (Settings → About) under Settings.

## Open question

- Is a new city inside the same country worth an email, or country only? The
  request says city or country; build city + country, keep the city check
  behind one constant so it is easy to relax.
