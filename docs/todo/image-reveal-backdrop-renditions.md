# Backdrops and banners use renditions

**Status:** open

Slice 13 of [next-40.md](next-40.md). Kind: build. Parent: [server-image-renditions.md](server-image-renditions.md).

`ImageReveal` and CSS backgrounds that bypass `MediaArtwork` still load originals.

## Scope

- [ ] Route channel backdrops and profile banners through the same rendition helper `MediaArtwork` uses.
- [ ] Check the largest viewport still gets a sharp image.

## Done when

Network panel on a channel page shows rendition URLs for backdrop and banner; tests cover the helper.
