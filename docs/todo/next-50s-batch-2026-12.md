# Next 50s batch (2026-12-07)

**Status:** partial

Stacked on Next 50r (tahti-org and tahti-player `feat/next-50s`).

Shipped:

- Payout account emails (created, enabled, paused, bank changed) from Stripe Connect onboarding and webhooks.
- `artistName` can't be another Tahti artist's name unless they are credited by profile.
- Facebook: daily Page events import (Graph API, off until configured), event page Facebook link, source label.
- Help: account-security emails list + "Protecting your artist name"; Why Tahti exists adds "Your name on someone else's track" and "Account takeovers"; README Artist protection sections in both repos.
- `getJson`/`sendJson` send the bearer token (raw fetch allowlist 36 → 33).

## Left

1. [ ] Facebook Pages list + Page token from the user, then a dry run (see `events-import-daily.md`).
2. [ ] `artist-identity-protection`: Spotify link ownership proof, DSP delivery consent, impersonation report turnaround and report state for the reported artist.
3. [ ] Carried from next-50r: ops leftovers, yaniho embeds (needs a write token), yaniho page audit leftovers.
