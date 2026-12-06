import {
  CalendarClockIcon,
  EyeIcon,
  NewspaperIcon,
  PlusIcon,
  SaveIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  FilePicker,
  ImageReveal,
  Input,
  Select,
  Textarea,
} from '@tahti-player/ui';

import type { PostCategory } from '../../../api/community-stories';
import {
  createArtistPost,
  deleteArtistPost,
  isScheduledPost,
  updateArtistPost,
  uploadArtistPostImage,
  type ArtistPost,
  type ArtistPostPatch,
} from '../../../api/studio-extras';
import { RecropButton } from '../../../components/imageSlot/RecropButton';
import { useImageCrop } from '../../../components/imageSlot/useImageCrop';
import {
  keepPickedOriginal,
  useImageRecrop,
  type RecropFile,
} from '../../../components/imageSlot/useImageRecrop';
import {
  fromDatetimeLocalValue,
  toDatetimeLocalValue,
} from '../../../lib/datetimeLocal';
import { IMAGE_UPLOAD_ACCEPT_ATTR } from '../../../lib/imageUploadContentType';
import { dateLocaleTag } from '../../../lib/locale';
import { isHttpUrl } from '../../../lib/parseRss';
import { POST_CATEGORIES, postCategoryLabel } from '../../../lib/postLabels';
import { toastWithUndo } from '../../../lib/undoToast';
import { PostPreview } from './PostPreview';

/** Compose a new post, or edit `post` when given. A new post can be
 * scheduled; an existing one can be rescheduled only while it is still
 * scheduled, so a published post never silently disappears from the
 * channel. Mount only while open so the form starts fresh each time. */
export function PostDialog({
  post,
  onClose,
  onSaved,
  onImageClick,
}: {
  post?: ArtistPost;
  onClose: () => void;
  /** Called after the post exists (even if its image failed to upload). */
  onSaved: () => void;
  onImageClick: (imageUrl: string) => void;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const editing = post !== undefined;
  const canSchedule = !post || isScheduledPost(post);
  const initialPublishAt =
    post && canSchedule ? toDatetimeLocalValue(post.publishAt) : '';

  const initialCategory: PostCategory = post?.category ?? 'STORY';
  const [category, setCategory] = useState<PostCategory>(initialCategory);
  const [title, setTitle] = useState(post?.title ?? '');
  const { cropImageArea, cropDialog } = useImageCrop();
  const [body, setBody] = useState(post?.body ?? '');
  const [linkUrl, setLinkUrl] = useState(post?.linkUrl ?? '');
  const [linkLabel, setLinkLabel] = useState(post?.linkLabel ?? '');
  const [publishAt, setPublishAt] = useState(initialPublishAt);
  const [picked, setPicked] = useState<RecropFile | null>(null);
  const image = picked?.file ?? null;
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const existingImageUrl = post?.images?.[0] ?? null;
  const {
    original: existingOriginal,
    loading: existingOriginalLoading,
    recrop: recropExisting,
    cropDialog: existingCropDialog,
  } = useImageRecrop({
    imageUrl: existingImageUrl,
    enabled: editing && !image,
    slot: 'photo',
  });

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const trimmedUrl = linkUrl.trim();
  const linkError =
    trimmedUrl && !isHttpUrl(trimmedUrl)
      ? t('studio:postDialogBatch30.linkError')
      : undefined;
  const publishIso = fromDatetimeLocalValue(publishAt);
  const scheduleError =
    publishAt && (!publishIso || Date.parse(publishIso) <= Date.now())
      ? t('studio:postDialogBatch30.scheduleError')
      : undefined;
  const scheduling = Boolean(publishIso) && !scheduleError;
  const canSubmit = Boolean(body.trim()) && !linkError && !scheduleError;
  const previewImages = [
    ...(post?.images ?? []),
    ...(imagePreview ? [imagePreview] : []),
  ];

  const save = async () => {
    if (!canSubmit || busy) {
      return;
    }
    setBusy(true);
    try {
      const label = trimmedUrl ? linkLabel.trim() : '';
      let result;
      if (post) {
        const patch: ArtistPostPatch = {
          title: title.trim() || null,
          body: body.trim(),
          linkUrl: trimmedUrl || null,
          linkLabel: label || null,
        };
        if (category !== initialCategory) {
          patch.category = category;
        }
        if (canSchedule && publishAt !== initialPublishAt) {
          patch.publishAt = publishIso ?? new Date().toISOString();
        }
        result = await updateArtistPost(post.id, patch);
      } else {
        result = await createArtistPost({
          title: title.trim() || undefined,
          body: body.trim(),
          linkUrl: trimmedUrl || undefined,
          linkLabel: label || undefined,
          publishAt: publishIso ?? undefined,
          ...(category === 'STORY' ? {} : { category }),
        });
      }
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (image) {
        const imageResult = await uploadArtistPostImage(result.data.id, image);
        if (imageResult.ok) {
          await picked?.keep(imageResult.key);
        } else {
          toast.error(
            t('studio:postDialogBatch30.imageUploadFailed', {
              error: imageResult.error,
            }),
          );
          onSaved();
          onClose();
          return;
        }
      }
      const savedMessage = isScheduledPost(result.data)
        ? t('studio:postDialogBatch30.scheduledFor', {
            date: new Date(result.data.publishAt).toLocaleString(
              dateLocaleTag(),
            ),
          })
        : editing
          ? t('studio:postDialogStates.postSaved')
          : t('studio:postDialogStates.postPublished');
      if (editing) {
        toast.success(savedMessage);
      } else {
        const created = result.data;
        toastWithUndo(savedMessage, {
          undo: () => deleteArtistPost(created.id),
          undoneMessage: t('studio:postDialogBatch30.postRemoved'),
          onUndone: () => onSaved(),
        });
      }
      onSaved();
      onClose();
    } catch {
      toast.error(i18n.t('studio:toasts.couldNotSavePost'));
    } finally {
      setBusy(false);
    }
  };

  const submitLabel = busy
    ? t('studio:postDialogBatch30.saving')
    : editing
      ? t('studio:postDialogBatch30.save')
      : scheduling
        ? t('studio:postDialogStates.schedule')
        : t('studio:postDialogStates.publish');
  const SubmitIcon = editing
    ? SaveIcon
    : scheduling
      ? CalendarClockIcon
      : PlusIcon;

  return (
    <>
      <Dialog.Root isOpen onClose={onClose}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <Dialog.Title>
            <span className="inline-flex items-center gap-2">
              <NewspaperIcon size={18} aria-hidden />
              {editing
                ? t('studio:postDialogStates.editPost')
                : t('studio:postDialogStates.newPost')}
            </span>
          </Dialog.Title>
          <div className="mt-4 flex flex-col gap-3">
            <Select
              label={t('studio:postDialog.type')}
              description={t('studio:postDialog.shownOnThePostCard')}
              value={category}
              onValueChange={(value) => setCategory(value as PostCategory)}
              options={POST_CATEGORIES.map((id) => ({
                id,
                label: postCategoryLabel(id, t),
              }))}
            />
            <Input
              label={t('studio:postDialog.titleOptional')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={160}
              autoFocus
            />
            <Textarea
              submitOnModEnter
              label={t('studio:postDialog.body')}
              tone="secondary"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              maxLength={5000}
              required
            />
            <Input
              label={t('studio:postDialog.linkOptional')}
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="https://"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              maxLength={500}
              error={linkError}
            />
            <Input
              label={t('studio:postDialog.linkLabelOptional')}
              description={t('studio:postDialog.shownInsteadOfTheAddress')}
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
              maxLength={100}
              disabled={!trimmedUrl}
            />
            {canSchedule && (
              <Input
                label={t('studio:postDialog.publishAtOptional')}
                type="datetime-local"
                description={
                  editing
                    ? t('studio:postDialogStates.yourLocalTimeClearIt')
                    : t('studio:postDialogStates.yourLocalTimeLeaveEmpty')
                }
                value={publishAt}
                onChange={(e) => setPublishAt(e.target.value)}
                error={scheduleError}
              />
            )}
            {editing && existingImageUrl && !imagePreview ? (
              <div
                className="flex flex-col gap-2"
                data-testid="post-dialog-existing-image"
              >
                <ImageReveal
                  src={existingImageUrl}
                  alt={t('studio:postDialogStates.postImage')}
                  className="bg-background-secondary max-h-48 w-full rounded-lg object-contain"
                />
                {existingOriginal ? (
                  <RecropButton
                    size="sm"
                    disabled={busy || existingOriginalLoading}
                    onClick={() => {
                      void recropExisting().then((cropped) => {
                        if (!cropped) {
                          return;
                        }
                        setPicked(cropped);
                        setImagePreview(URL.createObjectURL(cropped.file));
                      });
                    }}
                  />
                ) : null}
              </div>
            ) : null}
            <FilePicker
              accept={IMAGE_UPLOAD_ACCEPT_ATTR}
              labels={{
                title: editing
                  ? t('studio:postDialogStates.addAnImage')
                  : t('studio:postDialogStates.postImage'),
                description: t('studio:postDialogFields.jpegPngOrWebpOne'),
                browse: image
                  ? t('studio:postDialogStates.chooseAnotherImage')
                  : t('studio:postDialogStates.chooseImage'),
              }}
              selectedFiles={image ? [image] : []}
              onFiles={(files) => {
                const [chosen] = files;
                if (!chosen) {
                  return;
                }
                void cropImageArea(chosen, 'photo').then((cropped) => {
                  if (cropped) {
                    setPicked({
                      file: cropped.file,
                      keep: keepPickedOriginal(chosen, cropped.crop),
                    });
                    setImagePreview(URL.createObjectURL(cropped.file));
                  }
                });
              }}
            />
            {cropDialog}
            {existingCropDialog}
          </div>
          <Dialog.Actions>
            <Dialog.Close>{t('studio:postDialog.cancel')}</Dialog.Close>
            <Button
              type="button"
              variant="secondary"
              disabled={!body.trim()}
              onClick={() => setPreviewOpen(true)}
            >
              <EyeIcon size={16} aria-hidden className="mr-1.5" />
              {t('studio:postDialog.preview')}
            </Button>
            <Button type="submit" disabled={!canSubmit || busy}>
              <SubmitIcon size={16} aria-hidden className="mr-1.5" />
              {submitLabel}
            </Button>
          </Dialog.Actions>
        </form>
      </Dialog.Root>

      <Dialog.Root isOpen={previewOpen} onClose={() => setPreviewOpen(false)}>
        <Dialog.Title>{t('studio:postDialog.postPreview')}</Dialog.Title>
        <div className="mt-4">
          <PostPreview
            title={title.trim() || null}
            body={body}
            linkUrl={trimmedUrl || null}
            linkLabel={linkLabel.trim() || null}
            images={previewImages}
            onImageClick={(index) => {
              const url = previewImages[index];
              if (url) {
                onImageClick(url);
              }
            }}
          />
        </div>
        <Dialog.Actions>
          <Dialog.Close>{t('studio:postDialog.close')}</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Root>
    </>
  );
}
