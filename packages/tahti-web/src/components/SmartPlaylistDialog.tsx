import { PlusIcon, TrashIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { i18n, useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  FilterChips,
  Input,
  Loader,
  Select,
  Tooltip,
} from '@tahti-player/ui';

import { formatNumber } from '../lib/locale';
import type {
  NativeSmartDefinition,
  NativeSmartRule,
  TahtiNativeLibrary,
} from '../lib/nativeLibrary';
import { libraryT } from '../lib/webT';
import {
  EMPTY_SMART,
  needsSecondValue,
  needsValue,
  newRule,
  opsFor,
  RULE_FIELDS,
  ruleFieldLabel,
  smartSorts,
  withField,
} from './smartPlaylistRules';
import { SmartRuleValueInput } from './SmartRuleValueInput';
import { useLibraryChangeTick } from './useLibraryChangeTick';

type Props = {
  library: TahtiNativeLibrary;
  /** `null` closed; `{ id: null }` a new list; otherwise edit that one. */
  editing: { id: string | null; definition: NativeSmartDefinition } | null;
  onClose: () => void;
  onSaved: () => void;
};

/** Rule editor for a smart playlist, with a live count of what matches now. */
export function SmartPlaylistDialog({
  library,
  editing,
  onClose,
  onSaved,
}: Props) {
  const { t } = useTranslation(['web', 'library']);
  const [draft, setDraft] = useState<NativeSmartDefinition>(EMPTY_SMART);
  const [saving, setSaving] = useState(false);
  const [matches, setMatches] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (editing) {
      setDraft(editing.definition);
    }
  }, [editing]);

  const changeTick = useLibraryChangeTick(library);

  // Live preview: evaluate the draft (debounced) so the count follows edits
  // and changes to the library.
  useEffect(() => {
    if (!editing) {
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      library.analysis.smart
        .evaluate(null, draft, 0)
        .then((page) => {
          if (!cancelled) {
            setMatches(page.total);
            setProblem(null);
          }
        })
        .catch((failure: unknown) => {
          if (!cancelled) {
            setMatches(null);
            setProblem(
              failure instanceof Error
                ? failure.message
                : t('library:smartPlaylistDialogStates.invalidRule'),
            );
          }
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [library, draft, editing, changeTick, t]);

  const setRule = (index: number, rule: NativeSmartRule) =>
    setDraft((current) => ({
      ...current,
      rules: current.rules.map((item, i) => (i === index ? rule : item)),
    }));

  const save = async () => {
    setSaving(true);
    try {
      const saved = await library.analysis.smart.save(
        editing?.id ?? null,
        draft,
      );
      toast.success(
        i18n.t('web:toasts.savedNamedQuotes', { name: saved.name }),
      );
      onSaved();
      onClose();
    } catch (failure) {
      toast.error(
        failure instanceof Error
          ? failure.message
          : i18n.t('web:batch51.couldNotSaveSmartPlaylist'),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog.Root isOpen={editing !== null} onClose={onClose}>
      <Dialog.Title>
        {editing?.id
          ? t('library:smartPlaylistDialogStates.editSmartPlaylist')
          : t('library:smartPlaylistDialogStates.newSmartPlaylist')}
      </Dialog.Title>
      <Dialog.Description>
        {t('library:smartPlaylist.aSmartPlaylistFollowsYour')}
      </Dialog.Description>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto py-2">
          <Input
            autoComplete="off"
            label={t('library:smartPlaylist.name')}
            value={draft.name}
            onChange={(event) =>
              setDraft((current) => ({ ...current, name: event.target.value }))
            }
          />
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium" aria-hidden>
              {t('library:smartPlaylist.includeTracksThatMatch')}
            </span>
            <FilterChips
              aria-label={t('library:smartPlaylist.includeTracksThatMatch')}
              items={[
                {
                  id: 'all',
                  label: t('library:smartPlaylistDialog.allOfTheRules'),
                },
                {
                  id: 'any',
                  label: t('library:smartPlaylistDialog.anyOfTheRules'),
                },
              ]}
              selected={draft.matchAll ? 'all' : 'any'}
              onChange={(id) =>
                setDraft((current) => ({ ...current, matchAll: id === 'all' }))
              }
            />
          </div>
          <ul
            className="flex flex-col gap-2"
            aria-label={t('library:smartPlaylist.rules')}
          >
            {draft.rules.map((rule, index) => (
              <li
                key={index}
                className="border-border flex flex-wrap items-end gap-2 rounded-md border p-2"
              >
                <Select
                  label={t('library:smartPlaylist.field')}
                  value={rule.field}
                  onValueChange={(field) =>
                    setRule(index, withField(rule, field as typeof rule.field))
                  }
                  options={RULE_FIELDS.map((f) => ({
                    id: f.id,
                    label: ruleFieldLabel(f.id),
                  }))}
                />
                <Select
                  label={t('library:smartPlaylist.condition')}
                  value={rule.op}
                  onValueChange={(op) =>
                    setRule(index, { ...rule, op: op as typeof rule.op })
                  }
                  options={opsFor(rule.field)}
                />
                {needsValue(rule.op) ? (
                  <SmartRuleValueInput
                    rule={rule}
                    which="value"
                    label={t('library:smartPlaylist.value')}
                    onChange={(value) => setRule(index, { ...rule, value })}
                  />
                ) : null}
                {needsSecondValue(rule.op) ? (
                  <SmartRuleValueInput
                    rule={rule}
                    which="value2"
                    label={libraryT()('jsxText30k.and')}
                    onChange={(value2) => setRule(index, { ...rule, value2 })}
                  />
                ) : null}
                <Tooltip
                  content={libraryT()('a11yNamed.removeRuleN', {
                    n: index + 1,
                  })}
                  side="top"
                >
                  <Button
                    size="icon-sm"
                    variant="text"
                    intent="danger"
                    aria-label={libraryT()('a11yNamed.removeRuleN', {
                      n: index + 1,
                    })}
                    onClick={() =>
                      setDraft((current) => ({
                        ...current,
                        rules: current.rules.filter((_, i) => i !== index),
                      }))
                    }
                  >
                    <TrashIcon size={14} aria-hidden />
                  </Button>
                </Tooltip>
              </li>
            ))}
          </ul>
          <div>
            <Button
              className="gap-1.5"
              size="sm"
              variant="text"
              onClick={() =>
                setDraft((current) => ({
                  ...current,
                  rules: [...current.rules, newRule()],
                }))
              }
            >
              <PlusIcon size={14} aria-hidden />
              {t('library:smartPlaylist.addRule')}
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Select
              label={t('library:smartPlaylist.sortBy')}
              value={draft.sort}
              onValueChange={(sort) =>
                setDraft((current) => ({
                  ...current,
                  sort: sort as typeof current.sort,
                }))
              }
              options={smartSorts(t)}
            />
            <Select
              label={t('library:smartPlaylist.order')}
              value={draft.descending ? 'desc' : 'asc'}
              onValueChange={(value) =>
                setDraft((current) => ({
                  ...current,
                  descending: value === 'desc',
                }))
              }
              options={[
                {
                  id: 'asc',
                  label: t('library:smartPlaylistDialog.ascending'),
                },
                {
                  id: 'desc',
                  label: t('library:smartPlaylistDialog.descending'),
                },
              ]}
            />
            <Input
              type="number"
              inputMode="numeric"
              enterKeyHint="done"
              label={t('library:smartPlaylist.limitToFirstTracksOptional')}
              value={draft.limit === null ? '' : String(draft.limit)}
              onChange={(event) => {
                const value = event.target.value.trim();
                setDraft((current) => ({
                  ...current,
                  limit:
                    value === ''
                      ? null
                      : Math.max(1, Math.floor(Number(value))),
                }));
              }}
            />
          </div>
          <p className="text-sm" role="status" data-testid="smart-preview">
            {problem ? (
              <span className="text-accent-red-strong">{problem}</span>
            ) : matches === null ? (
              libraryT()('library:smartRuleSummary.checking')
            ) : (
              libraryT()('library:smartRuleSummary.matches', {
                count: matches,
                n: formatNumber(matches),
              })
            )}
          </p>
        </div>
        <Dialog.Actions>
          <Dialog.Close>{t('library:smartPlaylist.cancel')}</Dialog.Close>
          <Button
            className="gap-1.5"
            disabled={saving || problem !== null || draft.name.trim() === ''}
            type="submit"
          >
            {saving ? <Loader size="inline" shape="circle" /> : null}
            {libraryT()('jsxText30k.save')}
          </Button>
        </Dialog.Actions>
      </form>
    </Dialog.Root>
  );
}
