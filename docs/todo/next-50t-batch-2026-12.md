# Next 50t batch (2026-12-07)

**Status:** partial

Code in tahti-org#1235 (branch `feat/next-50t`) and one tahti-player PR (branch `feat/next-50t-web`):

- AI DJ v1 (see [ai-dj-radio-dj-port.md](ai-dj-radio-dj-port.md)): `AiDjSettings`/`AiDjSegment`/`AiDjPromptTemplate`/`SongRequest`, worker `ai-dj` cron (generate + render on the transcode lane, LocalAI failover), link and fact guards, splice into the fallback M3U, Admin → Radio → AI DJ, song requests on the radio card, Studio opt-out.
- Reports: IMPERSONATION reason, `GET /api/me/reports` + `/about-me`, Settings → Account → Reports, notification when a report is resolved.
- Spotify artist link refuses a profile already linked to another account.
- Artist replies from the track page; "On other sites" instead of Embeds; one place label on profile, link page and Studio preview; Help copy for all of it.

## Left

1. [x] (next-50u: release 2026-12-08-2 serves them; entries removed) Merge tahti-org#1235, wait for its release, then remove the 11 AI DJ / reports entries from `packages/tahti-web/scripts/api-routes-allowlist.json`.
2. [ ] Deploy and check LocalAI reachability from vimage (ai-dj todo).
3. [ ] Board: impersonation report turnaround target for Help.
