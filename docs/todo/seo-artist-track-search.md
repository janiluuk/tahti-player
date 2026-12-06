# SEO: artists and tracks in search

**Status:** partial

Live audit 2026-12-06 (after `seo-canonical-host` fold).

## Findings

- Sitemaps include tracks (`/t/:id`) and profiles (`{user}.tahti.live`).
- Social bots got real titles via `/api/og/*`, but `og:image` was almost always the generic `og-image.png` when artwork was WebP-only. Twitter title/description/image meta were missing on bot HTML.
- Googlebot was not in nginx `$og_bot` (now added).
- Client track sync set title + image but not a useful description; no per-entity JSON-LD.

## Done in tree

1. Client: track named description; MusicRecording / MusicGroup JSON-LD on sync.
2. Nginx: Googlebot, bingbot, DuckDuckBot in `$og_bot`.
3. tahti-org (sibling): WebP fallback after preferred raster; Twitter tags; MusicGroup/MusicRecording JSON-LD on profile/channel/track OG HTML.

## Left

- Deploy tahti-org OG changes + tahti-web nginx (WebP fallback, Twitter tags, JSON-LD).
- Live curl QA checklist: Facebook / Twitterbot / Googlebot HTML for `/u/:user` and `/t/:id` — real title, description, non-default `og:image` / `twitter:image` when artwork exists, plus JSON-LD.

## Done when

Live curl QA above passes; then fold to HISTORY.
