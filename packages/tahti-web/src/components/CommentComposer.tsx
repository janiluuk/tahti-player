import { MessageSquarePlus } from 'lucide-react';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Textarea, Toggle } from '@tahti-player/ui';

export const MAX_COMMENT_LENGTH = 2000;

export type CommentComposerHandle = { focus: () => void };

/** A Comment button that opens into a textarea with Post and Cancel. */
export const CommentComposer = forwardRef<
  CommentComposerHandle,
  {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    posting: boolean;
    ariaLabel: string;
    placeholder: string;
    'data-testid'?: string;
    /** Offers "Question for the artist"; the comment then shows first in
     * the artist's Studio inbox. */
    question?: { checked: boolean; onChange: (checked: boolean) => void };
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
    question,
  },
  ref,
) {
  const { t } = useTranslation('web');
  const [open, setOpen] = useState(value.trim() !== '');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const submitted = useRef(false);

  useImperativeHandle(ref, () => ({
    focus: () => {
      setOpen(true);
      window.requestAnimationFrame(() => textareaRef.current?.focus());
    },
  }));

  useEffect(() => {
    if (submitted.current && !posting && value === '') {
      submitted.current = false;
      setOpen(false);
    }
  }, [posting, value]);

  if (!open) {
    return (
      <Button
        variant="secondary"
        size="sm"
        className="gap-2 self-start"
        onClick={() => {
          setOpen(true);
          window.requestAnimationFrame(() => textareaRef.current?.focus());
        }}
        data-testid={testId ? `${testId}-open` : undefined}
      >
        <MessageSquarePlus size={16} aria-hidden />
        {t('commentComposer.comment')}
      </Button>
    );
  }

  return (
    <form
      className="flex w-full min-w-0 flex-col gap-2"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        if (value.trim()) {
          submitted.current = true;
          onSubmit();
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !value.trim()) {
          setOpen(false);
        }
      }}
      data-testid={testId}
    >
      <Textarea
        ref={textareaRef}
        autoFocus
        submitOnModEnter
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        maxLength={MAX_COMMENT_LENGTH}
        onChange={(event) => onChange(event.target.value)}
        className="w-full min-w-0"
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {question ? (
          <Toggle
            className="mr-auto"
            checked={question.checked}
            onChange={question.onChange}
            label={t('commentThreads.askArtist')}
            showLabel
          />
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="text"
          onClick={() => {
            onChange('');
            setOpen(false);
          }}
        >
          {t('commentComposer.cancel')}
        </Button>
        <Button type="submit" size="sm" disabled={posting || !value.trim()}>
          {posting ? t('eventComments.posting') : t('eventComments.post')}
        </Button>
      </div>
    </form>
  );
});
