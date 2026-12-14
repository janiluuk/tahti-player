import { useNavigate } from '@tanstack/react-router';
import {
  MapPinIcon,
  MusicIcon,
  PaletteIcon,
  Settings2Icon,
  UserIcon,
  UsersIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Button,
  Input,
  Select,
  SelectableTiles,
  Tabs,
  Textarea,
  Toggle,
  ViewShell,
  type SelectableTile,
} from '@tahti-player/ui';

import {
  AVATAR_UPLOAD_ACCEPT,
  uploadProfileAvatar,
} from '../api/artist-settings';
import { checkSlugAvailable, updateChannelSlug } from '../api/channel-design';
import { provisionChannel } from '../api/channel-provision';
import { isForceMock } from '../api/mode';
import { fetchMeProfile, patchMeProfile } from '../api/studio-extras';
import { GenrePicker } from '../components/GenrePicker';
import { PageEmpty, PageLoading } from '../components/PageStates';
import { RoundImageUploadButton } from '../components/RoundImageUploadButton';
import { appearanceOptions } from '../lib/appearanceOptions';
import { COUNTRIES, flagEmoji } from '../lib/countries';
import {
  formatGenreTags,
  MAX_GENRES,
  normalizeGenresForPicker,
  parseGenreTags,
} from '../lib/genres';
import { markOnboardingSeen } from '../lib/onboardingPrompt';
import { takePendingArtistKind } from '../lib/pendingArtistKind';
import { useThemeStore, type ColorMode } from '../plugins/themes';
import { useAuthModalStore } from '../stores/authModalStore';
import { useAuthStore } from '../stores/authStore';

function artistKindOptions(t: TFunction<'web'>): SelectableTile[] {
  return [
    {
      id: 'SINGLE',
      label: t('onboardingViewMore.soloArtist'),
      icon: <UserIcon size={18} aria-hidden />,
    },
    {
      id: 'COLLECTIVE',
      label: t('onboardingViewMore.bandCollective'),
      icon: <UsersIcon size={18} aria-hidden />,
    },
  ];
}

type SlugStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

export function OnboardingView() {
  const { t } = useTranslation(['web', 'help']);
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const openAuth = useAuthModalStore((s) => s.open);
  const refresh = useAuthStore((s) => s.refresh);
  const colorMode = useThemeStore((s) => s.colorMode);
  const setColorMode = useThemeStore((s) => s.setColorMode);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // A failed Finish keeps the form (refreshing the user would reload it), so
  // on the retry the store still has the old channel and slug.
  const channelProvisioned = useRef(false);
  const renamedSlug = useRef<string | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [artistKind, setArtistKind] = useState<'SINGLE' | 'COLLECTIVE'>(
    'SINGLE',
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const [countryCode, setCountryCode] = useState('');
  const [defaultLocation, setDefaultLocation] = useState('');
  const [slug, setSlug] = useState('');
  const [slugStatus, setSlugStatus] = useState<SlugStatus>('idle');

  const [genres, setGenres] = useState<string[]>([]);
  const [socialLinks, setSocialLinks] = useState<Record<string, string> | null>(
    null,
  );

  const [showFollowers, setShowFollowers] = useState(true);
  const [showFollowing, setShowFollowing] = useState(true);

  useEffect(() => {
    if (!user) {
      return;
    }
    void fetchMeProfile().then((profile) => {
      setDisplayName(profile.data.displayName || user.displayName || '');
      setBio(profile.data.bio ?? '');
      setAvatarUrl(profile.data.avatarUrl ?? user.avatarUrl ?? null);
      setArtistKind(
        takePendingArtistKind() ?? profile.data.artistKind ?? 'SINGLE',
      );
      setCountryCode(profile.data.countryCode ?? '');
      setDefaultLocation(profile.data.defaultLocation ?? '');
      setShowFollowers(profile.data.showFollowers ?? true);
      setShowFollowing(profile.data.showFollowing ?? true);
      setSlug(user.channel?.slug ?? user.username);
      // socialLinks is replaced wholesale on save, so a profile that failed
      // to load must not be written back over the stored links.
      const loaded = !profile.meta.reason || isForceMock();
      setSocialLinks(loaded ? (profile.data.socialLinks ?? {}) : null);
      setGenres(
        normalizeGenresForPicker(
          parseGenreTags(profile.data.socialLinks?.genres),
        ),
      );
      setLoading(false);
    });
  }, [user]);

  const slugChanged = slug.trim() !== (user?.channel?.slug ?? user?.username);

  useEffect(() => {
    if (!slugChanged || slug.trim().length < 3) {
      setSlugStatus(
        slug.trim().length > 0 && slug.trim().length < 3 ? 'invalid' : 'idle',
      );
      return;
    }
    setSlugStatus('checking');
    let cancelled = false;
    const t = setTimeout(() => {
      void checkSlugAvailable(slug.trim()).then((r) => {
        if (!cancelled) {
          setSlugStatus(r.available ? 'available' : 'taken');
        }
      });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [slug, slugChanged]);

  const finish = async (skip: boolean) => {
    if (!user) {
      return;
    }
    if (skip) {
      markOnboardingSeen(user.id);
      void navigate({ to: '/' });
      return;
    }
    setSaving(true);
    try {
      if (!useAuthStore.getState().profileLoaded) {
        await useAuthStore.getState().refresh();
      }
      const known = useAuthStore.getState();
      if (!known.profileLoaded) {
        toast.error(i18n.t('web:toasts.couldNotLoadAccount'));
        return;
      }
      if (!known.user?.channel && !channelProvisioned.current) {
        const provisioned = await provisionChannel();
        if (!provisioned.ok) {
          toast.error(
            provisioned.error ||
              t('help:onboardingViewBatch30.couldNotCreateChannel'),
          );
          return;
        }
        channelProvisioned.current = true;
      }
      if (
        slugChanged &&
        slugStatus === 'available' &&
        renamedSlug.current !== slug.trim()
      ) {
        const renamed = await updateChannelSlug(slug.trim());
        if (!renamed.ok) {
          toast.error(
            renamed.error ||
              t('help:onboardingViewBatch30.couldNotUpdateDomain'),
          );
          return;
        }
        renamedSlug.current = slug.trim();
      }
      const profileResult = await patchMeProfile({
        displayName: displayName.trim() || undefined,
        bio: bio.trim() || undefined,
        artistKind,
        countryCode: countryCode || null,
        defaultLocation: defaultLocation.trim() || null,
        showFollowers,
        showFollowing,
        ...(socialLinks
          ? { socialLinks: { ...socialLinks, genres: formatGenreTags(genres) } }
          : {}),
      });
      if (!profileResult.ok) {
        toast.error(
          profileResult.error ||
            t('help:onboardingViewBatch30.couldNotSaveProfile'),
        );
        return;
      }
      await refresh();
      markOnboardingSeen(user.id);
      toast.success(i18n.t('web:toasts.profileSetUp'));
      void navigate({ to: '/studio' });
    } catch (err) {
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : t('help:onboardingViewBatch30.finishSetupFailed'),
      );
    } finally {
      setSaving(false);
    }
  };

  const emailPreview = useMemo(() => {
    const s = slug.trim() || user?.username || 'you';
    return `${s}@tahti.live`;
  }, [slug, user?.username]);

  if (!user) {
    return (
      <PageEmpty
        headingLevel={1}
        title={t('help:onboarding.welcomeToTahti')}
        description={t('help:onboarding.signInToSetUp')}
        action={
          <Button onClick={() => openAuth('login')}>
            {t('moderateChannelView.logIn')}
          </Button>
        }
      />
    );
  }

  return (
    <ViewShell
      title={t('help:onboarding.welcomeToTahti')}
      classes={{ root: 'px-0 pt-0 mx-auto max-w-2xl' }}
    >
      {loading ? (
        <PageLoading label={t('loading.loadingYourProfile')} />
      ) : (
        <>
          <Tabs
            listClassName="flex-wrap border-border border-b pb-3"
            panelClassName="pt-4"
            items={[
              {
                id: 'profile',
                label: t('help:onboardingView.profile'),
                icon: <UserIcon size={14} />,
                content: (
                  <div className="flex flex-col gap-6">
                    <div className="flex items-center gap-4">
                      <RoundImageUploadButton
                        label={t('help:onboarding.profilePhoto')}
                        value={avatarUrl}
                        sizeClassName="h-16 w-16"
                        accept={AVATAR_UPLOAD_ACCEPT}
                        upload={(file) =>
                          uploadProfileAvatar(file).then((r) =>
                            r.ok
                              ? {
                                  ok: true as const,
                                  data: { url: r.avatarUrl, key: r.avatarKey },
                                }
                              : r,
                          )
                        }
                        onChange={(url) => {
                          setAvatarUrl(url);
                          void refresh();
                        }}
                      />
                      <p className="text-foreground-secondary text-xs">
                        {t('help:onboarding.optionalJpegPngOrWebp')}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1.5 text-sm">
                      <span
                        className="text-foreground-secondary text-xs uppercase"
                        aria-hidden
                      >
                        {t('help:onboarding.iAmA')}
                      </span>
                      <SelectableTiles
                        aria-label={t('help:onboarding.iAmA')}
                        items={artistKindOptions(t)}
                        selected={artistKind}
                        onChange={(id) =>
                          setArtistKind(id as 'SINGLE' | 'COLLECTIVE')
                        }
                        className="grid-cols-2"
                      />
                      {artistKind === 'COLLECTIVE' && (
                        <p className="text-foreground-secondary text-xs">
                          {t(
                            'help:onboardingViewBatch30.inviteBandMembersLater',
                          )}
                        </p>
                      )}
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2">
                      <div className="flex flex-col gap-4">
                        <Input
                          label={t('help:onboarding.displayName')}
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                        />
                      </div>
                      <Textarea
                        label={t('channelFeatures.bio')}
                        tone="secondary"
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        rows={9}
                        placeholder={t(
                          'help:onboarding.tellListenersWhatYouDo',
                        )}
                      />
                    </div>
                  </div>
                ),
              },
              {
                id: 'location',
                label: t('help:onboardingView.locationDomain'),
                icon: <MapPinIcon size={14} />,
                content: (
                  <div className="flex flex-col gap-4">
                    <Select
                      label={t('help:onboarding.country')}
                      value={countryCode}
                      onValueChange={setCountryCode}
                      options={[
                        {
                          id: '',
                          label: t('help:onboardingView.preferNotToSay'),
                        },
                        ...COUNTRIES.map((c) => ({
                          id: c.code,
                          label: `${flagEmoji(c.code)} ${c.name}`,
                        })),
                      ]}
                    />
                    <Input
                      autoComplete="address-level2"
                      label={t('help:onboarding.cityLocation')}
                      value={defaultLocation}
                      onChange={(e) => setDefaultLocation(e.target.value)}
                      description={t(
                        'help:onboarding.optionalShownOnYourPublic',
                      )}
                    />
                    <div className="flex flex-col gap-1.5">
                      <Input
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        label={t('help:onboarding.yourTahtiDomain')}
                        value={slug}
                        onChange={(e) =>
                          setSlug(
                            e.target.value
                              .toLowerCase()
                              .replace(/[^a-z0-9-]/g, ''),
                          )
                        }
                        description={t('help:onboardingViewBatch30.slugHint')}
                      />
                      {slugChanged && (
                        <p
                          className={`text-xs ${
                            slugStatus === 'available'
                              ? 'text-accent-green-strong'
                              : slugStatus === 'taken' ||
                                  slugStatus === 'invalid'
                                ? 'text-accent-red-strong'
                                : 'text-foreground-secondary'
                          }`}
                        >
                          {slugStatus === 'checking' &&
                            t('help:onboardingViewBatch30.slugChecking')}
                          {slugStatus === 'available' &&
                            t('help:onboardingViewBatch30.slugAvailable')}
                          {slugStatus === 'taken' &&
                            t('help:onboardingViewBatch30.slugTaken')}
                          {slugStatus === 'invalid' &&
                            t('help:onboardingViewBatch30.slugTooShort')}
                        </p>
                      )}
                      <div className="border-border bg-background-secondary/40 mt-1 flex flex-col gap-1 rounded-lg border p-3 text-xs">
                        <span>
                          {t('help:onboardingViewBatch30.yourChannel')}{' '}
                          <span className="font-mono">
                            {slug.trim() || user.username}.tahti.live
                          </span>
                        </span>
                        <span>
                          {t('help:onboardingViewBatch30.yourEmailWillBe')}{' '}
                          <span className="font-mono">{emailPreview}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                ),
              },
              {
                id: 'genres',
                label: t('help:onboardingView.genres'),
                icon: <MusicIcon size={14} />,
                content: (
                  <div className="flex flex-col gap-2">
                    <p className="text-foreground-secondary text-sm">
                      {t('help:onboardingViewBatch30.pickGenres', {
                        max: MAX_GENRES,
                      })}
                    </p>
                    <GenrePicker value={genres} onChange={setGenres} />
                  </div>
                ),
              },
              {
                id: 'appearance',
                label: t('help:onboardingView.appearance'),
                icon: <PaletteIcon size={14} />,
                content: (
                  <div className="flex flex-col gap-3">
                    <p className="text-foreground-secondary text-sm">
                      {t('help:onboarding.lightOrDarkWeStarted')}
                    </p>
                    <SelectableTiles
                      aria-label={t('help:onboarding.appearance')}
                      items={appearanceOptions(t)}
                      selected={colorMode}
                      onChange={(id) => setColorMode(id as ColorMode)}
                      className="sm:grid-cols-2 lg:grid-cols-4"
                    />
                  </div>
                ),
              },
              {
                id: 'defaults',
                label: t('help:onboardingView.defaults'),
                icon: <Settings2Icon size={14} />,
                content: (
                  <div className="flex flex-col gap-4">
                    {(
                      [
                        [
                          t('help:onboardingViewBatch30.showFollowers'),
                          t('help:onboardingViewBatch30.showFollowersHint'),
                          showFollowers,
                          setShowFollowers,
                        ],
                        [
                          t('help:onboardingViewBatch30.showFollowing'),
                          t('help:onboardingViewBatch30.showFollowingHint'),
                          showFollowing,
                          setShowFollowing,
                        ],
                      ] as const
                    ).map(([label, hint, checked, setter]) => (
                      <div key={label} className="flex items-start gap-3">
                        <Toggle
                          checked={checked}
                          onChange={setter}
                          aria-label={label}
                        />
                        <div>
                          <div className="text-sm font-medium">{label}</div>
                          <div className="text-foreground-secondary text-xs">
                            {hint}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ),
              },
            ]}
          />

          <div className="border-border flex flex-wrap items-center justify-between gap-2 border-t pt-4">
            <Button
              variant="text"
              size="sm"
              disabled={saving}
              onClick={() => void finish(true)}
            >
              {t('help:onboarding.skipForNow')}
            </Button>
            <Button
              disabled={saving || (slugChanged && slugStatus === 'taken')}
              onClick={() => void finish(false)}
            >
              {saving
                ? t('help:onboardingViewStates.saving')
                : t('help:onboardingViewStates.finishSetup')}
            </Button>
          </div>
        </>
      )}
    </ViewShell>
  );
}
