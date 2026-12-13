import { Link, useNavigate } from '@tanstack/react-router';
import {
  BanIcon,
  CalendarDays,
  CodeIcon,
  DownloadIcon,
  FlagIcon,
  MoreHorizontalIcon,
  RadioTowerIcon,
  RssIcon,
  UsersRound,
} from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation, type ParseKeys } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  EditIconButton,
  Popover,
  SaveButton,
  SectionTitle,
  Textarea,
} from '@tahti-player/ui';

import type { DiscoWidgetRenderItem } from '../../api/disco-widgets';
import type { PublicMention } from '../../api/mentions';
import type { PublicRadioShow } from '../../api/shows';
import { patchMeProfile } from '../../api/studio-extras';
import type { PublicProfile } from '../../api/types';
import {
  publicPressKitUrl,
  type ArtistProfileEmbed,
} from '../../lib/artistProfile';
import { safeCreditName } from '../../lib/displayName';
import { webT } from '../../lib/webT';
import { DiscoWidgetsSection } from '../disco-widgets/DiscoWidgetsSection';
import { EmbedButton } from '../EmbedButton';
import { ListingDate } from '../ListingDate';
import { NewsletterSubscribeToggle } from '../NewsletterSubscribeToggle';
import { ReportButton } from '../ReportButton';
import { ShowEpisodeList } from '../ShowEpisodeList';
import { Eyebrow } from '../tahti/Eyebrow';
import { ArtistBackgroundMusicButton } from './ArtistBackgroundMusicButton';
import { useArtistBlock } from './ArtistBlockButton';

type Artist = PublicProfile['artist'];

function ArtistMoreMenu({
  profile,
  isSelf,
  fanTiers,
  subscriptionsOn,
}: {
  profile: PublicProfile;
  isSelf: boolean;
  fanTiers: PublicProfile['fanTiers'];
  subscriptionsOn: boolean;
}) {
  const navigate = useNavigate();
  const { t } = useTranslation(['web', 'channel']);
  const { artist, channel } = profile;
  const [embedOpen, setEmbedOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const block = useArtistBlock(artist.username, artist.displayName);
  const rssHref = profile.links.feeds?.sound;
  const pressKit = !isSelf && profile.links.presskit;
  const canOpenChannel = Boolean(channel?.slug);
  const canSubscribeFanTiers =
    !isSelf && subscriptionsOn && fanTiers.length > 0;
  const canEmbed = Boolean(channel?.slug) && !isSelf;
  const canReport = Boolean(channel?.slug) && !isSelf;
  const canBlock = !isSelf && block.available;

  if (
    !rssHref &&
    !pressKit &&
    !canOpenChannel &&
    !canSubscribeFanTiers &&
    !canEmbed &&
    !canReport &&
    !canBlock
  ) {
    return null;
  }

  const copyRss = async () => {
    if (!rssHref) {
      return;
    }
    try {
      await navigator.clipboard.writeText(rssHref);
      toast.success(t('toasts.feedLinkCopied'));
    } catch {
      toast.error(t('toasts.couldNotCopyFeedLink'));
    }
  };

  return (
    <>
      <Popover
        anchor="bottom end"
        tooltip={{ content: t('channel:artistMore.more'), side: 'top' }}
        trigger={
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label={t('channel:artistMore.moreActions', {
              name: artist.displayName,
            })}
          >
            <MoreHorizontalIcon size={16} aria-hidden />
          </Button>
        }
        panelClassName="min-w-48"
      >
        <Popover.Menu>
          {canOpenChannel && channel?.slug ? (
            <Popover.Item
              icon={<RadioTowerIcon size={16} />}
              closeOnClick
              onClick={() => {
                void navigate({
                  to: '/channel/$slug',
                  params: { slug: channel.slug },
                });
              }}
            >
              {t('actions.openChannel')}
            </Popover.Item>
          ) : null}
          {canSubscribeFanTiers ? (
            <Popover.Item
              icon={<UsersRound size={16} />}
              closeOnClick
              onClick={() => {
                void navigate({
                  to: '/subscribe/$username',
                  params: { username: artist.username },
                });
              }}
            >
              {webT()('templateText.subscribeFanTiers', {
                name: artist.displayName,
              })}
            </Popover.Item>
          ) : null}
          {pressKit ? (
            <Popover.Item
              icon={<DownloadIcon size={16} />}
              onClick={() => {
                window.location.assign(publicPressKitUrl(artist.username));
              }}
            >
              {t('channel:artistProfileSections.downloadPressKit')}
            </Popover.Item>
          ) : null}
          {rssHref ? (
            <Popover.Item
              icon={<RssIcon size={16} />}
              onClick={() => void copyRss()}
            >
              {t('channel:artistProfileSections.copyRssFeed')}
            </Popover.Item>
          ) : null}
          {canEmbed ? (
            <Popover.Item
              icon={<CodeIcon size={16} />}
              onClick={() => setEmbedOpen(true)}
            >
              {t('channel:artistProfileSections.embed')}
            </Popover.Item>
          ) : null}
          {canReport ? (
            <Popover.Item
              icon={<FlagIcon size={16} />}
              onClick={() => setReportOpen(true)}
            >
              {t('channel:artistProfileSections.report')}
            </Popover.Item>
          ) : null}
          {canBlock ? (
            <Popover.Item icon={<BanIcon size={16} />} onClick={block.toggle}>
              {block.blocked
                ? t('channel:artistProfileSectionsStates.unblock')
                : t('channel:artistProfileSectionsStates.block')}
            </Popover.Item>
          ) : null}
        </Popover.Menu>
      </Popover>
      {canEmbed && channel?.slug ? (
        <EmbedButton
          target={{ kind: 'channel', slug: channel.slug }}
          open={embedOpen}
          onOpenChange={setEmbedOpen}
          showTrigger={false}
        />
      ) : null}
      {canReport && channel?.slug ? (
        <ReportButton
          targetType="CHANNEL"
          targetId={channel.slug}
          label={artist.displayName}
          open={reportOpen}
          onOpenChange={setReportOpen}
          showTrigger={false}
        />
      ) : null}
      {canBlock ? block.dialog : null}
    </>
  );
}

export function ArtistHeaderActions({
  profile,
  isOwner,
  isSelf,
  onEditLook,
}: {
  profile: PublicProfile;
  isOwner: boolean;
  isSelf: boolean;
  onEditLook: () => void;
}) {
  const { t } = useTranslation(['web', 'channel']);
  const { artist, channel, fanTiers } = profile;
  const subscriptionsOn = artist.freeSubscriptionsEnabled !== false;
  return (
    <>
      <ArtistBackgroundMusicButton
        url={profile.backgroundMusicUrl}
        artistName={artist.displayName}
      />
      {!isSelf && subscriptionsOn ? (
        <NewsletterSubscribeToggle
          artistUsername={artist.username}
          artistDisplayName={artist.displayName}
          iconOnly
        />
      ) : null}
      <ArtistMoreMenu
        profile={profile}
        isSelf={isSelf}
        fanTiers={fanTiers}
        subscriptionsOn={subscriptionsOn}
      />
      {isOwner && channel?.slug ? (
        <ButtonLink
          to="/channel/$slug"
          params={{ slug: channel.slug }}
          search={{ edit: true }}
          size="sm"
          variant="secondary"
        >
          {t('channel:artistProfileSections.editDesign')}
        </ButtonLink>
      ) : isOwner ? (
        <Button size="sm" variant="secondary" onClick={onEditLook}>
          {t('channel:artistProfileSections.editLook')}
        </Button>
      ) : null}
    </>
  );
}

export function ArtistBioSection({
  artist,
  isOwner,
  discoWidgets,
  surfaceStyle,
  onFullBioSaved,
}: {
  artist: Artist;
  isOwner: boolean;
  discoWidgets: DiscoWidgetRenderItem[];
  surfaceStyle: CSSProperties;
  onFullBioSaved: (fullBio: string | null) => void;
}) {
  const { t } = useTranslation(['web', 'channel']);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  if (!(editing || artist.fullBio || isOwner || discoWidgets.length > 0)) {
    return null;
  }

  const startEditing = (initial: string) => {
    setDraft(initial);
    setEditing(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      const result = await patchMeProfile({ fullBio: draft.trim() || null });
      if (!result.ok) {
        toast.error(t('toasts.couldNotSaveBioReason', { error: result.error }));
        return;
      }
      onFullBioSaved(result.data.fullBio ?? null);
      setEditing(false);
      toast.success(t('toasts.fullBioSaved'));
    } catch {
      toast.error(t('toasts.couldNotSaveBio'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      className="flex flex-col gap-5 rounded-2xl border p-4 shadow-sm sm:p-6"
      style={surfaceStyle}
    >
      {editing ? (
        <form
          className="flex max-w-2xl flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <Textarea
            aria-label={t('channel:artistProfileSections.fullBio')}
            autoFocus
            rows={6}
            placeholder={t(
              'channel:artistProfileSections.shareYourFullHistoryHow',
            )}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            submitOnModEnter
          />
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => setEditing(false)}
            >
              {t('channel:artistProfileSections.cancel')}
            </Button>
            <SaveButton saving={saving} type="submit" />
          </div>
        </form>
      ) : artist.fullBio ? (
        <div className="max-w-2xl">
          <p className="text-foreground text-sm whitespace-pre-wrap">
            {artist.fullBio}
          </p>
          {isOwner && (
            <EditIconButton
              label={i18n.t('web:actions.editFullBio')}
              className="mt-2"
              onClick={() => startEditing(artist.fullBio ?? '')}
            />
          )}
        </div>
      ) : isOwner ? (
        <Button
          size="sm"
          variant="secondary"
          className="self-start"
          onClick={() => startEditing('')}
        >
          + Add full bio
        </Button>
      ) : null}
      <DiscoWidgetsSection widgets={discoWidgets} />
      {isOwner && (
        <div className="flex flex-wrap gap-3 text-sm">
          <Link
            to="/studio/channel/$section"
            params={{ section: 'design' }}
            className="text-foreground-secondary underline-offset-2 hover:underline"
          >
            {t('channel:artistProfileSections.fullStudioSettings')}
          </Link>
        </div>
      )}
    </section>
  );
}

export function ArtistLiveShows({
  shows,
  channelSlug,
  username,
  surfaceStyle,
}: {
  shows: PublicRadioShow;
  channelSlug?: string;
  username: string;
  surfaceStyle: CSSProperties;
}) {
  const { t } = useTranslation(['web', 'channel']);
  return (
    <section
      className="flex flex-col gap-4 rounded-2xl border p-4 sm:p-6"
      style={surfaceStyle}
    >
      <div>
        <div className="flex items-center gap-2">
          <CalendarDays size={18} aria-hidden />
          <SectionTitle title={t('channel:artistProfileSections.liveShows')} />
        </div>
        <p className="text-foreground-secondary mt-1 text-sm">
          {t(
            'channel:artistProfileSections.upcomingBroadcastsAndRecordingsFrom',
          )}
        </p>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {shows.upcomingEpisodes.length > 0 ? (
          <ShowEpisodeList
            title={t('channel:artistProfileSections.upcoming')}
            episodes={shows.upcomingEpisodes}
            channelSlug={channelSlug}
            username={username}
          />
        ) : null}
        {shows.pastEpisodes.length > 0 ? (
          <ShowEpisodeList
            title={t('channel:artistProfileSections.pastRecordings')}
            episodes={shows.pastEpisodes}
            channelSlug={channelSlug}
          />
        ) : null}
      </div>
    </section>
  );
}

const MENTION_SURFACE_LABEL_KEYS: Record<string, ParseKeys<'web'>> = {
  TRACKLIST: 'uiStringsBatch41.mentionTracklist',
  BIO: 'uiStringsBatch41.mentionBio',
  ANNOUNCEMENT: 'uiStringsBatch41.mentionAnnouncement',
  CHAT: 'uiStringsBatch41.mentionChat',
  RELEASE: 'uiStringsBatch41.mentionRelease',
  NEWSLETTER: 'studio.newsletter',
  DISCUSSION: 'uiStringsBatch41.mentionDiscussion',
};

function mentionerDisplayName(mention: PublicMention): string {
  const { displayName, username } = mention.mentioner;
  return safeCreditName(displayName, username) ?? username;
}

function mentionSourceTitle(mention: PublicMention): string {
  return (
    safeCreditName(mention.sourceTitle, null) ?? mentionerDisplayName(mention)
  );
}

function mentionSourcePath(mention: PublicMention): string {
  const url = mention.sourceUrl;
  return url && url.startsWith('/') && !url.startsWith('//')
    ? url
    : `/u/${mention.mentioner.username}`;
}

export function ArtistTaggedIn({
  mentions,
  surfaceStyle,
}: {
  mentions: PublicMention[];
  surfaceStyle: CSSProperties;
}) {
  const { t } = useTranslation(['web', 'channel']);
  return (
    <section className="rounded-2xl border p-4 sm:p-6" style={surfaceStyle}>
      <div className="mb-3">
        <SectionTitle title={t('channel:artistProfileSections.taggedIn')} />
        <p className="text-foreground-secondary mt-1 text-sm">
          {t('channel:artistProfileSections.projectsAndArtistPagesWhere')}
        </p>
      </div>
      <ul className="border-border divide-border divide-y overflow-hidden rounded-xl border">
        {mentions.map((mention) => (
          <li
            key={mention.id}
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 p-3"
          >
            <div className="min-w-0 flex-1 basis-40 break-words">
              <Link
                to={mentionSourcePath(mention) as never}
                className="text-primary-strong truncate text-sm font-semibold hover:underline"
              >
                {mentionSourceTitle(mention)}
              </Link>
              <p className="text-foreground-secondary text-xs">
                {t(
                  MENTION_SURFACE_LABEL_KEYS[mention.surface] ??
                    'uiStringsBatch41.mention',
                )}
                {` · by ${mentionerDisplayName(mention)}`}
              </p>
            </div>
            <span className="text-foreground-secondary shrink-0 text-xs">
              <ListingDate value={mention.createdAt} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ArtistEmbeds({ embeds }: { embeds: ArtistProfileEmbed[] }) {
  const { t } = useTranslation(['web', 'channel']);
  return (
    <section className="flex flex-col gap-3">
      <Eyebrow>{t('channel:artistProfileSections.elsewhere')}</Eyebrow>
      <div
        className="grid gap-3 lg:grid-cols-2"
        role="group"
        aria-label={t('channel:artistProfileSections.artistEmbeds')}
      >
        {embeds.map((embed) => (
          <div
            key={`${embed.label}-${embed.url}`}
            className="border-border bg-background/40 overflow-hidden rounded-xl border"
          >
            <div className="text-foreground-secondary px-3 py-2 text-xs font-semibold tracking-wide uppercase">
              {embed.label}
            </div>
            <iframe
              title={`${embed.label} profile`}
              src={embed.url}
              width="100%"
              height={embed.height}
              className="block w-full border-0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
