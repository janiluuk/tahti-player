import { Link } from '@tanstack/react-router';
import { RadioIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonLink,
  FilterBar,
  SortMenuButton,
} from '@tahti-player/ui';

import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { TrackEditDialog } from '../../../components/TrackEditDialog';
import type { SortKey } from './helpers';
import { RecordingRow } from './RecordingRow';
import type { RecordingsState } from './useRecordingsState';

export function RecordingsPanel({
  state,
  action,
}: {
  state: RecordingsState;
  action?: ReactNode;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const {
    recordings,
    loading,
    loadError,
    query,
    setQuery,
    sort,
    setSort,
    filtered,
    drafts,
    groups,
    editingSoundId,
    setEditingSoundId,
    reload,
  } = state;

  return (
    <>
      <StudioPanel
        description={t('studio:studioRecordings.panelSummary', {
          count: recordings.length,
        })}
        action={action}
      >
        <FilterBar
          className="mb-4"
          searchValue={query}
          onSearchChange={setQuery}
          searchPlaceholder={t('studio:studioRecordings.searchPlaceholder')}
          searchLabel={t('studio:studioRecordings.searchAria')}
        >
          <SortMenuButton
            label={t('studio:studioRecordings.sortLabel')}
            value={sort}
            onChange={(value) => setSort(value as SortKey)}
            options={[
              { id: 'newest', label: t('studio:studioRecordings.sortNewest') },
              { id: 'oldest', label: t('studio:studioRecordings.sortOldest') },
              { id: 'title', label: t('studio:studioRecordings.sortTitle') },
            ]}
            defaultValue="newest"
          />
        </FilterBar>
        {loading ? (
          <PageLoading label={t('studio:studioRecordings.loading')} />
        ) : loadError && recordings.length === 0 ? (
          <PageError
            title={t('studio:studioRecordings.loadError')}
            description={loadError}
            onRetry={reload}
          />
        ) : filtered.length === 0 ? (
          <PageEmpty
            title={
              recordings.length === 0
                ? t('studio:studioRecordings.emptyTitle')
                : t('studio:studioRecordings.emptySearch')
            }
            description={
              recordings.length === 0
                ? t('studio:studioRecordings.emptyDescription')
                : undefined
            }
            action={
              recordings.length === 0 ? (
                <ButtonLink to="/studio/go-live" variant="secondary">
                  <RadioIcon size={14} aria-hidden className="mr-1" />
                  {t('studio:studioRecordings.openBroadcast')}
                </ButtonLink>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setQuery('')}
                >
                  {t('actions.clearSearch')}
                </Button>
              )
            }
          />
        ) : (
          <div className="flex flex-col gap-6">
            {drafts.length > 0 ? (
              <div className="flex flex-col gap-2">
                <h3 className="text-primary-strong text-xs font-semibold tracking-wide uppercase">
                  {t('studio:studioRecordings.draftsHeading', {
                    count: drafts.length,
                  })}
                </h3>
                <ul className="border-border divide-border divide-y overflow-hidden rounded-xl border">
                  {drafts.map((show, index) => (
                    <RecordingRow
                      key={show.id}
                      show={show}
                      index={index}
                      onEdit={setEditingSoundId}
                    />
                  ))}
                </ul>
              </div>
            ) : null}

            {groups.map((group) => (
              <div key={group.key} className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold">
                  {group.showId ? (
                    <Link
                      to="/studio/shows/$id"
                      params={{ id: group.showId }}
                      className="hover:underline"
                    >
                      {group.title}
                    </Link>
                  ) : (
                    group.title
                  )}{' '}
                  <span className="text-foreground-secondary font-normal">
                    ({group.items.length})
                  </span>
                </h3>
                <ul className="border-border divide-border divide-y overflow-hidden rounded-xl border">
                  {group.items.map((show, index) => (
                    <RecordingRow
                      key={show.id}
                      show={show}
                      index={index}
                      onEdit={setEditingSoundId}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </StudioPanel>
      <TrackEditDialog
        soundId={editingSoundId}
        onClose={() => setEditingSoundId(null)}
        onSaved={reload}
      />
    </>
  );
}
