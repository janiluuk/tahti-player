# Events importer: alert on repeated failure

**Status:** open

Slice 9 of [next-40.md](next-40.md). Kind: build. Parent: [events-import-daily.md](events-import-daily.md).

Same alert channel as the other worker jobs.

## Scope

- [ ] Count consecutive failed runs (cron run log) and raise the existing worker alert after three.
- [ ] Reuse the alert path of the other cron jobs; do not add a new channel.

## Done when

Three failed runs in a row raise one alert; a success resets it; covered by a test.
