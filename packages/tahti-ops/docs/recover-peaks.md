# Recover peaks (backfill playbook)

Fill missing waveform peaks for published sounds. Wraps `scripts/peaks-gap-audit.mjs` in `../tahti-org`.

A sound counts as a gap when it is `READY`, has an audio file (`flacKey`, `rawKey` or `mp3Key`), and `peaks` **or** `editorPeaks` is null. The preview waveform (`peaks`, `[0..255]` buckets) and the Studio Pro editor's pyramid (`editorPeaks`) are separate columns; either one missing is reported.

## Playbook

1. **Preview the command** (safe, runs nothing):

   ```bash
   pnpm tahti-ops recover peaks --dry-run
   pnpm tahti-ops recover peaks --slug <channel> --dry-run
   ```

2. **Count the gap** on the host that has `DATABASE_URL` and `REDIS_URL` (production host shell or the stack env). No flag = read-only:

   ```bash
   pnpm tahti-ops recover peaks --slug <channel>
   ```

   Output is JSON: `missingPeaksOrEditorPeaks` (total) plus a sample of ten oldest sounds. A total of `0` means nothing to do.

3. **Queue the backfill** for one channel first, then everything:

   ```bash
   pnpm tahti-ops recover peaks --slug <channel> --enqueue
   pnpm tahti-ops recover peaks --enqueue
   ```

   Each run queues at most **48** sounds (oldest first) as `backfill-editor-peaks` jobs on the `media` queue (3 attempts, exponential backoff, job id `backfill-editor-peaks-<soundId>`, so a repeat run does not double-queue a job still waiting).

4. **Repeat** step 3 until the count in step 2 reaches `0`. Wait for the worker between runs so the queue does not pile up.

5. **Verify**: re-run the count; open one of the sampled tracks and check that the track page waveform draws bars instead of the flat placeholder.

## When to run

- After a peaks extractor outage or a bulk import that left `peaks` null.
- After `editorPeaksFailures` stopped retries (three failures) and the audio was fixed.

## Stuck rows

- A count that does not fall after the worker is idle means the job fails for that sound. Read the worker log for `backfill-editor-peaks` and fix the audio (missing object, zero-length file) before queueing again.
- Sounds still `PENDING` / `PROCESSING` are not gaps; use `pnpm tahti-ops recover transcodes` for those.
- Never edit `peaks` by hand; the worker owns both columns.

## Release tracks (`/r/…` smart links)

Release tracks keep their own `peaks` column (separate from Sound). Empty
waveforms on a smart-link page usually mean those rows are null — or the API
was omitting them (fixed: smart link returns `ReleaseTrack.peaks`).

```bash
pnpm tahti-ops recover release-peaks --smart-link hollow-bell-minh-nguyen-vn-99dd25 --dry-run
pnpm tahti-ops recover release-peaks --smart-link hollow-bell-minh-nguyen-vn-99dd25
pnpm tahti-ops recover release-peaks --smart-link hollow-bell-minh-nguyen-vn-99dd25 --enqueue
pnpm tahti-ops recover release-peaks --slug minh-nguyen-vn --enqueue
```

Each `--enqueue` queues at most 48 `backfill-release-track-peaks` jobs. Repeat
until the count is 0. Deploy the worker that knows that job name before enqueueing.

See also `pnpm tahti-ops recover --help` and the [wavesurfer waveforms notes](../../../docs/todo/wavesurfer-waveforms.md).
