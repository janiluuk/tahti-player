# Waveform: show progress without a media element

**Status:** open

Slice 5 of [next-40.md](next-40.md). Kind: build. Parent: [waveform-bold-reflection-cover-color.md](waveform-bold-reflection-cover-color.md).

`progress` paints nothing in the no-media preview (found in the 0.0.504 screenshot check).

## Scope

- [ ] With `progress` set and no `media` (track rows, Storybook), `ws.setTime` does not repaint the played part, so the progress colour never shows.
- [ ] Find out whether this is wavesurfer without a loaded media element or a regression, and paint the played part from `progress` directly (clip the progress canvas wrapper) when there is no media.
- [ ] Add a Storybook play that checks the played colour exists left of the progress and not right of it.

## Done when

A row waveform with `progress=0.4` shows two colours in Storybook; `Waveform.test.tsx` covers the no-media path.
