import { useNavigate } from '@tanstack/react-router';
import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  ButtonLink,
  Dialog,
  FilePicker,
  Input,
  MediaArtwork,
  Select,
  Textarea,
  Toggle,
  ViewShell,
} from '@tahti-player/ui';

import {
  createArtistGroup,
  fetchMyGroups,
  uploadGroupCover,
  type GroupJoinPolicy,
  type GroupSubmitPolicy,
  type MyArtistGroup,
} from '../../api/groups';
import { useImageRecrop } from '../../components/imageSlot/useImageRecrop';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import {
  groupMembersLabel,
  groupSoundsLabel,
  joinPolicyOptions,
  submitPolicyOptions,
} from '../../lib/groupPeople';
import { apiResult, useSnapshotFetch } from '../../lib/useSnapshotFetch';

export function StudioGroupsView() {
  const { t } = useTranslation(['web', 'studio']);
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [joinPolicy, setJoinPolicy] = useState<GroupJoinPolicy>('OPEN');
  const [submitPolicy, setSubmitPolicy] = useState<GroupSubmitPolicy>('OPEN');
  const [busy, setBusy] = useState(false);
  const [pendingCover, setPendingCover] = useState<File | null>(null);
  const [pendingCoverPreview, setPendingCoverPreview] = useState<string | null>(
    null,
  );
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const createCoverCrop = useImageRecrop({
    imageUrl: pendingCoverPreview,
    enabled: coverPickerOpen,
    slot: 'cover',
  });

  const roleLabel = {
    OWNER: t('groupDetail.roleOwner'),
    ADMIN: t('groupDetail.roleAdmin'),
    MEMBER: t('groupDetail.roleMember'),
  } as const;

  const snapshot = useSnapshotFetch<MyArtistGroup[]>(
    'studio-groups',
    async () => apiResult(await fetchMyGroups()),
  );
  const groups = snapshot.data ?? [];
  const { loading, error, retry: reload } = snapshot;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || busy) {
      return;
    }
    setBusy(true);
    try {
      const result = await createArtistGroup({
        name: trimmed,
        description: description.trim() || undefined,
        isPublic,
        joinPolicy,
        submitPolicy,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (pendingCover) {
        const cover = await uploadGroupCover(result.data.slug, pendingCover);
        if (!cover.ok) {
          toast.error(cover.error);
        }
      }
      toast.success(
        t('studio:toasts.groupCreated', { name: result.data.name }),
      );
      void navigate({
        to: '/studio/groups/$slug',
        params: { slug: result.data.slug },
      });
    } finally {
      setBusy(false);
    }
  };

  const renderList = () => {
    if (loading) {
      return <PageLoading label={t('groupsDirectory.loading')} />;
    }
    if (error && groups.length === 0) {
      return (
        <PageError
          title={t('groupsDirectory.loadError')}
          description={error}
          onRetry={reload}
        />
      );
    }
    if (groups.length === 0) {
      return (
        <PageEmpty
          title={t('groupsDirectory.emptyTitle')}
          description={t('studio:studioGroups.emptyDescription')}
          action={
            creating ? undefined : (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setCreating(true)}
              >
                <PlusIcon size={16} aria-hidden />
                {t('studio:studioGroups.newGroup')}
              </Button>
            )
          }
        />
      );
    }
    return (
      <ul className="flex flex-col gap-2">
        {groups.map((group) => {
          const pending =
            group.pendingJoinRequestCount + group.pendingSubmissionCount;
          return (
            <li
              key={group.id}
              className="border-border bg-background flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-3 text-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <MediaArtwork
                  src={group.coverUrl ?? undefined}
                  alt=""
                  size="md"
                  className="rounded-md"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{group.name}</span>
                    <Badge variant="pill" color="secondary">
                      {roleLabel[group.role]}
                    </Badge>
                    {group.isPublic ? null : (
                      <Badge variant="pill" color="secondary">
                        {t('studio:studioGroups.privateBadge')}
                      </Badge>
                    )}
                    {pending > 0 ? (
                      <Badge variant="pill" color="orange">
                        {t('studio:studioGroups.toReview', { count: pending })}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-foreground-secondary text-xs">
                    {groupMembersLabel(group.memberCount, t)} ·{' '}
                    {groupSoundsLabel(group.itemCount, t)}
                  </p>
                </div>
              </div>
              <ButtonLink
                to="/studio/groups/$slug"
                params={{ slug: group.slug }}
                size="sm"
                variant="secondary"
                aria-label={`${t('studio:studioGroups.open')} ${group.name}`}
              >
                {t('studio:studioGroups.open')}
              </ButtonLink>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <StudioGate>
      <div className="studio-page-layout mx-auto flex max-w-3xl flex-col gap-6">
        <ViewShell
          title={t('studio:studioGroups.title')}
          subtitle={t('studio:studioGroups.subtitle')}
          classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
          actions={
            creating ? null : (
              <Button size="sm" onClick={() => setCreating(true)}>
                <PlusIcon size={14} aria-hidden className="mr-1.5" />
                {t('studio:studioGroups.newGroup')}
              </Button>
            )
          }
        >
          {creating ? (
            <StudioPanel
              title={t('studio:studioGroups.createPanelTitle')}
              description={t('studio:studioGroups.createPanelDescription')}
            >
              <form
                className="flex flex-col gap-3"
                onSubmit={(event) => void submit(event)}
              >
                <Input
                  label={t('studio:studioGroups.name')}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={t('studio:studioGroups.namePlaceholder')}
                  required
                />
                <Textarea
                  label={t('studio:studioGroups.description')}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                />
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">
                    {t('studio:studioGroups.coverImage')}
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    <MediaArtwork
                      src={pendingCoverPreview ?? undefined}
                      alt=""
                      size="lg"
                      className="rounded-md"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => setCoverPickerOpen(true)}
                      >
                        {pendingCover
                          ? t('studio:studioGroups.changeCover')
                          : t('studio:studioGroups.uploadCover')}
                      </Button>
                      {pendingCover ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="text"
                          onClick={() => {
                            setPendingCover(null);
                            setPendingCoverPreview(null);
                          }}
                        >
                          {t('studio:studioGroups.removeCover')}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
                <Select
                  label={t('studio:studioGroups.whoCanJoin')}
                  value={joinPolicy}
                  onValueChange={(value) =>
                    setJoinPolicy(value as GroupJoinPolicy)
                  }
                  options={joinPolicyOptions(t)}
                />
                <Select
                  label={t('studio:studioGroups.newSounds')}
                  value={submitPolicy}
                  onValueChange={(value) =>
                    setSubmitPolicy(value as GroupSubmitPolicy)
                  }
                  options={submitPolicyOptions(t)}
                />
                <Toggle
                  label={t('studio:studioGroups.public')}
                  showLabel
                  description={t('studio:studioGroups.publicDescription')}
                  checked={isPublic}
                  onChange={setIsPublic}
                />
                <div className="flex gap-2">
                  <Button type="submit" disabled={busy || !name.trim()}>
                    {t('studio:studioGroups.createGroup')}
                  </Button>
                  <Button
                    type="button"
                    variant="text"
                    onClick={() => setCreating(false)}
                  >
                    {t('actions.cancel')}
                  </Button>
                </div>
              </form>
              <Dialog.Root
                isOpen={coverPickerOpen}
                onClose={() => setCoverPickerOpen(false)}
              >
                <Dialog.Title>
                  {t('studio:studioGroups.uploadCover')}
                </Dialog.Title>
                <Dialog.Description>
                  {t('studio:studioGroups.uploadCoverDescription')}
                </Dialog.Description>
                <div className="mt-4">
                  <FilePicker
                    labels={{
                      title: t('studio:studioGroups.coverImage'),
                      description: t('studio:studioGroups.coverImageTypes'),
                      browse: t('studio:studioGroups.chooseCoverImage'),
                    }}
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onFiles={(files) => {
                      const picked = files[0];
                      if (!picked) {
                        return;
                      }
                      void createCoverCrop.crop(picked).then((cropped) => {
                        if (!cropped) {
                          return;
                        }
                        setPendingCover(cropped.file);
                        setPendingCoverPreview(
                          URL.createObjectURL(cropped.file),
                        );
                        setCoverPickerOpen(false);
                      });
                    }}
                  />
                </div>
                {createCoverCrop.cropDialog}
                <Dialog.Actions>
                  <Dialog.Close>{t('actions.cancel')}</Dialog.Close>
                </Dialog.Actions>
              </Dialog.Root>
            </StudioPanel>
          ) : null}
          <StudioPanel title={t('studio:studioGroups.yourGroups')}>
            {renderList()}
          </StudioPanel>
        </ViewShell>
      </div>
    </StudioGate>
  );
}
