import { cn } from '@tahti-player/ui';

/** Pulsing red dot and label for a live / on-air state. Plain status text
 * with no border or fill, so it never reads as a button, and kept off the
 * brand amber so "live" is its own signal. The pulse uses `motion-safe:`,
 * so it stops under prefers-reduced-motion. */
export function OnAirBadge({
  label = 'ON AIR',
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span
      data-testid="on-air-status"
      className={cn(
        'text-accent-red-strong inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-wide uppercase',
        className,
      )}
    >
      <span
        className="bg-accent-red h-2 w-2 rounded-full motion-safe:animate-pulse"
        aria-hidden
      />
      {label}
    </span>
  );
}
