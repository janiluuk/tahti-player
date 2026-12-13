import { cn } from '@tahti-player/ui';

import { bpmLikeness } from '../../lib/mixMatch';
import { libraryT } from '../../lib/webT';
import { useDjPrefsStore } from '../../stores/djPrefsStore';
import { useActiveMixReference } from './useActiveMixReference';

export function BpmCell({
  value,
  hint,
}: {
  value: number | null;
  hint: string;
}) {
  const colorCoding = useDjPrefsStore((state) => state.colorCoding);
  const tolerance = useDjPrefsStore((state) => state.bpmTolerance);
  const halfDouble = useDjPrefsStore((state) => state.halfDouble);
  const reference = useActiveMixReference();
  if (!value) {
    return <>—</>;
  }
  const likeness = colorCoding
    ? bpmLikeness(reference?.bpm, value, tolerance, halfDouble)
    : null;
  const likenessText =
    likeness === 'match'
      ? libraryT()('library:mixColor.bpmMatch')
      : likeness === 'near'
        ? libraryT()('library:mixColor.bpmNear')
        : null;
  return (
    <span
      className={cn(
        likeness === 'match' && 'text-accent-green-strong font-semibold',
        likeness === 'near' && 'text-accent-yellow-strong',
      )}
      aria-description={likenessText ? `${likenessText}. ${hint}` : hint}
      data-bpm-likeness={likeness ?? undefined}
    >
      {Math.round(value * 10) / 10}
    </span>
  );
}
