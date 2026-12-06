import { EyeIcon, PlusIcon, SendIcon, Trash2Icon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  EditIconButton,
  StoryCard,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import {
  deleteArtistPost,
  deleteNewsletterDraft,
  fetchArtistPosts,
  fetchNewsletterDrafts,
  isScheduledPost,
  sendNewsletterDraft,
  type ArtistPost,
  type NewsletterDraft,
} from '../../api/studio-extras';
import { artistPostStory } from '../../components/ArtistStoryFeed';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ImageLightbox } from '../../components/ImageLightbox';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
} from '../../components/PageStates';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import { dateLocaleTag } from '../../lib/locale';
import { newsletterDeliverySummary } from '../../lib/newsletterDelivery';
import { postCategoryLabel } from '../../lib/postLabels';
import { storyDate } from '../../lib/storyDate';
import { useAuthStore } from '../../stores/authStore';
import { NewDraftDialog } from './updates/NewDraftDialog';
import { NewsletterSubscriberStats } from './updates/NewsletterSubscriberStats';
import { PostDialog } from './updates/PostDialog';
import { PostPreview } from './updates/PostPreview';

export type StudioUpdatesTab = 'posts' | 'newsletter';

export function StudioUpdatesView({
  tab = 'posts',
}: {
  tab?: StudioUpdatesTab;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const [posts, setPosts] = useState<ArtistPost[]>([]);
  const [drafts, setDrafts] = useState<NewsletterDraft[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const [postEditor, setPostEditor] = useState<{ post?: ArtistPost } | null>(
    null,
  );
  const [draftOpen, setDraftOpen] = useState(false);
  const [previewPost, setPreviewPost] = useState<ArtistPost | null>(null);
  const [lightbox, setLightbox] = useState<{
    images: string[];
    index: number;
  } | null>(null);
  const [pendingDeletePost, setPendingDeletePost] = useState<ArtistPost | null>(
    null,
  );
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [pendingSend, setPendingSend] = useState<NewsletterDraft | null>(null);
  const [pendingDeleteDraft, setPendingDeleteDraft] =
    useState<NewsletterDraft | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const user = useAuthStore((s) => s.user);

  const isEmpty = posts.length === 0 && drafts.length === 0;
  const storyAuthor = {
    username: user?.username ?? 'artist',
    displayName:
      user?.displayName ||
      user?.username ||
      t('studio:studioUpdatesViewBatch32.artistFallback'),
    avatarUrl: user?.avatarUrl ?? null,
  };

  const reload = () => {
    setLoadError(null);
    void Promise.all([fetchArtistPosts(), fetchNewsletterDrafts()])
      .then(([p, n]) => {
        const reasons = [p.meta, n.meta]
          .filter((meta) => meta.source === 'api' && meta.reason)
          .map((meta) => meta.reason!);
        setPosts(p.data);
        setDrafts(n.data);
        setLoadError(reasons[0] ?? null);
        if (reasons[0]) {
          toast.error(i18n.t('studio:toasts.couldNotLoadPosts'));
        }
      })
      .catch((err) => {
        setLoadError(
          err instanceof Error
            ? err.message
            : i18n.t('studio:toasts.couldNotLoadPosts'),
        );
        toast.error(i18n.t('studio:toasts.couldNotLoadPosts'));
      })
      .finally(() => setLoaded(true));
  };

  useEffect(() => {
    reload();
  }, []);

  const sendDraft = async (draft: NewsletterDraft) => {
    setSendingId(draft.id);
    try {
      const r = await sendNewsletterDraft(
        draft.id,
        draft.subscribersOnly ? 'fans' : 'all',
      );
      if (!r.ok) {
        toast.error(r.error);
        return;
      }
      toast.success(
        r.queued != null
          ? t('studio:studioUpdatesViewBatch32.queuedSend', { count: r.queued })
          : t('studio:studioUpdatesViewBatch32.sendQueued'),
      );
      reload();
    } catch {
      toast.error(i18n.t('studio:toasts.couldNotSendNewsletter'));
    } finally {
      setSendingId(null);
    }
  };

  return (
    <StudioGate>
      <div
        className="studio-page-layout mx-auto flex max-w-3xl flex-col gap-6 px-1 py-2"
        data-testid="studio-page-layout"
      >
        {loaded && loadError && isEmpty ? (
          <PageError
            title={t('studio:loadErrors.couldNotLoadPostsAndNewsletters')}
            description={loadError}
            onRetry={reload}
          />
        ) : null}
        {loaded && loadError && !isEmpty ? (
          <PageErrorBanner
            title={t('studio:loadErrors.couldNotRefreshPostsAndNewsletters')}
            description={loadError}
            onRetry={reload}
          />
        ) : null}
        <ViewShell
          title={
            tab === 'newsletter'
              ? t('studio:studioUpdatesViewStates.newsletter')
              : t('studio:studioUpdatesViewStates.posts')
          }
          classes={{ root: 'px-0 pt-0' }}
          actions={
            tab === 'posts' ? (
              <Button
                size="sm"
                onClick={() => {
                  setMsg(null);
                  setPostEditor({});
                }}
                data-testid="studio-posts-primary"
              >
                <PlusIcon size={16} aria-hidden className="mr-1.5" />
                {t('studio:studioUpdates.newPost')}
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => {
                  setMsg(null);
                  setDraftOpen(true);
                }}
                data-testid="studio-posts-primary"
              >
                <PlusIcon size={16} aria-hidden className="mr-1.5" />
                {t('studio:studioUpdates.newDraft')}
              </Button>
            )
          }
        >
          {msg && (
            <p className="text-foreground-secondary text-sm" role="status">
              {msg}
            </p>
          )}

          {tab === 'posts' && (
            <StudioPanel>
              {posts.length === 0 ? (
                <PageEmpty
                  title={t('studio:empties.noPostsYet')}
                  description={t('studio:studioUpdates.postsEmptyDescription')}
                />
              ) : (
                <ul
                  className="grid gap-4 sm:grid-cols-2"
                  data-testid="studio-posts-story-grid"
                >
                  {posts.map((p, index) => {
                    const story = artistPostStory(p, storyAuthor);
                    const postTitle =
                      p.title || t('studio:postLabels.untitled');
                    const kind = isScheduledPost(p)
                      ? t('studio:postLabels.scheduled')
                      : postCategoryLabel(story.category, t);
                    return (
                      <li
                        key={p.id}
                        className="flex flex-col gap-2"
                        data-testid="studio-post-story"
                      >
                        <StoryCard
                          headingLevel={2}
                          index={index}
                          imageSrc={story.imageUrl}
                          artworkSeed={story.id}
                          kind={kind}
                          date={storyDate(p.publishAt)}
                          dateTime={p.publishAt}
                          title={story.title ?? story.excerpt}
                          excerpt={story.title ? story.excerpt : undefined}
                          authorName={
                            storyAuthor.displayName || storyAuthor.username
                          }
                          authorAvatarSrc={storyAuthor.avatarUrl}
                          onOpen={() => setPreviewPost(p)}
                          openLabel={t(
                            'studio:studioUpdatesViewLabels.previewPosttitle',
                            {
                              postTitle,
                            },
                          )}
                        />
                        <div className="flex shrink-0 gap-1">
                          <Button
                            size="sm"
                            variant="text"
                            aria-label={t(
                              'studio:studioUpdatesViewLabels.previewPosttitle',
                              { postTitle },
                            )}
                            onClick={() => setPreviewPost(p)}
                          >
                            <EyeIcon size={15} aria-hidden className="mr-1.5" />
                            {t('studio:studioUpdates.preview')}
                          </Button>
                          <EditIconButton
                            variant="text"
                            label={t(
                              'studio:studioUpdatesViewLabels.editPosttitle',
                              {
                                postTitle,
                              },
                            )}
                            onClick={() => setPostEditor({ post: p })}
                          />
                          <Tooltip
                            content={t(
                              'studio:studioUpdatesViewLabels.deletePosttitle',
                              { postTitle },
                            )}
                            side="top"
                          >
                            <Button
                              size="icon-sm"
                              variant="text"
                              aria-label={t(
                                'studio:studioUpdatesViewLabels.deletePosttitle',
                                { postTitle },
                              )}
                              onClick={() => setPendingDeletePost(p)}
                            >
                              <Trash2Icon
                                className="text-accent-red-strong"
                                size={16}
                                aria-hidden
                              />
                            </Button>
                          </Tooltip>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </StudioPanel>
          )}

          {tab === 'newsletter' && <NewsletterSubscriberStats />}

          {tab === 'newsletter' && (
            <StudioPanel>
              {drafts.length === 0 ? (
                <PageEmpty
                  title={t('studio:empties.noDraftsYet')}
                  description={t('studio:studioUpdates.draftsEmptyDescription')}
                />
              ) : (
                <ul className="divide-border divide-y">
                  {drafts.map((d) => (
                    <li
                      key={d.id}
                      className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-medium">{d.subject}</div>
                        {d.bodyMd && (
                          <p className="text-foreground-secondary mt-1 whitespace-pre-wrap">
                            {d.bodyMd}
                          </p>
                        )}
                        <p className="text-foreground-secondary mt-1 text-xs">
                          {d.subscribersOnly
                            ? t('studio:studioUpdatesViewStates.fansOnly')
                            : t(
                                'studio:studioUpdatesViewStates.allSubscribers',
                              )}
                          {d.state ? `, ${d.state}` : ''}
                          {d.sentAt
                            ? t('studio:studioUpdatesViewBatch32.sentAt', {
                                date: new Date(d.sentAt).toLocaleString(
                                  dateLocaleTag(),
                                ),
                              })
                            : t('studio:studioUpdatesViewBatch32.draft')}
                        </p>
                        {newsletterDeliverySummary(d.delivery) ? (
                          <p className="text-foreground-secondary mt-0.5 text-xs">
                            {newsletterDeliverySummary(d.delivery)}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 gap-1">
                        {(!d.state || d.state === 'DRAFT') && !d.sentAt && (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={sendingId !== null}
                            onClick={() => setPendingSend(d)}
                          >
                            <SendIcon
                              size={16}
                              aria-hidden
                              className="mr-1.5"
                            />
                            {t('studio:studioUpdates.send')}
                          </Button>
                        )}
                        {d.state !== 'QUEUED' && (
                          <Tooltip
                            content={t(
                              'studio:studioUpdatesViewLabels.removeSubject',
                              { subject: d.subject },
                            )}
                            side="top"
                          >
                            <Button
                              size="icon-sm"
                              variant="text"
                              aria-label={t(
                                'studio:studioUpdatesViewLabels.removeSubject',
                                { subject: d.subject },
                              )}
                              onClick={() => setPendingDeleteDraft(d)}
                            >
                              <Trash2Icon
                                className="text-accent-red-strong"
                                size={16}
                                aria-hidden
                              />
                            </Button>
                          </Tooltip>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </StudioPanel>
          )}
        </ViewShell>

        {postEditor && (
          <PostDialog
            post={postEditor.post}
            onClose={() => setPostEditor(null)}
            onSaved={reload}
            onImageClick={(imageUrl) =>
              setLightbox({ images: [imageUrl], index: 0 })
            }
          />
        )}

        <Dialog.Root
          isOpen={previewPost !== null}
          onClose={() => setPreviewPost(null)}
        >
          <Dialog.Title>{t('studio:studioUpdates.postPreview')}</Dialog.Title>
          {previewPost && (
            <div className="mt-4">
              <PostPreview
                title={previewPost.title}
                body={previewPost.body}
                publishAt={previewPost.publishAt}
                linkUrl={previewPost.linkUrl}
                linkLabel={previewPost.linkLabel}
                images={previewPost.images}
                onImageClick={(index) =>
                  setLightbox({ images: previewPost.images, index })
                }
              />
            </div>
          )}
          <Dialog.Actions>
            <Dialog.Close>{t('studio:studioUpdates.close')}</Dialog.Close>
          </Dialog.Actions>
        </Dialog.Root>

        {lightbox && (
          <ImageLightbox
            images={lightbox.images.map((image) => ({ imageUrl: image }))}
            index={lightbox.index}
            label={t('studio:studioUpdates.postImageViewer')}
            onIndexChange={(index) => setLightbox({ ...lightbox, index })}
            onClose={() => setLightbox(null)}
          />
        )}

        {draftOpen && (
          <NewDraftDialog
            onClose={() => setDraftOpen(false)}
            onSaved={reload}
          />
        )}

        <ConfirmDialog
          isOpen={pendingSend !== null}
          title={
            pendingSend?.subject
              ? t('studio:studioUpdates.sendTitleNamed', {
                  subject: pendingSend.subject,
                })
              : t('studio:studioUpdates.sendTitle')
          }
          description={
            pendingSend?.subscribersOnly
              ? t('studio:studioUpdates.sendDescriptionFans')
              : t('studio:studioUpdates.sendDescription')
          }
          confirmLabel={t('studio:studioUpdates.sendConfirm')}
          destructive
          onCancel={() => setPendingSend(null)}
          onConfirm={() => {
            const draft = pendingSend;
            setPendingSend(null);
            if (draft) {
              void sendDraft(draft);
            }
          }}
        />

        <ConfirmDialog
          isOpen={pendingDeletePost !== null}
          title={
            pendingDeletePost
              ? t('studio:studioUpdates.deletePostTitleNamed', {
                  title:
                    pendingDeletePost.title ||
                    t('studio:studioUpdates.untitledPost'),
                })
              : t('studio:studioUpdates.deletePostTitle')
          }
          description={t('studio:studioUpdates.deletePostDescription')}
          confirmLabel={t('actions.delete')}
          destructive
          onCancel={() => setPendingDeletePost(null)}
          onConfirm={() => {
            const post = pendingDeletePost;
            setPendingDeletePost(null);
            if (!post) {
              return;
            }
            void deleteArtistPost(post.id)
              .then((result) => {
                if (!result.ok) {
                  setMsg(result.error);
                  toast.error(result.error);
                  return;
                }
                setPosts((current) =>
                  current.filter((entry) => entry.id !== post.id),
                );
                toast.success(i18n.t('studio:toasts.postDeleted'));
              })
              .catch(() =>
                toast.error(i18n.t('studio:toasts.couldNotDeletePost')),
              );
          }}
        />

        <ConfirmDialog
          isOpen={pendingDeleteDraft !== null}
          title={
            pendingDeleteDraft
              ? t('studio:studioUpdates.removeNewsletterTitleNamed', {
                  subject: pendingDeleteDraft.subject,
                })
              : t('studio:studioUpdates.removeNewsletterTitle')
          }
          description={t('studio:studioUpdates.removeNewsletterDescription')}
          confirmLabel={t('actions.remove')}
          destructive
          onCancel={() => setPendingDeleteDraft(null)}
          onConfirm={() => {
            const draft = pendingDeleteDraft;
            setPendingDeleteDraft(null);
            if (!draft) {
              return;
            }
            void deleteNewsletterDraft(draft.id)
              .then((result) => {
                if (!result.ok) {
                  setMsg(result.error);
                  toast.error(result.error);
                  return;
                }
                setDrafts((current) =>
                  current.filter((entry) => entry.id !== draft.id),
                );
                toast.success(i18n.t('studio:toasts.newsletterRemoved'));
              })
              .catch(() =>
                toast.error(i18n.t('studio:toasts.couldNotRemoveNewsletter')),
              );
          }}
        />
      </div>
    </StudioGate>
  );
}
