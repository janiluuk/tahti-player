import { useEffect, useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Badge, Button, FilterBar, InlineLoader } from '@tahti-player/ui';

import {
  fetchMemberRegister,
  type MemberRegisterRow,
} from '../../../../api/admin/admin-member-register';
import { ListingDate } from '../../../../components/ListingDate';
import { PageEmpty, PageError } from '../../../../components/PageStates';
import { adminT } from '../../../../lib/webT';
import { CollapsibleRecord } from '../tabs/MeetingRecordPanels';

const STATUS_COLORS: Record<string, 'green' | 'yellow' | 'red' | 'secondary'> =
  {
    ACTIVE: 'green',
    PAST_DUE: 'yellow',
    PENDING_PAYMENT: 'yellow',
    CANCELLED: 'red',
    EXPIRED: 'red',
  };

function statusLabel(
  status: string | null,
  t: TFunction<['web', 'admin']>,
): string {
  if (!status) {
    return t('admin:listenAdminStringsBatch37.noMembership');
  }
  const text = status.toLowerCase().replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The member register, searchable by name, username or member number.
 * Emails stay in the CSV export; the list shows names only. */
export function MemberRegisterPanel() {
  const { t } = useTranslation(['web', 'admin']);
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<MemberRegisterRow[] | null>(null);
  const [query, setQuery] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || rows !== null) {
      return;
    }
    void fetchMemberRegister().then((result) => {
      if (!result.ok) {
        setLoadError(result.error);
        setRows([]);
        return;
      }
      setLoadError(null);
      setRows(result.data);
    });
  }, [open, rows]);

  const q = query.trim().toLowerCase();
  const shown = (rows ?? []).filter(
    (row) =>
      !q ||
      row.displayName.toLowerCase().includes(q) ||
      row.username.toLowerCase().includes(q) ||
      String(row.memberNumber ?? '') === q,
  );

  return (
    <CollapsibleRecord
      label={
        rows
          ? t('admin:adminBatch30i.memberRegisterCount', { count: rows.length })
          : t('admin:adminBatch30i.memberRegister')
      }
      open={open}
      onToggle={() => setOpen((value) => !value)}
    >
      {rows === null ? (
        <InlineLoader
          label={t('admin:memberRegisterPanel.loading')}
          textSize="xs"
        />
      ) : loadError && rows.length === 0 ? (
        <PageError
          title={t('admin:loadErrors.couldNotLoadTheMemberRegister')}
          description={loadError}
          onRetry={() => setRows(null)}
        />
      ) : (
        <div className="flex flex-col gap-2">
          <FilterBar
            searchValue={query}
            onSearchChange={setQuery}
            searchFieldLabel={t('admin:memberRegisterPanel.findAMember')}
            searchPlaceholder={t(
              'admin:memberRegisterPanel.nameUsernameOrMemberNumber',
            )}
          />
          {shown.length === 0 ? (
            <PageEmpty
              title={t('admin:empties.noMemberMatches')}
              action={
                q ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setQuery('')}
                  >
                    {t('admin:memberRegisterPanel.clearFilters')}
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ul className="divide-border divide-y text-sm">
              {shown.map((row) => (
                <li
                  key={row.username}
                  className="flex flex-wrap items-center justify-between gap-2 py-1.5"
                >
                  <span>
                    <span className="text-foreground-secondary mr-2 text-xs">
                      #{row.memberNumber ?? '—'}
                    </span>
                    <span className="font-medium">{row.displayName}</span>
                    <span className="text-foreground-secondary ml-1.5 text-xs">
                      @{row.username}
                      {row.memberSince ? (
                        <>
                          {` · ${adminT()('admin:adminBatch30k.memberSince')} `}
                          <ListingDate value={row.memberSince} />
                        </>
                      ) : null}
                    </span>
                  </span>
                  <Badge
                    variant="pill"
                    color={
                      STATUS_COLORS[row.membershipStatus ?? ''] ?? 'secondary'
                    }
                  >
                    {statusLabel(row.membershipStatus, t)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </CollapsibleRecord>
  );
}
