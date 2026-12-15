# Admin: platform-wide listener map

**Status:** open

User request (2026-12-15): in the admin panel, show where listeners are across
every production on the platform, with the same map and view an artist sees for
their own work (Studio → Stats → Audience).

## Reuse

- Map: `packages/tahti-web/src/components/ListenerWorldMap.tsx` (used by
  `views/studio/stats/AudienceTab.tsx`, `TrackInsightsPanel`,
  `ReleaseStatsPanel`).
- Period switch 7d / 30d / all like `AudienceTab`.
- Home: next to `views/admin/AdminListeningPanel.tsx` (platform listening,
  rendered in `AdminContentView`), which already has 7 / 30 / all ranges.
  (`/admin/map` is the site map, not a listener map.)

## Org (tahti-org)

- `GET /api/admin/listener-geo?period=7d|30d|all`, board/admin only.
  Same shape as `/api/me/listener-geo` (`{ period, geo: [{ countryCode,
  displayName, count }] }`).
- Aggregate across all channels: `Download.countryCode` plus
  `engagement.ListenSession.countryCode` (non-bot) plus the HLS Redis geo
  hashes, without the per-channel filter in `lib/listener-geo.ts`
  (`buildListenerGeo`). Factor out a channel-optional builder rather than copying it.
- OpenAPI body/response names, route tests (admin 200, member 403).

## Web

- `api/admin/admin-listener-geo.ts` (+ mock for `VITE_FORCE_MOCK`).
- Admin panel section with the map, top-countries list and period switch;
  i18n en/fi; Storybook story; VIEW-CATALOG row if it becomes its own view.
- What's new (Admin): board members see where the platform's listeners are.

## Note

Only listens from outside the house carry a country (LAN listens resolve to a
private address), so the map stays thin until there are real outside listeners.
