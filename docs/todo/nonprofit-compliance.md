# Nonprofit and legal compliance gaps (Finland)

**Status:** partial

Audit of what the public app and repo say about Tahti ry against Finnish and EU requirements for a nonprofit association that runs a paid consumer service with personal data. **Not legal advice.** Each law reference below is a pointer to verify with a Finnish lawyer or accountant before we rely on it. Items marked **decision** need the board, not a code change.

## Blocking: the association itself

- [ ] **Register the association and publish its identity** (decision). `PrivacyView.tsx` says "Tahti ry (business ID to be registered)". Register Tahti ry (yhdistysrekisteri / business ID as applicable), then show the name, business ID, postal address and contact email in one imprint block linked from the footer and from `TermsView` / `PrivacyView`. Service-provider identification duties apply to online services, so this is needed regardless of tax status.
- [ ] **Publish the bylaws (säännöt)** (decision). The About and How-it-works copy calls the platform "constitutional" and says "the same rule the board operates under, published in the org's own constitution". Publish the registered bylaws in the app and repo, and make the copy quote them exactly. Evidence: `packages/tahti-web/src/content/legal.ts`.
- [ ] **Tax-exempt status and the grant model** (decision, accountant). `legal.ts` promises that 90% of the annual surplus goes to artists as grants, split by engagement units, and that the 2% fee stays in the grant pool. Check with an accountant that this fits the association's tax-exempt (yleishyödyllinen) status and the bylaws' purpose clause, and how grants to individuals are taxed.
- [ ] **Annual governance calendar** (decision). Confirm the association meets its Associations Act duties: annual meeting, board election, member register, auditor where bylaws or law require one, and annual report. Record the calendar in `docs/` and link it from `/governance` and `/transparency`.
- [ ] **Monthly ledger claim** (verify). `legal.ts` and `how-it-works` say every euro is published monthly in an append-only ledger. Confirm the publishing process exists and is signed off before the claim stays.

## Consumer law (fan subscriptions)

- [ ] **Withdrawal right and immediate-start consent.** Fan subscriptions are paid consumer services. Terms say nothing about the 14-day right of withdrawal or how it is waived when service starts immediately (Consumer Protection Act, kuluttajansuojalaki, chapter 6; verify current wording). `TermsView.tsx` has no withdrawal section, and the subscribe flow has no withdrawal notice. Add the text and a checkbox or notice at purchase.
- [ ] **Pre-contract information** on the subscribe flow: price, billing period, what is included, how to cancel (Settings → Account → Subs & purchases), and the seller's identity (depends on the registration item above).
- [ ] **Membership fee (€40/year)**: the help text says membership "is not a consumer subscription". Confirm that with the accountant; if membership is a consumer contract, the same withdrawal wording applies.

## Privacy (GDPR and Finnish data protection law)

- [x] (Next 100s: listed under "Who we share data with" with what it sees and where it runs) **hCaptcha is not disclosed.** It runs on the sign-in and sign-up dialog (`AuthDialog.tsx`) and in chat join (deploy config `VITE_HCAPTCHA_SITEKEY`). `PrivacyView.tsx` lists only Stripe, Hetzner/UpCloud and Revelator. Add hCaptcha with its purpose and legal basis.
- [ ] **Transfer statement is probably wrong.** `PrivacyView.tsx` says data is not transferred outside the EU/EEA without SCCs. Stripe and hCaptcha may transfer data to the US. Check each processor's transfer mechanism and state it accurately.
- [ ] **Legal basis per purpose.** Article 13(1)(c) requires a legal basis for each purpose. The privacy page gives purposes but no legal basis. Add one per row (contract, legitimate interest, consent).
- [x] (Next 100s: audit found three cookies (`tahti_session`, `tahti_refresh`, `tahti_csrf`), local-storage settings and page copies, and one random download ID `tahti_listener_fp` stored server-side only as a daily-salted hash; no IndexedDB or Cache API outside the mock app. The page section is now "Cookies and browser storage") **Cookies and local storage.** The page says there is "one session cookie" and no analytics. Audit every `localStorage`, `sessionStorage`, IndexedDB and Cache API use (e.g. `packages/tahti-web/src/api/getCache.ts`) and decide which need consent under the Finnish electronic communications act (viestintälaki, section 205, verify). Update the cookie section to match what is actually stored.
- [ ] **Newsletter email consent** (artist-run lists, `PrivacyView.tsx` "Newsletter"). Confirm the opt-in and unsubscribe rules for direct marketing under the electronic communications act and what Tahti does as processor for those lists.
- [ ] **Processor agreements and records.** Confirm Article 28 data processing agreements with Stripe, Hetzner, UpCloud, Revelator, hCaptcha and any email provider. Keep an Article 30 record of processing.
- [x] (Next 100s: `auth-row-retention` now clears a session's IP and country the moment no refresh token can revive it (before, they waited out the 7-day grace with the row); Caddy access logs get `roll_keep_for 720h`. Left: Docker json-file logs are size-capped (5 × 20 MB) and Loki retention on vimage6 is unchecked) **Retention checks.** The page promises 30-day retention for server access logs and deletion of session IP data when the session ends. Confirm both are enforced by a job or config, not only by policy.

## Accessibility

- [ ] **Assess accessibility statement duty.** The Finnish digital-services act's statement duty covers the public sector. The EU Accessibility Act (applies from 2025) covers certain consumer services; check whether Tahti is in scope and whether the size exemption applies. If in scope, publish an accessibility statement and a feedback channel.

## Language

- [ ] **Finnish versions of Terms and Privacy.** The Finnish help content exists (`help.fi.ts`), but `PrivacyView` and `TermsView` are English only. Consumers in Finland are entitled to understand the contract terms; add Finnish legal text. Use i18n as the repo requires and get a lawyer to check the translation.

## Repo hygiene (no law, but expected)

- [x] (Next 100s: both repos, reporting to tech@tahti.live. GitHub private vulnerability reporting is off on both repos; turning it on is the owner's call) Add `SECURITY.md` with a private vulnerability reporting channel.
- [ ] Add a code of conduct or link the community guidelines (`GuidelinesBanner`, `/guidelines`) from `CONTRIBUTING`.
- [x] README "Legal and governance" section linking the public documents (added with this todo).

## Verification plan

1. Lawyer review of privacy, terms, withdrawal and cookie text (Finnish and English).
2. Accountant review of tax status and grant model, and the annual calendar.
3. Once the association is registered: fill the imprint, then delete the "to be registered" wording.
4. Re-run this audit before each major release.
