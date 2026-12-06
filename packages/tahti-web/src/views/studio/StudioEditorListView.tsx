import {
  AudioLinesIcon,
  FolderOpenIcon,
  PlusIcon,
  UploadIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  Dialog,
  FilterBar,
  Input,
  Select,
  Tabs,
  Tooltip,
  ViewShell,
} from '@tahti-player/ui';

import {
  createEditorProject,
  deleteEditorProject,
  fetchEditorProjects,
  fetchStudioSounds,
} from '../../api/studio';
import type { EditorProjectRow, StudioSound } from '../../api/studio-types';
import { ListingDate } from '../../components/ListingDate';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
  PageLoading,
} from '../../components/PageStates';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import { contentTypeLabel } from '../../content/contentTypes';
import { toastWithUndo } from '../../lib/undoToast';
import { apiResult, useSnapshotFetch } from '../../lib/useSnapshotFetch';

export function StudioEditorListView() {
  const { t } = useTranslation(['web', 'studio']);
  const projectsSnapshot = useSnapshotFetch(
    'studio-editor-projects',
    async () => apiResult(await fetchEditorProjects()),
  );
  const soundsSnapshot = useSnapshotFetch('studio-editor-sounds', async () =>
    apiResult(await fetchStudioSounds()).filter((item) => !item.embedProvider),
  );
  const projects: EditorProjectRow[] = projectsSnapshot.data ?? [];
  const sounds: StudioSound[] = soundsSnapshot.data ?? [];
  const loading = projectsSnapshot.loading;
  const loadError = projectsSnapshot.error;
  const soundsError = soundsSnapshot.error;
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [soundId, setSoundItemId] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryType, setLibraryType] = useState('ALL');
  const [libraryQuery, setLibraryQuery] = useState('');

  const libraryTypes = useMemo(() => {
    const types = new Set(
      sounds
        .map((item) => item.contentType?.trim().toUpperCase())
        .filter((type): type is string => Boolean(type)),
    );
    return ['ALL', ...Array.from(types).sort()];
  }, [sounds]);

  const filteredLibrary = useMemo(() => {
    const query = libraryQuery.trim().toLowerCase();
    return sounds.filter((item) => {
      const matchesType =
        libraryType === 'ALL' ||
        item.contentType?.toUpperCase() === libraryType;
      const matchesQuery =
        !query ||
        [item.title, item.artistName, item.genre, item.contentType]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(query));
      return matchesType && matchesQuery;
    });
  }, [sounds, libraryQuery, libraryType]);

  const formatLibraryType = (type: string) =>
    type === 'ALL'
      ? t('studio:studioEditorList.allTypes')
      : contentTypeLabel(type);

  const reload = () => {
    projectsSnapshot.retry();
    soundsSnapshot.retry();
  };

  const closeCreate = () => {
    setCreateOpen(false);
    setTitle('');
    setSoundItemId('');
    setBusy(false);
  };

  const submitCreate = () => {
    if (busy) {
      return;
    }
    setBusy(true);
    createEditorProject({
      title: title || undefined,
      soundId: soundId || undefined,
    })
      .then((r) => {
        setBusy(false);
        if (!r.ok) {
          setMessage(r.error);
          return;
        }
        const created = r.data;
        setMessage(
          t('studio:studioEditorList.createdNamed', { title: created.title }),
        );
        closeCreate();
        reload();
        toastWithUndo(
          t('studio:studioEditorList.createdNamedPeriod', {
            title: created.title,
          }),
          {
            undo: () => deleteEditorProject(created.id),
            undoneMessage: t('studio:studioEditorList.removedNamed', {
              title: created.title,
            }),
            onUndone: () => {
              setMessage(null);
              projectsSnapshot.mutate((current) =>
                (current ?? []).filter((project) => project.id !== created.id),
              );
            },
          },
        );
      })
      .catch(() => {
        setBusy(false);
        setMessage(t('studio:studioEditorList.createFailed'));
      });
  };

  return (
    <StudioGate requireChannel={false}>
      <div className="studio-page-layout mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-1 py-2">
        <ViewShell
          title={t('studio:studioEditorList.title')}
          classes={{ root: 'px-0 pt-0' }}
          actions={
            projects.length > 0 && (
              <Tooltip
                content={t('studio:studioEditorList.newSession')}
                side="top"
              >
                <Button
                  size="icon-sm"
                  onClick={() => {
                    setMessage(null);
                    setCreateOpen(true);
                  }}
                  aria-label={t('studio:studioEditorList.newSession')}
                >
                  <PlusIcon size={16} aria-hidden />
                </Button>
              </Tooltip>
            )
          }
        >
          {message && (
            <p className="text-foreground-secondary text-xs" role="status">
              {message}
            </p>
          )}

          <Dialog.Root isOpen={createOpen} onClose={closeCreate}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitCreate();
              }}
            >
              <Dialog.Title>
                <span className="inline-flex items-center gap-2">
                  <AudioLinesIcon size={18} aria-hidden />
                  {t('studio:studioEditorList.newSession')}
                </span>
              </Dialog.Title>
              <div className="mt-4 flex flex-col gap-3">
                <Input
                  label={t('studio:studioEditorList.titleLabel')}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t('studio:studioEditorList.titlePlaceholder')}
                  autoFocus
                />
                <Select
                  label={t('studio:studioEditorList.seedLabel')}
                  value={soundId}
                  onValueChange={setSoundItemId}
                  placeholder={t('studio:studioEditorList.seedNone')}
                  options={sounds.map((item) => ({
                    id: item.id,
                    label: item.title,
                  }))}
                />
              </div>
              <Dialog.Actions>
                <Dialog.Close>{t('actions.cancel')}</Dialog.Close>
                <Button type="submit" disabled={busy}>
                  <PlusIcon size={16} aria-hidden className="mr-1.5" />
                  {busy
                    ? t('studio:studioEditorList.creating')
                    : t('studio:studioEditorList.create')}
                </Button>
              </Dialog.Actions>
            </form>
          </Dialog.Root>

          <StudioPanel title={t('studio:studioEditorList.projectsTitle')}>
            {loadError && projects.length > 0 ? (
              <PageErrorBanner
                title={t('studio:studioEditorList.refreshError')}
                description={loadError}
                onRetry={reload}
              />
            ) : null}
            {loading ? (
              <PageLoading label={t('studio:studioEditorList.loading')} />
            ) : loadError && projects.length === 0 ? (
              <PageError
                title={t('studio:studioEditorList.loadError')}
                description={loadError}
                onRetry={reload}
              />
            ) : projects.length === 0 ? (
              <PageEmpty
                title={t('studio:studioEditorList.emptyTitle')}
                action={
                  <Tooltip
                    content={t('studio:studioEditorList.newSession')}
                    side="top"
                  >
                    <Button
                      size="icon-sm"
                      variant="secondary"
                      onClick={() => setCreateOpen(true)}
                      aria-label={t('studio:studioEditorList.newSession')}
                    >
                      <PlusIcon size={16} aria-hidden />
                    </Button>
                  </Tooltip>
                }
              />
            ) : (
              <ul className="divide-border divide-y">
                {projects.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-wrap items-center gap-2 py-3 text-sm first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{p.title}</p>
                      <p className="text-foreground-secondary flex flex-wrap items-center gap-1 text-xs">
                        <span>{t('studio:studioEditorList.updated')}</span>
                        <ListingDate value={p.updatedAt} />
                        {p.soundId ? (
                          <span>
                            {t('studio:studioEditorList.linkedSound')}
                          </span>
                        ) : null}
                      </p>
                    </div>
                    <Tooltip
                      content={t('studio:studioEditorList.openSession')}
                      side="top"
                    >
                      <ButtonLink
                        to="/studio/editor/$id"
                        params={{ id: p.id }}
                        size="icon-sm"
                        variant="secondary"
                        aria-label={t('studio:studioEditorList.openNamed', {
                          title: p.title,
                        })}
                      >
                        <FolderOpenIcon size={16} aria-hidden />
                      </ButtonLink>
                    </Tooltip>
                    {p.soundId && (
                      <Tooltip
                        content={t('studio:studioEditorList.proEditor')}
                        side="top"
                      >
                        <ButtonLink
                          to="/studio/sounds/$id/editor"
                          params={{ id: p.soundId }}
                          size="icon-sm"
                          variant="text"
                          aria-label={t('studio:studioEditorList.proEditor')}
                        >
                          <AudioLinesIcon size={16} aria-hidden />
                        </ButtonLink>
                      </Tooltip>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </StudioPanel>

          <StudioPanel
            title={t('studio:studioEditorList.openFromLibrary')}
            description={t(
              'studio:studioEditorList.openFromLibraryDescription',
            )}
          >
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setLibraryType('ALL');
                setLibraryQuery('');
                setLibraryOpen(true);
              }}
            >
              <FolderOpenIcon size={16} aria-hidden className="mr-1.5" />
              {t('studio:studioEditorList.openFromLibrary')}
            </Button>
          </StudioPanel>

          <Dialog.Root
            isOpen={libraryOpen}
            onClose={() => setLibraryOpen(false)}
            className="max-w-4xl"
          >
            <Dialog.Title>
              {t('studio:studioEditorList.openFromLibrary')}
            </Dialog.Title>
            <Dialog.Description>
              {t('studio:studioEditorList.libraryDialogDescription')}
            </Dialog.Description>
            <div className="mt-4 grid min-h-[22rem] gap-4 md:grid-cols-[12rem_1fr]">
              <Tabs.Root
                vertical
                selectedIndex={Math.max(0, libraryTypes.indexOf(libraryType))}
                onChange={(index) => {
                  const next = libraryTypes[index];
                  if (next) {
                    setLibraryType(next);
                  }
                }}
                className="min-w-0"
                listClassName="border-border flex-row gap-1 overflow-x-auto border-b pb-2 md:flex-col md:overflow-visible md:border-r md:border-b-0 md:pr-3 md:pb-0"
                tabClassName="shrink-0 justify-start px-3 py-2 text-left data-[selected]:bg-primary data-[selected]:text-primary-foreground"
              >
                <Tabs.List
                  aria-label={t('studio:studioEditorList.libraryTypesAria')}
                  className="w-auto"
                >
                  {libraryTypes.map((type) => (
                    <Tabs.Tab key={type}>{formatLibraryType(type)}</Tabs.Tab>
                  ))}
                </Tabs.List>
              </Tabs.Root>
              <div className="flex min-w-0 flex-col gap-3">
                <FilterBar
                  searchValue={libraryQuery}
                  onSearchChange={setLibraryQuery}
                  searchPlaceholder={t('studio:studioEditorList.searchLibrary')}
                  searchLabel={t('studio:studioEditorList.searchLibraryAria')}
                />
                {soundsError && sounds.length > 0 ? (
                  <PageErrorBanner
                    title={t('studio:studioEditorList.libraryRefreshError')}
                    description={soundsError}
                    onRetry={reload}
                  />
                ) : null}
                {soundsError && sounds.length === 0 ? (
                  <PageError
                    title={t('studio:studioEditorList.libraryLoadError')}
                    description={soundsError}
                    onRetry={reload}
                  />
                ) : filteredLibrary.length === 0 ? (
                  <PageEmpty
                    title={
                      sounds.length === 0
                        ? t('studio:studioEditorList.libraryEmptyUpload')
                        : t('studio:studioEditorList.libraryEmptyFilter')
                    }
                    action={
                      sounds.length === 0 ? (
                        <ButtonLink
                          to="/studio/upload"
                          size="sm"
                          variant="secondary"
                        >
                          <UploadIcon size={16} aria-hidden />
                          {t('studio:emptyActions.uploadTrack')}
                        </ButtonLink>
                      ) : undefined
                    }
                  />
                ) : (
                  <ul className="border-border divide-border max-h-[20rem] divide-y overflow-y-auto rounded-md border">
                    {filteredLibrary.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center gap-3 px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {item.title}
                          </p>
                          <p className="text-foreground-secondary truncate text-xs">
                            {item.artistName ||
                              t('studio:studioEditorList.unknownArtist')}
                            {item.genre ? ` · ${item.genre}` : ''}
                          </p>
                        </div>
                        <ButtonLink
                          to="/studio/sounds/$id/editor"
                          params={{ id: item.id }}
                          onClick={() => setLibraryOpen(false)}
                          size="sm"
                          variant="secondary"
                        >
                          <AudioLinesIcon
                            size={14}
                            aria-hidden
                            className="mr-1.5"
                          />
                          {t('studio:studioEditorList.open')}
                        </ButtonLink>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </Dialog.Root>
        </ViewShell>
      </div>
    </StudioGate>
  );
}
