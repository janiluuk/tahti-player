import { CheckCircle2Icon, RadioIcon, XCircleIcon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation, type ParseKeys } from '@tahti-player/i18n';
import { Badge, Button, ImageReveal, Loader, Textarea } from '@tahti-player/ui';

import {
  approveRadioStationSuggestion,
  fetchAdminRadioStationSuggestions,
  rejectRadioStationSuggestion,
  type AdminRadioStationSuggestion,
  type AdminRadioStationSuggestionStatus,
} from '../../../../api/admin';
import { PageEmpty, PageLoading } from '../../../../components/PageStates';
import { StudioPanel } from '../../../../components/StudioPanel';
import { apiResult, useSnapshotFetch } from '../../../../lib/useSnapshotFetch';
import { adminT, webT } from '../../../../lib/webT';

function statusBadge(status: AdminRadioStationSuggestionStatus): {
  labelKey: ParseKeys<['web', 'admin']>;
  color: 'green' | 'red' | 'orange';
} {
  if (status === 'APPROVED') {
    return {
      labelKey: 'admin:uiStringsBatch41.statusApproved',
      color: 'green',
    };
  }
  if (status === 'REJECTED') {
    return { labelKey: 'admin:uiStringsBatch41.statusRejected', color: 'red' };
  }
  return { labelKey: 'admin:uiStringsBatch41.statusPending', color: 'orange' };
}

/** Radio station suggestions tab — ported as-is from the standalone
 * `/admin/radio-station-suggestions` route (see AdminOrphanPagesView). */
export function RadioStationSuggestionsTab() {
  const { t } = useTranslation(['web', 'admin']);
  const snapshot = useSnapshotFetch<AdminRadioStationSuggestion[]>(
    'admin-radio-station-suggestions',
    async () => apiResult(await fetchAdminRadioStationSuggestions()),
  );
  const items = snapshot.data ?? [];
  const { loading, retry: reload } = snapshot;
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <p className="text-foreground-secondary text-sm">
        {t(
          'admin:radioStationSuggestionsTabText.listenerSuggestedInternetRadioStations',
        )}
      </p>

      {msg && (
        <p className="text-foreground-secondary text-sm" role="status">
          {msg}
        </p>
      )}

      {loading ? (
        <StudioPanel>
          <PageLoading label={t('admin:loading.loadingStationSuggestions')} />
        </StudioPanel>
      ) : items.length === 0 ? (
        <StudioPanel>
          <PageEmpty title={t('admin:empties.noStationSuggestions')} />
        </StudioPanel>
      ) : (
        <StudioPanel>
          <ul className="divide-border divide-y">
            {items.map((row) => (
              <li
                key={row.id}
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0"
              >
                <div className="flex items-start gap-3">
                  <div className="bg-surface-secondary flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg">
                    <ImageReveal
                      src={row.logoUrl ?? undefined}
                      alt=""
                      className="size-full"
                      placeholder={
                        <RadioIcon
                          size={22}
                          className="text-foreground-secondary"
                          aria-hidden
                        />
                      }
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-bold">{row.name}</h2>
                    <p className="text-foreground-secondary text-sm">
                      {row.language}
                      {row.bitrateKbps != null
                        ? ` · ${row.bitrateKbps}kbps`
                        : ''}
                      {' · '}
                      {row.submitter?.displayName ??
                        t('admin:listenAdminStringsBatch37.unknownSubmitter')}
                    </p>
                    <p className="text-foreground-secondary mt-1 font-mono text-xs break-all">
                      {row.streamUrl}
                    </p>
                  </div>
                  <Badge
                    variant="pill"
                    color={statusBadge(row.status).color}
                    className="shrink-0"
                  >
                    {t(statusBadge(row.status).labelKey)}
                  </Badge>
                </div>

                {row.status === 'PENDING' && (
                  <form
                    className="flex flex-col gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      setBusyId(row.id);
                      void approveRadioStationSuggestion(row.id).then((r) => {
                        setBusyId(null);
                        if (!r.ok) {
                          setMsg(r.error);
                        } else {
                          setMsg(
                            webT()('strings50n.stationApproved', {
                              name: row.name,
                            }),
                          );
                          reload();
                        }
                      });
                    }}
                  >
                    <Textarea
                      label={t(
                        'admin:radioStationSuggestionsTabText.noteToTheListenerOptional',
                      )}
                      tone="secondary"
                      value={notes[row.id] ?? ''}
                      onChange={(e) =>
                        setNotes((prev) => ({
                          ...prev,
                          [row.id]: e.target.value,
                        }))
                      }
                      rows={2}
                      submitOnModEnter
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="submit"
                        size="sm"
                        disabled={busyId === row.id}
                      >
                        {busyId === row.id ? (
                          <Loader
                            size="inline"
                            shape="circle"
                            className="mr-1.5"
                          />
                        ) : (
                          <CheckCircle2Icon
                            size={14}
                            aria-hidden
                            className="mr-1.5"
                          />
                        )}
                        {adminT()('admin:adminBatch30k.approve')}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="text"
                        disabled={busyId === row.id}
                        onClick={() => {
                          setBusyId(row.id);
                          void rejectRadioStationSuggestion(
                            row.id,
                            notes[row.id],
                          ).then((r) => {
                            setBusyId(null);
                            if (!r.ok) {
                              setMsg(r.error);
                            } else {
                              setMsg(
                                webT()('strings50n.stationRejected', {
                                  name: row.name,
                                }),
                              );
                              reload();
                            }
                          });
                        }}
                      >
                        {busyId === row.id ? (
                          <Loader
                            size="inline"
                            shape="circle"
                            className="mr-1.5"
                          />
                        ) : (
                          <XCircleIcon
                            size={14}
                            aria-hidden
                            className="mr-1.5"
                          />
                        )}
                        {adminT()('admin:adminBatch30k.reject')}
                      </Button>
                    </div>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </StudioPanel>
      )}
    </div>
  );
}
