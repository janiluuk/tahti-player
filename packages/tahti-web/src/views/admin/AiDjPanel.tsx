import { CheckIcon, PlayIcon, RotateCcwIcon, XIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  Input,
  SegmentedControl,
  Select,
  Textarea,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import {
  fetchAiDjSegments,
  fetchAiDjSettings,
  fetchAiDjTemplates,
  resetAiDjTemplate,
  reviewAiDjSegment,
  saveAiDjTemplate,
  updateAiDjSettings,
  type AiDjLanguage,
  type AiDjPromptTemplate,
  type AiDjSegment,
  type AiDjSegmentCounts,
  type AiDjSegmentKind,
  type AiDjSegmentStatus,
  type AiDjSettings,
  type AiDjSettingsPatch,
} from '../../api/ai-dj';
import { ListingDate } from '../../components/ListingDate';
import { PageEmpty, PageError, PageLoading } from '../../components/PageStates';
import { StudioPanel } from '../../components/StudioPanel';
import { usePlayerStore } from '../../stores/playerStore';

const KINDS: AiDjSegmentKind[] = [
  'TRACK_INTRO',
  'ARTIST_FACT',
  'NEW_RELEASES',
  'EVENTS',
  'STATION_ID',
  'REQUEST',
];

const STATUS_FILTERS: AiDjSegmentStatus[] = [
  'PENDING_REVIEW',
  'APPROVED',
  'FAILED',
  'REJECTED',
];

function useKindLabel() {
  const { t } = useTranslation('web');
  return (kind: AiDjSegmentKind) => t(`aiDj.kind.${kind}`);
}

function SettingsSection({
  settings,
  onChange,
}: {
  settings: AiDjSettings;
  onChange: (patch: AiDjSettingsPatch) => void;
}) {
  const { t } = useTranslation('web');
  const toggleIn = <T extends string>(list: T[], value: T, on: boolean) =>
    on ? [...new Set([...list, value])] : list.filter((v) => v !== value);

  return (
    <StudioPanel
      title={t('aiDj.settingsTitle')}
      description={t('aiDj.settingsDescription')}
    >
      <div className="flex flex-col gap-5">
        {!settings.backendConfigured && (
          <p
            role="status"
            className="border-border bg-background-secondary rounded-md border p-3 text-sm"
          >
            {t('aiDj.backendMissing')}
          </p>
        )}
        <Toggle
          label={t('aiDj.enabled')}
          description={t('aiDj.enabledHelp')}
          checked={settings.enabled}
          onChange={(enabled) => onChange({ enabled })}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-bold">
            {t('aiDj.stations')}
          </legend>
          {settings.availableStations.map((station) => (
            <Checkbox
              key={station.slug}
              label={station.name}
              checked={settings.stationSlugs.includes(station.slug)}
              onChange={(on) =>
                onChange({
                  stationSlugs: toggleIn(
                    settings.stationSlugs,
                    station.slug,
                    on,
                  ),
                })
              }
            />
          ))}
        </fieldset>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold">{t('aiDj.chattiness')}</span>
          <SegmentedControl
            aria-label={t('aiDj.chattiness')}
            options={[
              { id: '0', label: t('aiDj.chattinessQuiet') },
              { id: '1', label: t('aiDj.chattinessNormal') },
              { id: '2', label: t('aiDj.chattinessChatty') },
            ]}
            value={String(settings.chattiness) as '0' | '1' | '2'}
            onChange={(id) =>
              onChange({ chattiness: Number(id) as AiDjSettings['chattiness'] })
            }
          />
          <p className="text-foreground-secondary text-xs">
            {t('aiDj.chattinessHelp')}
          </p>
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-bold">
            {t('aiDj.languages')}
          </legend>
          {(['en', 'fi'] as const).map((language) => (
            <Checkbox
              key={language}
              label={t(`aiDj.language.${language}`)}
              checked={settings.languages.includes(language)}
              onChange={(on) => {
                const next = toggleIn(settings.languages, language, on);
                if (next.length > 0) {
                  onChange({ languages: next });
                }
              }}
            />
          ))}
          <p className="text-foreground-secondary text-xs">
            {t('aiDj.finnishReviewed')}
          </p>
        </fieldset>
        <Toggle
          label={t('aiDj.requireReview')}
          description={t('aiDj.requireReviewHelp')}
          checked={settings.requireReview}
          onChange={(requireReview) => onChange({ requireReview })}
        />
        <Toggle
          label={t('aiDj.requestsOpen')}
          description={t('aiDj.requestsOpenHelp')}
          checked={settings.requestsOpen}
          onChange={(requestsOpen) => onChange({ requestsOpen })}
        />
      </div>
    </StudioPanel>
  );
}

function RejectDialog({
  segment,
  onClose,
  onRejected,
}: {
  segment: AiDjSegment | null;
  onClose: () => void;
  onRejected: () => void;
}) {
  const { t } = useTranslation('web');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => setReason(''), [segment?.id]);

  return (
    <Dialog
      isOpen={segment != null}
      onClose={onClose}
      title={t('aiDj.rejectTitle')}
      description={segment?.text}
      actions={
        <>
          <Button variant="text" onClick={onClose}>
            {t('aiDj.cancel')}
          </Button>
          <Button
            disabled={!reason.trim() || busy}
            onClick={async () => {
              if (!segment) {
                return;
              }
              setBusy(true);
              const res = await reviewAiDjSegment(
                segment.id,
                'reject',
                reason.trim(),
              );
              setBusy(false);
              if (!res.ok) {
                toast.error(res.error);
                return;
              }
              onRejected();
            }}
          >
            {t('aiDj.reject')}
          </Button>
        </>
      }
    >
      <Input
        label={t('aiDj.rejectReason')}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={300}
      />
    </Dialog>
  );
}

function SegmentRow({
  segment,
  onApprove,
  onReject,
}: {
  segment: AiDjSegment;
  onApprove: () => void;
  onReject: () => void;
}) {
  const { t } = useTranslation('web');
  const kindLabel = useKindLabel();
  const play = usePlayerStore((s) => s.play);
  const canReview =
    segment.status === 'PENDING_REVIEW' || segment.status === 'FAILED';

  return (
    <li className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge variant="pill" color="purple">
          {kindLabel(segment.kind)}
        </Badge>
        <Badge variant="pill" color="secondary">
          {segment.language.toUpperCase()}
        </Badge>
        {segment.targetSoundTitle && (
          <span className="text-foreground-secondary">
            {t('aiDj.before', { title: segment.targetSoundTitle })}
          </span>
        )}
        <ListingDate
          value={segment.createdAt}
          className="text-foreground-secondary ml-auto"
        />
      </div>
      <p className="text-sm">{segment.text || t('aiDj.noScript')}</p>
      {segment.rejectReason && (
        <p className="text-accent-red-strong text-xs">
          {segment.status === 'FAILED'
            ? t('aiDj.failedBecause', { reason: segment.rejectReason })
            : t('aiDj.rejectedBecause', { reason: segment.rejectReason })}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {segment.audioUrl && (
          <Tooltip content={t('aiDj.preview')} side="top">
            <Button
              size="icon-sm"
              variant="text"
              aria-label={t('aiDj.preview')}
              onClick={() =>
                play({
                  id: `ai-dj:${segment.id}`,
                  kind: 'sound',
                  title: `AI DJ · ${kindLabel(segment.kind)}`,
                  artist: 'Tahti AI DJ',
                  streamUrl: segment.audioUrl!,
                  protocol: 'https',
                })
              }
            >
              <PlayIcon size={16} aria-hidden />
            </Button>
          </Tooltip>
        )}
        {segment.status === 'APPROVED' && (
          <span className="text-foreground-secondary text-xs">
            {segment.renderStatus === 'READY'
              ? t('aiDj.voiced')
              : segment.renderStatus === 'ERROR'
                ? t('aiDj.voiceFailed')
                : t('aiDj.waitingForVoice')}
          </span>
        )}
        {canReview && segment.status !== 'FAILED' && (
          <Button size="sm" onClick={onApprove}>
            <CheckIcon size={14} aria-hidden className="mr-1.5" />
            {t('aiDj.approve')}
          </Button>
        )}
        {canReview && (
          <Button size="sm" variant="text" onClick={onReject}>
            <XIcon size={14} aria-hidden className="mr-1.5" />
            {t('aiDj.reject')}
          </Button>
        )}
      </div>
    </li>
  );
}

function ReviewSection() {
  const { t } = useTranslation('web');
  const [status, setStatus] = useState<AiDjSegmentStatus>('PENDING_REVIEW');
  const [segments, setSegments] = useState<AiDjSegment[] | null>(null);
  const [counts, setCounts] = useState<AiDjSegmentCounts | null>(null);
  const [error, setError] = useState(false);
  const [rejecting, setRejecting] = useState<AiDjSegment | null>(null);

  const load = useCallback(async () => {
    const res = await fetchAiDjSegments(status);
    setError(!res.data);
    setSegments(res.data?.segments ?? []);
    setCounts(res.data?.counts ?? null);
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <StudioPanel
      title={t('aiDj.reviewTitle')}
      description={t('aiDj.reviewDescription')}
    >
      <SegmentedControl
        aria-label={t('aiDj.reviewFilter')}
        className="mb-4"
        options={STATUS_FILTERS.map((id) => ({
          id,
          label: `${t(`aiDj.status.${id}`)}${counts ? ` (${counts[id]})` : ''}`,
        }))}
        value={status}
        onChange={setStatus}
      />
      {error ? (
        <PageError title={t('aiDj.loadFailed')} onRetry={() => void load()} />
      ) : !segments ? (
        <PageLoading label={t('aiDj.loading')} />
      ) : segments.length === 0 ? (
        <PageEmpty title={t('aiDj.emptyQueue')} />
      ) : (
        <ul className="divide-border divide-y">
          {segments.map((segment) => (
            <SegmentRow
              key={segment.id}
              segment={segment}
              onApprove={async () => {
                const res = await reviewAiDjSegment(segment.id, 'approve');
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(t('aiDj.approved'));
                void load();
              }}
              onReject={() => setRejecting(segment)}
            />
          ))}
        </ul>
      )}
      <RejectDialog
        segment={rejecting}
        onClose={() => setRejecting(null)}
        onRejected={() => {
          setRejecting(null);
          toast.success(t('aiDj.rejected'));
          void load();
        }}
      />
    </StudioPanel>
  );
}

function TemplatesSection() {
  const { t } = useTranslation('web');
  const kindLabel = useKindLabel();
  const [templates, setTemplates] = useState<AiDjPromptTemplate[] | null>(null);
  const [kind, setKind] = useState<AiDjSegmentKind>('TRACK_INTRO');
  const [language, setLanguage] = useState<AiDjLanguage>('en');
  const [body, setBody] = useState('');
  const [tone, setTone] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetchAiDjTemplates();
    setTemplates(res.data);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const current = templates?.find(
    (tpl) => tpl.kind === kind && tpl.language === language,
  );

  useEffect(() => {
    setBody(current?.body ?? '');
    setTone(current?.tone ?? '');
  }, [current]);

  if (!templates) {
    return (
      <StudioPanel title={t('aiDj.templatesTitle')}>
        <PageLoading label={t('aiDj.loading')} />
      </StudioPanel>
    );
  }

  const missingFacts = !body.includes('{facts}');

  return (
    <StudioPanel
      title={t('aiDj.templatesTitle')}
      description={t('aiDj.templatesDescription')}
    >
      <div className="flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label={t('aiDj.segmentKind')}
            options={KINDS.map((id) => ({ id, label: kindLabel(id) }))}
            value={kind}
            onValueChange={(v) => setKind(v as AiDjSegmentKind)}
          />
          <Select
            label={t('aiDj.languageLabel')}
            options={[
              { id: 'en', label: t('aiDj.language.en') },
              { id: 'fi', label: t('aiDj.language.fi') },
            ]}
            value={language}
            onValueChange={(v) => setLanguage(v as AiDjLanguage)}
          />
        </div>
        <Textarea
          label={t('aiDj.templateBody')}
          description={t('aiDj.templateBodyHelp')}
          error={missingFacts ? t('aiDj.templateNeedsFacts') : undefined}
          value={body}
          rows={4}
          onChange={(e) => setBody(e.target.value)}
        />
        <Input
          label={t('aiDj.tone')}
          value={tone}
          maxLength={300}
          onChange={(e) => setTone(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            disabled={saving || missingFacts || body.trim().length < 20}
            onClick={async () => {
              setSaving(true);
              const res = await saveAiDjTemplate(kind, language, body, tone);
              setSaving(false);
              if (!res.ok) {
                toast.error(res.error);
                return;
              }
              toast.success(t('aiDj.templateSaved'));
              void load();
            }}
          >
            {t('aiDj.saveTemplate')}
          </Button>
          {current && !current.isDefault && (
            <Button
              variant="text"
              onClick={async () => {
                const res = await resetAiDjTemplate(kind, language);
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(t('aiDj.templateReset'));
                void load();
              }}
            >
              <RotateCcwIcon size={14} aria-hidden className="mr-1.5" />
              {t('aiDj.resetTemplate')}
            </Button>
          )}
          {current?.isDefault && (
            <span className="text-foreground-secondary text-xs">
              {t('aiDj.usingDefault')}
            </span>
          )}
        </div>
      </div>
    </StudioPanel>
  );
}

/** Admin → Radio → AI DJ: the off switch, the review queue and the prompts. */
export function AiDjPanel() {
  const { t } = useTranslation('web');
  const [settings, setSettings] = useState<AiDjSettings | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const res = await fetchAiDjSettings();
    setFailed(!res.data);
    setSettings(res.data);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (failed) {
    return (
      <StudioPanel>
        <PageError title={t('aiDj.loadFailed')} onRetry={() => void load()} />
      </StudioPanel>
    );
  }
  if (!settings) {
    return (
      <StudioPanel>
        <PageLoading label={t('aiDj.loading')} />
      </StudioPanel>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <SettingsSection
        settings={settings}
        onChange={async (patch) => {
          const previous = settings;
          setSettings({ ...settings, ...patch });
          const res = await updateAiDjSettings(patch);
          if (!res.ok) {
            setSettings(previous);
            toast.error(res.error);
            return;
          }
          setSettings(res.data);
        }}
      />
      <ReviewSection />
      <TemplatesSection />
    </div>
  );
}
