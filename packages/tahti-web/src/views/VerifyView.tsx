import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError, Input } from '@tahti-player/ui';

import { verifyEmailRequest } from '../api/client-auth';
import { PageLoading } from '../components/PageStates';
import { ResendVerificationForm } from '../components/ResendVerificationForm';
import {
  clearPendingSignupLogin,
  readPendingSignupLogin,
} from '../lib/pendingSignupLogin';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';

type VerifyState =
  | { kind: 'idle' }
  | { kind: 'verifying' }
  | { kind: 'verified' }
  | { kind: 'alreadyVerified' }
  | { kind: 'invalid' }
  | { kind: 'failed'; error: string; token: string };

function tokenFromSearch(): string {
  if (typeof window === 'undefined') {
    return '';
  }
  return (
    new URLSearchParams(window.location.search).get('token') ?? ''
  ).trim();
}

export function VerifyView() {
  const { t } = useTranslation(['web', 'account']);
  const openAuth = useAuthModalStore((s) => s.open);
  const tryLoginAfterVerification = useAuthStore(
    (s) => s.tryLoginAfterVerification,
  );
  const [state, setState] = useState<VerifyState>(() =>
    tokenFromSearch() ? { kind: 'verifying' } : { kind: 'idle' },
  );
  const [manualOpen, setManualOpen] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const [autoSigningIn, setAutoSigningIn] = useState(false);
  const started = useRef(false);

  const signInIfPending = async () => {
    const pending = readPendingSignupLogin();
    if (!pending) {
      return;
    }
    setAutoSigningIn(true);
    const result = await tryLoginAfterVerification(
      pending.email,
      pending.password,
    );
    if (result.status === 'signed_in') {
      clearPendingSignupLogin();
      return;
    }
    setAutoSigningIn(false);
  };

  const runVerify = (token: string) => {
    setState({ kind: 'verifying' });
    void verifyEmailRequest(token).then(async (result) => {
      if (result.ok) {
        setState({ kind: 'verified' });
        await signInIfPending();
        return;
      }
      setState(
        result.reason === 'failed'
          ? { kind: 'failed', error: result.error, token }
          : { kind: result.reason },
      );
    });
  };

  useEffect(() => {
    const token = tokenFromSearch();
    if (!token || started.current) {
      return;
    }
    started.current = true;
    runVerify(token);
  }, []);

  if (state.kind === 'verifying') {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-6">
        <PageLoading label={t('account:verifyViewStates.verifying')} />
      </div>
    );
  }

  const done = state.kind === 'verified' || state.kind === 'alreadyVerified';
  const copy: Record<
    Exclude<VerifyState['kind'], 'verifying'>,
    { title: string; body: string | null }
  > = {
    verified: {
      title: t('account:verifyViewStates.emailVerified'),
      body: t('account:verifyFlow.verifiedBody'),
    },
    alreadyVerified: {
      title: t('account:verifyFlow.alreadyVerifiedTitle'),
      body: t('account:verifyFlow.alreadyVerifiedBody'),
    },
    invalid: {
      title: t('account:verifyFlow.invalidTitle'),
      body: t('account:verifyFlow.invalidBody'),
    },
    failed: { title: t('account:verifyFlow.failedTitle'), body: null },
    idle: {
      title: t('account:verifyFlow.checkEmailTitle'),
      body: t('account:verifyFlow.checkEmailBody'),
    },
  };
  const { title, body } = copy[state.kind];

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          {title}
        </h1>
        {body ? (
          <p
            role={done ? 'status' : undefined}
            className="text-foreground-secondary mt-1 text-sm"
          >
            {body}
          </p>
        ) : null}
      </div>

      {done ? (
        <div>
          {autoSigningIn ? (
            <p className="text-foreground-secondary text-sm" role="status">
              {t('auth.registrationSuccessSigningIn')}
            </p>
          ) : (
            <Button onClick={() => openAuth('login')}>
              {t('account:verifyFlow.logIn')}
            </Button>
          )}
        </div>
      ) : null}

      {state.kind === 'failed' ? (
        <div className="flex flex-col items-start gap-3">
          <InlineError>{state.error}</InlineError>
          <Button variant="tertiary" onClick={() => runVerify(state.token)}>
            {t('account:verifyFlow.tryAgain')}
          </Button>
        </div>
      ) : null}

      {state.kind === 'idle' || state.kind === 'invalid' ? (
        <ResendVerificationForm />
      ) : null}

      {done ? null : manualOpen ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const token = manualToken.trim();
            if (token) {
              runVerify(token);
            }
          }}
        >
          <Input
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            label={t('account:verifyFlow.manualCodeLabel')}
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
          />
          <Button
            type="submit"
            variant="tertiary"
            disabled={!manualToken.trim()}
          >
            {t('account:verifyViewStates.verifyEmail')}
          </Button>
        </form>
      ) : (
        <div>
          <Button variant="text" size="sm" onClick={() => setManualOpen(true)}>
            {t('account:verifyFlow.enterCodeManually')}
          </Button>
        </div>
      )}

      {done ? null : (
        <p className="text-foreground-secondary text-sm">
          {t('account:verifyFlow.needAccount')}{' '}
          <Link to="/join" className="underline-offset-2 hover:underline">
            {t('account:verifyView.join')}
          </Link>
        </p>
      )}
    </div>
  );
}
