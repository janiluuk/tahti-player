import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Input } from '@tahti-player/ui';

import { PageBackLink } from '../components/PageBackLink';
import { useAuthStore } from '../stores/authStore';

export function ForgotPasswordView() {
  const { t } = useTranslation(['web', 'account']);
  const forgotPassword = useAuthStore((s) => s.forgotPassword);
  const loading = useAuthStore((s) => s.loading);

  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const canSubmit = email.trim().length > 0 && !loading;

  const onSubmit = () => {
    if (!canSubmit) {
      return;
    }
    setMessage(null);
    void forgotPassword(email.trim()).then(setMessage);
  };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <PageBackLink to="/login" label={t('account:forgotPasswordView.logIn')} />
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          {t('account:forgotPasswordView.resetYourPassword')}
        </h1>
        <p className="text-foreground-secondary mt-1 text-sm">
          {t('account:forgotPasswordView.enterTheEmailOnYour')}
        </p>
      </div>

      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <Input
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          label={t('account:forgotPasswordView.email')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          autoFocus
        />
        <p
          role="status"
          className="text-accent-green-strong text-sm empty:hidden"
        >
          {message}
        </p>
        <Button disabled={!canSubmit} type="submit">
          {loading
            ? t('account:forgotPasswordViewStates.sending')
            : t('account:forgotPasswordViewStates.sendResetLink')}
        </Button>
      </form>
    </div>
  );
}
