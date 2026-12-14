import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError, Input } from '@tahti-player/ui';

import { useHcaptcha } from '../lib/useHcaptcha';
import { useResendVerification } from '../lib/useResendVerification';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Signed-out "send me a new verification link" form for when the address
 * is not known yet (the /verify page). The API answers the same for every
 * address, so the confirmation never says whether the address has an
 * account. */
export function ResendVerificationForm({
  initialEmail = '',
}: {
  initialEmail?: string;
}) {
  const { t } = useTranslation(['web', 'account']);
  const [email, setEmail] = useState(initialEmail);
  const { status, message, resend } = useResendVerification();
  const { captchaRef, configured, getToken, reset } = useHcaptcha(true);
  const [captchaMissing, setCaptchaMissing] = useState(false);
  const valid = EMAIL_PATTERN.test(email.trim());
  const busy = status === 'sending';

  if (status === 'sent') {
    return (
      <p role="status" className="text-sm">
        {t('account:verifyFlow.resendSent')}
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
        const token = getToken();
        if (configured && !token) {
          setCaptchaMissing(true);
          return;
        }
        setCaptchaMissing(false);
        void resend(email, token).finally(() => {
          if (configured) {
            reset();
          }
        });
      }}
    >
      <Input
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        label={t('account:verifyFlow.emailLabel')}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {configured ? <div ref={captchaRef} /> : null}
      {captchaMissing ? (
        <InlineError>{t('resendVerification.captchaRequired')}</InlineError>
      ) : status === 'error' && message ? (
        <InlineError>{message}</InlineError>
      ) : null}
      <Button type="submit" disabled={busy || !valid}>
        {busy
          ? t('account:verifyFlow.resendSending')
          : t('account:verifyFlow.resend')}
      </Button>
    </form>
  );
}
