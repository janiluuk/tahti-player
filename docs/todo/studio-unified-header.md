# Studio: unified section header

**Status:** blocked

Listen, Discover and Library now open with the same header: a visible page
title (with actions on the right), then the section tabs, then content.
Studio still puts its section tabs (`StudioNav`, mounted by `AppShell.tsx` for
every Studio route) above each page's own `ViewShell` title.

Moving a "Studio" title above `StudioNav` stacks two equally large titles on
every Studio subpage (Studio + Tracks, Studio + Broadcast, …). Needs a call on
one of:

- Studio title above the tabs, subpage titles shrink to section headings
  (touches every Studio view's `ViewShell`).
- Keep tabs-first in Studio and only align spacing/typography.

Then update the e2e/story assertions that read Studio page headings.
