import type { ParseKeys } from '@tahti-player/i18n';

type KeyboardHelpKey = ParseKeys<['web', 'help']> &
  `help:keyboardHelp.${string}`;

export type KeyboardShortcutRow = {
  labelKey: KeyboardHelpKey;
  /** Binding in KeyCombo form, e.g. `alt+1`, `h`, `left`. */
  shortcut: string;
};

export type KeyboardShortcutSection = {
  /** Stable anchor id, the same in every language. */
  id: string;
  headingKey: KeyboardHelpKey;
  rows: KeyboardShortcutRow[];
  noteKeys?: KeyboardHelpKey[];
};

/** Live AppShell bindings — keep in sync with `AppShell` keydown handler. */
export const KEYBOARD_NAVIGATION_SECTIONS: KeyboardShortcutSection[] = [
  {
    id: 'page-tour',
    headingKey: 'help:keyboardHelp.pageTour',
    rows: [
      { labelKey: 'help:keyboardHelp.tourToggle', shortcut: 'h' },
      { labelKey: 'help:keyboardHelp.tourPrevious', shortcut: 'left' },
      { labelKey: 'help:keyboardHelp.tourNext', shortcut: 'right' },
      { labelKey: 'help:keyboardHelp.tourClose', shortcut: 'escape' },
    ],
    noteKeys: ['help:keyboardHelp.tourNote'],
  },
  {
    id: 'navigation',
    headingKey: 'help:keyboardHelp.navigation',
    rows: [
      { labelKey: 'help:keyboardHelp.listen', shortcut: 'alt+1' },
      { labelKey: 'help:keyboardHelp.radio', shortcut: 'alt+2' },
      { labelKey: 'help:keyboardHelp.feed', shortcut: 'alt+3' },
      { labelKey: 'help:keyboardHelp.library', shortcut: 'alt+4' },
      { labelKey: 'help:keyboardHelp.studio', shortcut: 'alt+5' },
    ],
  },
  {
    id: 'player',
    headingKey: 'help:keyboardHelp.player',
    rows: [
      { labelKey: 'help:keyboardHelp.playPause', shortcut: 'space' },
      { labelKey: 'help:keyboardHelp.fullScreen', shortcut: 'v' },
      { labelKey: 'help:keyboardHelp.skipBack', shortcut: 'shift+left' },
      { labelKey: 'help:keyboardHelp.skipForward', shortcut: 'shift+right' },
    ],
  },
  {
    id: 'notes',
    headingKey: 'help:keyboardHelp.notes',
    rows: [],
    noteKeys: ['help:keyboardHelp.typingNote'],
  },
];
