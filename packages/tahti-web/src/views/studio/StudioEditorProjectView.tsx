import { Link, useNavigate } from '@tanstack/react-router';
import { AudioLinesIcon, FolderOpenIcon, Trash2Icon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, ButtonLink, InlineError, ViewShell } from '@tahti-player/ui';

import {
  deleteEditorProject,
  fetchEditorProject,
  fetchEditorSource,
  updateEditorProject,
} from '../../api/studio';
import type {
  EditorProjectDetail,
  EditorSource,
  EditorTimeline,
} from '../../api/studio-types';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ListingDate } from '../../components/ListingDate';
import {
  MultitrackTimeline,
  normalizeTimeline,
} from '../../components/MultitrackTimeline';
import { PageBackLink } from '../../components/PageBackLink';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';

export function StudioEditorProjectView({ id }: { id: string }) {
  const { t } = useTranslation(['web', 'studio']);
  const navigate = useNavigate();
  const [project, setProject] = useState<EditorProjectDetail | null>(null);
  const [timeline, setTimeline] = useState<EditorTimeline | null>(null);
  const [sources, setSources] = useState<EditorSource[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>(
    'saved',
  );
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const dirty = useRef(false);

  useEffect(() => {
    void fetchEditorProject(id).then(async (res) => {
      if (res.meta.source === 'api' && res.meta.reason) {
        setLoadError(res.meta.reason);
        return;
      }
      setLoadError(null);
      setProject(res.data);
      let resolved: EditorSource[] = (res.data.sources ?? [])
        .filter(
          (source): source is { id: string; title: string; url: string } =>
            Boolean(source.url),
        )
        .map((source) => ({
          url: source.url,
          title: source.title,
          sourceKey: source.id,
          durationSec: null,
        }));
      if (!resolved.length && res.data.soundId) {
        const source = await fetchEditorSource(res.data.soundId);
        if (source.data.url) {
          resolved = [{ ...source.data, sourceKey: res.data.soundId }];
        } else {
          setError(t('studio:studioStringsBatch38.archiveUnavailable'));
        }
      }
      setSources(resolved);
      setTimeline(normalizeTimeline(res.data.timeline, resolved[0]));
    });
  }, [id, loadAttempt]);

  useEffect(() => {
    if (!timeline || !project || !dirty.current) {
      return;
    }
    setSaveState('saving');
    const timer = window.setTimeout(() => {
      void updateEditorProject(id, timeline).then((result) =>
        setSaveState(result.ok ? 'saved' : 'error'),
      );
    }, 500);
    return () => window.clearTimeout(timer);
  }, [id, project, timeline]);

  const removeProject = () => {
    if (deleting) {
      return;
    }
    setDeleting(true);
    void deleteEditorProject(id).then((result) => {
      if (result.ok) {
        void navigate({ to: '/studio/editor' });
      } else {
        setError(result.error);
        setDeleting(false);
      }
    });
  };

  return (
    <StudioGate requireChannel={false}>
      <div className="studio-page-layout mx-auto flex w-full max-w-[1400px] flex-col gap-6 px-1 py-2">
        <PageBackLink
          to="/studio/editor"
          label={t('studio:studioEditorProjectView.editor')}
        />
        {loadError ? (
          <StudioPanel>
            <PageError
              title={t('studio:loading.projectLoadFailed')}
              description={loadError}
              onRetry={() => {
                setLoadError(null);
                setLoadAttempt((n) => n + 1);
              }}
            />
          </StudioPanel>
        ) : !project ? (
          <StudioPanel>
            <PageLoading label={t('studio:loading.loadingProject')} />
          </StudioPanel>
        ) : (
          <>
            <ViewShell title={project.title} classes={{ root: 'px-0 pt-0' }}>
              <div className="flex flex-wrap gap-2">
                {project.soundId ? (
                  <ButtonLink
                    to="/studio/sounds/$id/editor"
                    params={{ id: project.soundId }}
                    size="sm"
                    variant="secondary"
                    aria-label={t(
                      'studio:studioEditorProjectViewLabels.openTitle',
                      {
                        title: project.title,
                      },
                    )}
                  >
                    <AudioLinesIcon size={16} aria-hidden className="mr-1.5" />
                    {t('studio:studioEditorProjectView.proEditor')}
                  </ButtonLink>
                ) : null}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setConfirmDelete(true)}
                  disabled={deleting}
                  aria-label={t(
                    'studio:studioEditorProjectViewLabels.deleteTitle',
                    {
                      title: project.title,
                    },
                  )}
                >
                  <Trash2Icon
                    size={16}
                    aria-hidden
                    className="text-accent-red-strong mr-1.5"
                  />
                  {t('studio:studioEditorProjectView.delete')}
                </Button>
              </div>
              {error && <InlineError>{error}</InlineError>}
              {timeline && (
                <StudioPanel
                  title={t('studio:studioEditorProjectView.timeline')}
                  description={t(
                    'studio:studioEditorProjectView.arrangeNativeArchiveClipsInto',
                  )}
                  action={
                    <span
                      className="text-foreground-secondary text-xs"
                      role="status"
                    >
                      {saveState === 'saving'
                        ? t('studio:studioEditorProjectViewStates.saving')
                        : saveState === 'error'
                          ? t('studio:studioEditorProjectViewStates.saveFailed')
                          : t('studio:studioEditorProjectViewStates.saved')}
                    </span>
                  }
                >
                  <MultitrackTimeline
                    value={timeline}
                    sources={sources}
                    onChange={(next) => {
                      dirty.current = true;
                      setTimeline(next);
                    }}
                    unavailableSourceIds={sources
                      .filter((source) => !source.url)
                      .map((source) => source.sourceKey ?? '')}
                  />
                </StudioPanel>
              )}
              <StudioPanel title={t('studio:studioEditorProjectView.session')}>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-foreground-secondary text-xs uppercase">
                      {t('studio:studioEditorProjectView.updated')}
                    </dt>
                    <dd className="mt-0.5">
                      <ListingDate value={project.updatedAt} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-foreground-secondary text-xs uppercase">
                      {t('studio:studioEditorProjectView.soundLink')}
                    </dt>
                    <dd className="mt-0.5">
                      {project.soundId ? (
                        <Link
                          to="/studio/sounds/$id"
                          params={{ id: project.soundId }}
                          className="underline-offset-2 hover:underline"
                        >
                          {t('studio:studioEditorProjectView.openInLibrary')}
                        </Link>
                      ) : (
                        t('studio:studioEditorProjectView.noSound')
                      )}
                    </dd>
                  </div>
                </dl>
                {!project.soundId && (
                  <PageEmpty
                    className="mt-4"
                    title={t('studio:empties.noArchiveSeed')}
                    description={t(
                      'studio:empties.createAProjectFromAnArchive',
                    )}
                    action={
                      <ButtonLink
                        to="/studio/editor"
                        size="sm"
                        variant="secondary"
                      >
                        <FolderOpenIcon size={16} aria-hidden />
                        {t('studio:emptyActions.openLibrary')}
                      </ButtonLink>
                    }
                  />
                )}
              </StudioPanel>
            </ViewShell>
          </>
        )}
        <ConfirmDialog
          isOpen={confirmDelete}
          title={
            project
              ? t('studio:studioEditorProject.deleteTitleNamed', {
                  title: project.title,
                })
              : t('studio:studioEditorProject.deleteTitle')
          }
          description={t('studio:studioEditorProject.deleteDescription')}
          confirmLabel={t('actions.delete')}
          destructive
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            setConfirmDelete(false);
            removeProject();
          }}
        />
      </div>
    </StudioGate>
  );
}
