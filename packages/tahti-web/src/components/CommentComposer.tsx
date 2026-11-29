import { forwardRef, type FormEvent } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Textarea } from '@tahti-player/ui';

export const MAX_COMMENT_LENGTH = 2000;

/** Textarea + Post button under a comment list (events, tracks). */
export const CommentComposer = forwardRef<
  HTMLTextAreaElement,
  {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    posting: boolean;
    ariaLabel: string;
    placeholder: string;
    'data-testid'?: string;
  }
>(function CommentComposer(
  {
    value,
    onChange,
    onSubmit,
    posting,
    ariaLabel,
    placeholder,
    'data-testid': testId,
  },
  ref,
) {
  const { t } = useTranslation('web');
  return (
    <form
      className="flex w-full min-w-0 flex-col gap-2"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        if (value.trim()) {
          onSubmit();
        }
      }}
      data-testid={testId}
    >
      <Textarea
        ref={ref}
        submitOnModEnter
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        maxLength={MAX_COMMENT_LENGTH}
        onChange={(event) => onChange(event.target.value)}
        className="w-full min-w-0"
      />
      <Button
        type="submit"
        size="sm"
        className="w-full sm:w-auto sm:self-end"
        disabled={posting || !value.trim()}
      >
        {posting ? t('eventComments.posting') : t('eventComments.post')}
      </Button>
    </form>
  );
});
