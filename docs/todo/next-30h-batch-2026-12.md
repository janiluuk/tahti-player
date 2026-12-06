# Next 30h batch (2026-12-06)

**Status:** partial

Slices from a sweep of the mock app (axe incl. WCAG 2.2, overflow, squashed
text, unnamed controls, h1 count, console) at 360 / 390 / 768 / 1280 px,
signed out and as the board artist, over every static route plus 70 detail
pages reached by following links; then a keyboard Tab pass, an en/fi
string diff and a Finnish-locale sweep at 360 px. Other sessions own Next 30g and Next 50f: no overlap.

## Shipped on `feat/next-30h-batch`

1. [x] `groups-not-found` — 404 group shows an h1 Not found + Browse groups / Back to your groups; only load errors offer Retry
2. [x] `a11y-discover-event-cards-h2` — event cards are h2 under the Events heading
3. [x] `a11y-station-suggestions-h2` — orphan pages station suggestions
4. [x] `a11y-coop-documents-h2` — `HelpLinkCard` `headingLevel`
5. [x] `a11y-recordings-groups-h2`
6. [x] `a11y-addons-group-headings` — add-on group toggles inside h2 (accordion pattern)
7. [x] `a11y-profile-links-h2` — Social links + Auto-post
8. [x] `a11y-track-sets-groups-h2` — `MaterialMetaPanel` `headingLevel`
9. [x] `link-page-single-button-rows` — no nested play button; Studio preview has no second h1
10. [x] `a11y-e2e-run-cards-h3`
11. [x] `viewshell-actions-wrap` — header actions wrap on phones (Studio group page ran off-screen)
12. [x] `radio-clips-toggle-phone-row` — Play clips toggle no longer squeezed to 89 px
13. [x] `timeline-controls-28px` — track header controls keep 28 px; gain via dB popover at every width
14. [x] `moderate-gate-h1`
15. [x] `onboarding-signed-out` — Welcome + Log in instead of a blank page
16. [x] `fi-last-english-strings` — chat title, genre/group placeholders, via provider
17. [x] `channel-releases-i18n` — channel Releases loading/error/queue strings
18. [x] `a11y-related-artist-focus-ring` — focus ring, not just a 10 % tint
19. [x] `a11y-player-preview-focus-ring` — channel designer player preview
20. [x] `jam-search-focus-and-button` — Jam search focus-within ring; Clear is a library `Button`
21. [x] `card-24px-targets` — card title/artist rows 24 px (axe target-size on every Listen card at 360)
22. [x] `i18n-hardcoded-labels` — Search embeds, Add person, Save, Saving…
23. [x] `i18n-example-placeholders` — overlay schedule, top bar, preset, nameplate
24. [x] `download-gates-error-i18n`
25. [x] `settings-row-wrap` — Account rows wrap their action (Finnish labels ran off at 360 px)
26. [x] `onboarding-footer-wrap`
27. [x] `group-header-wrap` — public group title column wraps under the cover on phones
28. [x] `diagram-controls-wrap` — `/more` and `/admin/map` zoom controls
29. [x] `a11y-story-card-heading-level` — `StoryCard` `headingLevel`; Studio Updates cards h2
30. [x] `a11y-chat-log-focusable` — chat log keyboard-scrollable

## Left for a later batch

- `/transparency` at 360 px: History and Resolutions links fail axe target-size.
- `/studio/audience`, `/studio/revenue`, `/studio/stripe` at 360 px (Finnish):
  income table squashes the “Fanitilaus — Supporter” source cell.
- `/admin/monitoring` at 360 px (Finnish): the “open full dashboard” link is
  clipped.

## Checked, not bugs

- Signed-out pages read ICY titles from radio streams (CORS errors in a fresh
  browser): reads a few KB, cancels, and caches unreadable stations.
- `/more` diagram zoom controls at 768 px: did not reproduce on a rerun.
- Keyboard Tab pass over 244 routes: everything else shows a ring; the
  event/party form inputs flagged by the crawler do have `focus-visible` rings.
- Decorative blurred avatar wash in `DirectoryArtistCardGrid` stays a plain
  `aria-hidden` `<img>` (already falls back to placeholder art).
- Hidden duplicate cover links (`aria-hidden`, `tabindex=-1`) on playlists and
  Discover are deliberate.
