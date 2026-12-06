# Registration → first track upload: UX audit

**Status:** open

Audit of the path a new artist takes: Join → verify email → first sign-in →
profile setup → Studio → upload the first track. Done 2026-11-30 by reading
`tahti-web` and `tahti-org` code (`/api/auth/register`, `/verify`, `/login`,
`/api/uploads/prepare|complete`) and walking the mock app
(`VITE_FORCE_MOCK=1`, 1024 px wide).

Not done: a real-backend run with a brand-new account (no accounts were
created on production). The mock has seeded demo data, so the true first-run
empty states (empty Studio, empty Music) were not seen. Items marked
**verify** need a real run on beta before they are closed or demoted.

Priorities: **P0** blocks a public release, **P1** must ship with it (a new
artist gets stuck or misled), **P2** polish / inconsistency.

## The journey as it is

1. `/join` redirects to `/` and opens the Join dialog (`AuthDialog`). Fields:
   email, account type (Listener / Artist / Band), name, password, confirm.
2. `POST /api/auth/register` creates user, **a channel**, membership
   `PENDING_EMAIL`, and mails `…/verify?token=`.
3. `/verify` verifies; membership becomes `PENDING_PAYMENT`; message says to
   log in and pay the €40 annual membership.
4. Login (`403 Please verify your email` until verified). Lands on `/`
   (Listen) with the community-guidelines banner on top.
5. An 8 s toast offers "Finish setting up your profile?" → `/onboarding`
   (five tabs) → Finish → `/studio`.
6. Studio home → Music → Upload tile → `/library/upload` (Library tabs).
7. Choose file → Upload → presigned PUT → `/api/uploads/complete` →
   `/studio/sounds/$id?edit=true`.

## P0 — release blockers

- [x] **Unverified accounts have no way to resend the verification mail.**
  Login answers 403 "Please verify your email before logging in" with no
  link or button. The only resend UI is `MembershipStatusPanel` in Settings →
  Account, which needs a signed-in session, so it is unreachable for exactly
  the people who need it. A lost or expired mail (24 h) is a permanently
  stranded account. Fix: resend on the login error, on `/verify` (token
  expired / invalid, done 2026-12-02) and on the post-register message, using
  `POST /api/auth/resend-verification` (exists, `resendVerificationEmail`).
  Done 2026-12-02 in the Join/Log in dialog: the login 403 shows "not
  verified yet" with Resend (and Forgot password), the post-register state
  has Resend. The endpoint works signed out with only the email, sits in the
  auth rate-limit bucket and answers the same message for any address (no
  API change needed).
- [x] **First upload is public and auto-aired.** Decided 2026-11-30: the
  first upload stays public (and joins the rotation); the artist can switch it
  to private during upload (`UploadVisibilityControl` on the upload page and
  dialog; private also opts out of the rotation). The mock now matches the API.
  Done 2026-12-02: after an upload the sound page says "Your track is public"
  (and whether it plays in the rotation) or "Your track is private", and the
  header chip shows the saved visibility; untitled uploads are named by
  `titleFromFilename` (`final_mix_v3.wav` → "Final mix v3").
- [ ] **No consent / terms step on Join.** The dialog has no terms, privacy
  or community-guidelines acceptance; guidelines show up later as a banner on
  Listen. Association/legal call for a public launch (GDPR basis for the
  account, rules for uploaded content). If a checkbox or linked sentence is
  needed it belongs in `AuthDialog` and `RegisterSchema`.
- [~] **hCaptcha vs signup (verify).** `registerRequest` never sends
  `hcaptchaToken`. If the API runs with a real `HCAPTCHA_SECRET`,
  `/api/auth/register` answers 400 "hCaptcha verification failed" for every
  signup. `final-season-hardening.md` already notes the CI build has no
  `VITE_HCAPTCHA_SITEKEY` (chat join). Confirm production's secret state;
  either wire `useHcaptcha` into the Join dialog or record that register is
  deliberately unprotected.
  Done 2026-12-02: the Join dialog (and Resend) render `useHcaptcha` and send
  `hcaptchaToken` when `VITE_HCAPTCHA_SITEKEY` is set; unset, nothing
  changes. Still open: confirm production's `HCAPTCHA_SECRET` state and that
  the web build gets a matching `VITE_HCAPTCHA_SITEKEY` (a real secret
  without a sitekey still rejects every signup).
- [x] **`/verify` shows developer copy.** Done 2026-12-02: a link token only
  verifies and shows the result; the code field sits behind "Enter code
  manually"; a used link says already verified + Log in; expired/invalid
  offers Resend (`ResendVerificationForm`). The first screen after the email
  link reads "Open the link from your signup email, or paste the token below.
  Calls `GET /api/auth/verify`." plus a bare token field, and "Need an
  account?" is hard-coded English (`VerifyView.tsx`). With a valid token in
  the URL the page should only verify and show the result; the token field
  belongs behind an "enter code manually" fallback. A second visit to the link
  shows "Token already used" with the token box — it should say the email is
  already verified and offer Log in.

## P1 — must ship with the launch

- [~] **"Listener / Artist / Band" on Join is cosmetic.** Join no longer shows
  the picker (2026-12-06): everyone registers as a listener by default;
  `/join?as=artist|band` only stores a pending artist hint. The API still
  creates a channel for every account, so
  `getAccountRole` returns ARTIST for everyone (channel present) and
  `StudioGate`'s "Studio is for artists / create your channel" state cannot
  appear for a web signup. A listener signup still gets Studio, a
  channel and an `@slug.tahti.live` address. Decide: create the channel only
  for artist kinds (API) or drop the choice from Join. Related UI facts:
  Artist is preselected while the front-page CTA says "Join free" (listener
  wording); the pending kind is kept in `sessionStorage`, so opening the
  verification mail on another tab or device loses it (Band silently becomes
  Solo); the Listener flag in `localStorage` is tied to the registering
  email/username since 2026-12-02, so another account signing in first no
  longer consumes it.
- [x] **Join form can be submitted twice.** After a successful register the
  dialog only appends the "check your email" message; fields stay filled and
  Create account stays enabled. A second click answers "email is already
  taken". After success replace the form with a confirmation state (address
  mailed, Resend, Close). In mock mode the dialog switches to Log in and the
  message disappears, so the mock never shows this state.
  Done 2026-12-02: confirmation state (address, Resend, Close); the mock shows
  the same state plus a "Sign in" shortcut.
- [x] **Finnish and non-ASCII names break the handle.** `slugifyUsername` in
  `AuthDialog` strips everything outside `a-z0-9`, so "Äänitys" becomes
  `nitys` and "Ääniwalli" `niwalli`; a name of only symbols or emoji yields an
  empty handle and a disabled Create account button with no explanation. The
  API helper `suggestUsernameFromName` already NFKD-normalises; reuse that
  logic, and show why the button is disabled. The handle is shown only as a
  small hint under the name field ("Your handle: audit-artist") yet becomes the
  public domain `handle.tahti.live` — make it an editable, explained field.
  Done 2026-12-02: `lib/handleFromName.ts` folds accents like the API; Join has
  an editable Handle field (`.tahti.live` suffix, explained) that follows the
  name until edited; a disabled Create account names the first missing thing.
- [ ] **The membership story contradicts itself.** Verify tells the user to
  "complete your €40 annual membership payment to join Tahti ry"; nothing in
  the API gates uploading on membership; Studio then shows a "Community
  account" badge next to "Artist"; `/signup/payment` says "Sign in to purchase
  Tahti ry membership". A new artist cannot tell whether payment is required
  to upload. Settle the rule and align the verify message, the badge wording
  and one post-signup place that explains membership as optional (or required).
- [x] **No first-run path from sign-in to "upload your first track".** Done
  2026-12-02: an artist with no tracks who signs in on Listen (or anyone
  signing in from `/verify`, `/join`, `/login`) lands on Studio
  (`useFirstRunLanding`); Studio home leads with `FirstRunCard` (Upload →
  Profile → Go live) until the first track exists. Google/Facebook
  sign-ins are covered too: `OAuthReturnHandler` marks the sign-in when this
  tab's pending provider (sessionStorage) comes back. The toast title was already translated. After
  verify and login the user lands on Listen (known: "sign-in lands on `/`",
  `beta-launch-findings.md`) behind the guidelines banner. Onboarding is a toast
  that disappears after 8 s; "Not now" suppresses it forever (localStorage). The
  toast title "Finish setting up your profile?" is not translated. Studio home
  orders Broadcast, then Music (Upload is the third tile of the second group),
  and the empty-discography prompt renders below all tile groups. Proposal:
  after the first sign-in of an artist go to `/studio`, with a single
  first-run card on top ("Upload your first track" → profile → go live) that
  stays until the first track exists.
- [ ] **Onboarding is five tabs behind one Finish button.** Profile /
  Location & domain / Genres / Appearance / Defaults. Nothing signals that the
  other tabs have content or that Finish saves all of them; Skip returns to
  `/` while Finish goes to `/studio`. (Fixed 2026-12-02: a failed domain
  rename or profile save now keeps the page open with the error instead of
  reporting "Profile set up".) The page promises
  "Your email will be: slug@tahti.live" — verify that mailbox exists, otherwise
  remove the claim. Most field labels and hints are hard-coded English
  (`Bio`, `Show followers`, `Checking…`, `Available`, `Already taken`,
  `Creating…`). Reduce to one required step (name + photo + domain) and move
  the rest to Settings.
- [x] **Upload page: primary action is not the page's focus.** Reached from
  Studio but rendered inside Library (tabs Overview / Favorites / History /
  Sounds / …), so the sidebar highlight jumps from Studio to Library
  (`beta-launch-findings.md`). The first-track upload shares the fold with
  "Last recorded broadcasts" (irrelevant before a first broadcast) and a row
  of large import-source tiles. The Upload button stays a washed-out disabled
  button until a file is chosen. Done 2026-12-02: the page is `/studio/upload`
  (Studio stays highlighted; `/library/upload` redirects), the upload card
  takes the whole row until there are recorded broadcasts, and a large
  primary Upload button appears once a file is chosen.
- [x] **No upload progress, cancel or useful error.** `uploadSoundFile` is a
  single `fetch` PUT (files up to 4 GB): the only feedback is the button label
  "Uploading…". A failed PUT surfaces as `Upload PUT failed (403)`. The page
  copy says "You can leave this page while it processes", which is only true
  after the PUT; leaving during it silently aborts. Add a progress bar
  (XHR/`fetch` upload progress), Cancel, a plain-language error, and a warning
  on leave while uploading. Done 2026-12-02 (`useSoundUpload`, XHR PUT): page
  and dialog show percent + Cancel, storage/API failures read as sentences,
  leaving while the file is sent asks first, and the "you can leave" line
  shows only after the file is stored. Done 2026-12-02: every other
  presigned PUT (stash, versions, stems, artwork, cover, avatar, press kit,
  logo, backdrop, posts, admin) goes through `putToStorage`
  (`api/storage-upload.ts`) and reads as the same sentences.
- [x] **Landing after upload does not say what happened.** The user arrives on
  `/studio/sounds/$id?edit=true` with "Still processing — this can take a
  minute…" and an editable Details tab. There is no statement of visibility
  (see the P0 above), no "Publish", no next step (add to a release, share
  link, go live). Show a visibility chip and a primary next action. Done
  2026-12-02: `?uploaded=true` shows `UploadedNextSteps` (Copy track link
  first when public, Add to a release or playlist, Go live, Dismiss).

## P2 — consistency and polish

- [x] **Signed-out sidebar lists Studio and Admin** Checked 2026-12-02:
  `AppSidebarNav` shows Admin only to BOARD accounts (the mock walk was signed
  in as board); now covered by `AppSidebarNav.test.tsx`. (seen in the mock on
  `/`). **verify** on production; Admin should not be offered to anonymous
  visitors. Clicking Studio signed out shows the login gate (fine).
- [x] **Narrow desktop (1024 px) clips content.** Studio home tiles
  (Collections, Stripe) and Listen widget rows run past the right edge with no
  scroll hint. Rechecked 2026-12-02 on the mock at 1024×768 (sidebars both
  ways): no overflow on Listen, Discover or any Studio tab. Studio home was
  rebuilt in #2200 (no Collections/Stripe tiles), Listen rows are carousels
  with previous/next buttons. `e2e/narrow-desktop-overflow.spec.ts` guards it.
- [x] **Verify success is a dead end for the next step.** Done 2026-12-02:
  Log in opens the dialog on `/verify`; after sign-in artists go to Studio. Only "Continue to
  login"; after login the user is on `/` again (same fix as the first-run path).
- [x] **`/join` URL is not stable.** Done 2026-12-02: `/join` stays in the
  URL with the dialog over Listen until dismissed; `?as=artist|band|listener`
  preselects the type (For artists links use `?as=artist`). It redirects to `/` and opens a modal,
  so a refresh loses the dialog and links like "Tahti for artists" cannot
  preselect Artist.
- [x] **Join and Log in dialogs use different button order** (Join: text
  "Log in" left, "Create account" right; Log in: text "Join" left, "Sign in"
  right) while the forgot-password link sits above them. Acceptable, but pick
  one pattern (secondary left / primary right is already it) and add the same
  "Forgot password?" access from the verify-failed state.
  Done 2026-12-02: every AuthDialog state uses secondary text left / primary
  right (Join, Log in, two-factor, Check your email); the login "not verified"
  state keeps Forgot password next to Resend.
- [x] **Unlocalised strings across the path** Done 2026-12-02 for
  `VerifyView` and `ChannelSetupDialog`; `OnboardingView`,
  `SignupPaymentView` and the toast were already localised. (Finnish users see English):
  `VerifyView`, `OnboardingView`, `ChannelSetupDialog` ("Create … to unlock
  broadcasting, uploads…"), `SignupPaymentView`, the onboarding toast.
  Tracked more broadly in `finnish-localization.md`.
- [x] **API validation errors**: upload errors already map field messages;
  verify the Join dialog does the same for username/email `issues[]`.
  Done 2026-12-02: `issues[]` and the 409 "email/username is already taken",
  "username is reserved" answers land on the email, name, handle and password
  fields; the rest stays the form error.

## Verification plan (before closing)

1. On beta with a fresh mailbox: Join as Artist, never click the mail, try to
   sign in (confirms the resend gap), then verify and sign in.
2. Record the first-run screens (Studio empty, Music empty, Upload, sound
   page after upload) as the journey screenshots; the existing journeys live
   in `packages/tahti-web/scripts/journeys/` and `docs/E2E-JOURNEYS.md`.
3. Upload a real WAV and an MP3 renamed from a non-audio file; check the
   public channel and Tahti Radio rotation for the new track while it is
   still `PENDING` and after `READY`.
4. Check the HCAPTCHA state with the API owner.

## Related

[`beta-launch-findings.md`](beta-launch-findings.md) (Studio sidebar jump),
[`final-season-hardening.md`](final-season-hardening.md)
(hCaptcha sitekey), [`finnish-localization.md`](finnish-localization.md),
[`google-facebook-login.md`](google-facebook-login.md),
[`e2e-coverage-gap.md`](e2e-coverage-gap.md).
