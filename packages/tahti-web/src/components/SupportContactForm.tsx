import { useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Button,
  InlineError,
  Input,
  SectionTitle,
  Select,
  Textarea,
} from '@tahti-player/ui';

import { submitSupportTicket, type SupportTicketCategory } from '../api/client';
import { useAuthStore } from '../stores/authStore';

type FeedbackTopic =
  'MORE_INFO' | 'MEMBERSHIP' | 'TECHNICAL' | 'FINANCIAL' | 'OTHER';

function topics(t: TFunction<['web', 'help']>): Array<{
  value: FeedbackTopic;
  label: string;
  category: SupportTicketCategory;
  subjectHint: string;
}> {
  return [
    {
      value: 'MORE_INFO',
      label: t('help:supportContactForm.askMoreInfo'),
      category: 'OTHER',
      subjectHint: t('help:supportContactForm.askMoreInfoSubject'),
    },
    {
      value: 'MEMBERSHIP',
      label: t('help:supportContactForm.membershipGoverning'),
      category: 'OTHER',
      subjectHint: t('help:supportContactForm.membershipGoverningSubject'),
    },
    {
      value: 'TECHNICAL',
      label: t('help:supportContactForm.technical'),
      category: 'TECHNICAL',
      subjectHint: '',
    },
    {
      value: 'FINANCIAL',
      label: t('help:supportContactForm.billingPayouts'),
      category: 'FINANCIAL',
      subjectHint: '',
    },
    {
      value: 'OTHER',
      label: t('help:supportContactForm.other'),
      category: 'OTHER',
      subjectHint: '',
    },
  ];
}

export const SUPPORT_CONTACT_FORM_ID = 'support-contact-form';

export function SupportContactForm({
  onSubmitted,
}: {
  onSubmitted?: () => void;
} = {}) {
  const { t } = useTranslation(['web', 'help']);
  const email = useAuthStore((s) => s.user?.email);
  const topicOptions = topics(t);
  const [contactEmail, setContactEmail] = useState('');
  const [topic, setTopic] = useState<FeedbackTopic>('MORE_INFO');
  const [subject, setSubject] = useState(
    () => topicOptions.find((o) => o.value === 'MORE_INFO')?.subjectHint ?? '',
  );
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticketId, setTicketId] = useState<string | null>(null);

  const active =
    topicOptions.find((o) => o.value === topic) ?? topicOptions[0]!;

  if (ticketId) {
    return (
      <div className="border-border bg-background-secondary/30 rounded-lg border p-4 text-sm">
        <p className="font-medium">
          {t('help:supportContact.weReceivedYourMessage')}
        </p>
        <p className="text-foreground-secondary mt-1">
          {email
            ? t('help:supportContactFormText.replyTimeWithRequests')
            : t('help:supportContactFormText.replyTime')}
        </p>
      </div>
    );
  }

  return (
    <form
      id={SUPPORT_CONTACT_FORM_ID}
      className="border-border flex flex-col gap-3 rounded-lg border p-4"
      data-testid="help-feedback-form"
      onSubmit={(e) => {
        e.preventDefault();
        setPending(true);
        setError(null);
        void submitSupportTicket({
          subject: subject.trim(),
          message: message.trim(),
          category: active.category,
          ...(email ? {} : { contactEmail: contactEmail.trim() }),
        }).then((result) => {
          setPending(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          setTicketId(result.ticketId);
          onSubmitted?.();
        });
      }}
    >
      <SectionTitle
        title={t('help:supportContact.feedbackTitle')}
        wrap
        className="font-display"
      />
      <p className="text-foreground-secondary -mt-1 text-sm">
        {t('help:supportContact.feedbackBlurb')}
      </p>
      {!email && (
        <Input
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="email"
          label={t('help:supportContact.yourEmail')}
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          required
        />
      )}
      <Select
        label={t('help:supportContact.topic')}
        options={topicOptions.map((option) => ({
          id: option.value,
          label: option.label,
        }))}
        value={topic}
        onValueChange={(value) => {
          const next = value as FeedbackTopic;
          const option = topicOptions.find((o) => o.value === next);
          setTopic(next);
          if (option?.subjectHint) {
            setSubject((prev) => (prev.trim() ? prev : option.subjectHint));
          }
        }}
      />
      <Input
        label={t('help:supportContact.subject')}
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        required
        maxLength={200}
      />
      <Textarea
        submitOnModEnter
        label={t('help:supportContact.message')}
        tone="secondary"
        className="min-h-[8rem]"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        required
        maxLength={5000}
        rows={6}
      />
      <Button
        type="submit"
        disabled={
          pending ||
          !subject.trim() ||
          !message.trim() ||
          (!email && !contactEmail.trim())
        }
      >
        {pending
          ? t('help:supportContactFormStates.sending')
          : t('help:supportContactFormStates.sendMessage')}
      </Button>
      {error && <InlineError>{error}</InlineError>}
    </form>
  );
}
