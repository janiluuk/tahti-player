# Screen-reader runbook

A route-by-route checklist for one human VoiceOver (Safari, macOS) or NVDA
(Firefox or Chrome, Windows) pass. It fits in about an hour. Routes come from
`src/router/routes-*.tsx`; the URLs below are the mock app's
(`VITE_FORCE_MOCK=1 pnpm dev:tahti`, login `artist@tahti.live` / any password).
Findings feed [`docs/todo/screen-reader-pass.md`](../../../docs/todo/screen-reader-pass.md).

Axe already guards the automated half (names, roles, contrast, label in name)
in `e2e/a11y-axe-*.spec.ts`. This pass covers what axe cannot judge: reading
order, announcements, focus movement and whether the words make sense.

## Setup (5 min)

- Start the mock app and open it in the screen reader's browser. Use a fresh profile so no stored session or consent state hides first-run behaviour.
- VoiceOver: `Ctrl+Option+U` opens the rotor; use Headings, Landmarks, Links and Form Controls. NVDA: `H` / `D` / `K` / `F` jump by heading, landmark, link and form field; `NVDA+F7` lists them.
- Keep speech viewer (VoiceOver caption panel or NVDA speech viewer) open and copy lines that sounded wrong into the findings table at the end.

## Checks on every route

Run these on each route below; the route rows only list what is specific.

- [ ] Landmarks: one `main`, a navigation landmark, and `Skip to content` is the first Tab stop and lands on `main`.
- [ ] Exactly one page `h1`, and it names the page. Heading levels do not skip.
- [ ] After a client-side navigation, focus or the announcement tells you the page changed (no silent route change).
- [ ] Every control reads a name and role; toggles read their state ("pressed", "selected", "expanded").
- [ ] Icon-only buttons read what they do, not the icon name; links that open a new tab say so.
- [ ] Images carry meaningful text or are skipped; cover art is not read as a file name.
- [ ] Loading and empty states are announced (no silent spinner, no unlabelled blank).
- [ ] Errors are read when they appear and are tied to their field.
- [ ] Tab order follows reading order; no focus trap outside a dialog; Esc closes dialogs and returns focus to the opener.

## Route list (about 50 min)

### Sign in and onboarding (8 min)

| Route                                 | Specific checks                                                                                                                                                                                                                                     |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/login`                              | Email and Password announce as required fields; a wrong password is read out; the 403 "verify your email" state offers a readable Resend control; open Join and confirm the switch is announced                                                     |
| `/join`, `/signup`                    | Listener-default Join: Email, Password and Confirm password only (no account-type radios, no Artist name); Terms and Privacy links under Create account; mismatched passwords are read; after submit, Check your email waits without trapping focus |
| `/verify`                             | The result (verified, expired, resend) is announced without moving focus away; after a successful verify the auto-sign-in handoff is announced                                                                                                      |
| `/forgot-password`, `/reset-password` | Confirmation message after submit is read                                                                                                                                                                                                           |
| `/onboarding`                         | Step changes are announced; the progress position ("step 2 of 4") is readable                                                                                                                                                                       |

### Listen and discover (12 min)

| Route                                | Specific checks                                                                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                  | Each row (radio, new releases, Selects) is a labelled region or heading; carousels can be crossed with Tab without trapping           |
| `/discover`                          | Tabs (Discover, Feed, Events, Parties, Artists, Groups, Venues) read as a tablist with the selected tab; arrow keys move between tabs |
| `/search`, `/search?tag=ambient`     | The search field is labelled; result count or "no results" is announced after typing                                                  |
| `/radio`, `/radio/show/$channelSlug` | Live badge reads "on air"; station add/remove state is announced                                                                      |
| `/radio/station/$stationId` | Station name is the `h1`; play/pause and favourite announce state; programme list is reachable by heading or list |
| `/schedule`                          | The programme reads as a table or list with day and time per show                                                                     |

### Public pages (10 min)

| Route                                             | Specific checks                                                                                                                          |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `/u/northern-lights`                              | Artist name is the `h1`; Follow reads its name and pressed state; profile tabs read as a tablist                                         |
| `/t/northern-lights-archive-2`                    | Title, artist, play and like read together; tab counts ("Collections 2") read sensibly; comments list and the comment form are reachable |
| `/r/dj-moonlight-release-2`                       | Track list reads in order with track numbers; play per track is distinguishable                                                          |
| `/u/northern-lights/c/northern-lights-open-crate` | Collection tracks and Play all are labelled                                                                                              |
| `/events/evt-mock-1`                              | Date, time, venue and the calendar actions read in order                                                                                 |
| `/party/lp-mock-scheduled`                        | Party status and start time are read; joining announces the result                                                                       |
| `/embed/r/dj-moonlight-release-2`                 | The embed has a title, a play control and a track list without the app shell around it                                                   |

### Player (6 min)

Start a track from any page above, then:

- [ ] Player bar: play/pause, previous, next, seek, volume, mute, queue each read name and state; play/pause announces the change.
- [ ] Seek slider reads time as "1 minute 20 seconds of 3 minutes", not a bare percentage; arrow keys step it.
- [ ] Track change is announced (title and artist) without stealing focus.
- [ ] Open the full-screen player and the queue rail: focus moves in, Esc returns it to the opener, background is not reachable.
- [ ] Keyboard shortcuts documented in Help match what actually works with the screen reader running.

### Library (4 min)

| Route                                      | Specific checks                                                              |
| ------------------------------------------ | ---------------------------------------------------------------------------- |
| `/library/favorites`, `/library/playlists` | Tabs read as a tablist; a like or add-to-playlist action announces success   |
| `/library/files`                           | Chips (Media, Stash) read selected state; bulk selection announces the count |
| `/messages` | Thread list and open conversation; sending a message announces success; unread state on the list |

### Studio (10 min)

| Route                                                 | Specific checks                                                                                                                                                |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/studio`                                             | Section tiles are links with readable names; stats read label before value                                                                                     |
| `/studio/upload`                                      | The drop zone is a real button with a name; file progress and completion are announced; per-file errors are read                                               |
| `/studio/sounds`                                      | Search and filter chips announce selected state; status / visibility / pinned filters read pressed when set; empty catalog says so; row actions name the track |
| `/studio/fans` | Fans hub cards and chat entry are named; empty and loading states are announced |
| `/studio/sounds/$id/editor`, `/studio/editor/$id`     | Failed project load announces Retry and never implies a save; open-without-edit does not announce a spurious Saving                                            |
| `/studio/releases/$id`                                | Table or list headers read with each cell; row actions say which row they act on                                                                               |
| `/studio/go-live`                                     | Start and stop state, and the live indicator, are announced                                                                                                    |
| `/studio/events/new`, `/studio/listening-parties/new` | Date and time pickers are operable by keyboard and read their value                                                                                            |
| `/settings` (opens as a modal)                        | Dialog is announced with its title; focus is trapped inside; closing returns focus                                                                             |

### Channel and become-artist (4 min)

| Route                                                        | Specific checks                                                                                                 |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `/u/$slug` (channel with empty releases / playlists / shows) | Empty catalog blocks are omitted or announce empty, never a silent blank section; Member badge text is readable |
| `/settings` → Account (listener)                             | Become an artist CTA reads as a button with purpose; confirming the flow announces the next step                |

### Admin spot check (5 min, board account)

| Route               | Specific checks                                                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `/admin`            | Hub cards read their counts; every tab group reads as a tablist                                                                  |
| `/admin/moderation` | Report rows read reporter, target and the action buttons per row                                                                 |
| `/admin/storage`    | Storage servers panel: loading, load error with Retry, and “usage isn’t available yet” when tokens are missing are all announced |

### Help and info (2 min)

| Route                                  | Specific checks                                                                                                        |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `/help`, `/help/$slug`, `/for-artists` | Article sections are headings; the English / Suomi switch reads its state and the language of the page changes with it |
| `/terms`, `/privacy`                   | Long documents are navigable by heading                                                                                |

## Findings

File each failure as one row, then as one slice in `docs/todo/`.

| Route | Reader and browser | What was read | What should be read | Severity |
| ----- | ------------------ | ------------- | ------------------- | -------- |
|       |                    |               |                     |          |
