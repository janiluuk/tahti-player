# Listening party list: readable buttons on dark Gruvbox, bell for reminder

**Status:** open

Requested 2026-11-30. Listening party listing (`packages/tahti-web/src/components/listening-party/`).

## Wanted

- [ ] On the dark Gruvbox theme, black text on the bright orange primary buttons is hard to read. Fix the contrast for filled primary buttons in dark Gruvbox (theme token for the on-primary text colour, or the primary shade), and check the other filled orange surfaces on the same theme. Aim for WCAG AA (4.5:1) text. Fix it in the theme/token, not per button, so every `Button` and `ButtonLink` `default` variant benefits. Find where dark Gruvbox sets `--primary` / on-primary (`packages/tahti-web/public/theme-boot.js`, `packages/themes`, marketplace theme in `../tahti-registry`).
- [ ] Replace the "Remind me" text button in `ListeningPartyReminderButton.tsx` with an icon button: `BellIcon` when no reminder is set (inactive), `BellRingIcon` when it is (active). Hover/focus tooltip says what it does ("Remind me when it starts" / "Remove reminder"); keep `aria-pressed` and an `aria-label` with the same text. Per the Storybook-first rule: idle = `variant="text"`, active = `secondary`.
- [ ] Use `Tooltip` and `Button` from `@tahti-player/ui` (an icon-only button variant if one exists, otherwise add it with a story). Add i18n keys (en + fi) for the tooltip/label; the existing `remindMe` / `reminderOn` strings become the tooltip text or are replaced.
- [ ] Stories for idle and active states on the listening party list and hero; update `ListeningPartyHero.test.tsx` / the reminder button tests for the icon-only control.
- [ ] Screenshot check on dark Gruvbox and a light theme.
