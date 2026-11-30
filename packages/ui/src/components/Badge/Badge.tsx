import { cva, VariantProps } from 'class-variance-authority';
import { ComponentProps, FC, ReactNode } from 'react';

import { cn } from '../../utils';

export const badgeVariants = cva(
  'border-border inline-flex items-center justify-center border-(length:--border-width) whitespace-nowrap',
  {
    variants: {
      variant: {
        dot: 'size-2.5 rounded-full',
        pill: 'rounded-full px-2 py-0.5 text-xs font-semibold',
      },
      color: {
        green: '',
        cyan: '',
        orange: '',
        red: '',
        yellow: '',
        purple: '',
        blue: '',
        secondary: '',
        inverted: '',
      },
      animated: {
        true: 'animate-pulse',
        false: '',
      },
    },
    compoundVariants: [
      {
        variant: 'dot',
        color: 'green',
        className: 'bg-accent-green',
      },
      {
        variant: 'dot',
        color: 'cyan',
        className: 'bg-accent-cyan',
      },
      {
        variant: 'dot',
        color: 'orange',
        className: 'bg-accent-orange',
      },
      {
        variant: 'dot',
        color: 'red',
        className: 'bg-accent-red',
      },
      {
        variant: 'dot',
        color: 'yellow',
        className: 'bg-accent-yellow',
      },
      {
        variant: 'dot',
        color: 'purple',
        className: 'bg-accent-purple',
      },
      {
        variant: 'dot',
        color: 'blue',
        className: 'bg-accent-blue',
      },
      {
        variant: 'pill',
        color: 'secondary',
        className: 'bg-background text-foreground',
      },
      {
        variant: 'pill',
        color: 'inverted',
        className: 'bg-foreground text-background-secondary',
      },
      // The tint is opaque (mixed into --background) so a pill keeps the same
      // contrast on any surface, e.g. a selected tab; the text is mixed toward
      // --foreground, darker on light themes and lighter on dark ones.
      {
        variant: 'pill',
        color: 'green',
        className:
          'border-accent-green/60 bg-[color-mix(in_oklab,var(--accent-green)_18%,var(--background))] text-[color-mix(in_oklab,var(--accent-green-strong)_70%,var(--foreground))]',
      },
      {
        variant: 'pill',
        color: 'cyan',
        className:
          'border-accent-cyan/60 bg-[color-mix(in_oklab,var(--accent-cyan)_18%,var(--background))] text-[color-mix(in_oklab,var(--accent-cyan-strong)_70%,var(--foreground))]',
      },
      {
        variant: 'pill',
        color: 'orange',
        className:
          'border-accent-orange/60 bg-[color-mix(in_oklab,var(--accent-orange)_18%,var(--background))] text-[color-mix(in_oklab,var(--accent-orange-strong)_70%,var(--foreground))]',
      },
      {
        variant: 'pill',
        color: 'red',
        className:
          'border-accent-red/60 bg-[color-mix(in_oklab,var(--accent-red)_18%,var(--background))] text-[color-mix(in_oklab,var(--accent-red-strong)_70%,var(--foreground))]',
      },
      {
        variant: 'pill',
        color: 'yellow',
        className:
          'border-accent-yellow/60 bg-[color-mix(in_oklab,var(--accent-yellow)_18%,var(--background))] text-[color-mix(in_oklab,var(--accent-yellow-strong)_70%,var(--foreground))]',
      },
      {
        variant: 'pill',
        color: 'purple',
        className:
          'border-accent-purple/60 bg-[color-mix(in_oklab,var(--accent-purple)_18%,var(--background))] text-[color-mix(in_oklab,var(--accent-purple-strong)_70%,var(--foreground))]',
      },
      {
        variant: 'pill',
        color: 'blue',
        className:
          'border-accent-blue/60 bg-[color-mix(in_oklab,var(--accent-blue)_18%,var(--background))] text-[color-mix(in_oklab,var(--accent-blue-strong)_70%,var(--foreground))]',
      },
    ],
    defaultVariants: {
      variant: 'dot',
      color: 'green',
      animated: false,
    },
  },
);

type BadgeProps = Omit<ComponentProps<'span'>, 'children'> &
  VariantProps<typeof badgeVariants> & {
    children?: ReactNode;
  };

export const Badge: FC<BadgeProps> = ({
  children,
  className,
  variant,
  color,
  animated,
  ...props
}) => {
  if (variant === 'dot' && children) {
    throw new Error('Badge variant "dot" does not support children');
  }

  return (
    <span
      className={cn(badgeVariants({ variant, color, animated, className }))}
      {...props}
    >
      {children}
    </span>
  );
};
