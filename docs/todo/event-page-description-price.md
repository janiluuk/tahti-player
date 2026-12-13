# Event page: readable description + price

**Status:** partial

User request 2026-12-13. Shipped in Next 51h (0.0.601): `lib/eventDescription.ts` (paragraphs, credit line, price from text), `EventDescription` (paragraphs, clickable links, source credit in small print) and `EventPriceLabel` (price, or Free when no price and no ticket link) on the event page; story `Tahti/Events/EventDescription`.

Real data (2026-12-13, 50 upcoming): 37 Linked Events Helsinki, 11 Espoo, 2 Biletti; one paragraph plus a "Lähde: … CC BY 4.0." credit; only 1 of 50 mentions tickets in the text and none states a price, so most events show Free (no ticket link) or nothing (ticket link, price unknown).

## Left

1. [ ] tahti-org: store the price the source already knows: Linked Events `offers[].is_free` / `offers[].price` (fi/en), Biletti price from the page data; expose `priceText` / `isFree` on the event DTO and prefer it over the text guess in `eventPrice`.
2. [ ] Price on event cards (Discover Events list, calendar, map preview): decide whether a Free line on most Linked Events cards is wanted before adding it.
