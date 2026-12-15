# Import and distribution keys on production

**Status:** blocked (needs developer apps / accounts registered by the user)

Found in the 2026-12-15 docs audit: Help, README and the user manual describe
importing from SoundCloud, Mixcloud, Bandcamp, Google Drive and Spotify, and
Revelator delivery to Spotify, Apple Music, Deezer and YouTube Music. On
production none of these is configured, so artists only see hearthis.at
(no key needed) and the UI hides or labels the rest as not set up.

Empty in the `tahti-stack-api-1` environment (`/srv/tahti/infra/stack.env`):

| Feature | Variables (tahti-org reads) |
| --- | --- |
| SoundCloud import | `SOUNDCLOUD_CLIENT_ID`, `SOUNDCLOUD_OAUTH_REDIRECT_URI` |
| Mixcloud import | `MIXCLOUD_CLIENT_ID`, `MIXCLOUD_OAUTH_REDIRECT_URI` |
| Bandcamp import | `BANDCAMP_CLIENT_ID`, `BANDCAMP_OAUTH_REDIRECT_URI` |
| Google Drive import | `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET`, `GOOGLE_DRIVE_DEVELOPER_KEY`, `GOOGLE_DRIVE_OAUTH_REDIRECT_URI` |
| Spotify details | `SPOTIFY_CLIENT_ID`, `SPOTIFY_OAUTH_REDIRECT_URI` |
| Distribution | `REVELATOR_API_KEY` (or `REVELATOR_API_KEY_FILE`) |
| MusicBrainz | `MUSICBRAINZ_CLIENT_ID`, `MUSICBRAINZ_CLIENT_SECRET` |

`MASTERING_URL` is set (reference mastering works).

## To unblock

The user registers the developer apps (redirect URIs on
`https://api.tahti.live/...` per tahti-org config) and the Revelator account,
then an agent adds the values to `stack.env`, recreates the API, and checks
each Connect flow on beta with a test account.
