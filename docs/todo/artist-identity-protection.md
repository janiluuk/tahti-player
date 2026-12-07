# Artist identity protection (gaps from "Music Streaming Is Broken")

**Status:** partial

Source: Venus Theory, *It's Not Just You: Music Streaming Is Broken Now* (YouTube `plleJ0Zv0Ww`, 2025-09-08). The video is one of the founding arguments for Tahti; What is Tahti (`/what-is-tahti`, `content/whatIsIt.ts` → `whyPoints`) maps each problem to Tahti's answer. Every claim on that page was checked against `../tahti-org` on 2026-12-06. These are the places where Tahti does **not** yet fully deliver what the video asks for. All need `../tahti-org` work (ask before touching it).

## Gaps

- [ ] **Spotify artist link proves existence, not ownership.** `PUT /api/me/spotify-profile` (`apps/api/src/routes/me/spotify-profile.ts`) saves any artist URL that resolves in the Spotify catalog. Anyone can link another artist's profile. Before anything treats it as "yours" (DSP delivery mapping, a verified badge, imports), require proof: a code placed in the Spotify bio, or board review. Product call.
- [ ] **DSP delivery (Revelator) consent.** Tahti is a distributor for members, the exact layer the video blames. Check what artist name, featured artists and artist-profile IDs a delivered release sends. A credited or featured Tahti artist should approve in-app (plus an email) before a release naming them is delivered, and delivery to an existing DSP artist profile should require the ownership proof above.
- [x] (next-50s, tahti-org `lib/artist-name-claim.ts`) **Free-text `Sound.artistName`.** `sound-metadata.ts` allows any 120-char name (only emails are rejected), so a track on my channel can be credited to another Tahti artist's display name. Warn or block when it matches another account's username/display name unless that account is a member of the channel or group.
- [x] (next-50s: new device + new place in 50r; payout account created/enabled/paused/bank changed in `lib/payout-notice.ts`; email, password, two-step and API token notices already existed) **Account-change notifications.** No email was found for a new-device sign-in, email change, payout/Stripe change or two-step sign-in being turned off. The video's ask: "an email notification about a change on your account or an approval code". TOTP exists (`login-totp.ts`); add the notifications, and require the code for payout and email changes when TOTP is on.
- [ ] **Impersonation report turnaround.** `ContentReport` exists; publish a board target (e.g. 48 h for impersonation and AI clones of a member) in Help → Feedback & support, and let the reported artist see the report's state.
