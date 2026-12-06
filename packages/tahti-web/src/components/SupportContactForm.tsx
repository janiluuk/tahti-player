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

function topics(t: TFunction<'web'>): Array<{
  value: FeedbackTopic;
  label: string;
  category: SupportTicketCategory;
  subjectHint: string;
}> {
  return [
    {
      value: 'MORE_INFO',
      label: t('supportContactForm.askMoreInfo'),
      category: 'OTHER',
      subjectHint: t('supportContactForm.askMoreInfoSubject'),
    },
    {
      value: 'MEMBERSHIP',
      label: t('supportContactForm.membershipGoverning'),
      category: 'OTHER',
      subjectHint: t('supportContactForm.membershipGoverningSubject'),
    },
    {
      value: 'TECHNICAL',
      label: t('supportContactForm.technical'),
      category: 'TECHNICAL',
      subjectHint: '',
    },
    {
      value: 'FINANCIAL',
      label: t('supportContactForm.billingPayouts'),
      category: 'FINANCIAL',
      subjectHint: '',
    },
    {
      value: 'OTHER',
      label: t('supportContactForm.other'),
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
  const { t } = useTranslation('web');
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
          {t('supportContact.weReceivedYourMessage')}
        </p>
        <p className="text-foreground-secondary mt-1">
          {email
            ? t('supportContactFormText.replyTimeWithRequests')
            : t('supportContactFormText.replyTime')}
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
        title={t('supportContact.feedbackTitle')}
        wrap
        className="font-display"
      />
      <p className="text-foreground-secondary -mt-1 text-sm">
        {t('supportContact.feedbackBlurb')}
      </p>
      {!email && (
        <Input
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="email"
          label={t('supportContact.yourEmail')}
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          required
        />
      )}
      <Select
        label={t('supportContact.topic')}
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
        label={t('supportContact.subject')}
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        required
        maxLength={200}
      />
      <Textarea
        submitOnModEnter
        label={t('supportContact.message')}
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
          ? t('supportContactFormStates.sending')
          : t('supportContactFormStates.sendMessage')}
      </Button>
      {error && <InlineError>{error}</InlineError>}
    </form>
  );
}
