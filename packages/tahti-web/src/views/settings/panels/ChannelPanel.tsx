import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button, InlineLoader, Input } from '@tahti-player/ui';

import {
  checkSlugAvailable,
  setCustomDomain,
  updateChannelSlug,
  verifyCustomDomain,
} from '../../../api/channel-design';
import {
  fetchMeProfile,
  patchMeProfile,
  type ProfileFields,
} from '../../../api/studio-extras';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { GenrePicker } from '../../../components/GenrePicker';
import { PageError } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import {
  formatGenreTags,
  MAX_GENRES,
  normalizeGenresForPicker,
  parseGenreTags,
} from '../../../lib/genres';
import { useAuthStore } from '../../../stores/authStore';
import { StudioBrandingPanel } from '../../studio/StudioBrandingView';
import { SettingsHint, SettingsToggle } from '../SettingsFields';
import { AiDjOptOutToggle } from './AiDjOptOutToggle';
import { ChannelAutoplayToggle } from './ChannelAutoplayToggle';
import { channelRenameNote } from './channelRenameNote';

/** One channel page form, as shown on its Studio → Channel page. Chat and
 * moderators are in Studio → Fans. */
export function ChannelPanel({
  section,
}: {
  section: 'design' | 'visibility' | 'address';
}) {
  const { t } = useTranslation(['web', 'settings']);
  const user = useAuthStore((s) => s.user);
  const channel = user?.channel;
  const [channelProfile, setChannelProfile] = useState<ProfileFields | null>(
    null,
  );
  const [profileError, setProfileError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [slug, setSlug] = useState(channel?.slug ?? '');
  const [domain, setDomain] = useState('');
  const [domainSet, setDomainSet] = useState(false);
  const [note, setNote] = useState<{ text: string; failed: boolean } | null>(
    null,
  );
  // One result line for the whole tab: what happened, and in red with an
  // alert role when it did not work.
  const say = (text: string) => setNote({ text, failed: false });
  const sayFailed = (text: string) => setNote({ text, failed: true });
  const [confirmingRename, setConfirmingRename] = useState(false);

  useEffect(() => {
    void fetchMeProfile().then((r) => {
      const reason = r.meta.source === 'api' ? (r.meta.reason ?? null) : null;
      setProfileError(reason);
      setChannelProfile(reason ? null : r.data);
    });
  }, [attempt]);

  useEffect(() => {
    setSlug(channel?.slug ?? user?.username ?? '');
  }, [channel?.slug, user?.username]);

  const profileFailed = (
    <PageError
      title={t('settings:settingsBody.channel.loadError')}
      description={profileError ?? undefined}
      onRetry={() => {
        setProfileError(null);
        setAttempt((n) => n + 1);
      }}
    />
  );

  const saveProfileSwitch = (
    key: 'chatEnabled' | 'showDailyListeners' | 'showShareButton',
    value: boolean,
    saved: string,
  ) => {
    if (!channelProfile) {
      return;
    }
    const previous = channelProfile;
    setChannelProfile({ ...previous, [key]: value });
    void patchMeProfile({ [key]: value }).then((result) => {
      if (!result.ok) {
        setChannelProfile(previous);
        toast.error(result.error);
        return;
      }
      setChannelProfile(result.data);
      toast.success(saved);
    });
  };

  if (!user) {
    return (
      <SettingsHint>
        {t('settings:settingsBody.channel.signInHint')}
      </SettingsHint>
    );
  }

  const items = [
    {
      id: 'design',
      content: <StudioBrandingPanel section="channel-designer" />,
    },
    {
      id: 'visibility',
      content: !channelProfile ? (
        profileError ? (
          profileFailed
        ) : (
          <InlineLoader label={t('settingsBody.loading')} />
        )
      ) : (
        <div className="flex flex-col gap-4">
          <StudioPanel
            title={t('settings:settingsBody.channel.pageTitle')}
            help={t('settings:settingsBody.channel.pageDescription')}
          >
            <div className="flex flex-col gap-5">
              <SettingsToggle
                label={t('settings:settingsBody.channel.showShareLabel')}
                help={t('settings:settingsBody.channel.showShareDescription')}
                value={channelProfile.showShareButton ?? true}
                onChange={(value) =>
                  saveProfileSwitch(
                    'showShareButton',
                    value,
                    t('toasts.shareButtonSaved'),
                  )
                }
              />
              <ChannelAutoplayToggle />
              <AiDjOptOutToggle />
            </div>
          </StudioPanel>
          <StudioPanel
            title={t('settings:settingsBody.channel.genres')}
            help={`${t('settings:settingsBody.channel.genresDescription', {
              max: MAX_GENRES,
            })} ${t('settings:settingsBody.channel.directoryHint')}`}
          >
            <div className="flex flex-col gap-2">
              <GenrePicker
                value={normalizeGenresForPicker(
                  parseGenreTags(channelProfile.socialLinks?.genres),
                )}
                onChange={(genres) => {
                  const previous = channelProfile;
                  const socialLinks = {
                    ...(previous.socialLinks ?? {}),
                    genres: formatGenreTags(genres),
                  };
                  setChannelProfile({ ...previous, socialLinks });
                  void patchMeProfile({ socialLinks }).then((result) => {
                    if (!result.ok) {
                      setChannelProfile(previous);
                      toast.error(result.error);
                      return;
                    }
                    setChannelProfile(result.data);
                  });
                }}
              />
            </div>
          </StudioPanel>
        </div>
      ),
    },
    {
      id: 'address',
      content: (
        <div className="flex flex-col gap-4">
          <StudioPanel
            title={t('settings:settingsBody.channel.addressTitle')}
            description={
              channel?.slug
                ? t('settings:settingsBody.channel.addressCurrent', {
                    host: `${channel.slug}.tahti.live`,
                  })
                : undefined
            }
          >
            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void checkSlugAvailable(slug.trim()).then((r) => {
                  if (r.available) {
                    say(
                      t('settings:settingsBody.channel.slugAvailable', {
                        slug: slug.trim(),
                      }),
                    );
                  } else {
                    sayFailed(
                      r.reason
                        ? t(
                            'settings:settingsBody.channel.slugNotAvailableReason',
                            {
                              reason: r.reason,
                            },
                          )
                        : t('settings:settingsBody.channel.slugNotAvailable'),
                    );
                  }
                });
              }}
            >
              <Input
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                label={t('settings:settingsBody.channel.slugLabel')}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!slug.trim()}
                  type="submit"
                >
                  {t('settings:settingsBody.channel.checkAvailability')}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!slug.trim() || slug.trim() === channel?.slug}
                  onClick={() => setConfirmingRename(true)}
                >
                  {t('settings:settingsBody.channel.rename')}
                </Button>
              </div>
            </form>
            <ConfirmDialog
              destructive
              isOpen={confirmingRename}
              title={t('settings:settingsBody.channel.renameTitle', {
                slug: slug.trim(),
              })}
              description={t('settings:settingsBody.channel.renameDescription')}
              confirmLabel={t('settings:settingsBody.channel.rename')}
              onCancel={() => setConfirmingRename(false)}
              onConfirm={() => {
                setConfirmingRename(false);
                void updateChannelSlug(slug.trim()).then((r) => {
                  if (r.ok) {
                    say(channelRenameNote(r));
                  } else {
                    sayFailed(r.error);
                  }
                });
              }}
            />
          </StudioPanel>
          <StudioPanel
            title={t('settings:settingsBody.channel.customDomain')}
            description={t(
              'settings:settingsBody.channel.domainRequiresMembership',
            )}
          >
            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void setCustomDomain(domain.trim()).then((r) => {
                  if (!r.ok) {
                    sayFailed(r.error);
                  } else {
                    setDomainSet(true);
                    say(
                      t('settings:settingsBody.channel.domainTxtHint', {
                        host: r.txtHost,
                        record: r.txtRecord,
                      }),
                    );
                  }
                });
              }}
            >
              {channel?.customDomain ? (
                <div
                  className="flex flex-wrap items-center gap-2 text-sm"
                  data-testid="custom-domain-status"
                >
                  <span className="text-foreground-secondary">
                    {t('settings:settingsBody.channel.domainCurrent', {
                      domain: channel.customDomain,
                    })}
                  </span>
                  <Badge
                    variant="pill"
                    color={channel.customDomainVerified ? 'green' : 'yellow'}
                  >
                    {channel.customDomainVerified
                      ? t('settings:settingsBody.channel.domainVerifiedBadge')
                      : t('settings:settingsBody.channel.domainPendingBadge')}
                  </Badge>
                </div>
              ) : null}
              <Input
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-label={t('settings:settingsBody.channel.customDomain')}
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="music.example.com"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!domain.trim()}
                  type="submit"
                >
                  {t('settings:settingsBody.channel.setDomain')}
                </Button>
                {channel?.customDomain || domainSet ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      void verifyCustomDomain().then((r) => {
                        if (!r.ok) {
                          sayFailed(r.error);
                        } else if (r.verified) {
                          say(
                            t('settings:settingsBody.channel.domainVerified'),
                          );
                        } else {
                          sayFailed(
                            t(
                              'settings:settingsBody.channel.domainNotVerified',
                            ),
                          );
                        }
                      });
                    }}
                  >
                    {t('settings:settingsBody.channel.verifyDomain')}
                  </Button>
                ) : null}
              </div>
            </form>
          </StudioPanel>
          {note ? (
            <p
              role={note.failed ? 'alert' : 'status'}
              className={
                note.failed
                  ? 'text-accent-red-strong text-sm'
                  : 'text-foreground-secondary text-sm'
              }
            >
              {note.text}
            </p>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="min-w-0">
      {items.find((item) => item.id === section)?.content ?? null}
    </div>
  );
}
