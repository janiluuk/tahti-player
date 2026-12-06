import {
  ChevronDownIcon,
  ChevronUpIcon,
  CopyIcon,
  ExternalLinkIcon,
  GripVerticalIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonAnchor,
  Input,
  SaveButton,
  SelectableTiles,
} from '@tahti-player/ui';

import {
  EMPTY_LINK_PAGE_CONFIG,
  parseLinkPageConfig,
  type LinkPageConfig,
  type LinkPageOwnLink,
  type PublicLinkPage,
} from '../../api/link-page';
import {
  fetchMeProfile,
  patchMeProfile,
  type ProfileFields,
} from '../../api/studio-extras';
import type { StudioCollection, StudioSound } from '../../api/studio-types';
import { fetchStudioCollections } from '../../api/studio/studio-collections';
import { fetchStudioSoundsPage } from '../../api/studio/studio-sounds-library';
import type { PublicProfile } from '../../api/types';
import { HelpTitle } from '../../components/HelpTitle';
import { PageError } from '../../components/PageStates';
import { StudioPanel } from '../../components/StudioPanel';
import { socialLinksForPreview } from '../../lib/linkPageSocials';
import { LinkPageView } from '../link-page/LinkPageView';

const LINK_PAGE_PICK_MAX = 20;

function newOwnLink(): LinkPageOwnLink {
  return {
    id: `own-${crypto.randomUUID().slice(0, 8)}`,
    label: '',
    url: 'https://',
  };
}

function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) {
    return items;
  }
  const next = [...items];
  const [row] = next.splice(from, 1);
  next.splice(to, 0, row);
  return next;
}

export function LinkPageEditor() {
  const { t } = useTranslation(['web', 'studio']);
  const [profile, setProfile] = useState<ProfileFields | null>(null);
  const [draft, setDraft] = useState<LinkPageConfig>(EMPTY_LINK_PAGE_CONFIG);
  const [sounds, setSounds] = useState<StudioSound[]>([]);
  const [collections, setCollections] = useState<StudioCollection[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [soundPickerOpen, setSoundPickerOpen] = useState(false);
  const [setPickerOpen, setSetPickerOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetchMeProfile(),
      fetchStudioSoundsPage({
        isPublic: true,
        status: 'READY',
        sort: 'newest',
        limit: 100,
      }),
      fetchStudioCollections(),
    ]).then(([profileResult, soundsResult, collectionsResult]) => {
      if (cancelled) {
        return;
      }
      if (profileResult.meta.reason && !profileResult.data.id) {
        setLoadError(profileResult.meta.reason);
        return;
      }
      setProfile(profileResult.data);
      setDraft(parseLinkPageConfig(profileResult.data.linkPage));
      setSounds(soundsResult.data.items);
      setCollections(
        collectionsResult.data.filter(
          (collection) => collection.isPublic && Boolean(collection.id),
        ),
      );
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const soundById = useMemo(
    () => new Map(sounds.map((sound) => [sound.id, sound])),
    [sounds],
  );
  const collectionById = useMemo(() => {
    const map = new Map<string, StudioCollection>();
    for (const collection of collections) {
      if (collection.id) {
        map.set(collection.id, collection);
      }
    }
    return map;
  }, [collections]);

  const previewProfile = useMemo((): PublicProfile | null => {
    if (!profile) {
      return null;
    }
    const profileLinks = socialLinksForPreview(profile.socialLinks);
    const ownLinks = draft.ownLinks
      .filter((link) => link.label.trim() && link.url.trim().startsWith('http'))
      .map((link) => ({
        key: `own:${link.id}`,
        label: link.label,
        url: link.url,
        source: 'own' as const,
        id: link.id,
      }));
    const previewSounds =
      draft.soundIds.length > 0
        ? draft.soundIds
            .map((id) => soundById.get(id))
            .filter((sound): sound is StudioSound => Boolean(sound))
            .map((sound) => ({
              id: sound.id,
              title: sound.title,
              coverUrl: sound.bannerUrl ?? null,
              durationSec: sound.durationSec ?? null,
              playUrl: null,
              badge: null as null,
            }))
        : sounds.slice(0, 5).map((sound) => ({
            id: sound.id,
            title: sound.title,
            coverUrl: sound.bannerUrl ?? null,
            durationSec: sound.durationSec ?? null,
            playUrl: null,
            badge: null as null,
          }));
    const previewSets =
      draft.setIds.length > 0
        ? draft.setIds
            .map((id) => collectionById.get(id))
            .filter((collection): collection is StudioCollection =>
              Boolean(collection),
            )
            .map((collection) => ({
              id: collection.id!,
              slug: collection.slug,
              name: collection.name,
              coverUrl: collection.coverUrl ?? null,
              itemCount: collection.itemCount ?? collection.items?.length ?? 0,
              url: `/u/${profile.username}/c/${collection.slug}`,
            }))
        : collections.slice(0, 5).map((collection) => ({
            id: collection.id!,
            slug: collection.slug,
            name: collection.name,
            coverUrl: collection.coverUrl ?? null,
            itemCount: collection.itemCount ?? collection.items?.length ?? 0,
            url: `/u/${profile.username}/c/${collection.slug}`,
          }));
    const linkPage: PublicLinkPage = {
      playMode: draft.playMode,
      links: [...profileLinks, ...ownLinks],
      sounds: previewSounds,
      sets: previewSets,
      siteUrl: `https://${profile.username}.tahti.live`,
      linkPageUrl: `https://tahti.live/u/${profile.username}`,
    };
    return {
      artist: {
        username: profile.username,
        displayName: profile.displayName,
        bio: profile.bio,
        fullBio: profile.fullBio ?? null,
        avatarUrl: profile.avatarUrl ?? null,
        defaultLocation: profile.defaultLocation ?? null,
        countryCode: profile.countryCode ?? null,
        socialLinks: profile.socialLinks ?? null,
      },
      channel: null,
      releases: [],
      tracks: [],
      fanTiers: [],
      collections: [],
      purchaseTiers: [],
      storePaymentsReady: false,
      links: {
        channel: null,
        subscribe: `/u/${profile.username}/subscribe`,
        feeds: { sound: null },
        presskit: '',
      },
      linkPage,
    };
  }, [profile, draft, soundById, collectionById, sounds, collections]);

  if (loadError) {
    return (
      <PageError
        title={t('settingsBody.artist.loadError')}
        description={loadError}
        onRetry={() => window.location.reload()}
      />
    );
  }

  if (!profile) {
    return (
      <p className="text-foreground-secondary text-sm">
        {t('loading.loading')}
      </p>
    );
  }

  const linkPageUrl = `https://tahti.live/u/${profile.username}`;
  const unusedSounds = sounds.filter(
    (sound) => !draft.soundIds.includes(sound.id),
  );
  const unusedSets = collections.filter(
    (collection) =>
      Boolean(collection.id) && !draft.setIds.includes(collection.id!),
  );

  const save = async () => {
    setSaving(true);
    const cleaned: LinkPageConfig = {
      ...draft,
      ownLinks: draft.ownLinks.filter(
        (link) => link.label.trim() && /^https?:\/\//i.test(link.url.trim()),
      ),
      soundIds: draft.soundIds.slice(0, LINK_PAGE_PICK_MAX),
      setIds: draft.setIds.slice(0, LINK_PAGE_PICK_MAX),
    };
    const result = await patchMeProfile({ linkPage: cleaned });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setProfile(result.data);
    setDraft(parseLinkPageConfig(result.data.linkPage));
    toast.success(t('studio:linkPage.save'));
  };

  return (
    <div
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]"
      data-testid="link-page-editor"
    >
      <div className="flex flex-col gap-6">
        <StudioPanel
          title={t('studio:linkPage.yourLinkPage')}
          help={t('studio:linkPage.storiesHint')}
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <Input
                  readOnly
                  value={linkPageUrl}
                  aria-label={t('studio:linkPage.yourLinkPage')}
                />
              </div>
              <Button
                size="icon"
                variant="secondary"
                aria-label={t('studio:linkPage.copyLink')}
                onClick={() => {
                  void navigator.clipboard
                    .writeText(linkPageUrl)
                    .then(() => toast.success(t('toasts.linkCopied')));
                }}
              >
                <CopyIcon size={16} />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <ButtonAnchor
                href={linkPageUrl}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
                variant="secondary"
              >
                <ExternalLinkIcon size={14} aria-hidden className="mr-1.5" />
                {t('studio:linkPage.openLinkPage')}
              </ButtonAnchor>
            </div>
          </div>
        </StudioPanel>

        <StudioPanel
          title={t('linkPage.links')}
          help={t('studio:linkPage.linksHint')}
        >
          <div className="flex flex-col gap-3">
            <ul className="flex flex-col gap-2">
              {socialLinksForPreview(profile.socialLinks).map((link) => (
                <li
                  key={link.key}
                  className="border-border bg-background-secondary flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
                >
                  <GripVerticalIcon
                    size={14}
                    className="text-foreground-secondary opacity-40"
                    aria-hidden
                  />
                  <span className="font-medium">{link.label}</span>
                  <span className="text-foreground-secondary truncate">
                    {link.url}
                  </span>
                </li>
              ))}
              {draft.ownLinks.map((link, index) => (
                <li
                  key={link.id}
                  className="border-border flex flex-col gap-2 rounded-md border p-3"
                >
                  <div className="flex items-center gap-2">
                    <div className="flex flex-col">
                      <Button
                        size="icon-sm"
                        variant="text"
                        disabled={index === 0}
                        aria-label={t('studio:actions.moveUp')}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            ownLinks: moveItem(
                              draft.ownLinks,
                              index,
                              index - 1,
                            ),
                          })
                        }
                      >
                        <ChevronUpIcon size={14} />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="text"
                        disabled={index === draft.ownLinks.length - 1}
                        aria-label={t('studio:actions.moveDown')}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            ownLinks: moveItem(
                              draft.ownLinks,
                              index,
                              index + 1,
                            ),
                          })
                        }
                      >
                        <ChevronDownIcon size={14} />
                      </Button>
                    </div>
                    <Input
                      label={t('studio:linkPage.ownLinkLabel')}
                      value={link.label}
                      onChange={(e) => {
                        const next = [...draft.ownLinks];
                        next[index] = { ...link, label: e.target.value };
                        setDraft({ ...draft, ownLinks: next });
                      }}
                    />
                    <Button
                      size="icon-sm"
                      variant="text"
                      aria-label={t('actions.remove')}
                      onClick={() => {
                        setDraft({
                          ...draft,
                          ownLinks: draft.ownLinks.filter(
                            (item) => item.id !== link.id,
                          ),
                        });
                      }}
                    >
                      <Trash2Icon size={14} />
                    </Button>
                  </div>
                  <Input
                    label={t('studio:linkPage.ownLinkUrl')}
                    value={link.url}
                    onChange={(e) => {
                      const next = [...draft.ownLinks];
                      next[index] = { ...link, url: e.target.value };
                      setDraft({ ...draft, ownLinks: next });
                    }}
                  />
                </li>
              ))}
            </ul>
            <Button
              size="sm"
              variant="secondary"
              className="self-start"
              onClick={() =>
                setDraft({
                  ...draft,
                  ownLinks: [...draft.ownLinks, newOwnLink()],
                })
              }
            >
              <PlusIcon size={14} aria-hidden className="mr-1.5" />
              {t('studio:linkPage.addOwnLink')}
            </Button>
          </div>
        </StudioPanel>

        <StudioPanel
          title={t('linkPage.sounds')}
          help={`${t('studio:linkPage.soundsHint')} ${t('studio:linkPage.soundsDefault')}`}
        >
          <div className="flex flex-col gap-3">
            <ul className="flex flex-col gap-2">
              {draft.soundIds.map((id, index) => {
                const sound = soundById.get(id);
                return (
                  <li
                    key={id}
                    className="border-border flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
                  >
                    <div className="flex flex-col">
                      <Button
                        size="icon-sm"
                        variant="text"
                        disabled={index === 0}
                        aria-label={t('studio:actions.moveUp')}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            soundIds: moveItem(
                              draft.soundIds,
                              index,
                              index - 1,
                            ),
                          })
                        }
                      >
                        <ChevronUpIcon size={14} />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="text"
                        disabled={index === draft.soundIds.length - 1}
                        aria-label={t('studio:actions.moveDown')}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            soundIds: moveItem(
                              draft.soundIds,
                              index,
                              index + 1,
                            ),
                          })
                        }
                      >
                        <ChevronDownIcon size={14} />
                      </Button>
                    </div>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {sound?.title ?? id}
                    </span>
                    <Button
                      size="icon-sm"
                      variant="text"
                      aria-label={t('actions.remove')}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          soundIds: draft.soundIds.filter(
                            (soundId) => soundId !== id,
                          ),
                        })
                      }
                    >
                      <Trash2Icon size={14} />
                    </Button>
                  </li>
                );
              })}
            </ul>
            {soundPickerOpen ? (
              <ul className="border-border max-h-48 overflow-y-auto rounded-md border">
                {unusedSounds.length === 0 ? (
                  <li className="text-foreground-secondary px-3 py-2 text-sm">
                    —
                  </li>
                ) : (
                  unusedSounds.map((sound) => (
                    <li key={sound.id}>
                      <Button
                        variant="text"
                        size="sm"
                        className="w-full justify-start rounded-none"
                        disabled={draft.soundIds.length >= LINK_PAGE_PICK_MAX}
                        onClick={() => {
                          setDraft({
                            ...draft,
                            soundIds: [...draft.soundIds, sound.id].slice(
                              0,
                              LINK_PAGE_PICK_MAX,
                            ),
                          });
                          setSoundPickerOpen(false);
                        }}
                      >
                        {sound.title}
                      </Button>
                    </li>
                  ))
                )}
              </ul>
            ) : null}
            <Button
              size="sm"
              variant="secondary"
              className="self-start"
              disabled={draft.soundIds.length >= LINK_PAGE_PICK_MAX}
              onClick={() => setSoundPickerOpen((open) => !open)}
            >
              <PlusIcon size={14} aria-hidden className="mr-1.5" />
              {t('studio:linkPage.addSound')}
            </Button>
          </div>
        </StudioPanel>

        <StudioPanel
          title={t('linkPage.sets')}
          help={`${t('studio:linkPage.setsHint')} ${t('studio:linkPage.setsDefault')}`}
        >
          <div className="flex flex-col gap-3">
            <ul className="flex flex-col gap-2">
              {draft.setIds.map((id, index) => {
                const collection = collectionById.get(id);
                return (
                  <li
                    key={id}
                    className="border-border flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
                  >
                    <div className="flex flex-col">
                      <Button
                        size="icon-sm"
                        variant="text"
                        disabled={index === 0}
                        aria-label={t('studio:actions.moveUp')}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            setIds: moveItem(draft.setIds, index, index - 1),
                          })
                        }
                      >
                        <ChevronUpIcon size={14} />
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="text"
                        disabled={index === draft.setIds.length - 1}
                        aria-label={t('studio:actions.moveDown')}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            setIds: moveItem(draft.setIds, index, index + 1),
                          })
                        }
                      >
                        <ChevronDownIcon size={14} />
                      </Button>
                    </div>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {collection?.name ?? id}
                    </span>
                    <Button
                      size="icon-sm"
                      variant="text"
                      aria-label={t('actions.remove')}
                      onClick={() =>
                        setDraft({
                          ...draft,
                          setIds: draft.setIds.filter((setId) => setId !== id),
                        })
                      }
                    >
                      <Trash2Icon size={14} />
                    </Button>
                  </li>
                );
              })}
            </ul>
            {setPickerOpen ? (
              <ul className="border-border max-h-48 overflow-y-auto rounded-md border">
                {unusedSets.length === 0 ? (
                  <li className="text-foreground-secondary px-3 py-2 text-sm">
                    —
                  </li>
                ) : (
                  unusedSets.map((collection) => (
                    <li key={collection.id}>
                      <Button
                        variant="text"
                        size="sm"
                        className="w-full justify-start rounded-none"
                        disabled={draft.setIds.length >= LINK_PAGE_PICK_MAX}
                        onClick={() => {
                          if (!collection.id) {
                            return;
                          }
                          setDraft({
                            ...draft,
                            setIds: [...draft.setIds, collection.id].slice(
                              0,
                              LINK_PAGE_PICK_MAX,
                            ),
                          });
                          setSetPickerOpen(false);
                        }}
                      >
                        {collection.name}
                      </Button>
                    </li>
                  ))
                )}
              </ul>
            ) : null}
            <Button
              size="sm"
              variant="secondary"
              className="self-start"
              disabled={draft.setIds.length >= LINK_PAGE_PICK_MAX}
              onClick={() => setSetPickerOpen((open) => !open)}
            >
              <PlusIcon size={14} aria-hidden className="mr-1.5" />
              {t('studio:linkPage.addSet')}
            </Button>
          </div>
        </StudioPanel>

        <StudioPanel title={t('studio:linkPage.playbackTitle')}>
          <SelectableTiles
            className="sm:grid-cols-2"
            aria-label={t('studio:linkPage.playbackTitle')}
            items={[
              {
                id: 'inline',
                label: t('studio:linkPage.playbackInline'),
                description: t('studio:linkPage.playbackInlineHint'),
              },
              {
                id: 'open',
                label: t('studio:linkPage.playbackOpen'),
                description: t('studio:linkPage.playbackOpenHint'),
              },
            ]}
            selected={draft.playMode}
            onChange={(mode) =>
              setDraft({ ...draft, playMode: mode as typeof draft.playMode })
            }
          />
        </StudioPanel>

        <div className="sticky bottom-3 z-10 flex justify-end">
          <SaveButton
            saving={saving}
            label={t('studio:linkPage.save')}
            onClick={() => void save()}
          />
        </div>
      </div>

      <aside className="border-border bg-background-secondary/40 sticky top-4 flex max-h-[80vh] flex-col overflow-hidden rounded-lg border">
        <div className="border-border flex items-center justify-between border-b px-3 py-2">
          <HelpTitle
            as="span"
            titleClassName="text-foreground text-sm font-bold"
            title={t('studio:linkPage.preview')}
            help={t('studio:linkPage.previewHint')}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <LinkPageView
            preview
            profile={previewProfile}
            loading={false}
            error={null}
            onRetry={() => undefined}
          />
        </div>
      </aside>
    </div>
  );
}
