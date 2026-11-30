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
      {
        variant: 'pill',
        color: 'green',
        className:
          'bg-accent-green/20 text-accent-green-strong border-accent-green/60 border',
      },
      {
        variant: 'pill',
        color: 'cyan',
        className:
          'bg-accent-cyan/20 text-accent-cyan-strong border-accent-cyan/60 border',
      },
      {
        variant: 'pill',
        color: 'orange',
        className:
          'bg-accent-orange/20 text-accent-orange-strong border-accent-orange/60 border',
      },
      {
        variant: 'pill',
        color: 'red',
        className:
          'bg-accent-red/20 text-accent-red-strong border-accent-red/60 border',
      },
      {
        variant: 'pill',
        color: 'yellow',
        className:
          'bg-accent-yellow/20 text-accent-yellow-strong border-accent-yellow/60 border',
      },
      {
        variant: 'pill',
        color: 'purple',
        className:
          'bg-accent-purple/20 text-accent-purple-strong border-accent-purple/60 border',
      },
      {
        variant: 'pill',
        color: 'blue',
        className:
          'bg-accent-blue/20 text-accent-blue-strong border-accent-blue/60 border',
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
