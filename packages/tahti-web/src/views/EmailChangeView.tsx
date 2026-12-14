import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { ButtonLink, InlineError, InlineLoader } from '@tahti-player/ui';

import { confirmEmailChange } from '../api/account-credentials';
import { useAuthStore } from '../stores/authStore';

function tokenFromSearch(): string {
  if (typeof window === 'undefined') {
    return '';
  }
  return new URLSearchParams(window.location.search).get('token') ?? '';
}

/** Opened from the link sent to a new account address: confirms the change
 * straight away, signed in or not. */
export function EmailChangeView() {
  const { t } = useTranslation(['web', 'account']);
  const user = useAuthStore((s) => s.user);
  const [state, setState] = useState<
    | { kind: 'working' }
    | { kind: 'done'; message: string }
    | { kind: 'error'; error: string }
  >({ kind: 'working' });

  useEffect(() => {
    const token = tokenFromSearch().trim();
    if (!token) {
      setState({
        kind: 'error',
        error: t('account:emailChangeViewBatch33.noToken'),
      });
      return;
    }
    let cancelled = false;
    void confirmEmailChange(token).then((result) => {
      if (cancelled) {
        return;
      }
      setState(
        result.ok
          ? { kind: 'done', message: result.message }
          : { kind: 'error', error: result.error },
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">
        {state.kind === 'done'
          ? t('account:emailChangeViewStates.emailChanged')
          : t('account:emailChangeViewStates.confirmNewEmail')}
      </h1>
      {state.kind === 'working' ? (
        <InlineLoader
          label={t('account:emailChangeViewText.confirmingYourNewAddress')}
        />
      ) : null}
      {state.kind === 'done' ? (
        <>
          <p className="text-sm" role="status">
            {state.message}
          </p>
          <ButtonLink
            variant={user ? 'secondary' : undefined}
            to={user ? '/settings/$section' : '/login'}
            params={user ? { section: 'account' } : undefined}
          >
            {user
              ? t('account:emailChangeViewStates.backToSettings')
              : t('account:emailChangeViewStates.signIn')}
          </ButtonLink>
        </>
      ) : null}
      {state.kind === 'error' ? (
        <>
          <InlineError>{state.error}</InlineError>
          <p className="text-foreground-secondary text-sm">
            {t('account:emailChangeViewBatch33.linksExpire')}
          </p>
        </>
      ) : null}
    </div>
  );
}
