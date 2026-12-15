import { ZoomIn } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { Button } from '../Button';
import { Popover } from '../Popover';
import { Slider } from '../Slider';
import { CARDS_ROW_SIZE_STEPS } from './cardsRowSize';

const MAX_SIZE = CARDS_ROW_SIZE_STEPS.length - 1;

/** One button for a card row's item size: click for a slider, or scroll
 * the wheel over the button or the slider to step through the sizes. */
export function CardsRowSizeControl({
  size,
  onSizeChange,
  label,
  stepLabels,
}: {
  size: number;
  onSizeChange: (size: number) => void;
  label: string;
  stepLabels: readonly string[];
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const live = useRef({ size, onSizeChange });
  live.current = { size, onSizeChange };

  useEffect(() => {
    const button = buttonRef.current;
    if (!button) {
      return;
    }
    const onWheel = (event: WheelEvent) => {
      if (event.deltaY === 0) {
        return;
      }
      event.preventDefault();
      const { size: current, onSizeChange: change } = live.current;
      const next = Math.min(
        MAX_SIZE,
        Math.max(0, current + (event.deltaY < 0 ? 1 : -1)),
      );
      if (next !== current) {
        change(next);
      }
    };
    button.addEventListener('wheel', onWheel, { passive: false });
    return () => button.removeEventListener('wheel', onWheel);
  }, []);

  const current = stepLabels[size] ?? '';

  return (
    <Popover
      anchor="bottom end"
      tooltip={{ content: `${label}: ${current}` }}
      panelClassName="w-64 py-3"
      trigger={
        <Button
          ref={buttonRef}
          data-testid="cards-row-size"
          size="icon-sm"
          variant="secondary"
          aria-label={`${label}: ${current}`}
        >
          <ZoomIn size={16} aria-hidden />
        </Button>
      }
    >
      <div data-testid="cards-row-size-panel">
        <Slider
          label={label}
          value={size}
          min={0}
          max={MAX_SIZE}
          step={1}
          formatValue={(value) => stepLabels[value] ?? ''}
          startLabel={stepLabels[0]}
          endLabel={stepLabels[MAX_SIZE]}
          onValueChange={onSizeChange}
        />
      </div>
    </Popover>
  );
}
