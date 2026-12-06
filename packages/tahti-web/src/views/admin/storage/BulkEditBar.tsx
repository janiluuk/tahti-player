import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, InlineError, Select } from '@tahti-player/ui';

import {
  bulkDeleteAdminFiles,
  bulkPatchAdminFiles,
  FILE_LICENSES,
  type AdminFileFacets,
  type AdminFilesBulkPatch,
} from '../../../api/admin';
import { ConfirmDialog } from '../../../components/ConfirmDialog';
import { contentTypeLabel } from '../../../content/contentTypes';
import { webT } from '../../../lib/webT';

const UNCHANGED = '';
const CLEAR_GENRE = '__clear__';

export function bulkPatchFromChoices(choices: {
  genre: string;
  contentType: string;
  visibility: string;
  license: string;
}): AdminFilesBulkPatch {
  const patch: AdminFilesBulkPatch = {};
  if (choices.genre === CLEAR_GENRE) {
    patch.genre = null;
  } else if (choices.genre) {
    patch.genre = choices.genre;
  }
  if (choices.contentType) {
    patch.contentType = choices.contentType;
  }
  if (choices.visibility) {
    patch.isPublic = choices.visibility === 'public';
  }
  if (choices.license) {
    patch.license = choices.license;
  }
  return patch;
}

export function BulkEditBar({
  selectedIds,
  facets,
  onClear,
  onApplied,
  onDeleted,
}: {
  selectedIds: string[];
  facets: AdminFileFacets | null;
  onClear: () => void;
  onApplied: (updated: number) => void;
  onDeleted: (deleted: number, kept: number) => void;
}) {
  const { t } = useTranslation(['web', 'admin']);

  const [genre, setGenre] = useState(UNCHANGED);
  const [contentType, setContentType] = useState(UNCHANGED);
  const [visibility, setVisibility] = useState(UNCHANGED);
  const [license, setLicense] = useState(UNCHANGED);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const patch = bulkPatchFromChoices({
    genre,
    contentType,
    visibility,
    license,
  });
  const hasChanges = Object.keys(patch).length > 0;
  const count = selectedIds.length;

  return (
    <div
      role="region"
      aria-label={t('admin:bulkEditBar.editSelectedFiles')}
      className="border-border bg-background-secondary flex flex-col gap-3 rounded-md border p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium">
          {count} {count === 1 ? 'file' : 'files'} selected
        </span>
        <Button size="sm" variant="text" onClick={onClear}>
          {t('admin:bulkEditBar.clearSelection')}
        </Button>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <Select
          label={t('admin:bulkEditBar.genre')}
          value={genre}
          onValueChange={setGenre}
          options={[
            { id: UNCHANGED, label: t('admin:bulkEditBarMore.leaveAsIs') },
            { id: CLEAR_GENRE, label: t('admin:bulkEditBarMore.removeGenre') },
            ...(facets?.genres ?? []).map((name) => ({
              id: name,
              label: name,
            })),
          ]}
          className="min-w-36"
        />
        <Select
          label={t('admin:bulkEditBar.type')}
          value={contentType}
          onValueChange={setContentType}
          options={[
            { id: UNCHANGED, label: t('admin:bulkEditBarMore.leaveAsIs') },
            ...(facets?.contentTypes ?? []).map((type) => ({
              id: type,
              label: contentTypeLabel(type),
            })),
          ]}
          className="min-w-36"
        />
        <Select
          label={t('admin:bulkEditBar.visibility')}
          value={visibility}
          onValueChange={setVisibility}
          options={[
            { id: UNCHANGED, label: t('admin:bulkEditBarMore.leaveAsIs') },
            { id: 'public', label: t('admin:bulkEditBarMore.public') },
            { id: 'private', label: t('admin:bulkEditBarMore.private') },
          ]}
          className="min-w-32"
        />
        <Select
          label={t('admin:bulkEditBar.license')}
          value={license}
          onValueChange={setLicense}
          options={[
            { id: UNCHANGED, label: t('admin:bulkEditBarMore.leaveAsIs') },
            ...FILE_LICENSES.map((option) => ({
              id: option.id,
              label: option.label,
            })),
          ]}
          className="min-w-44"
        />
        <Button
          size="sm"
          disabled={!hasChanges || pending || count === 0}
          onClick={() => {
            setPending(true);
            setError(null);
            void bulkPatchAdminFiles(selectedIds, patch).then((result) => {
              setPending(false);
              if (!result.ok) {
                setError(result.error);
                return;
              }
              setGenre(UNCHANGED);
              setContentType(UNCHANGED);
              setVisibility(UNCHANGED);
              setLicense(UNCHANGED);
              onApplied(result.updated);
            });
          }}
        >
          {pending
            ? t('admin:adminBatch30i.applying')
            : t('admin:adminBatch30i.applyTo', { count })}
        </Button>
        <Button
          size="sm"
          intent="danger"
          disabled={pending || count === 0}
          onClick={() => setConfirmingDelete(true)}
        >
          {webT()('strings50n.deleteCount', { count })}
        </Button>
      </div>
      {error ? <InlineError>{error}</InlineError> : null}
      <ConfirmDialog
        destructive
        isOpen={confirmingDelete}
        title={t('admin:adminStorage.deleteBulkTitle', { count })}
        description={t('admin:adminStorage.deleteBulkDescription')}
        confirmLabel={t('actions.delete')}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() => {
          setConfirmingDelete(false);
          setPending(true);
          setError(null);
          void bulkDeleteAdminFiles(selectedIds).then((result) => {
            setPending(false);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            onDeleted(result.deleted, result.failed.length);
          });
        }}
      />
    </div>
  );
}
