# Import events from Discord channels

**Status:** open

Requested 2026-12-13: periodically import music/club events from Discord channels that the owner can invite a bot to (or supply credentials for).

## Scope

- **Credentials & access (`../tahti-org`):**
  - Support a Discord bot token (`DISCORD_BOT_TOKEN`) plus configured guild/channel IDs (`DISCORD_EVENT_CHANNELS` / `DISCORD_EVENT_GUILDS`), and optional alternate credentials/webhook-or-API config when inviting a bot isn't available.
  - Read both **Guild Scheduled Events** (`GET /guilds/{guild.id}/scheduled-events`) and recent messages/embeds/attachments in configured event channels (`GET /channels/{channel.id}/messages`, incremental since last cursor/message ID).
- **Parsing & deduplication (`../tahti-org` worker):**
  - Extract title, start/end time, venue/city, ticket/price (`priceText` / `isFree`), cover image attachment/embed, and jump URL (`https://discord.com/channels/{guildId}/{channelId}/{messageId}` or scheduled event link).
  - Run through the existing clutter/15+ filter, venue geocoding/matching, and cross-source dedup alongside Linked Events, Biletti, Konekellari, Klubitus, and Facebook Pages.
  - Schedule periodically in the worker alongside the daily events import (and wire into `POST /api/admin/events/import` + dry-run CLI check).
- **Web (`tahti-web`):**
  - Recognize `importedFrom: 'discord'` in event source labels and "See it on Discord" outbound link.
  - Admin events / import status visibility (configured channels, last import count).

## Open / needs before live run

- Create a Discord application + bot (`Read Message History`, `View Channels`, `Manage Events` / scheduled events read) and invite it to the target servers, or supply the target channel list & credentials in `stack.env`.
