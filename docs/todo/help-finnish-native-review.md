# Help pages native review

**Status:** open

Slice 7 of the next-50 queue. Parent: [`help-pages-finnish-redesign.md`](HISTORY.md). Checking this off does not close the parent; fold the parent when its own leftover is gone.

## Goal

Native review of the redesigned Help and For artists pages.

## Done when

A Finnish reader checks the redesigned pages and the corrections land in fi_FI.

## Checklist (one pass, ~45 min)

Open `VITE_FORCE_MOCK=1 pnpm dev:tahti`, switch language to Suomi, walk each
row. Mark OK or note the wrong string (English key path if known).

### Help (`/help`, `/help/$slug`)

- [ ] Help home heading and intro sound natural (not calqued English)
- [ ] Sidebar / TOC section titles match the article headings
- [ ] Search empty and “no results” copy
- [ ] One long article (e.g. listening / account) reads fluently end to end
- [ ] Links to For artists / Terms / Privacy use Finnish labels

### For artists (`/for-artists`)

- [ ] Hero and section headings
- [ ] Studio / upload / go-live blurbs
- [ ] Membership / co-op wording (no “sign up for free” that contradicts €40)
- [ ] CTAs (“Open Studio”, “Join”) match the buttons elsewhere in the app

### Cross-checks

- [ ] Interpolation placeholders still present (`{{name}}`, counts)
- [ ] No email addresses used as display names in examples
- [ ] File findings under this todo; land fixes in `packages/i18n/src/locales/fi_FI.json` (and `studio` / help keys as needed)

## Draft findings (agent pass, not a native review)

Covers the For artists copy in `packages/tahti-web/src/content/forArtists.ts` only. The Help copy in `packages/tahti-web/src/content/help.fi.ts` is not reviewed yet. Nothing here is applied to `fi_FI.json`.

- Channel Designer line ("lookit"): the word reads as a transliteration of "looks". Consider "ulkoasut".
- Earn line ("kertostot"): probably a typo for "kertaostot" (one-time purchases).
- Subtitle ("sinun tulosi"): "tulosi" is ambiguous as "your income". Consider "ansiosi" or rephrasing.
- Same action, two wordings: "Mene liveen" in the lead, "Mene lähetykseen" in the steps. Pick one.
- Placeholders: none in this copy. No email addresses used as names.
