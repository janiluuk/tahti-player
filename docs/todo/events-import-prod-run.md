# Events importer: one production run

**Status:** open

Slice 10 of [next-40.md](next-40.md). Kind: verify. Parent: [events-import-daily.md](events-import-daily.md).

After deploy, run once and read the counts — goal is **more events listed
on the site**, not only a green job log.

## Scope

- [ ] Trigger `import-helsinki-music-events` once (Admin → Events → Import
  city events now, or the CLI / board path that maps to
  `POST /api/admin/events/import`).
- [ ] Record log counts here: imported, updated, cancelled, removed,
  folded, left-for-next-run.
- [ ] Spot-check Discover → Events (and public listings) that new
  published rows show up with city labels and artwork.
- [ ] If the UI still looks thin after a full cap run, file the next step
  under [events-import-daily.md](events-import-daily.md) (cap / paging /
  leftover queue) rather than stopping at “job succeeded”.

## Done when

Counts recorded; Discover Events shows a clearly denser set than before
the run. If the first run cancels or removes anything unexpected, stop
and file a slice.
