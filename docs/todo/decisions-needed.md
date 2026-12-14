# Decisions needed (owner, board, lawyer, accountant)

**Status:** blocked

Collected 2026-12-14 (Next 100t) from the closed `partial` todos. Nothing here can be built until someone decides.

## Association and law

- [ ] Register Tahti ry and publish its identity (name, business ID, address, contact) in one imprint block linked from Terms and Privacy; the pages still say "business ID to be registered".
- [ ] Publish the bylaws (säännöt) and make "constitutional" copy quote them exactly.
- [ ] Accountant: tax-exempt status vs the grant model (90 % of surplus as grants, 2 % fee to the pool), taxation of grants to individuals, and whether the €40 membership is a consumer contract (then the withdrawal wording applies to it too).
- [ ] Annual governance calendar (annual meeting, board election, member register, auditor, annual report) in `docs/`, linked from `/governance` and `/transparency`.
- [ ] Confirm the monthly append-only ledger is really published before the claim stays in `legal.ts` / How it works.
- [ ] Lawyer review of the Next 100t legal text: withdrawal-right section and immediate-start consent (fan subscriptions are framed as digital content), legal basis per purpose, the US transfer statement (Stripe and hCaptcha: DPF or SCCs), and the Finnish Terms and Privacy. One-time purchases have no consent box yet.
- [ ] Article 28 processor agreements (Stripe, Hetzner, UpCloud, Revelator, hCaptcha, email provider) and an Article 30 record of processing.
- [ ] Newsletter direct-marketing rules (opt-in, unsubscribe) and Tahti's role as processor for artist lists.
- [ ] Whether the EU Accessibility Act covers Tahti (then an accessibility statement).

## Rights and identity

- [ ] Copyright screening: Content-ID provider and budget (ACRCloud trial?), commercial AcoustID use, DSM Art. 17 legal opinion, Teosto and Gramex talks for DJ sets and live streams, strike thresholds and expiry. Then build the in-Studio claim form and gate hearthis/Mixcloud exports, paid access and downloads.
- [ ] Spotify artist link: proof of ownership (bio code or board review) before anything treats it as "yours".
- [ ] Board's turnaround target for impersonation reports (e.g. 48 h), published in Help → Feedback & support.
- [ ] DSP delivery consent: due the day credits or featured artists join the Revelator payload.

## Product

- [ ] Price / Free line on event cards (Discover Events list, calendar, map preview).
- [ ] Backdrop videos: delete replaced originals or keep them (`BACKDROP_ORIGINALS_SWEEP`).
- [ ] `tahti hearthis release` defaults (see the hearthis CLI docs in tahti-cli).
- [ ] Listening parties: formats, pre-orders and physical goods; non-artist hosting; a Studio filter.
- [ ] Signup: the membership story and guided onboarding (deferred by DECISIONS 2026-12-06).
