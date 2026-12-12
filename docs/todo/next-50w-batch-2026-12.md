# Next 50w (2026-12-12)

**Status:** partial

Player `feat/next-50w`, org `feat/next-50w` (tahti-org#1242). Fix shipped
separately: Discover → Events filters (#2340).

## Done

1. Events: lineups. `ArtistEvent.lineup` `{ name, url, username }`; a name links to a Tahti artist only when exactly one artist with a channel has that display name or username; email-like names and non-http links refused. Konekellari imports carry performers. Event page Lineup block (story `Tahti/Events/EventLineup`), lineup rows in the event form (todo folded).
2. Studio home: the setup checklist goes away once profile and first track are done; going live stays on the header's Go live button.
3. Discover → Events: Include non-music events, Region and Calendar filters were written to the URL but never read back (#2340, 0.0.588).
4. Production: tahti-org#1241 (event position in the response schema) merged; map pins show real venues once deployed.
5. New todo: Esc on full views returns to the listing (built in 50x).

## Left

1. [ ] Klubitus lineups: parse performer lines from the description (only Konekellari has a structured lineup today).
2. [ ] Carried from 50v: Facebook Pages + tokens into `stack.env`; signed-in live checks, yaniho write token, board impersonation turnaround target.
