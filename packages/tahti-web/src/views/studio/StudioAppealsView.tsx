import { useSearch } from '@tanstack/react-router';
import { SendIcon } from 'lucide-react';
import { useId, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  InlineError,
  Select,
  Textarea,
  ViewShell,
} from '@tahti-player/ui';

import {
  fetchMyPatternFraudAppeals,
  filePatternFraudAppeal,
  isAppealClosed,
  isPatternFraudCode,
  PATTERN_FRAUD_CODES,
  type PatternFraudAppeal,
  type PatternFraudAppealStatus,
  type PatternFraudCode,
} from '../../api/pattern-fraud-appeals';
import { ListingDate } from '../../components/ListingDate';
import { PageEmpty, PageLoading } from '../../components/PageStates';
import { StudioGate } from '../../components/StudioGate';
import { StudioPanel } from '../../components/StudioPanel';
import { apiResult, useSnapshotFetch } from '../../lib/useSnapshotFetch';

const STATUS_COLOR = {
  OPEN: 'yellow',
  REVIEWING: 'cyan',
  ACTIONED: 'green',
  DISMISSED: 'secondary',
} as const satisfies Record<PatternFraudAppealStatus, string>;

const MAX_BODY = 4000;

function AppealForm({
  initialCode,
  openCodes,
  onFiled,
}: {
  initialCode: PatternFraudCode;
  openCodes: Set<PatternFraudCode>;
  onFiled: () => void;
}) {
  const { t } = useTranslation('studio');
  const bodyId = useId();
  const [code, setCode] = useState<PatternFraudCode>(initialCode);
  const [body, setBody] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const alreadyOpen = openCodes.has(code);

  const submit = () => {
    if (!body.trim() || alreadyOpen) {
      return;
    }
    setPending(true);
    setError(null);
    void filePatternFraudAppeal({ code, body }).then((result) => {
      setPending(false);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBody('');
      setSent(true);
      onFiled();
    });
  };

  return (
    <StudioPanel title={t('studioAppeals.formTitle')}>
      <div className="flex flex-col gap-3">
        <Select
          label={t('studioAppeals.codeLabel')}
          value={code}
          onValueChange={(value) => {
            if (isPatternFraudCode(value)) {
              setCode(value);
              setSent(false);
            }
          }}
          options={PATTERN_FRAUD_CODES.map((id) => ({
            id,
            label: t(`studioAppeals.codes.${id}`),
          }))}
          className="max-w-md"
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={bodyId} className="text-sm font-medium">
            {t('studioAppeals.bodyLabel')}
          </label>
          <Textarea
            id={bodyId}
            rows={6}
            maxLength={MAX_BODY}
            value={body}
            placeholder={t('studioAppeals.bodyPlaceholder')}
            onChange={(event) => {
              setBody(event.target.value);
              setSent(false);
            }}
          />
        </div>
        {alreadyOpen ? (
          <p className="text-foreground-secondary text-sm" role="status">
            {t('studioAppeals.alreadyOpen')}
          </p>
        ) : null}
        {sent ? (
          <p className="text-sm" role="status" data-testid="appeal-sent">
            {t('studioAppeals.sent')}
          </p>
        ) : null}
        {error ? <InlineError>{error}</InlineError> : null}
        <div>
          <Button
            className="gap-1.5"
            disabled={pending || !body.trim() || alreadyOpen}
            onClick={submit}
          >
            <SendIcon size={15} aria-hidden />
            {t('studioAppeals.submit')}
          </Button>
        </div>
      </div>
    </StudioPanel>
  );
}

function AppealRow({ appeal }: { appeal: PatternFraudAppeal }) {
  const { t } = useTranslation('studio');
  return (
    <li className="flex flex-col gap-1.5 py-3" data-testid="my-appeal">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">
          {t(`studioAppeals.codes.${appeal.code}`)}
        </span>
        <Badge variant="pill" color={STATUS_COLOR[appeal.status]}>
          {t(`studioAppeals.status.${appeal.status}`)}
        </Badge>
        <span className="text-foreground-secondary text-xs">
          <ListingDate value={appeal.createdAt} />
        </span>
      </div>
      <p className="text-foreground-secondary text-sm whitespace-pre-wrap">
        {appeal.body}
      </p>
      {isAppealClosed(appeal.status) && appeal.resolutionNote ? (
        <p className="text-sm">
          <span className="font-medium">{t('studioAppeals.boardNote')}</span>{' '}
          {appeal.resolutionNote}
        </p>
      ) : null}
    </li>
  );
}

/** Where an artist answers a pattern-fraud flag on their downloads: pick
 * the flag the notice named, say what happened, and follow the board's
 * decision. */
export function StudioAppealsView() {
  const { t } = useTranslation('studio');
  const search = useSearch({ strict: false }) as { code?: unknown };
  const initialCode = isPatternFraudCode(search.code)
    ? search.code
    : PATTERN_FRAUD_CODES[0];
  const snapshot = useSnapshotFetch<PatternFraudAppeal[]>(
    'studio-appeals',
    async () => apiResult(await fetchMyPatternFraudAppeals()),
  );
  const appeals = snapshot.data ?? [];
  const openCodes = new Set(
    appeals
      .filter((appeal) => !isAppealClosed(appeal.status))
      .map((appeal) => appeal.code),
  );

  return (
    <StudioGate>
      <div className="studio-page-layout mx-auto flex max-w-3xl flex-col gap-4 px-1 py-2">
        <ViewShell
          title={t('studioAppeals.title')}
          subtitle={t('studioAppeals.subtitle')}
          classes={{ root: 'px-0 pt-0', content: 'gap-4' }}
        >
          <AppealForm
            key={initialCode}
            initialCode={initialCode}
            openCodes={openCodes}
            onFiled={snapshot.retry}
          />
          <StudioPanel title={t('studioAppeals.listTitle')}>
            {snapshot.loading ? (
              <PageLoading label={t('studioAppeals.loading')} />
            ) : appeals.length === 0 ? (
              <PageEmpty title={t('studioAppeals.empty')} />
            ) : (
              <ul className="divide-border divide-y">
                {appeals.map((appeal) => (
                  <AppealRow key={appeal.id} appeal={appeal} />
                ))}
              </ul>
            )}
          </StudioPanel>
        </ViewShell>
      </div>
    </StudioGate>
  );
}
