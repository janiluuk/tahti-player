import { Link } from '@tanstack/react-router';
import {
  KeyRoundIcon,
  LogInIcon,
  MailCheckIcon,
  UserPlusIcon,
} from 'lucide-react';
import { FC, useEffect, useMemo, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonAnchor,
  Dialog,
  InlineError,
  Input,
  Tabs,
} from '@tahti-player/ui';

import type { RegisterField } from '../api/client';
import { mockVerificationPath } from '../api/lazy-mock/mock-mailbox';
import { OAUTH_ERROR_KEYS } from '../lib/oauthReturn';
import { passwordProblem, passwordRulesHint } from '../lib/passwordRules';
import {
  persistListenerSignup,
  persistPendingArtistKind,
  type ArtistKind,
} from '../lib/pendingArtistKind';
import {
  clearPendingSignupLogin,
  persistPendingSignupLogin,
} from '../lib/pendingSignupLogin';
import { signupIdentityFromEmail } from '../lib/signupIdentityFromEmail';
import { useHcaptcha } from '../lib/useHcaptcha';
import {
  useAuthModalStore,
  type JoinAccountKind,
} from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { OAuthSignInButtons } from './OAuthSignInButtons';
import { ResendVerification } from './ResendVerification';
import { SignupThemeGuide } from './SignupThemeGuide';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VERIFY_POLL_MS = 2500;

function dropFieldError(field: RegisterField) {
  useAuthStore.setState((s) =>
    s.fieldErrors?.[field]
      ? { fieldErrors: { ...s.fieldErrors, [field]: undefined } }
      : {},
  );
}

function AuthDialogError({ message }: { message: string }) {
  return <InlineError aria-live="polite">{message}</InlineError>;
}

function accountKindFromJoin(
  joinKind: JoinAccountKind | null,
): JoinAccountKind {
  return joinKind ?? 'LISTENER';
}

function joinTabIndex(kind: JoinAccountKind): number {
  return kind === 'LISTENER' ? 0 : 1;
}

export const AuthDialog: FC = () => {
  const { t } = useTranslation('web');
  const isOpen = useAuthModalStore((s) => s.isOpen);
  const mode = useAuthModalStore((s) => s.mode);
  const close = useAuthModalStore((s) => s.close);
  const setMode = useAuthModalStore((s) => s.setMode);
  const oauthError = useAuthModalStore((s) => s.oauthError);
  const joinKind = useAuthModalStore((s) => s.joinKind);

  const login = useAuthStore((s) => s.login);
  const register = useAuthStore((s) => s.register);
  const tryLoginAfterVerification = useAuthStore(
    (s) => s.tryLoginAfterVerification,
  );
  const completeTotp = useAuthStore((s) => s.completeTotp);
  const cancelTotp = useAuthStore((s) => s.cancelTotp);
  const totpChallengeId = useAuthStore((s) => s.totpChallengeId);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const errorCode = useAuthStore((s) => s.errorCode);
  const fieldErrors = useAuthStore((s) => s.fieldErrors);
  const clearError = useAuthStore((s) => s.clearError);
  const user = useAuthStore((s) => s.user);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accountKind, setAccountKind] = useState<JoinAccountKind>('LISTENER');
  const [captchaMissing, setCaptchaMissing] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [registrationSuccessEmail, setRegistrationSuccessEmail] = useState<
    string | null
  >(null);
  const [pendingPassword, setPendingPassword] = useState<string | null>(null);
  const [signingInAfterVerify, setSigningInAfterVerify] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [mailRevision, setMailRevision] = useState(0);
  const pollGeneration = useRef(0);

  const mockRegistration =
    import.meta.env.VITE_FORCE_MOCK === '1' &&
    registrationSuccessEmail !== null;
  const confirmationPath = useMemo(() => {
    if (!mockRegistration || !registrationSuccessEmail) {
      return null;
    }
    return mockVerificationPath(registrationSuccessEmail);
  }, [mailRevision, mockRegistration, registrationSuccessEmail]);
  const joinCaptcha = useHcaptcha(
    isOpen && mode === 'join' && !totpChallengeId && !registrationSuccessEmail,
  );

  useEffect(() => {
    if (!isOpen) {
      setRegistrationSuccessEmail(null);
      setPendingPassword(null);
      setSigningInAfterVerify(false);
      return;
    }
    clearError();
    setTotpCode('');
    setConfirmPassword('');
    setAttempted(false);
    setCaptchaMissing(false);
    setAccountKind(accountKindFromJoin(joinKind));
  }, [isOpen, mode, clearError, joinKind]);

  useEffect(() => {
    if (user && isOpen && !totpChallengeId && !registrationSuccessEmail) {
      close();
    }
  }, [user, isOpen, totpChallengeId, registrationSuccessEmail, close]);

  useEffect(() => {
    if (!registrationSuccessEmail || !pendingPassword) {
      return;
    }
    const generation = ++pollGeneration.current;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let inFlight = false;

    const finishSignedIn = () => {
      clearPendingSignupLogin();
      setRegistrationSuccessEmail(null);
      setPendingPassword(null);
      setSigningInAfterVerify(false);
      close();
    };

    const schedule = (delayMs: number) => {
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        void poll();
      }, delayMs);
    };

    const poll = async () => {
      if (cancelled || pollGeneration.current !== generation || inFlight) {
        return;
      }
      inFlight = true;
      try {
        const result = await tryLoginAfterVerification(
          registrationSuccessEmail,
          pendingPassword,
        );
        if (cancelled || pollGeneration.current !== generation) {
          return;
        }
        if (result.status === 'signed_in') {
          setSigningInAfterVerify(true);
          finishSignedIn();
          return;
        }
        if (result.status === 'totp') {
          clearPendingSignupLogin();
          setRegistrationSuccessEmail(null);
          setPendingPassword(null);
          setSigningInAfterVerify(false);
          return;
        }
        schedule(VERIFY_POLL_MS);
      } finally {
        inFlight = false;
      }
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        schedule(0);
      }
    };

    void poll();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      if (timer) {
        clearTimeout(timer);
      }
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [
    registrationSuccessEmail,
    pendingPassword,
    tryLoginAfterVerification,
    close,
  ]);

  const oauthErrorMessage = oauthError ? t(OAUTH_ERROR_KEYS[oauthError]) : null;

  const handleClose = () => {
    cancelTotp();
    setRegistrationSuccessEmail(null);
    setPendingPassword(null);
    close();
  };

  const titleIcon = registrationSuccessEmail ? (
    <MailCheckIcon size={18} aria-hidden />
  ) : totpChallengeId ? (
    <KeyRoundIcon size={18} aria-hidden />
  ) : mode === 'join' ? (
    <UserPlusIcon size={18} aria-hidden />
  ) : (
    <LogInIcon size={18} aria-hidden />
  );

  const title = registrationSuccessEmail
    ? t('auth.registrationSuccessTitle')
    : totpChallengeId
      ? t('auth.twoFactorTitle')
      : mode === 'join'
        ? t('auth.join')
        : t('auth.logIn');

  const joinKindOptions: { id: 'LISTENER' | 'ARTIST'; label: string }[] = [
    { id: 'LISTENER', label: t('auth.listener') },
    { id: 'ARTIST', label: t('auth.artist') },
  ];

  const apiFieldMessage = (field: RegisterField): string | null => {
    const message = fieldErrors?.[field];
    if (!message) {
      return null;
    }
    if (message === 'email is already taken') {
      return t('auth.emailTaken');
    }
    if (message === 'username is already taken') {
      return t('auth.usernameTaken');
    }
    if (message === 'username is reserved') {
      return t('auth.usernameReserved');
    }
    return message;
  };

  const trimmedEmail = email.trim();
  const emailIssue = !trimmedEmail
    ? t('auth.emailRequired')
    : EMAIL_PATTERN.test(trimmedEmail)
      ? null
      : t('auth.emailInvalid');
  const emailApiIssue = apiFieldMessage('email');
  const passwordApiIssue = apiFieldMessage('password');
  const confirmIssue = !confirmPassword
    ? t('auth.confirmPasswordRequired')
    : password !== confirmPassword
      ? t('auth.passwordsDoNotMatch')
      : null;
  const firstJoinIssue =
    emailIssue ??
    emailApiIssue ??
    (password.length > 0
      ? passwordProblem(password)
      : t('auth.passwordRequired')) ??
    passwordApiIssue ??
    confirmIssue;
  const joinReady = !firstJoinIssue;
  const emailFieldError =
    emailApiIssue ??
    (trimmedEmail ? emailIssue : attempted ? t('auth.emailRequired') : null);
  const passwordFieldError =
    passwordApiIssue ??
    (password.length > 0
      ? passwordProblem(password)
      : attempted
        ? t('auth.passwordRequired')
        : null);
  const confirmFieldError =
    (attempted || confirmPassword.length > 0) && confirmIssue
      ? confirmIssue
      : null;

  const selectJoinTab = (index: number) => {
    if (index === 0) {
      setAccountKind('LISTENER');
      return;
    }
    setAccountKind(accountKind === 'COLLECTIVE' ? 'COLLECTIVE' : 'SINGLE');
  };

  if (registrationSuccessEmail) {
    return (
      <Dialog.Root isOpen={isOpen} onClose={handleClose}>
        <Dialog.Title>
          <span className="inline-flex items-center gap-2">
            {titleIcon}
            {title}
          </span>
        </Dialog.Title>
        <div className="mt-4 flex flex-col items-center gap-4 text-center">
          <MailCheckIcon size={48} className="text-foreground" aria-hidden />
          <Dialog.Description>
            {t('auth.registrationSuccessDescription', {
              email: registrationSuccessEmail,
            })}
          </Dialog.Description>
          <p className="text-foreground-secondary text-sm" role="status">
            {signingInAfterVerify
              ? t('auth.registrationSuccessSigningIn')
              : t('auth.registrationSuccessWaiting')}
          </p>
          {mockRegistration ? (
            <p className="text-foreground-secondary text-xs">
              {t('auth.registrationSuccessMockDescription')}
            </p>
          ) : null}
          {confirmationPath ? (
            <ButtonAnchor
              href={confirmationPath}
              size="sm"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t('auth.registrationSuccessOpenLink')}
            </ButtonAnchor>
          ) : null}
        </div>
        <div className="mt-4">
          <SignupThemeGuide />
        </div>
        <div className="mt-4 flex flex-col gap-2">
          <p className="text-foreground-secondary text-sm">
            {t('auth.registrationSuccessNoEmail')}
          </p>
          <ResendVerification
            email={registrationSuccessEmail}
            onSent={() => setMailRevision((revision) => revision + 1)}
          />
        </div>
        <Dialog.Actions>
          <Button
            variant="text"
            size="sm"
            onClick={() => {
              clearPendingSignupLogin();
              setRegistrationSuccessEmail(null);
              setPendingPassword(null);
              setSigningInAfterVerify(false);
              setMode('login');
            }}
          >
            {t('auth.registrationSuccessSignIn')}
          </Button>
          <Button onClick={handleClose}>{t('auth.close')}</Button>
        </Dialog.Actions>
      </Dialog.Root>
    );
  }

  return (
    <Dialog.Root isOpen={isOpen} onClose={handleClose}>
      <Dialog.Title>
        <span className="inline-flex items-center gap-2">
          {titleIcon}
          {title}
        </span>
      </Dialog.Title>
      <Dialog.Description>
        {totpChallengeId
          ? t('auth.totpDescription')
          : mode === 'join'
            ? t('auth.joinDescription')
            : t('auth.loginDescription')}
      </Dialog.Description>
      {oauthErrorMessage && !totpChallengeId ? (
        <div className="mt-4">
          <AuthDialogError message={oauthErrorMessage} />
        </div>
      ) : null}
      {totpChallengeId ? null : <OAuthSignInButtons enabled={isOpen} />}

      {totpChallengeId ? (
        <div className="mt-4 flex flex-col gap-3">
          <Input
            label={t('auth.totpLabel')}
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value.trim())}
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            error={
              attempted && totpCode.length < 6
                ? t('auth.totpTooShort')
                : undefined
            }
          />
          {error ? <AuthDialogError message={error} /> : null}
          <Dialog.Actions>
            <Button variant="text" size="sm" onClick={() => cancelTotp()}>
              {t('auth.back')}
            </Button>
            <Button
              disabled={loading || totpCode.length < 6}
              onClick={() => {
                setAttempted(true);
                if (totpCode.length < 6) {
                  return;
                }
                void completeTotp(totpCode)
                  .then(() => close())
                  .catch(() => undefined);
              }}
            >
              {loading ? t('auth.verifying') : t('auth.verify')}
            </Button>
          </Dialog.Actions>
        </div>
      ) : mode === 'login' ? (
        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setAttempted(true);
            if (loading || emailIssue || !password) {
              return;
            }
            void login(email, password)
              .then((r) => {
                if (!r.requiresTotp) {
                  close();
                }
              })
              .catch(() => undefined);
          }}
        >
          <Input
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            label={t('auth.email')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            error={attempted && emailIssue ? emailIssue : undefined}
          />
          <Input
            label={t('auth.password')}
            variant="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            error={
              attempted && !password ? t('auth.passwordRequired') : undefined
            }
          />
          {errorCode === 'email_not_verified' ? (
            <div className="flex flex-col gap-2">
              <AuthDialogError
                message={t('auth.emailNotVerified', { email: trimmedEmail })}
              />
              <ResendVerification email={trimmedEmail} />
            </div>
          ) : error ? (
            <AuthDialogError message={error} />
          ) : null}
          <Link
            to="/forgot-password"
            onClick={handleClose}
            className="text-foreground-secondary self-start text-xs underline-offset-2 hover:underline"
          >
            {t('auth.forgotPassword')}
          </Link>
          <Dialog.Actions>
            <Button variant="text" size="sm" onClick={() => setMode('join')}>
              {t('auth.join')}
            </Button>
            <Button
              type="submit"
              disabled={loading || Boolean(emailIssue) || !password}
            >
              {loading ? t('auth.signingIn') : t('auth.signIn')}
            </Button>
          </Dialog.Actions>
        </form>
      ) : (
        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setAttempted(true);
            if (loading || !joinReady) {
              return;
            }
            const hcaptchaToken = joinCaptcha.getToken();
            if (joinCaptcha.configured && !hcaptchaToken) {
              setCaptchaMissing(true);
              return;
            }
            setCaptchaMissing(false);
            clearError();
            void (async () => {
              const identity = await signupIdentityFromEmail(trimmedEmail);
              await register({
                email: trimmedEmail,
                password,
                username: identity.username,
                displayName: identity.displayName,
                ...(hcaptchaToken ? { hcaptchaToken } : {}),
              });
              if (accountKind === 'LISTENER') {
                persistListenerSignup({
                  email: trimmedEmail,
                  username: identity.username,
                });
              } else {
                persistPendingArtistKind(accountKind as ArtistKind);
              }
              persistPendingSignupLogin({
                email: trimmedEmail,
                password,
              });
              setPendingPassword(password);
              setRegistrationSuccessEmail(trimmedEmail);
            })().catch(() => {
              if (joinCaptcha.configured) {
                joinCaptcha.reset();
              }
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Tabs.Root
              variant="segmented"
              selectedIndex={joinTabIndex(accountKind)}
              onChange={selectJoinTab}
              listClassName="w-full"
              tabClassName="flex-1 justify-center"
            >
              <Tabs.List aria-label={t('auth.accountType')} className="w-full">
                {joinKindOptions.map((option) => (
                  <Tabs.Tab key={option.id}>{option.label}</Tabs.Tab>
                ))}
              </Tabs.List>
            </Tabs.Root>
            <p className="text-foreground-secondary text-xs">
              {accountKind === 'LISTENER'
                ? t('auth.joinListenerHint')
                : t('auth.joinArtistHint')}
            </p>
          </div>
          <Input
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            label={t('auth.email')}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              dropFieldError('email');
            }}
            autoComplete="email"
            error={emailFieldError ?? undefined}
          />
          <Input
            label={t('auth.password')}
            variant="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              dropFieldError('password');
            }}
            description={passwordFieldError ? undefined : passwordRulesHint()}
            error={passwordFieldError ?? undefined}
            autoComplete="new-password"
          />
          <Input
            label={t('auth.confirmPassword')}
            variant="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={confirmFieldError ?? undefined}
            autoComplete="new-password"
          />

          {joinCaptcha.configured ? (
            <div className="flex flex-col gap-1">
              <div ref={joinCaptcha.captchaRef} />
              {captchaMissing ? (
                <AuthDialogError message={t('auth.captchaRequired')} />
              ) : null}
            </div>
          ) : null}
          {error ? <AuthDialogError message={error} /> : null}
          <p className="text-foreground-secondary text-xs">
            {t('auth.joinTermsLead')}{' '}
            <Link
              to="/terms"
              onClick={handleClose}
              className="underline-offset-2 hover:underline"
            >
              {t('auth.termsOfService')}
            </Link>{' '}
            {t('auth.joinTermsAnd')}{' '}
            <Link
              to="/privacy"
              onClick={handleClose}
              className="underline-offset-2 hover:underline"
            >
              {t('auth.privacyPolicy')}
            </Link>
            {t('auth.joinTermsTrail')}
          </p>
          <Dialog.Actions>
            <Button variant="text" size="sm" onClick={() => setMode('login')}>
              {t('auth.logIn')}
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? t('auth.creating') : t('auth.createAccount')}
            </Button>
          </Dialog.Actions>
        </form>
      )}
    </Dialog.Root>
  );
};
