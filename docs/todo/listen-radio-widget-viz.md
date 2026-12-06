# Listen radio widget: compact tracks + viz parity

**Status:** open

## Intent

1. Smaller, more compact track-list typography on the Listen radio widget.
2. Viz on/off + picker matching the full-screen player (same icon, same menu, same persistence).
3. Easy navigation between visualizations when the menu is open.
4. Storybook coverage for compact track list + viz menu states; flag Missing states.

## Plan

- [ ] Locate `RadioPlayerWidget` / radio hero controls and track list typography.
- [ ] Locate full-screen player `VisualizerModeMenu` + icon + store persistence; reuse.
- [ ] Wire viz controls into the radio widget without a parallel preference.
- [ ] Compact track-list styles.
- [ ] Stories + What’s new + patch bump + worklog; fold todo when done.

## Notes

- Storybook: `Tahti/Radio/RadioPlayerWidget`, `Tahti/Player/VisualizerModeMenu`.
- Prefer reusing `VisualizerModeMenu` rather than inventing a second menu.
