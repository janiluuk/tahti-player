import { ArchiveIcon, FolderInputIcon, Lock } from 'lucide-react';
import { useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  EditIconButton,
  TabLabel,
  Tabs,
  ViewShell,
} from '@tahti-player/ui';

import { fetchStudioSounds } from '../../api/studio';
import type { StudioSound } from '../../api/studio-types';
import {
  LibraryMetaPills,
  libraryStatusPill,
  type LibraryMetaPill,
} from '../../components/library/LibraryMetaPills';
import {
  PageEmpty,
  PageError,
  PageErrorBanner,
  PageGate,
  PageLoading,
} from '../../components/PageStates';
import { StashFilesPanel } from '../../components/StashFilesPanel';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import { TrackEditDialog } from '../../components/TrackEditDialog';
import { contentTypeLabel } from '../../content/contentTypes';
import { hasStudioAccess } from '../../lib/accountRoles';
import { apiResult, useSnapshotFetch } from '../../lib/useSnapshotFetch';
import { useAuthModalStore } from '../../stores/authModalStore';
import { useAuthStore } from '../../stores/authStore';
import { LibrarySectionTabs } from '../LibraryView';

const NO_SOUNDS: StudioSound[] = [];

function stashTracks(sounds: StudioSound[]): StudioSound[] {
  return sounds.filter(
    (item) =>
      item.visibility === 'STASH' ||
      item.visibility === 'PRIVATE' ||
      item.visibility === 'UNLISTED' ||
      item.isPublic === false,
  );
}

function stashTrackPills(
  item: StudioSound,
  t: TFunction<['web', 'studio']>,
): LibraryMetaPill[] {
  const status = libraryStatusPill(item.status, t);
  return [
    {
      id: 'type',
      label: contentTypeLabel(item.contentType ?? 'TRACK'),
      color: 'blue',
    },
    ...(status ? [status] : []),
  ];
}

function ListenerStash({ embedded }: { embedded: boolean }) {
  const { t } = useTranslation(['web', 'studio']);
  return (
    <div className="studio-page-layout mx-auto flex max-w-4xl flex-col gap-6 px-1 py-2">
      {!embedded ? <LibrarySectionTabs active="stash" /> : null}
      {!embedded ? (
        <ViewShell
          title={t('studio:studioStash.title')}
          classes={{ root: 'px-0 pt-0' }}
        >
          <StudioPanel
            title={t('studio:studioStash.filesTitle')}
            description={t('studio:studioStash.filesDescription')}
          >
            <StashFilesPanel filesOnly />
          </StudioPanel>
        </ViewShell>
      ) : (
        <StudioPanel
          title={t('studio:studioStash.filesTitle')}
          description={t('studio:studioStash.filesDescription')}
        >
          <StashFilesPanel filesOnly />
        </StudioPanel>
      )}
    </div>
  );
}

export function StudioStashView({ embedded = false }: { embedded?: boolean }) {
  const { t } = useTranslation(['web', 'studio']);
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const profileLoaded = useAuthStore((s) => s.profileLoaded);
  const openAuth = useAuthModalStore((s) => s.open);
  const [tab, setTab] = useState<'all' | 'files'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const studio = hasStudioAccess(user);
  const {
    data,
    loading: itemsLoading,
    error: loadError,
    retry,
    mutate,
  } = useSnapshotFetch<StudioSound[]>(
    `stash-tracks:${studio ? (user?.id ?? '') : ''}`,
    async () =>
      studio ? stashTracks(apiResult(await fetchStudioSounds())) : [],
  );
  const items = data ?? NO_SOUNDS;

  if (!hydrated) {
    return <PageLoading label={t('studio:studioStash.loadingSession')} />;
  }

  if (!user) {
    return (
      <PageGate
        page={embedded ? null : t('studio:studioStash.title')}
        icon={<Lock size={40} className="opacity-40" />}
        title={t('studio:studioStash.title')}
        description={t('studio:studioStash.gateDescription')}
        action={
          <Button onClick={() => openAuth('login')}>
            {t('actions.signIn')}
          </Button>
        }
      />
    );
  }

  if (!profileLoaded) {
    return <PageLoading label={t('studio:studioStash.loadingAccount')} />;
  }

  if (!hasStudioAccess(user)) {
    return <ListenerStash embedded={embedded} />;
  }

  const tabs = (
    <Tabs.Root
      selectedIndex={tab === 'files' ? 1 : 0}
      onChange={(index) => setTab(index === 1 ? 'files' : 'all')}
    >
      <Tabs.List aria-label={t('studio:studioStash.sectionsAria')}>
        <Tabs.Tab>
          <TabLabel icon={<ArchiveIcon size={14} />}>
            {t('studio:studioStash.allStash')}
          </TabLabel>
        </Tabs.Tab>
        <Tabs.Tab>
          <TabLabel icon={<FolderInputIcon size={14} />}>
            {t('studio:studioStash.moveToStash')}
          </TabLabel>
        </Tabs.Tab>
      </Tabs.List>
    </Tabs.Root>
  );

  const content =
    tab === 'files' ? (
      <StashFilesPanel />
    ) : (
      <StudioPanel
        title={t('studio:studioStash.tracksTitle')}
        description={t('studio:studioStash.tracksDescription')}
      >
        {itemsLoading ? (
          <PageLoading label={t('studio:studioStash.loading')} />
        ) : loadError && items.length === 0 ? (
          <PageError
            title={t('studio:studioStash.loadError')}
            description={loadError}
            onRetry={retry}
          />
        ) : items.length === 0 ? (
          <PageEmpty
            title={t('studio:studioStash.emptyTitle')}
            description={t('studio:studioStash.emptyDescription')}
            className="mt-4"
            action={
              <ButtonLink to="/studio/upload" variant="secondary">
                {t('studio:studioStash.uploadTrack')}
              </ButtonLink>
            }
          />
        ) : (
          <>
            {loadError ? (
              <div className="mt-4">
                <PageErrorBanner
                  title={t('pageStates.refreshFailed')}
                  description={loadError}
                  onRetry={retry}
                />
              </div>
            ) : null}
            <ul className="mt-4 flex flex-col gap-2">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="border-border flex items-center gap-3 rounded-lg border px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    <LibraryMetaPills
                      className="mt-1"
                      pills={stashTrackPills(item, t)}
                    />
                  </div>
                  <EditIconButton
                    variant="text"
                    label={t('studio:studioStashViewLabels.editTitle', {
                      title: item.title,
                    })}
                    onClick={() => setEditingId(item.id)}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </StudioPanel>
    );

  return (
    <StudioGate requireChannel={false} embedded={embedded}>
      <div className="studio-page-layout mx-auto flex max-w-4xl flex-col gap-6 px-1 py-2">
        {!embedded ? <LibrarySectionTabs active="stash" /> : null}
        {!embedded ? (
          <>
            {tabs}
            <ViewShell
              title={t('studio:studioStash.title')}
              classes={{ root: 'px-0 pt-0' }}
            >
              {content}
            </ViewShell>
          </>
        ) : (
          <>
            {tabs}
            {content}
          </>
        )}
        <TrackEditDialog
          soundId={editingId}
          onClose={() => setEditingId(null)}
          onSaved={(saved) =>
            mutate((current) =>
              (current ?? []).map((item) =>
                item.id === saved.id ? saved : item,
              ),
            )
          }
        />
      </div>
    </StudioGate>
  );
}
