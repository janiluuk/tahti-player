import { useCallback, useState } from 'react';

import { resendVerificationEmail } from '../api/membership';

export type ResendVerificationStatus = 'idle' | 'sending' | 'sent' | 'error';

/** Signed-out "send the verification link again" for one email address.
 * `message` is the API's answer (deliberately the same whether or not the
 * address has an unverified account) or the error. */
export function useResendVerification() {
  const [status, setStatus] = useState<ResendVerificationStatus>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const resend = useCallback(
    async (email: string, hcaptchaToken?: string): Promise<boolean> => {
      setStatus('sending');
      setMessage(null);
      const res = await resendVerificationEmail(email.trim(), hcaptchaToken);
      setStatus(res.ok ? 'sent' : 'error');
      setMessage(res.ok ? res.message : res.error);
      return res.ok;
    },
    [],
  );

  const reset = useCallback(() => {
    setStatus('idle');
    setMessage(null);
  }, []);

  return { status, message, resend, reset };
}
