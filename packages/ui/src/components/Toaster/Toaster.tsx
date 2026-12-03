import { FC } from 'react';
import { Toaster as SonnerToaster, toast, type ExternalToast } from 'sonner';

import { ButtonAnchor } from '../Button/ButtonLink';
import { useUiLabels } from '../UiLabels';

type ToasterProps = {
  position?:
    | 'top-left'
    | 'top-right'
    | 'top-center'
    | 'bottom-left'
    | 'bottom-right'
    | 'bottom-center';
  richColors?: boolean;
  expand?: boolean;
  closeButton?: boolean;
};

const STICKY_TOAST_DURATION = Number.POSITIVE_INFINITY;

export { toast };
export type { ExternalToast };

type NotificationToastOptions = {
  id?: string | number;
  description?: string;
  sticky?: boolean;
  actionLabel?: string;
  onAction?: () => void;
  /** Extra class on the Sonner toast root (tests / sticky layout). */
  className?: string;
  /** A link beside the action (e.g. the document to read before
   * acknowledging). Following it leaves the toast up. */
  link?: { label: string; href: string };
};

export function showNotificationToast(
  title: string,
  {
    id,
    description,
    sticky = false,
    actionLabel,
    onAction,
    className,
    link,
  }: NotificationToastOptions = {},
) {
  return toast(title, {
    id,
    description,
    className,
    duration: sticky ? STICKY_TOAST_DURATION : undefined,
    closeButton: sticky,
    // Sticky policy toasts sit top-center so they do not cover the queue
    // pane or Settings modal in the bottom-right.
    position: sticky ? 'top-center' : undefined,
    ...(actionLabel && onAction
      ? { action: { label: actionLabel, onClick: onAction } }
      : {}),
    // Sonner renders an element passed as `cancel` as-is, without the
    // dismiss-on-click its own cancel button has.
    ...(link
      ? {
          cancel: (
            <ButtonAnchor
              href={link.href}
              size="sm"
              variant="secondary"
              className="h-8 shrink-0 px-2.5 text-xs"
            >
              {link.label}
            </ButtonAnchor>
          ),
        }
      : {}),
  });
}

const ToasterImpl: FC<ToasterProps> = ({
  position = 'bottom-right',
  richColors = false,
  expand = false,
  closeButton = false,
}) => {
  const labels = useUiLabels();
  return (
    <SonnerToaster
      containerAriaLabel={labels.notifications}
      style={{ fontFamily: 'inherit', overflowWrap: 'anywhere' }}
      position={position}
      offset={{ top: 72, right: 24, bottom: 24, left: 24 }}
      mobileOffset={{ top: 64, right: 16, bottom: 16, left: 16 }}
      richColors={richColors}
      expand={expand}
      closeButton={closeButton}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel: labels.close,
        classNames: {
          toast:
            'bg-background text-foreground border-border border-(length:--border-width) shadow-shadow rounded-md text-sm flex items-start gap-3 p-3.5 w-[min(22rem,calc(100vw-2rem))] select-none [&_[data-content]]:min-w-0 [&_[data-content]]:flex-1 [&_[data-title]]:font-semibold [&_[data-title]]:leading-snug',
          description:
            'text-foreground-secondary mt-0.5 font-normal leading-snug',
          actionButton:
            'h-8 shrink-0 rounded-md border-(length:--border-width) border-border bg-primary px-2.5 text-xs font-semibold text-primary-foreground',
          cancelButton:
            'h-8 shrink-0 rounded-md border-(length:--border-width) border-border bg-background-secondary px-2.5 text-xs font-semibold text-foreground',
          loading:
            '[&[data-sonner-toast]_[data-icon]]:flex [&[data-sonner-toast]_[data-icon]]:size-4 [&[data-sonner-toast]_[data-icon]]:relative [&[data-sonner-toast]_[data-icon]]:justify-start [&[data-sonner-toast]_[data-icon]]:items-center [&[data-sonner-toast]_[data-icon]]:flex-shrink-0',
          success:
            '!bg-accent-green !text-accent-foreground !border-(length:--border-width) !border-border',
          error:
            '!bg-accent-red !text-accent-foreground !border-(length:--border-width) !border-border',
          warning:
            '!bg-accent-orange !text-accent-foreground !border-(length:--border-width) !border-border',
          info: '!bg-accent-cyan !text-accent-foreground !border-(length:--border-width) !border-border',
        },
      }}
    />
  );
};

export const Toaster = ToasterImpl;
