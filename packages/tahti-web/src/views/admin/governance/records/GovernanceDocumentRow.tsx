import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  EditIconButton,
  ExternalLink,
  InlineError,
  Input,
  Toggle,
} from '@tahti-player/ui';

import { createAdminGovernanceDocument } from '../../../../api/admin/admin-governance';
import { patchAdminGovernanceDocument } from '../../../../api/admin/admin-governance-documents';
import type { GovernanceDocument } from '../../../../api/types';
import { LegalHoldControl } from './LegalHoldControl';

/** One governance document in the board's list: link, version, state,
 * rename, archive/restore, a new version that replaces it, and its legal
 * hold. */
export function GovernanceDocumentRow({
  document,
  onChanged,
  onNewVersion,
}: {
  document: GovernanceDocument;
  onChanged?: (document: GovernanceDocument) => void;
  onNewVersion?: (created: GovernanceDocument) => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const href = document.downloadUrl ?? document.externalUrl ?? undefined;
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState(document.title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [versioning, setVersioning] = useState(false);
  const [versionTitle, setVersionTitle] = useState(document.title);
  const [versionUrl, setVersionUrl] = useState('');
  const [versionPublish, setVersionPublish] = useState(
    Boolean(document.publishedAt),
  );
  const label = `${document.title} v${document.version}`;
  const superseded = Boolean(document.supersededById);

  const createVersion = () => {
    setBusy(true);
    setError(null);
    void createAdminGovernanceDocument({
      title: versionTitle.trim(),
      type: document.type,
      externalUrl: versionUrl.trim() || undefined,
      publishedAt: versionPublish ? new Date().toISOString() : null,
      supersedesId: document.id,
    }).then((result) => {
      setBusy(false);
      if (!result.data) {
        setError(
          result.meta.reason ??
            t('admin:governanceDocumentRow.couldNotAddVersion'),
        );
        return;
      }
      setVersioning(false);
      onNewVersion?.(result.data);
    });
  };

  const save = (change: { archived?: boolean; title?: string }) => {
    setBusy(true);
    setError(null);
    void patchAdminGovernanceDocument(document, change).then((result) => {
      setBusy(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setRenaming(false);
      onChanged?.(result.data);
    });
  };

  return (
    <li className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span>
          {href ? (
            <ExternalLink
              href={href}
              className="no-underline underline-offset-2 hover:underline"
            >
              {document.title}
            </ExternalLink>
          ) : (
            document.title
          )}{' '}
          · v{document.version} ·{' '}
          {document.publishedAt
            ? t('admin:governanceDocumentRowStates.published')
            : t('admin:governanceDocumentRowStates.draft')}
        </span>
        {document.archivedAt ? (
          <Badge variant="pill" color="secondary">
            {t('admin:governanceDocumentRow.archived')}
          </Badge>
        ) : null}
        {superseded ? (
          <Badge variant="pill" color="secondary">
            {t('admin:governanceDocumentRow.superseded')}
          </Badge>
        ) : null}
        <EditIconButton
          disabled={busy}
          label={t('admin:governanceDocumentRowLabels.renameLabel', { label })}
          onClick={() => setRenaming(true)}
        />
        <Button
          size="xs"
          variant="secondary"
          disabled={busy}
          aria-label={
            document.archivedAt
              ? t('admin:governanceDocumentRowStates.restoreItem', { label })
              : t('admin:governanceDocumentRowStates.archiveItem', { label })
          }
          onClick={() => save({ archived: !document.archivedAt })}
        >
          {document.archivedAt
            ? t('admin:governanceDocumentRowStates.restore')
            : t('admin:governanceDocumentRowStates.archive')}
        </Button>
        {superseded || document.archivedAt ? null : (
          <Button
            size="xs"
            variant="secondary"
            disabled={busy}
            aria-label={t('admin:governanceDocumentRow.newVersionOf', {
              label,
            })}
            onClick={() => setVersioning(true)}
          >
            {t('admin:governanceDocumentRow.newVersion')}
          </Button>
        )}
      </div>
      {renaming ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            save({ title });
          }}
        >
          <Input
            label={t('admin:governanceDocumentRow.title')}
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Button type="submit" size="sm" disabled={busy}>
            {t('admin:governanceDocumentRow.saveTitle')}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => setRenaming(false)}
          >
            {t('admin:governanceDocumentRow.cancel')}
          </Button>
        </form>
      ) : null}
      {versioning ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            createVersion();
          }}
        >
          <Input
            label={t('admin:governanceDocumentRow.title')}
            value={versionTitle}
            maxLength={200}
            onChange={(e) => setVersionTitle(e.target.value)}
          />
          <Input
            label={t('admin:governanceDocumentRow.versionLink')}
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={versionUrl}
            maxLength={1000}
            onChange={(e) => setVersionUrl(e.target.value)}
          />
          <Toggle
            label={t('admin:governanceDocumentRow.publishToMembers')}
            checked={versionPublish}
            onChange={setVersionPublish}
          />
          <Button
            type="submit"
            size="sm"
            disabled={busy || !versionTitle.trim()}
          >
            {t('admin:governanceDocumentRow.addVersion', {
              version: document.version + 1,
            })}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => setVersioning(false)}
          >
            {t('admin:governanceDocumentRow.cancel')}
          </Button>
        </form>
      ) : null}
      {error ? <InlineError textSize="xs">{error}</InlineError> : null}
      <LegalHoldControl
        kind="document"
        id={document.id}
        title={label}
        legalHoldAt={document.legalHoldAt}
        legalHoldReason={document.legalHoldReason}
      />
    </li>
  );
}
