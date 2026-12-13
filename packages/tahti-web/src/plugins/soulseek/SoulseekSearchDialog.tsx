import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Dialog, Input, Meter } from '@tahti-player/ui';

import type {
  NativeSoulseek,
  NativeSoulseekSearchResult,
} from '../../lib/native-library/soulseek';
import { formatBytes } from '../../lib/storageFormat';
import {
  soulseekDisplayUser,
  soulseekFileName,
  soulseekTransferError,
} from './index';

const MAX_SHOWN = 100;

type Download = {
  id: string;
  key: string;
  received: number;
  total: number;
};

const resultKey = (result: NativeSoulseekSearchResult) =>
  `${result.username}\n${result.filename}`;

const codeOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

/** Free upload slots first, then the shortest queue, then the fastest peer. */
export function rankSoulseekResults(
  results: NativeSoulseekSearchResult[],
): NativeSoulseekSearchResult[] {
  return [...results].sort(
    (a, b) =>
      Number(b.freeSlot) - Number(a.freeSlot) ||
      a.queue - b.queue ||
      b.speed - a.speed,
  );
}

type Props = {
  soulseek: NativeSoulseek;
  onClose: () => void;
};

export function SoulseekSearchDialog({ soulseek, onClose }: Props) {
  const { t } = useTranslation(['web', 'settings']);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<NativeSoulseekSearchResult[] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [download, setDownload] = useState<Download | null>(null);
  const downloadId = useRef<string | null>(null);

  useEffect(
    () =>
      soulseek.onDownloadProgress?.((progress) => {
        if (progress.id !== downloadId.current) {
          return;
        }
        setDownload((current) =>
          current && current.id === progress.id
            ? { ...current, received: progress.received, total: progress.total }
            : current,
        );
      }),
    [soulseek],
  );

  const errorCopy = (code: string) => {
    const mapped = soulseekTransferError(code);
    return t(`settings:soulseekCard.${mapped.key}`, { detail: mapped.detail });
  };

  const onSearch = () => {
    if (!soulseek.search || searching || download) {
      return;
    }
    setSearching(true);
    setError(null);
    soulseek
      .search(query)
      .then(
        (found) => setResults(rankSoulseekResults(found).slice(0, MAX_SHOWN)),
        (failure: unknown) => setError(errorCopy(codeOf(failure))),
      )
      .finally(() => setSearching(false));
  };

  const onDownload = (result: NativeSoulseekSearchResult) => {
    if (!soulseek.download || download) {
      return;
    }
    const id = crypto.randomUUID();
    const name = soulseekFileName(result.filename);
    downloadId.current = id;
    setDownload({ id, key: resultKey(result), received: 0, total: 0 });
    soulseek
      .download({ id, username: result.username, filename: result.filename })
      .then(
        (done) => {
          const failed = done.import.errors[0];
          if (failed) {
            toast.error(
              t('settings:soulseekCard.search.notImported', {
                name,
                detail: failed.error,
              }),
            );
          } else {
            toast.success(t('settings:soulseekCard.search.added', { name }));
          }
        },
        (failure: unknown) => {
          const code = codeOf(failure);
          if (code === 'cancelled') {
            toast.info(t('settings:soulseekCard.search.cancelled'));
          } else {
            toast.error(errorCopy(code));
          }
        },
      )
      .finally(() => {
        downloadId.current = null;
        setDownload(null);
      });
  };

  const onCancel = () => {
    if (download) {
      void soulseek.cancelDownload?.(download.id);
    }
  };

  const rows = results ?? [];

  return (
    <Dialog.Root isOpen onClose={onClose} className="max-w-2xl">
      <Dialog.Title>{t('settings:soulseekCard.search.title')}</Dialog.Title>
      <Dialog.Description>
        {t('settings:soulseekCard.search.description')}
      </Dialog.Description>
      <form
        className="mt-4 flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onSearch();
        }}
      >
        <div className="min-w-0 flex-1">
          <Input
            type="search"
            label={t('settings:soulseekCard.search.query')}
            placeholder={t('settings:soulseekCard.search.queryPlaceholder')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            data-testid="soulseek-query"
          />
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={searching || Boolean(download) || query.trim().length < 3}
        >
          {searching
            ? t('settings:soulseekCard.search.searching')
            : t('settings:soulseekCard.search.submit')}
        </Button>
      </form>
      <div role="status" className="mt-3 text-sm">
        {error ? (
          <p className="text-accent-red-strong">{error}</p>
        ) : results && !searching ? (
          <p className="text-foreground-secondary">
            {rows.length === 0
              ? t('settings:soulseekCard.search.noResults')
              : t('settings:soulseekCard.search.resultCount', {
                  count: rows.length,
                })}
          </p>
        ) : null}
      </div>
      {rows.length > 0 ? (
        <ul className="mt-2 flex max-h-96 flex-col gap-1 overflow-y-auto">
          {rows.map((result) => {
            const key = resultKey(result);
            const name = soulseekFileName(result.filename);
            const active = download?.key === key;
            return (
              <li
                key={key}
                className="bg-background-secondary flex items-center gap-3 rounded-md px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm" title={result.filename}>
                    {name}
                  </p>
                  <p className="text-foreground-secondary truncate text-xs">
                    {t('settings:soulseekCard.search.details', {
                      user:
                        soulseekDisplayUser(result.username) ??
                        t('settings:soulseekCard.search.unknownUser'),
                      size: formatBytes(result.size),
                    })}
                  </p>
                  {active ? (
                    <div className="mt-1 flex items-center gap-2">
                      <Meter
                        className="flex-1"
                        value={download.received}
                        max={download.total}
                      />
                      <span className="text-foreground-secondary text-xs">
                        {download.total > 0
                          ? t('settings:soulseekCard.search.progress', {
                              percent: Math.floor(
                                (download.received / download.total) * 100,
                              ),
                            })
                          : t('settings:soulseekCard.search.waiting')}
                      </span>
                    </div>
                  ) : null}
                </div>
                {active ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={onCancel}
                    aria-label={t(
                      'settings:soulseekCard.search.cancelDownload',
                      {
                        name,
                      },
                    )}
                  >
                    {t('settings:soulseekCard.search.cancel')}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={Boolean(download) || !soulseek.download}
                    onClick={() => onDownload(result)}
                    aria-label={t('settings:soulseekCard.search.downloadFile', {
                      name,
                    })}
                  >
                    {t('settings:soulseekCard.search.download')}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
      <Dialog.Actions>
        <Dialog.Close>{t('settings:soulseekCard.close')}</Dialog.Close>
      </Dialog.Actions>
    </Dialog.Root>
  );
}
