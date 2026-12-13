import { KeyboardIcon } from 'lucide-react';

import { useTranslation, type ParseKeys } from '@tahti-player/i18n';
import { Button, KeyCombo, Popover } from '@tahti-player/ui';

/** What the track table does from the keyboard once it has focus. */
export const LIBRARY_SHORTCUTS: ReadonlyArray<
  [string, ParseKeys<['web', 'library']>]
> = [
  ['down', 'library:libraryShortcutsHelpBatch30.nextTrack'],
  ['enter', 'library:libraryShortcutsHelpBatch30.playOrLocate'],
  ['space', 'library:libraryShortcutsHelpBatch30.selectOrDeselect'],
  ['shift+down', 'library:libraryShortcutsHelpBatch30.extendSelection'],
  ['mod+a', 'library:libraryShortcutsHelpBatch30.selectAll'],
  ['escape', 'library:libraryShortcutsHelpBatch30.clearSelection'],
  ['q', 'library:libraryShortcutsHelpBatch30.addToQueue'],
  ['i', 'library:libraryShortcutsHelpBatch30.showDetails'],
  ['e', 'library:libraryShortcutsHelpBatch30.editTags'],
  ['r', 'library:libraryShortcutsHelpBatch30.revealInFolder'],
  ['p', 'library:libraryShortcutsHelpBatch30.addToPrepare'],
  ['delete', 'library:libraryShortcutsHelpBatch30.removeFromLibrary'],
];

export function LibraryShortcutsHelp() {
  const { t } = useTranslation(['web', 'library']);
  return (
    <Popover
      anchor="bottom end"
      panelClassName="w-80"
      tooltip={{
        content: t('library:libraryShortcutsHelp.keyboardShortcuts'),
        side: 'top',
      }}
      trigger={
        <Button
          size="icon-sm"
          variant="text"
          aria-label={t('library:libraryShortcutsHelp.keyboardShortcuts')}
        >
          <KeyboardIcon size={14} aria-hidden />
        </Button>
      }
    >
      <p className="pb-2 text-sm font-semibold">
        {t('library:libraryShortcutsHelp.keyboardShortcuts')}
      </p>
      <p className="pb-2 text-xs opacity-80">
        {t('library:libraryShortcutsHelp.clickTheTrackListOr')}
      </p>
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-xs">
        {LIBRARY_SHORTCUTS.map(([shortcut, actionKey]) => (
          <div key={shortcut} className="contents">
            <dt>
              <KeyCombo shortcut={shortcut} />
            </dt>
            <dd>{t(actionKey)}</dd>
          </div>
        ))}
      </dl>
    </Popover>
  );
}
