import { i18n } from '@tahti-player/i18n';
import { SortMenuButton } from '@tahti-player/ui';

import { LIBRARY_SORT_OPTIONS, type LibrarySort } from '../../lib/librarySort';

/** Library lists' sort control (see `SortMenuButton`). */
export function LibrarySortSelect({
  value,
  onChange,
  label,
}: {
  value: LibrarySort;
  onChange: (value: LibrarySort) => void;
  label?: string;
}) {
  return (
    <SortMenuButton
      options={LIBRARY_SORT_OPTIONS}
      value={value}
      onChange={onChange}
      label={label ?? i18n.t('web:librarySort.sort')}
      defaultValue="newest"
    />
  );
}
