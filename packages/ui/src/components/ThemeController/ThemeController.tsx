import { Moon, Sun } from 'lucide-react';
import { FC, useEffect } from 'react';

import { cn } from '../../utils';
import { Toggle } from '../Toggle/Toggle';

type ThemeControllerProps = {
  isDark?: boolean;
  defaultIsDark?: boolean;
  onThemeChange?: (isDark: boolean) => void;
  disabled?: boolean;
  /** Dim the switch to show the theme follows something else (the system
   * setting); it stays usable and picking a side takes over. */
  following?: boolean;
  className?: string;
  /** Show "Light" / "Dark" text either side of the switch — for a
   * settings-page appearance row with room to spare. Off by default so
   * compact placements (a top bar icon strip) don't grow text. */
  showLabels?: boolean;
};

const ICON_SIZE = 12;

export const ThemeController: FC<ThemeControllerProps> = ({
  isDark,
  defaultIsDark = false,
  onThemeChange,
  disabled,
  following = false,
  className,
  showLabels = false,
}) => {
  const handleThemeChange = (newIsDark: boolean) => {
    if (newIsDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    onThemeChange?.(newIsDark);
  };

  useEffect(() => {
    if (isDark !== undefined) {
      if (isDark) {
        document.documentElement.setAttribute('data-theme', 'dark');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
    }
  }, [isDark]);

  const toggle = (
    <Toggle
      checked={isDark}
      defaultChecked={defaultIsDark}
      onChange={handleThemeChange}
      disabled={disabled}
      className={cn(
        following && 'opacity-50',
        showLabels ? undefined : className,
      )}
      label="Toggle theme"
      thumbIcon={<Sun size={ICON_SIZE} className="text-foreground" />}
      checkedThumbIcon={<Moon size={ICON_SIZE} className="text-foreground" />}
    />
  );

  if (!showLabels) {
    return toggle;
  }

  const activeIsDark = isDark ?? defaultIsDark;
  const emphasis = (active: boolean) =>
    active && !following
      ? 'text-foreground font-medium'
      : 'text-foreground-secondary';
  return (
    <div
      data-following={following ? '' : undefined}
      className={cn('inline-flex items-center gap-2 text-sm', className)}
    >
      <span className={emphasis(!activeIsDark)}>Light</span>
      {toggle}
      <span className={emphasis(activeIsDark)}>Dark</span>
    </div>
  );
};
