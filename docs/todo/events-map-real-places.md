# Events map: real place locations

**Status:** open

Requested 2026-12-12: the events map shows each event at its actual venue,
not one pin per city (Helsinki / Espoo / Vantaa).

- Linked Events locations carry coordinates (`location.position`); club
  sources have street addresses. Store lat/lng on the event (or its venue)
  at import time, geocode addresses only when no coordinates come with it.
- Map pins per place; fall back to the city centre only when nothing better
  is known.
