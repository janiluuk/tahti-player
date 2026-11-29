# Radio playlist manager access and UX

**Status:** partial

Manager UX shipped in tahti-web 0.0.481 and 0.0.485 (see HISTORY).

## Now-playing sound id

- tahti-org (branch `agent/next20-org-c`, not merged yet): the orchestrator stores `Channel.nowPlayingSoundId` (migration `20261129120000_channel_now_playing_sound_id`). `nowPlayingNext` in `channels/get.ts` and `/api/v1/radio/show/:slug/upcoming` match the curated rotation by id and fall back to the title. Exposed as `nowPlaying.soundId` on `/api/channels/:slug` and `track.soundId` on `/api/v1/radio/show/:slug/now-playing`.
- tahti-web: `findOnAirRotationItemId` prefers `nowPlaying.soundId`, then the `/api/v1/radio/recently-played` row's `soundId`, then the title. The mock station returns `soundId`.

## Left

- [ ] Merge and deploy the tahti-org branch (migration included), then fold this file into HISTORY.
- [ ] Once every deploy sends `nowPlaying.soundId`, the admin panel can drop the recently-played lookup.
