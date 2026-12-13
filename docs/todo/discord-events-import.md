# Import events from Discord channels

**Status:** partial

Requested 2026-12-13: periodically import music/club events from Discord channels that the owner can invite a bot to (or supply credentials for).

## Done

- **Worker importer (`tahti-org#1249`, `apps/worker/src/jobs/import-discord-events.ts`):**
  - Wired into the daily `import-helsinki-music-events` cron (03:35) and manual `POST /api/admin/events/import` trigger; off until configured.
  - Supports a shared bot token (`DISCORD_BOT_TOKEN`) plus per-source credentials (`DISCORD_SOURCE_TOKENS=id=token,...`), Guild Scheduled Events (`DISCORD_EVENT_GUILDS=guildId:Label,...`), and announcement channels (`DISCORD_EVENT_CHANNELS=guildId/channelId:Label,...`).
  - Parses Discord `<t:...>` timestamps, ISO dates, Finnish `DD.MM.YYYY` dates, embeds, attachments, ticket links, and price/free hints; runs every candidate through `importClutterReason` (15+/clutter filter) and `upsertExternalEvents` (`externalSource: 'discord'`) for refresh, cancellation, and cross-source dedup.
  - Passed env vars through `infra/docker-compose.stack.yml` and documented them in `infra/stack.env.vimage.example`.
- **Web (`tahti-web`):**
  - Added `importedFrom: 'discord'` in `eventSource.ts` (`eventSource.discord` in EN + FI) and `SOURCE_SITES.discord = 'Discord'` so `EventView` labels Discord imports and shows "See it on Discord".

## Left

- Create a Discord application + bot (`Read Message History`, `View Channels`, scheduled events read) and invite it to target servers, or set `DISCORD_BOT_TOKEN` / `DISCORD_EVENT_GUILDS` / `DISCORD_EVENT_CHANNELS` / `DISCORD_SOURCE_TOKENS` in `stack.env` and run a live import check.
- Optional: admin events / import status visibility showing configured Discord channels and last import count.
