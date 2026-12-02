import { DownloadIcon, PlusIcon, XIcon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  ButtonAnchor,
  InlineError,
  Input,
  SaveButton,
  Select,
  Tooltip,
} from '@tahti-player/ui';

import {
  adminLedgerExportCsvUrl,
  createLedgerEntry,
  isLedgerOutflow,
  LEDGER_CATEGORIES,
  ledgerYears,
  type AdminLedgerEntry,
} from '../../../api/admin';
import { PageEmpty } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { ledgerCategoryLabel } from '../../../lib/ledgerCategory';
import { dateLocaleTag } from '../../../lib/locale';

export function formatEur(cents: number): string {
  return `€${(cents / 100).toLocaleString('fi-FI', { minimumFractionDigits: 2 })}`;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function currentMonth(now = new Date()): { start: string; end: string } {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  return {
    start: isoDate(new Date(Date.UTC(year, month, 1))),
    end: isoDate(new Date(Date.UTC(year, month + 1, 0))),
  };
}

function LedgerEntryForm({ onSaved }: { onSaved: () => void }) {
  const { t } = useTranslation(['web', 'admin']);
  const month = currentMonth();
  const [category, setCategory] = useState<string>(LEDGER_CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [externalRef, setExternalRef] = useState('');
  const [periodStart, setPeriodStart] = useState(month.start);
  const [periodEnd, setPeriodEnd] = useState(month.end);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="border-border mb-4 flex flex-col gap-3 border-b pb-4"
      onSubmit={(event) => {
        event.preventDefault();
        const eur = Number(amount.replace(',', '.'));
        setSaving(true);
        setError(null);
        void createLedgerEntry({
          category,
          amountCents: Number.isFinite(eur) ? Math.round(eur * 100) : NaN,
          description,
          externalRef,
          periodStart,
          periodEnd,
        }).then((result) => {
          setSaving(false);
          if (!result.ok) {
            setError(result.error);
            return;
          }
          onSaved();
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label={t('admin:ledger.category')}
          value={category}
          onValueChange={setCategory}
          options={LEDGER_CATEGORIES.map((ledgerCategory) => ({
            id: ledgerCategory,
            label: ledgerCategoryLabel(ledgerCategory),
          }))}
        />
        <Input
          label={t('admin:ledger.amount')}
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          description={
            isLedgerOutflow(category)
              ? t('admin:ledgerPanelStates.recordedAsACost')
              : t('admin:ledgerPanelStates.recordedAsIncome')
          }
        />
        <Input
          type="date"
          label={t('admin:ledger.periodStart')}
          value={periodStart}
          onChange={(event) => setPeriodStart(event.target.value)}
        />
        <Input
          type="date"
          label={t('admin:ledger.periodEnd')}
          value={periodEnd}
          onChange={(event) => setPeriodEnd(event.target.value)}
        />
      </div>
      <Input
        label={t('admin:ledger.description')}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <Input
        label={t('admin:ledger.referenceOptional')}
        description={t('admin:ledger.invoiceOrBankReference')}
        value={externalRef}
        onChange={(event) => setExternalRef(event.target.value)}
      />
      {error ? <InlineError>{error}</InlineError> : null}
      <div>
        <SaveButton
          size="sm"
          disabled={!amount.trim() || !description.trim()}
          saving={saving}
          label={t('admin:ledger.saveEntry')}
          type="submit"
        />
      </div>
    </form>
  );
}

export function LedgerPanel({
  entries,
  year,
  onYearChange,
  onChanged,
}: {
  entries: AdminLedgerEntry[];
  year: number;
  onYearChange: (year: number) => void;
  onChanged: () => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  const [showForm, setShowForm] = useState(false);

  return (
    <StudioPanel
      title={t('admin:ledger.ledgerEntries')}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Select
            label={t('admin:ledger.year')}
            value={String(year)}
            onValueChange={(value) => onYearChange(Number(value))}
            options={ledgerYears().map((option) => ({
              id: String(option),
              label: String(option),
            }))}
            className="w-28"
          />
          <ButtonAnchor
            href={adminLedgerExportCsvUrl(year)}
            download
            size="sm"
            variant="secondary"
          >
            <DownloadIcon size={14} aria-hidden className="mr-1.5" />
            {t('admin:ledger.exportCsv')}
          </ButtonAnchor>
          <Tooltip
            content={
              showForm
                ? t('admin:ledgerPanelStates.cancelEntry')
                : t('admin:ledgerPanelStates.addEntry')
            }
            side="top"
          >
            <Button
              variant="secondary"
              size="icon-sm"
              onClick={() => setShowForm((v) => !v)}
              aria-label={
                showForm
                  ? t('admin:ledgerPanelStates.cancelEntry')
                  : t('admin:ledgerPanelStates.addEntry')
              }
            >
              {showForm ? (
                <XIcon size={16} aria-hidden />
              ) : (
                <PlusIcon size={16} aria-hidden />
              )}
            </Button>
          </Tooltip>
        </div>
      }
    >
      {showForm && (
        <LedgerEntryForm
          onSaved={() => {
            setShowForm(false);
            onChanged();
          }}
        />
      )}

      {entries.length === 0 ? (
        <PageEmpty
          title={t('admin:ledgerPanelLabels.noLedgerEntriesForYear', { year })}
        />
      ) : (
        <ul className="divide-border divide-y">
          {entries.map((entry) => {
            const outflow = isLedgerOutflow(entry.category);
            return (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{entry.description}</div>
                  <div className="text-foreground-secondary text-xs">
                    {ledgerCategoryLabel(entry.category)} ·{' '}
                    {new Date(entry.createdAt).toLocaleDateString(
                      dateLocaleTag(),
                    )}
                    {entry.externalRef ? ` · ${entry.externalRef}` : ''}
                  </div>
                </div>
                <div
                  className={`text-sm font-medium ${outflow ? 'text-accent-red-strong' : 'text-accent-green-strong'}`}
                >
                  {outflow ? '−' : '+'}
                  {formatEur(Math.abs(entry.amountCents))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </StudioPanel>
  );
}
