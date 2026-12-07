import type { ReactNode } from 'react';

import { Dialog, ExternalLink } from '@tahti-player/ui';

export type ScrobbleSetupStep = {
  text: string;
  link?: { href: string; label: string };
};

/** Bold setup dialog shared by the scrobbling services: a brand band with
 * the service name, numbered steps that link straight to the right page on
 * the service, then the form. */
export function ScrobbleSetupDialog({
  isOpen,
  onClose,
  service,
  brandClassName,
  title,
  lead,
  steps,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  service: string;
  brandClassName: string;
  title: string;
  lead: string;
  steps: ScrobbleSetupStep[];
  children: ReactNode;
}) {
  return (
    <Dialog.Root
      isOpen={isOpen}
      onClose={onClose}
      className="max-w-lg overflow-hidden p-0"
      showCloseButton={false}
    >
      <Dialog.XClose className="text-white hover:bg-white/15 hover:text-white" />
      <div
        data-testid="scrobble-setup-band"
        className={`border-border border-b-(length:--border-width) px-6 pt-6 pb-5 text-white ${brandClassName}`}
      >
        <p className="font-mono text-xs font-bold tracking-[0.2em] uppercase opacity-80">
          {service}
        </p>
        <Dialog.Title className="font-display mt-1 text-2xl leading-tight text-white">
          {title}
        </Dialog.Title>
        <p className="mt-2 text-sm text-white/85">{lead}</p>
      </div>
      <div className="px-6 pt-5 pb-6">
        <ol className="flex flex-col gap-3" data-testid="scrobble-setup-steps">
          {steps.map((step, index) => (
            <li key={step.text} className="flex items-start gap-3">
              <span
                aria-hidden
                className={`border-border shadow-shadow flex size-8 shrink-0 items-center justify-center rounded-md border-(length:--border-width) font-mono text-sm font-bold text-white ${brandClassName}`}
              >
                {index + 1}
              </span>
              <div className="min-w-0 pt-1 text-sm">
                <p className="text-foreground font-medium">{step.text}</p>
                {step.link ? (
                  <ExternalLink
                    href={step.link.href}
                    showIcon
                    className="text-primary-strong mt-0.5 font-semibold"
                  >
                    {step.link.label}
                  </ExternalLink>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-5">{children}</div>
      </div>
    </Dialog.Root>
  );
}
