# Events importer: one production run

**Status:** open

Slice 10 of [next-40.md](next-40.md). Kind: verify. Parent: [events-import-daily.md](events-import-daily.md).

After deploy, run once and read the counts.

## Scope

- [ ] After tahti-org PR 1164 is deployed, trigger `import-helsinki-music-events` once from the admin or CLI.
- [ ] Read the log counts (imported, updated, cancelled, removed) and check Admin → Events for the drafts.

## Done when

Counts recorded here; if the first run cancels or removes anything unexpected, stop and file a slice.
