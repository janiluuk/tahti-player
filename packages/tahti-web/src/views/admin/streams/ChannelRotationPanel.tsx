import { ArrowDownIcon, ArrowUpIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  InlineError,
  Input,
  SaveButton,
  Select,
  Toggle,
  Tooltip,
} from '@tahti-player/ui';

import {
  addAdminReleaseTrackToRotation,
  fetchAdminChannelProgramme,
  saveAdminChannelProgramme,
  type AdminProgrammeSettings,
} from '../../../api/admin';
import type {
  ProgrammeItem,
  ProgrammeLibraryTrack,
  ProgrammeView,
} from '../../../api/studio-extras/schedule';
import { PageEmpty } from '../../../components/PageStates';
import { StudioPanel } from '../../../components/StudioPanel';
import { adminT, webT } from '../../../lib/webT';
import { RotationReleaseLibrary } from './RotationReleaseLibrary';

function formatDuration(sec: number | null): string {
  if (sec == null) {
    return '—';
  }
  const minutes = Math.floor(sec / 60);
  return `${minutes}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
}

export function moveRotationItem(
  items: ProgrammeItem[],
  index: number,
  direction: -1 | 1,
): ProgrammeItem[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) {
    return items;
  }
  const next = [...items];
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}

function sortedForEditing(items: ProgrammeItem[]): ProgrammeItem[] {
  return [...items].sort((left, right) => {
    if (left.isFallback !== right.isFallback) {
      return left.isFallback ? -1 : 1;
    }
    return (
      (left.fallbackOrder ?? Number.MAX_SAFE_INTEGER) -
      (right.fallbackOrder ?? Number.MAX_SAFE_INTEGER)
    );
  });
}

export function ChannelRotationPanel() {
  const { t } = useTranslation(['web', 'admin']);
  const [slugInput, setSlugInput] = useState('');
  const [slug, setSlug] = useState<string | null>(null);
  const [settings, setSettings] = useState<AdminProgrammeSettings | null>(null);
  const [items, setItems] = useState<ProgrammeItem[]>([]);
  const [library, setLibrary] = useState<ProgrammeLibraryTrack[]>([]);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const apply = ({
    items: next,
    library: nextLibrary,
    ...rest
  }: ProgrammeView) => {
    setSettings(rest);
    setItems(sortedForEditing(next));
    setLibrary(nextLibrary ?? []);
  };

  const addFromRelease = (releaseTrackId: string) => {
    if (!slug) {
      return;
    }
    setAddingId(releaseTrackId);
    setError(null);
    setNotice(null);
    void addAdminReleaseTrackToRotation(slug, releaseTrackId).then((result) => {
      setAddingId(null);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      apply(result.data);
      setNotice(t('admin:adminBatch30i.addedToRotation', { slug }));
    });
  };

  const load = () => {
    const nextSlug = slugInput.trim().toLowerCase();
    setLoading(true);
    setError(null);
    setNotice(null);
    void fetchAdminChannelProgramme(nextSlug).then((result) => {
      setLoading(false);
      if (!result.ok) {
        setSlug(null);
        setSettings(null);
        setError(result.error);
        return;
      }
      setSlug(nextSlug);
      apply(result.data);
    });
  };

  const inRotation = items.filter((item) => item.isFallback).length;

  return (
    <StudioPanel
      title={t('admin:channelRotationPanel.channel247Rotation')}
      description={t('admin:channelRotationPanel.whatAChannelPlaysWhile')}
    >
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          load();
        }}
      >
        <Input
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          label={t('admin:channelRotationPanel.channelSlug')}
          value={slugInput}
          onChange={(event) => setSlugInput(event.target.value)}
          className="max-w-xs"
        />
        <Button
          type="submit"
          size="sm"
          variant="secondary"
          disabled={loading || !slugInput.trim()}
        >
          <SearchIcon size={14} aria-hidden className="mr-1.5" />
          {loading
            ? t('admin:channelRotationPanelStates.loading')
            : t('admin:channelRotationPanelStates.openRotation')}
        </Button>
      </form>

      {error ? <InlineError className="mt-3">{error}</InlineError> : null}
      {notice ? (
        <p className="text-foreground-secondary mt-3 text-sm" role="status">
          {notice}
        </p>
      ) : null}

      {slug && settings ? (
        <div className="mt-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <Toggle
              label={t('admin:channelRotationPanel.rotationOn')}
              checked={settings.fallbackEnabled}
              onChange={(checked) =>
                setSettings({ ...settings, fallbackEnabled: checked })
              }
            />
            <Toggle
              label={t('admin:channelRotationPanel.newUploadsJoin')}
              checked={settings.fallbackAutoEnroll}
              onChange={(checked) =>
                setSettings({ ...settings, fallbackAutoEnroll: checked })
              }
            />
            <Toggle
              label={t('admin:channelRotationPanel.channelAnnouncements')}
              checked={settings.announcementsEnabled}
              onChange={(checked) =>
                setSettings({ ...settings, announcementsEnabled: checked })
              }
            />
            <Select
              label={t('admin:channelRotationPanel.order')}
              value={settings.fallbackMode}
              onValueChange={(value) =>
                setSettings({
                  ...settings,
                  fallbackMode: value as AdminProgrammeSettings['fallbackMode'],
                })
              }
              options={[
                {
                  id: 'shuffle',
                  label: t('admin:channelRotationPanelMore.shuffle'),
                },
                {
                  id: 'ordered',
                  label: t('admin:channelRotationPanelMore.inThisOrder'),
                },
              ]}
              className="min-w-36"
            />
          </div>

          <p className="text-foreground-secondary text-xs">
            {inRotation} of {items.length} ready tracks in the rotation.
          </p>

          {items.length === 0 ? (
            <PageEmpty title={t('admin:empties.channelNoReadyTracks')} />
          ) : (
            <ol className="divide-border divide-y">
              {items.map((item, index) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2 text-sm"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Toggle
                      label={adminT()('admin:adminBatch30j.inRotation', {
                        name: item.title,
                      })}
                      checked={item.isFallback}
                      disabled={Boolean(item.embedProvider)}
                      onChange={(checked) =>
                        setItems(
                          items.map((current) =>
                            current.id === item.id
                              ? { ...current, isFallback: checked }
                              : current,
                          ),
                        )
                      }
                    />
                    <span className="truncate font-medium">{item.title}</span>
                    <span className="text-foreground-secondary text-xs">
                      {formatDuration(item.durationSec)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Tooltip
                      content={t(
                        'admin:channelRotationPanelLabels.moveTitleUp',
                        {
                          title: item.title,
                        },
                      )}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="text"
                        aria-label={t(
                          'admin:channelRotationPanelLabels.moveTitleUp',
                          { title: item.title },
                        )}
                        disabled={index === 0}
                        onClick={() =>
                          setItems(moveRotationItem(items, index, -1))
                        }
                      >
                        <ArrowUpIcon size={14} aria-hidden />
                      </Button>
                    </Tooltip>
                    <Tooltip
                      content={t(
                        'admin:channelRotationPanelLabels.moveTitleDown',
                        {
                          title: item.title,
                        },
                      )}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="text"
                        aria-label={t(
                          'admin:channelRotationPanelLabels.moveTitleDown',
                          { title: item.title },
                        )}
                        disabled={index === items.length - 1}
                        onClick={() =>
                          setItems(moveRotationItem(items, index, 1))
                        }
                      >
                        <ArrowDownIcon size={14} aria-hidden />
                      </Button>
                    </Tooltip>
                  </div>
                </li>
              ))}
            </ol>
          )}

          <RotationReleaseLibrary
            tracks={library}
            busyId={addingId}
            onAdd={addFromRelease}
          />

          <div>
            <SaveButton
              size="sm"
              saving={saving}
              label={t('admin:channelRotationPanelLabels.saveSlugSRotation', {
                slug,
              })}
              onClick={() => {
                setSaving(true);
                setError(null);
                setNotice(null);
                void saveAdminChannelProgramme(slug, settings, items).then(
                  (result) => {
                    setSaving(false);
                    if (!result.ok) {
                      setError(result.error);
                      return;
                    }
                    apply(result.data);
                    setNotice(webT()('strings50n.savedRotation', { slug }));
                  },
                );
              }}
            />
          </div>
        </div>
      ) : null}
    </StudioPanel>
  );
}
