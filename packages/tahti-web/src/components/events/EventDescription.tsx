import { Fragment, type ReactNode } from 'react';

import { ExternalLink } from '@tahti-player/ui';

import { cn } from '../../lib/cn';
import { eventDescriptionBlocks } from '../../lib/eventDescription';

const URL_PATTERN = /(https?:\/\/[^\s<>"')]+[^\s<>"').,;:!?])/g;

function withLinks(text: string): ReactNode[] {
  return text.split(URL_PATTERN).map((part, index) =>
    index % 2 === 1 ? (
      <ExternalLink
        key={index}
        href={part}
        className="text-primary-strong break-all underline-offset-2 hover:underline"
      >
        {part.replace(/^https?:\/\//, '')}
      </ExternalLink>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  );
}

/** An event's description as readable paragraphs, links clickable, and the
 * importer's source credit set apart in small print. */
export function EventDescription({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const { paragraphs, credit } = eventDescriptionBlocks(text);
  if (paragraphs.length === 0 && !credit) {
    return null;
  }
  return (
    <div
      data-testid="event-description"
      className={cn('flex max-w-prose flex-col gap-3', className)}
    >
      {paragraphs.map((paragraph, index) => (
        <p
          key={index}
          className="text-foreground text-[0.95rem] leading-relaxed whitespace-pre-line"
        >
          {withLinks(paragraph)}
        </p>
      ))}
      {credit ? (
        <p
          data-testid="event-description-credit"
          className="text-foreground-secondary border-border/60 border-t pt-2 text-xs"
        >
          {withLinks(credit)}
        </p>
      ) : null}
    </div>
  );
}
