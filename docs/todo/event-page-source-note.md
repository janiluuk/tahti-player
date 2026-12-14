# Event page: drop the source note and fix the organiser link

**Status:** open

Imported events (Helsinki, Espoo, Vantaa, Konekellari, Klubitus) still show a source note on the event page, and the link to the source is labelled "Järjestäjän sivu" (`eventSource.organiserPage`) but points at the specific listing.

## Scope

- [ ] Remove the source note under the event title: `EventView.tsx` renders `sourceLabel` (`eventSourceLabel(event.importedFrom)`) as `data-testid="event-source"` in the `ViewShell` subtitle. Drop that line; keep the host link branch for events without a source.
- [ ] Make the "Järjestäjän sivu" link (`data-testid="event-source-link"`, `EventView.tsx` event facts) go to the organiser's main page, not `event.eventUrl`. Decide first which main page is meant: the organiser's own homepage (needs a stored URL per source, e.g. in `lib/eventSource.ts`) or Tahti's home. Remove the text that is no longer needed (the source-site label and the `openOn` wording when the link is the organiser page).
- [ ] Update `EventView.test.tsx` and any `eventSource` tests; check the Finnish and English strings in `packages/i18n` (`web:eventSource`).

## Verification

- Event pages for an imported Helsinki event and a Tahti-native event render as before, minus the source note.
- The organiser link opens the agreed main page in a new tab.
