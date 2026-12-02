import { Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError, Input } from '@tahti-player/ui';

import { verifyEmailRequest } from '../api/client-auth';
import { PageLoading } from '../components/PageStates';
import { ResendVerificationForm } from '../components/ResendVerificationForm';
import { useAuthModalStore } from '../stores/authModalStore';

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
  const { t } = useTranslation('web');
  const openAuth = useAuthModalStore((s) => s.open);
  const [state, setState] = useState<VerifyState>(() =>
    tokenFromSearch() ? { kind: 'verifying' } : { kind: 'idle' },
  );
  const [manualOpen, setManualOpen] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const started = useRef(false);

  const runVerify = (token: string) => {
    setState({ kind: 'verifying' });
    void verifyEmailRequest(token).then((result) => {
      if (result.ok) {
        setState({ kind: 'verified' });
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
        <PageLoading label={t('verifyViewStates.verifying')} />
      </div>
    );
  }

  const done = state.kind === 'verified' || state.kind === 'alreadyVerified';
  const copy: Record<
    Exclude<VerifyState['kind'], 'verifying'>,
    { title: string; body: string | null }
  > = {
    verified: {
      title: t('verifyViewStates.emailVerified'),
      body: t('verifyFlow.verifiedBody'),
    },
    alreadyVerified: {
      title: t('verifyFlow.alreadyVerifiedTitle'),
      body: t('verifyFlow.alreadyVerifiedBody'),
    },
    invalid: {
      title: t('verifyFlow.invalidTitle'),
      body: t('verifyFlow.invalidBody'),
    },
    failed: { title: t('verifyFlow.failedTitle'), body: null },
    idle: {
      title: t('verifyFlow.checkEmailTitle'),
      body: t('verifyFlow.checkEmailBody'),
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
          <Button onClick={() => openAuth('login')}>
            {t('verifyFlow.logIn')}
          </Button>
        </div>
      ) : null}

      {state.kind === 'failed' ? (
        <div className="flex flex-col items-start gap-3">
          <InlineError>{state.error}</InlineError>
          <Button variant="tertiary" onClick={() => runVerify(state.token)}>
            {t('verifyFlow.tryAgain')}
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
            label={t('verifyFlow.manualCodeLabel')}
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
          />
          <Button
            type="submit"
            variant="tertiary"
            disabled={!manualToken.trim()}
          >
            {t('verifyViewStates.verifyEmail')}
          </Button>
        </form>
      ) : (
        <div>
          <Button variant="text" size="sm" onClick={() => setManualOpen(true)}>
            {t('verifyFlow.enterCodeManually')}
          </Button>
        </div>
      )}

      {done ? null : (
        <p className="text-foreground-secondary text-sm">
          {t('verifyFlow.needAccount')}{' '}
          <Link to="/join" className="underline-offset-2 hover:underline">
            {t('verifyView.join')}
          </Link>
        </p>
      )}
    </div>
  );
}
