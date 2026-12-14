# Next 100k batch (2026-12-14)

**Status:** partial

Code shipped in one tahti-org PR and one tahti-player PR (branch `feat/next-100k` in both):

- API trusts every proxy hop on the LAN (`trustProxy` = loopback, link-local, private ranges). Before, every tahti.live visitor reached the API as the pi4 proxy (`192.168.2.6`): one shared rate-limit bucket, no session country, IP dedupe seeing one client.
- Radio shows pick tracks by tag and tempo window as well as genre; admin form has tags and slowest/fastest BPM.
- Internet stations: Coming up from the station's own guide (Radio Helsinki `djonline.js`), `GET /api/v1/internet-radio/coming-up`, shown on the station page.
- Devices name browser and system instead of the raw user agent.
- Finnish: post-sign-in profile prompt, euro amounts and payouts line, new-tab hint, @-mention tip, About / What is it / How it works pages.
- Notifications in the recipient's `uiLocale`: governance (motions, elections, discussions), background job notices, moderator, track share, green room, event tag, fan sub ended, board account changes and removals.
- OpenAPI: radio show body documented; every route gets a tag from its path (no-tag gaps 194 → 0).

## Left

1. [ ] After the org deploy: Settings → Security → Devices on tahti.live shows a real IP and country for a new sign-in (`session-ip-country-api.md`).
2. [ ] After deploy: Radio Helsinki station page lists Coming up; a beta radio show with tags/BPM picks matching tracks.
3. [ ] Ops (carried): grafana.tahti.live still 502 (2026-12-14); DKIM `mailo`/`k1`/`default` still CNAME to the apex (only `mail._domainkey` has a key).
4. [x] (Next 100s: every `notification.create`/`createMany` site in api, worker and db already sends Finnish copy; nothing left) Remaining English notification copy (about 70 other `notification.create` sites in org already go through `notification-copy.ts` or are admin-only; spot-check with a Finnish account).
