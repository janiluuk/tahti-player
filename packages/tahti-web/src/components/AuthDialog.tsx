import { Link } from '@tanstack/react-router';
import {
  KeyRoundIcon,
  LogInIcon,
  MailCheckIcon,
  UserPlusIcon,
} from 'lucide-react';
import { FC, useEffect, useMemo, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonAnchor,
  Dialog,
  InlineError,
  Input,
  SegmentedControl,
} from '@tahti-player/ui';

import type { RegisterField } from '../api/client';
import { mockVerificationPath } from '../api/mock-mailbox';
import { handleFromName, sanitizeHandleInput } from '../lib/handleFromName';
import { OAUTH_ERROR_KEYS } from '../lib/oauthReturn';
import { passwordProblem, passwordRulesHint } from '../lib/passwordRules';
import {
  persistListenerSignup,
  persistPendingArtistKind,
  type ArtistKind,
} from '../lib/pendingArtistKind';
import { useHcaptcha } from '../lib/useHcaptcha';
import { useThemeStore, type ColorMode } from '../plugins/themes';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';
import { OAuthSignInButtons } from './OAuthSignInButtons';
import { ResendVerification } from './ResendVerification';
import { UsernameAvailabilityHint } from './UsernameAvailabilityHint';

type AccountKind = ArtistKind | 'LISTENER';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_USERNAME = /^[a-z0-9_-]{2,32}$/;

const JOIN_BLOCKER_ID = 'auth-dialog-join-blocker';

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
  const completeTotp = useAuthStore((s) => s.completeTotp);
  const cancelTotp = useAuthStore((s) => s.cancelTotp);
  const totpChallengeId = useAuthStore((s) => s.totpChallengeId);
  const loading = useAuthStore((s) => s.loading);
  const error = useAuthStore((s) => s.error);
  const errorCode = useAuthStore((s) => s.errorCode);
  const fieldErrors = useAuthStore((s) => s.fieldErrors);
  const clearError = useAuthStore((s) => s.clearError);
  const user = useAuthStore((s) => s.user);
  const colorMode = useThemeStore((s) => s.colorMode);
  const setColorMode = useThemeStore((s) => s.setColorMode);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [handleEdited, setHandleEdited] = useState(false);
  const [captchaMissing, setCaptchaMissing] = useState(false);
  const [artistName, setArtistName] = useState('');
  const [artistKind, setArtistKind] = useState<AccountKind>('SINGLE');
  const [totpCode, setTotpCode] = useState('');
  const [registrationSuccessEmail, setRegistrationSuccessEmail] = useState<
    string | null
  >(null);
  const [attempted, setAttempted] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(
    null,
  );
  const mockRegistration =
    import.meta.env.VITE_FORCE_MOCK === '1' &&
    registrationSuccessEmail !== null;
  const [mailRevision, setMailRevision] = useState(0);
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
      return;
    }
    clearError();
    setTotpCode('');
    setConfirmPassword('');
    setAttempted(false);
    setCaptchaMissing(false);
    setUsernameAvailable(null);
  }, [isOpen, mode, clearError]);

  useEffect(() => {
    if (isOpen && joinKind) {
      setArtistKind(joinKind);
    }
  }, [isOpen, joinKind]);

  const changeArtistName = (value: string) => {
    setArtistName(value);
    if (!handleEdited) {
      setUsername(handleFromName(value));
      setUsernameAvailable(null);
      dropFieldError('username');
    }
    dropFieldError('displayName');
  };

  const changeHandle = (value: string) => {
    setHandleEdited(true);
    setUsername(sanitizeHandleInput(value));
    setUsernameAvailable(null);
    dropFieldError('username');
  };

  useEffect(() => {
    if (user && isOpen && !totpChallengeId && !registrationSuccessEmail) {
      close();
    }
  }, [user, isOpen, totpChallengeId, registrationSuccessEmail, close]);

  const oauthErrorMessage = oauthError ? t(OAUTH_ERROR_KEYS[oauthError]) : null;

  const handleClose = () => {
    cancelTotp();
    setRegistrationSuccessEmail(null);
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

  const accountKindOptions: { id: AccountKind; label: string }[] = [
    { id: 'LISTENER', label: t('auth.listener') },
    { id: 'SINGLE', label: t('auth.artist') },
    { id: 'COLLECTIVE', label: t('auth.collective') },
  ];
  const appearanceOptions: { id: ColorMode; label: string }[] = [
    { id: 'system', label: t('auth.appearanceSystem') },
    { id: 'light', label: t('auth.appearanceLight') },
    { id: 'dark', label: t('auth.appearanceDark') },
  ];
  const nameLabel: Record<AccountKind, string> = {
    LISTENER: t('auth.displayName'),
    SINGLE: t('auth.artistName'),
    COLLECTIVE: t('auth.collectiveName'),
  };
  const title = registrationSuccessEmail
    ? t('auth.registrationSuccessTitle')
    : totpChallengeId
      ? t('auth.twoFactorTitle')
      : mode === 'join'
        ? t('auth.join')
        : t('auth.logIn');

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
  const nameIssue = !artistName.trim() ? t('auth.nameRequired') : null;
  const handleIssue = !username
    ? t('auth.handleRequired')
    : !VALID_USERNAME.test(username)
      ? t('auth.usernameInvalid')
      : usernameAvailable === false
        ? t('auth.usernameTaken')
        : null;
  const emailApiIssue = apiFieldMessage('email');
  const nameApiIssue = apiFieldMessage('displayName');
  const handleApiIssue = apiFieldMessage('username');
  const passwordApiIssue = apiFieldMessage('password');
  const passwordIssue =
    password.length > 0
      ? passwordProblem(password)
      : t('auth.passwordRequired');
  const confirmIssue = !confirmPassword
    ? t('auth.confirmPasswordRequired')
    : password !== confirmPassword
      ? t('auth.passwordsDoNotMatch')
      : null;
  const firstJoinIssue =
    emailIssue ??
    emailApiIssue ??
    nameIssue ??
    nameApiIssue ??
    handleIssue ??
    handleApiIssue ??
    passwordProblem(password) ??
    passwordApiIssue ??
    confirmIssue;
  const joinReady = !firstJoinIssue;
  const joinTouched = Boolean(
    email || artistName || password || confirmPassword,
  );
  // A taken handle is reported by UsernameAvailabilityHint with suggestions.
  const handleError =
    handleApiIssue ??
    ((attempted || artistName.trim() || handleEdited) &&
    usernameAvailable !== false
      ? handleIssue
      : null);
  const joinBlocker =
    joinTouched && !loading && firstJoinIssue ? firstJoinIssue : null;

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
          {mockRegistration ? (
            <p className="text-foreground-secondary text-xs">
              {t('auth.registrationSuccessMockDescription')}
            </p>
          ) : null}
          {confirmationPath ? (
            <ButtonAnchor href={confirmationPath} size="sm">
              {t('auth.registrationSuccessOpenLink')}
            </ButtonAnchor>
          ) : null}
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
          {mockRegistration ? (
            <Button
              variant="text"
              size="sm"
              onClick={() => {
                setRegistrationSuccessEmail(null);
                setMode('login');
              }}
            >
              {t('auth.registrationSuccessSignIn')}
            </Button>
          ) : null}
          <Button onClick={handleClose}>{t('auth.close')}</Button>
        </Dialog.Actions>
      </Dialog.Root>
    );
  }

  return (
    <Dialog.Root
      isOpen={isOpen}
      onClose={handleClose}
      className={mode === 'join' ? 'max-w-2xl' : undefined}
    >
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
          className="mt-4 flex flex-col gap-5"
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
            void register({
              email: trimmedEmail,
              password,
              username,
              displayName: artistName.trim(),
              ...(hcaptchaToken ? { hcaptchaToken } : {}),
            })
              .then(() => {
                if (artistKind === 'LISTENER') {
                  persistListenerSignup({ email: trimmedEmail, username });
                } else {
                  persistPendingArtistKind(artistKind);
                }
                setRegistrationSuccessEmail(trimmedEmail);
              })
              .catch(() => {
                if (joinCaptcha.configured) {
                  joinCaptcha.reset();
                }
              });
          }}
        >
          <section className="flex flex-col gap-3">
            <h3 className="text-foreground text-sm font-semibold">
              {t('auth.sectionAccount')}
            </h3>
            <div className="flex flex-col gap-1.5">
              <span className="text-foreground-secondary text-xs font-medium">
                {t('auth.accountType')}
              </span>
              <SegmentedControl
                aria-label={t('auth.accountType')}
                options={accountKindOptions}
                value={artistKind}
                onChange={setArtistKind}
              />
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
              error={
                (attempted && emailIssue ? emailIssue : emailApiIssue) ??
                undefined
              }
            />
            <Input
              label={nameLabel[artistKind]}
              value={artistName}
              onChange={(e) => changeArtistName(e.target.value)}
              autoComplete="name"
              error={
                (attempted && nameIssue ? nameIssue : nameApiIssue) ?? undefined
              }
            />
            <div className="flex flex-col gap-1">
              <Input
                label={t('auth.handle')}
                value={username}
                onChange={(e) => changeHandle(e.target.value)}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="username"
                endAddon=".tahti.live"
                endAddonActive={false}
                description={t('auth.handleHint', {
                  handle: username || t('auth.handlePlaceholder'),
                })}
                error={handleError ?? undefined}
              />
              {VALID_USERNAME.test(username) ? (
                <UsernameAvailabilityHint
                  username={username}
                  onPick={(picked) => {
                    setHandleEdited(true);
                    setUsername(picked);
                    dropFieldError('username');
                  }}
                  onAvailability={setUsernameAvailable}
                />
              ) : null}
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-foreground text-sm font-semibold">
              {t('auth.sectionPassword')}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label={t('auth.password')}
                variant="password"
                size="sm"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  dropFieldError('password');
                }}
                description={
                  attempted && passwordIssue ? undefined : passwordRulesHint()
                }
                error={
                  attempted && passwordIssue
                    ? passwordIssue
                    : password.length > 0 && passwordProblem(password)
                      ? passwordProblem(password)!
                      : (passwordApiIssue ?? undefined)
                }
                autoComplete="new-password"
              />
              <Input
                label={t('auth.confirmPassword')}
                variant="password"
                size="sm"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={
                  (attempted || confirmPassword.length > 0) && confirmIssue
                    ? confirmIssue
                    : undefined
                }
                autoComplete="new-password"
              />
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-foreground text-sm font-semibold">
              {t('auth.appearance')}
            </h3>
            <SegmentedControl
              aria-label={t('auth.appearance')}
              options={appearanceOptions}
              value={colorMode}
              onChange={setColorMode}
            />
            <span className="text-foreground-secondary text-xs">
              {t('auth.appearanceHint')}
            </span>
          </section>

          {joinCaptcha.configured ? (
            <div className="flex flex-col gap-1">
              <div ref={joinCaptcha.captchaRef} />
              {captchaMissing ? (
                <AuthDialogError message={t('auth.captchaRequired')} />
              ) : null}
            </div>
          ) : null}
          {error ? <AuthDialogError message={error} /> : null}
          <div className="flex flex-col gap-1">
            {joinBlocker ? (
              <p
                id={JOIN_BLOCKER_ID}
                className="text-foreground-secondary self-end text-right text-xs"
              >
                {t('auth.createAccountNeeds', { reason: joinBlocker })}
              </p>
            ) : null}
            <Dialog.Actions>
              <Button variant="text" size="sm" onClick={() => setMode('login')}>
                {t('auth.logIn')}
              </Button>
              <Button
                type="submit"
                disabled={loading || !joinReady}
                aria-describedby={joinBlocker ? JOIN_BLOCKER_ID : undefined}
              >
                {loading ? t('auth.creating') : t('auth.createAccount')}
              </Button>
            </Dialog.Actions>
          </div>
        </form>
      )}
    </Dialog.Root>
  );
};
