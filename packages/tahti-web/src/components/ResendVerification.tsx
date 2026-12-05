import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, cn, InlineError } from '@tahti-player/ui';

import { useHcaptcha } from '../lib/useHcaptcha';
import { useResendVerification } from '../lib/useResendVerification';

/** "Resend verification email" for a signed-out visitor who knows their
 * address: the Join confirmation, the login "verify your email" error and
 * the /verify page. Shows hCaptcha when a site key is configured. */
export function ResendVerification({
  email,
  className,
  onSent,
}: {
  email: string;
  className?: string;
  /** Fired after a new link is stored, so a visible demo link can refresh. */
  onSent?: () => void;
}) {
  const { t } = useTranslation('web');
  const { status, message, resend } = useResendVerification();
  const { captchaRef, configured, getToken, reset } = useHcaptcha(true);
  const [captchaMissing, setCaptchaMissing] = useState(false);

  const onResend = () => {
    const token = getToken();
    if (configured && !token) {
      setCaptchaMissing(true);
      return;
    }
    setCaptchaMissing(false);
    void resend(email, token)
      .then((ok) => {
        if (ok) {
          onSent?.();
        }
      })
      .finally(() => {
        if (configured) {
          reset();
        }
      });
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {configured ? <div ref={captchaRef} /> : null}
      <Button
        variant="secondary"
        size="sm"
        className="self-start"
        disabled={status === 'sending' || !email.trim()}
        onClick={onResend}
      >
        {status === 'sending'
          ? t('resendVerification.sending')
          : status === 'sent'
            ? t('resendVerification.sendAgain')
            : t('resendVerification.resend')}
      </Button>
      {captchaMissing ? (
        <InlineError aria-live="polite">
          {t('resendVerification.captchaRequired')}
        </InlineError>
      ) : status === 'error' && message ? (
        <InlineError aria-live="polite">{message}</InlineError>
      ) : status === 'sent' ? (
        <p
          className="text-foreground-secondary text-xs"
          aria-live="polite"
          role="status"
        >
          {t('resendVerification.sent', { email: email.trim() })}
        </p>
      ) : null}
    </div>
  );
}
