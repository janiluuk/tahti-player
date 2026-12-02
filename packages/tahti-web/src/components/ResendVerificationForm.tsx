import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError, Input } from '@tahti-player/ui';

import { resendVerificationEmail } from '../api/membership';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Signed-out "send me a new verification link" form. The API answers the
 * same for every address, so the confirmation never says whether the
 * address has an account. */
export function ResendVerificationForm({
  initialEmail = '',
}: {
  initialEmail?: string;
}) {
  const { t } = useTranslation('web');
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = EMAIL_PATTERN.test(email.trim());

  if (sent) {
    return (
      <p role="status" className="text-sm">
        {t('verifyFlow.resendSent')}
      </p>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid || busy) {
          return;
        }
        setBusy(true);
        setError(null);
        void resendVerificationEmail(email.trim()).then((res) => {
          setBusy(false);
          if (res.ok) {
            setSent(true);
          } else {
            setError(res.error);
          }
        });
      }}
    >
      <Input
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        label={t('verifyFlow.emailLabel')}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {error ? <InlineError>{error}</InlineError> : null}
      <Button type="submit" disabled={busy || !valid}>
        {busy ? t('verifyFlow.resendSending') : t('verifyFlow.resend')}
      </Button>
    </form>
  );
}
