# WhatsNew Storybook play CI (PR #2318)

**Status:** open

## Cause

`Storybook (plays 3/3)` failed on `WhatsNewView.stories.tsx` `Default`:
`findByText(/7–20 Oct 2026/)` timed out after humanized period labels
(`December 7 – 20, 2026`) and a new top cycle in `releaseNotes.ts`.

## Fix

Drive the play from `RELEASE_NOTES[0]` + `formatReleasePeriod(..., 'en-US')`
so new cycles do not hard-break the story.
