import { CheckIcon, ListFilterIcon } from 'lucide-react';

import { Button } from '../Button';
import { Popover } from '../Popover';

export type MultiSelectMenuOption<T extends string = string> = {
  id: T;
  label: string;
};

export type MultiSelectMenuButtonProps<T extends string = string> = {
  options: readonly MultiSelectMenuOption<T>[];
  /** Empty means every option (show all). */
  value: readonly T[];
  onChange: (value: T[]) => void;
  /** What is filtered, e.g. `Types`. */
  label?: string;
  /** Shown on the trigger when nothing is selected. */
  allLabel?: string;
  'data-testid'?: string;
};

/** Compact toolbar filter: icon button → checkbox menu. Empty selection
 * means "all". Stays open while toggling. */
export const MultiSelectMenuButton = <T extends string = string>({
  options,
  value,
  onChange,
  label = 'Filter',
  allLabel = 'All',
  'data-testid': testId = 'multi-select-menu-button',
}: MultiSelectMenuButtonProps<T>) => {
  const selected = new Set(value);
  const active = selected.size > 0;
  const summary = !active
    ? allLabel
    : value.length === 1
      ? (options.find((option) => option.id === value[0])?.label ?? allLabel)
      : `${value.length}`;

  const toggle = (id: T) => {
    if (selected.has(id)) {
      onChange(value.filter((entry) => entry !== id));
      return;
    }
    onChange([...value, id]);
  };

  return (
    <Popover
      anchor="bottom end"
      tooltip={{
        content: active ? `${label}: ${summary}` : `${label}: ${allLabel}`,
        side: 'top',
      }}
      trigger={
        <Button
          size="sm"
          variant={active ? 'secondary' : 'text'}
          aria-pressed={active || undefined}
          aria-label={`${label}: ${summary}`}
          data-testid={testId}
        >
          <ListFilterIcon size={15} aria-hidden />
          <span className="max-w-28 truncate" aria-hidden>
            {summary}
          </span>
        </Button>
      }
      panelClassName="min-w-48 px-0 py-1"
    >
      <Popover.Menu aria-label={label}>
        {options.map((option) => {
          const checked = selected.has(option.id);
          return (
            <Popover.Item
              key={option.id}
              role="menuitemcheckbox"
              aria-checked={checked}
              closeOnClick={false}
              icon={
                <CheckIcon
                  size={16}
                  className={checked ? undefined : 'invisible'}
                />
              }
              onClick={() => toggle(option.id)}
            >
              {option.label}
            </Popover.Item>
          );
        })}
      </Popover.Menu>
    </Popover>
  );
};
