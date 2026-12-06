# SEO live curl checklist

**Status:** open

Post-deploy QA for artist/track Open Graph and JSON-LD. Do not invent
API fields — only confirm what tahti-org already ships.

## After an org deploy that touches OG / WebP / Twitter / JSON-LD

```bash
curl -sSIL 'https://tahti.live/u/yaniho' | rg -i 'content-type|cache-control'
curl -sS 'https://tahti.live/u/yaniho' | rg -n 'og:image|twitter:card|application/ld\+json'
curl -sS 'https://tahti.live/t/<public-track-id>' | rg -n 'og:title|og:description|application/ld\+json'
```

- [ ] Artist page has `og:image` (WebP or JPEG) and JSON-LD
- [ ] Track page has title, description and JSON-LD
- [ ] Googlebot User-Agent still receives the SPA shell (nginx rule)

Fold this leaf when the checklist has been run once on production.
