import {
  CheckCircle2Icon,
  Clock3Icon,
  ListFilterIcon,
  SendIcon,
  XCircleIcon,
} from 'lucide-react';
import { useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Badge, Button, Dialog, Input } from '@tahti-player/ui';

import {
  approveBetaApplication,
  fetchAdminBetaApplications,
  rejectBetaApplication,
  resendBetaSetupLink,
  type AdminBetaApplication,
  type AdminBetaStatus,
} from '../../../../api/admin';
import { ListingDate } from '../../../../components/ListingDate';
import {
  PageEmpty,
  PageError,
  PageLoading,
} from '../../../../components/PageStates';
import { StudioPanel } from '../../../../components/StudioPanel';
import { apiResult, useSnapshotFetch } from '../../../../lib/useSnapshotFetch';
import { ModerationTabs } from '../ModerationTabs';

const COMBINING_DIACRITICS = new RegExp('[̀-ͯ]', 'g');

function suggestUsername(name: string): string {
  const base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(COMBINING_DIACRITICS, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return base.length >= 2 ? base : 'artist';
}

function statusBadge(
  t: TFunction<['web', 'admin']>,
  status: AdminBetaStatus,
): {
  label: string;
  color: 'green' | 'orange' | 'secondary';
} {
  if (status === 'APPROVED') {
    return { label: t('admin:betaTabBatch33.statusApproved'), color: 'green' };
  }
  if (status === 'REJECTED') {
    return {
      label: t('admin:betaTabBatch33.statusRejected'),
      color: 'secondary',
    };
  }
  return { label: t('admin:betaTabBatch33.statusPending'), color: 'orange' };
}

const FILTERS = [
  { id: 'all', labelKey: 'admin:betaTabBatch33.filterAll' },
  { id: 'PENDING', labelKey: 'admin:betaTabBatch33.statusPending' },
  { id: 'APPROVED', labelKey: 'admin:betaTabBatch33.statusApproved' },
  { id: 'REJECTED', labelKey: 'admin:betaTabBatch33.statusRejected' },
] as const satisfies readonly {
  id: AdminBetaStatus | 'all';
  labelKey: string;
}[];

const FILTER_TAB_ICONS = {
  all: ListFilterIcon,
  PENDING: Clock3Icon,
  APPROVED: CheckCircle2Icon,
  REJECTED: XCircleIcon,
};

/** Beta applications tab — ported as-is from the standalone admin route
 * (see AdminModerationView). Approving creates an artist account and emails
 * a password setup link. */
export function BetaTab() {
  const { t } = useTranslation(['web', 'admin']);
  const [filter, setFilter] = useState<AdminBetaStatus | 'all'>('PENDING');
  const [approveTarget, setApproveTarget] =
    useState<AdminBetaApplication | null>(null);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [setupUrl, setSetupUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const snapshot = useSnapshotFetch<AdminBetaApplication[]>(
    `admin-beta:${filter}`,
    async () =>
      apiResult(
        await fetchAdminBetaApplications(filter === 'all' ? undefined : filter),
      ),
  );
  const apps = snapshot.data ?? [];
  const { loading, error: loadError, retry: reload } = snapshot;

  const openApprove = (app: AdminBetaApplication) => {
    setApproveTarget(app);
    setUsername(suggestUsername(app.name));
    setDisplayName(app.name);
    setSetupUrl(null);
  };

  const closeApprove = () => {
    setApproveTarget(null);
    setSetupUrl(null);
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-foreground-secondary text-sm">
        {t('admin:betaTab.approvingCreatesAnArtistAccount')}
      </p>

      <ModerationTabs
        activeId={filter}
        items={FILTERS.map((item) => ({
          id: item.id,
          label: t(item.labelKey),
          icon: FILTER_TAB_ICONS[item.id],
        }))}
        ariaLabel={t('admin:betaTabBatch33.statusFilterLabel')}
        onChange={(id) => setFilter(id as AdminBetaStatus | 'all')}
      />

      {msg && (
        <p className="text-foreground-secondary text-sm" role="status">
          {msg}
        </p>
      )}

      <StudioPanel>
        {loading ? (
          <PageLoading label={t('admin:loading.loadingApplications')} />
        ) : loadError && apps.length === 0 ? (
          <PageError
            title={t('admin:loadErrors.couldNotLoadBetaApplications')}
            description={loadError}
            onRetry={reload}
          />
        ) : apps.length === 0 ? (
          <PageEmpty title={t('admin:empties.noApplicationsInThisView')} />
        ) : (
          <ul className="divide-border divide-y">
            {apps.map((app) => {
              const badge = statusBadge(t, app.status);
              return (
                <li
                  key={app.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1 basis-64">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium">{app.name}</span>
                      <Badge variant="pill" color={badge.color}>
                        {badge.label}
                      </Badge>
                    </div>
                    <p className="text-foreground-secondary text-xs break-words">
                      {app.email} · {app.artistType} ·{' '}
                      <ListingDate value={app.createdAt} />
                    </p>
                    {app.message && (
                      <p className="text-foreground-secondary mt-1 text-sm">
                        {app.message}
                      </p>
                    )}
                    {app.userId && (
                      <p className="text-foreground-secondary mt-1 text-xs">
                        @{app.username}
                        {' · '}
                        {app.hasPassword
                          ? t('admin:betaTabBatch33.passwordSet')
                          : t('admin:betaTabBatch33.awaitingPassword')}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {app.status === 'PENDING' && (
                      <>
                        <Button
                          variant="secondary"
                          className="gap-1.5"
                          size="sm"
                          onClick={() => openApprove(app)}
                        >
                          <CheckCircle2Icon size={14} aria-hidden />
                          {t('admin:betaTab.approve')}
                        </Button>
                        <Button
                          className="gap-1.5"
                          size="sm"
                          variant="text"
                          onClick={() => {
                            void rejectBetaApplication(app.id).then((r) => {
                              if (!r.ok) {
                                setMsg(r.error);
                              } else {
                                reload();
                              }
                            });
                          }}
                        >
                          <XCircleIcon size={14} aria-hidden />
                          {t('admin:betaTab.reject')}
                        </Button>
                      </>
                    )}
                    {app.status === 'APPROVED' &&
                      app.userId &&
                      !app.hasPassword && (
                        <Button
                          className="gap-1.5"
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            void resendBetaSetupLink(app.id).then((r) => {
                              setMsg(
                                r.ok
                                  ? t('admin:betaTabBatch33.setupLinkResent', {
                                      url: r.setupUrl,
                                    })
                                  : r.error,
                              );
                            });
                          }}
                        >
                          <SendIcon size={14} aria-hidden />
                          {t('admin:betaTab.resendSetupLink')}
                        </Button>
                      )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </StudioPanel>

      <Dialog.Root isOpen={Boolean(approveTarget)} onClose={closeApprove}>
        <Dialog.Title>
          {t('admin:betaTabBatch33.approveTitle', {
            name: approveTarget?.name ?? '',
          })}
        </Dialog.Title>
        {setupUrl ? (
          <div className="mt-4 flex flex-col gap-3">
            <p className="text-foreground-secondary text-sm">
              {t('admin:betaTabBatch33.approvedSetupLink')}
            </p>
            <a
              href={setupUrl}
              className="text-primary-strong text-sm break-all underline-offset-2 hover:underline"
            >
              {setupUrl}
            </a>
            <Dialog.Actions>
              <Dialog.Close>{t('admin:betaTab.close')}</Dialog.Close>
            </Dialog.Actions>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!approveTarget || busy) {
                return;
              }
              setBusy(true);
              void approveBetaApplication(approveTarget.id, {
                username: username.trim().toLowerCase(),
                displayName: displayName.trim(),
              }).then((r) => {
                setBusy(false);
                if (!r.ok) {
                  setMsg(r.error);
                  return;
                }
                setSetupUrl(r.setupUrl);
                reload();
              });
            }}
          >
            <div className="mt-4 flex flex-col gap-3">
              <Input
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                label={t('admin:betaTab.username')}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
              />
              <Input
                autoComplete="off"
                label={t('admin:betaTab.artistName')}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
            <Dialog.Actions>
              <Dialog.Close>{t('admin:betaTab.cancel')}</Dialog.Close>
              <Button
                className="gap-1.5"
                type="submit"
                disabled={busy || !username.trim() || !displayName.trim()}
              >
                <CheckCircle2Icon size={14} aria-hidden />
                {busy
                  ? t('admin:betaTabStates.approving')
                  : t('admin:betaTabStates.approve')}
              </Button>
            </Dialog.Actions>
          </form>
        )}
      </Dialog.Root>
    </div>
  );
}
