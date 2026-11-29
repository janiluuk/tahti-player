# UX review 2026-11-29: follow-ups

**Status:** open

From the "Run and review" pass on the mock app (1440 / 768 / 390 px, 31 surfaces, listener / artist / admin). Nothing overflowed horizontally, no route took over ~0.9 s on repeat, and no page errors showed up. The fixes that shipped are in HISTORY (2026-11-29, 0.0.498). These are what is left; most need a product or design call before they become slices.

## Product / design calls

- [ ] **Follow vs favourite on the artist page** (`/u/:username`): Follow is a red heart, the same icon as a like, and Library keeps Favorites → Channels apart from Following (same channels in both). Proposal: a labelled Follow / Following button, the heart only for likes, and Favorites → Channels merged into Following.
- [ ] **Track page comments** (`/t/:id`): commenting is only the small "Comment at 0:00" icon; the event page has a normal composer. The hero says 3 comments / 0 likes while the list shows 2 and the tab says Liked (3). Proposal: the `EventComments` composer under Comments, with hero counts from the same source as the list (`views/track-detail/TrackHero.tsx`, `components/TrackAudience.tsx`).
- [ ] **Too many per-row controls**: every `CardsRow` has its own zoom out / in pair (6+ on Listen, also on phones), and each Discover widget shows Move up / Move down / Close all the time. Proposal: one card-size setting, widget controls only in an "Edit layout" mode, no zoom below `sm`.
- [ ] **Discover → Events** shows a "Next events" carousel with the same five events as the grid under it. Proposal: carousel only as the Discover widget.
- [ ] **Event page** (`/events/:id`): the summary card under the banner repeats title, artist, cover, date and venue; the "1 of 5" pager has no label.
- [ ] **Studio home** cards repeat the Studio tab row (and skip Channel), with confusing subtitles ("Broadcast / Broadcast", "Profile / Channel look"); Upload / Go live are also icons in the top bar.
- [ ] **Studio → Music → Tracks**: sub-tab says Tracks, page says Sounds, toggle says Sounds | Embeds, "3 sounds" twice; four stacked tab levels. At 390 px the Status column is cut off ("Sta", "Rea").
- [ ] **Settings → Account**: overview rows ("Manage") lead to the same places as the sidebar and sub-tabs; at 768 / 390 px the five sub-tabs wrap to three rows.
- [ ] **Radio** (`/radio`): one horizontal station carousel, then empty space; "Radio" heading repeated as "Radio [Internet radio]"; at 390 px the filter is cut to "Filter st". Hero copy "LIVE ON THE RELAY" / "Featured live"; ON AIR looks like a button; "Open Tahti Radio channel" twice.
- [ ] **Triple page labels** on Listen / Discover (sidebar, sub-tab and H1 all say the same); Listen → History duplicates Library → History; section badges echo their heading ("New releases [Releases]").
- [ ] **Collection page**: eight header actions; Favorite and Subscribe share the bookmark icon; add-to-playlist asks for a note before a track is picked.
- [ ] **Artist page header**: at 390 px the stat chips are cut off; six upper-case stat chips at 1440; each track card repeats the artist name on the artist's own page.
- [ ] **Unlabelled "+" create buttons** on `/studio/releases`, `/studio/schedule`, `/admin/news`, `/admin/i18n`; on Schedule it is unclear what it adds.
- [ ] **Date / time formats** differ between event cards, event lists, parties and the Studio schedule (12 / 24 h, day-month order). Proposal: one locale-aware formatter.

## Smaller items

- [ ] Admin → People list shows default artwork where the detail shows the real avatar (list payload lacks `avatarUrl`, at least in the mock; check the API first); "Filter by membership" wraps out of line.
- [ ] Admin Overview: System health says "Fan-sub payouts: Down" while Status checks says all up; badges mix "OK" and "ok"; at 390 px the Jobs / Monitoring / Activity tabs are icon-only.
- [ ] Admin News has an unrelated "Send a test notification" form under the post list.
- [ ] Events at 390 px: the period control wraps "Next 3 months"; Go live at 390 px breaks the H1 into "Go / live".
- [ ] Discover Groups: names truncated at 1440 px, search lacks the icon the Artists search has.
- [ ] Studio → Channel → Design: unlabelled "…" control next to Revert / Save.
