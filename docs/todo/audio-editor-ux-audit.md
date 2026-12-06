# Audio editor UX audit (2026-12-06)

**Status:** partial

Walked `/studio/editor`, `/studio/editor/:id` and `/studio/sounds/:id/editor`
on the mock app at 1280 and 390 wide, and read the code.

## Fixed in this PR

- Project view: a failed project load showed a blank "Unavailable" project
  and autosave then wrote its empty timeline over the real one (data loss).
  It now shows "Couldn’t open this project" with Retry and never saves.
- Project view: opening a project saved it straight away ("Saving…" flash,
  a needless write); saves now start after the first edit.
- Project view: "Saving…" and "None" were hard-coded English.
- Project view: Delete came first in the action row; Pro editor now leads.
- Pro editor: the "PARTIAL" developer notice ("ports theDAW's browser
  rack…, bounce downloads a WAV") is a plain sentence about what each mode does.
- Pro editor: when the detailed waveform can't start, a red error toast told
  artists to reload while the simple waveform already worked; it is a quiet
  note under the waveform now.
- Multitrack timeline: track controls (move, mute, solo, gain, remove) were
  under 24 px; they are 28 px targets.
- Finnish: "Muokkain" is "Editori".
- Phone: selection, fade and marker tools sit behind a "More tools" button
  under 640 px, so the toolbar fits on about one row.
- Phone: timeline track gain lives in a popover on the dB value.
- The overview-only note and the zoom/shortcut line are one collapsed
  "About this preview" line; the effects warning stays visible.

## Left

- [ ] Check on beta that cdn.tahti.live sends CORS headers for the editor's
      fetch, so the effects preview and detailed waveform work for real files.
