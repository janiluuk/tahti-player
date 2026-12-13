import { cn } from '@tahti-player/ui';

import { keyRelation } from '../../lib/mixMatch';
import { formatKey, keyHue } from '../../lib/musicalKey';
import { libraryT } from '../../lib/webT';
import { useDjPrefsStore } from '../../stores/djPrefsStore';
import { useActiveMixReference } from './useActiveMixReference';

const RELATION_KEYS = {
  same: 'library:mixColor.keySame',
  up: 'library:mixColor.keyUp',
  down: 'library:mixColor.keyDown',
  relative: 'library:mixColor.keyRelative',
} as const;

export function KeyCell({ value }: { value: string | null }) {
  const notation = useDjPrefsStore((state) => state.keyNotation);
  const colorCoding = useDjPrefsStore((state) => state.colorCoding);
  const reference = useActiveMixReference();
  const label = formatKey(value, notation);
  if (!label) {
    return <>—</>;
  }
  const hue = keyHue(value);
  const relation =
    colorCoding && reference?.musicalKey
      ? keyRelation(reference.musicalKey, value)
      : null;
  const relationText = relation
    ? libraryT()(RELATION_KEYS[relation])
    : undefined;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5',
        colorCoding && hue !== null && 'rounded-sm px-1',
        relation && 'ring-foreground font-semibold ring-1',
      )}
      style={
        colorCoding && hue !== null
          ? { background: `hsl(${hue} 70% 55% / 0.22)` }
          : undefined
      }
      title={relationText ?? value ?? ''}
      aria-description={relationText}
      data-mix-relation={relation ?? undefined}
    >
      {hue !== null ? (
        <span
          className="size-2.5 shrink-0 rounded-full"
          style={{ background: `hsl(${hue} 70% 55%)` }}
          aria-hidden
          data-testid="key-wheel-dot"
        />
      ) : null}
      {label}
    </span>
  );
}
