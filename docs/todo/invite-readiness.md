# Invite readiness — production check

**Status:** partial

Checked 2026-12-05 before inviting the first real artists. Read-only against
production plus the mock signup journey. No account was created: the register
probe used the reserved username `admin` and stopped at `409 username is reserved`.

## What is ready

- `GET https://api.tahti.live/health` returned `status: ok`. Postgres, Redis,
  MinIO, Centrifugo, orchestrator, Icecast, the Discord bot and live-streams
  were all `up` (uptime about 8 hours at 01:08 UTC).
- `/verify` answers 200 on `tahti.live`. `app.tahti.live` and `beta.tahti.live`
  redirect there, so a verification link built with either host still opens
  the confirm page.
- SPF on `tahti.live` includes `mailgun.org`. DMARC is `p=quarantine` and
  reports to Mailgun.
- hCaptcha is off on both sides, so they agree. The live web chunk
  `useHcaptcha-CisUH494.js` has an empty sitekey (`() => ""`), and
  `POST /api/auth/register` did not answer "hCaptcha verification failed".
  Signup is not blocked by a missing widget. It is also not protected from
  bots until a real sitekey and secret are paired.
- Auth rate limit is on (`x-ratelimit-remaining: 119` on that probe).
- The mock app now keeps a confirmation link. Sign-in stays blocked until
  that link is opened, then a new artist can upload. Covered by
  `packages/tahti-web/e2e/new-artist-first-track.spec.ts` and
  `src/api/mock-mailbox.test.ts`.

## Blocker before inviting people

- **DKIM for `@tahti.live` does not point at a key.** `mailo._domainkey`,
  `k1._domainkey` and the other `*._domainkey` names are CNAMEs to
  `tahti.live`, whose TXT is the SPF record, not a DKIM public key. DMARC
  is `p=quarantine`. If Mailgun's return path does not align with
  `tahti.live`, Gmail and others can quarantine "Verify your Tahti email
  address". Fix the Mailgun DNS (the selector in `ops/EMAIL.md` is
  `mailo._domainkey`) so it CNAMEs to Mailgun's DKIM host, then send one
  real signup to a Gmail and an Outlook address and confirm it lands in
  the inbox. The Mailgun HTTP key in this session was rejected, so send
  volume and bounce rate were not read.

## Still open from the signup audit

Terms on Join, the Listener/Artist choice (every signup still gets a
channel), and the membership story. Those are product calls in
`signup-to-first-upload-audit.md`. They do not stop a small invited group
if the people know they are joining as artists.

## Mock captcha-off assert (next-50h)

`e2e/new-artist-first-track.spec.ts` asserts the Join form has no
`hcaptcha-widget-stub` before Create account, so the captcha-off mock path
stays covered when someone re-enables the widget stub by mistake.
