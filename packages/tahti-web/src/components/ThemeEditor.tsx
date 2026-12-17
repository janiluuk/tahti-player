import { ChevronDownIcon, XIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { i18n, useTranslation, type TFunction } from '@tahti-player/i18n';
import { applyAdvancedTheme, type AdvancedTheme } from '@tahti-player/themes';
import {
  Box,
  Button,
  Input,
  Slider,
  Textarea,
  Tooltip,
} from '@tahti-player/ui';

import { settingsT } from '../lib/webT';
import {
  activeThemeRecord,
  loadCommunityThemes,
  useThemeStore,
} from '../plugins/themes';

type VarField = { key: string; label: string };

type VarGroup = {
  id: string;
  title: string;
  fields: VarField[];
};

function varGroups(t: TFunction<['web', 'settings']>): VarGroup[] {
  return [
    {
      id: 'surfaces',
      title: t('settings:themeEditorMore.surfaces'),
      fields: [
        { key: 'background', label: t('settings:themeEditorMore.background') },
        {
          key: 'background-secondary',
          label: t('settings:themeEditorMore.secondary'),
        },
        { key: 'border', label: t('settings:themeEditorMore.border') },
      ],
    },
    {
      id: 'text',
      title: t('settings:themeEditorMore.text'),
      fields: [
        { key: 'foreground', label: t('settings:themeEditorMore.primary') },
        {
          key: 'foreground-secondary',
          label: t('settings:themeEditorMore.secondary'),
        },
      ],
    },
    {
      id: 'brand',
      title: t('settings:themeEditorMore.brand'),
      fields: [
        { key: 'primary', label: t('settings:themeEditorMore.primary') },
        {
          key: 'primary-foreground',
          label: t('settings:themeEditorMore.onPrimary'),
        },
        { key: 'secondary', label: t('settings:themeEditorMore.secondary') },
        {
          key: 'secondary-foreground',
          label: t('settings:themeEditorMore.onSecondary'),
        },
      ],
    },
    {
      id: 'accents',
      title: t('settings:themeEditorMore.accents'),
      fields: [
        { key: 'accent-green', label: t('settings:themeEditorMore.green') },
        { key: 'accent-yellow', label: t('settings:themeEditorMore.yellow') },
        { key: 'accent-purple', label: t('settings:themeEditorMore.purple') },
        { key: 'accent-blue', label: t('settings:themeEditorMore.blue') },
        { key: 'accent-orange', label: t('settings:themeEditorMore.orange') },
        { key: 'accent-cyan', label: t('settings:themeEditorMore.cyan') },
        { key: 'accent-red', label: t('settings:themeEditorBatch35.red') },
      ],
    },
  ];
}

function currentValue(key: string): string {
  if (typeof window === 'undefined') {
    return '';
  }
  return getComputedStyle(document.documentElement)
    .getPropertyValue(`--${key}`)
    .trim();
}

function nonEmpty(values: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value.trim() !== ''),
  );
}

type ThemeDraftSnapshot = {
  name: string;
  lightValues: Record<string, string>;
  darkValues: Record<string, string>;
};

function themeDraftFromActive(): ThemeDraftSnapshot {
  const active = activeThemeRecord();
  if (active) {
    return {
      name: active.name,
      lightValues: { ...(active.vars ?? {}) },
      darkValues: { ...(active.dark ?? {}) },
    };
  }
  const { themeId, themes, dark } = useThemeStore.getState();
  const basic = themes.find((theme) => theme.id === themeId);
  const tokens = Object.fromEntries(
    varGroups(settingsT())
      .flatMap((group) => group.fields)
      .flatMap((field) => {
        const value = currentValue(field.key);
        return value ? [[field.key, value] as const] : [];
      }),
  );
  return {
    name: basic?.name ?? i18n.t('web:batch57.myTheme'),
    lightValues: dark ? {} : tokens,
    darkValues: dark ? tokens : {},
  };
}

function draftsEqual(a: ThemeDraftSnapshot, b: ThemeDraftSnapshot): boolean {
  return (
    a.name === b.name &&
    JSON.stringify(a.lightValues) === JSON.stringify(b.lightValues) &&
    JSON.stringify(a.darkValues) === JSON.stringify(b.darkValues)
  );
}

function colorToHex(value: string): string {
  const trimmed = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    return `#${trimmed
      .slice(1)
      .split('')
      .map((part) => part + part)
      .join('')}`;
  }
  if (typeof document === 'undefined') {
    return '#888888';
  }
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) {
    return '#888888';
  }
  context.fillStyle = '#888888';
  context.fillStyle = trimmed;
  const [red, green, blue] = context.fillStyle.match(/\d+/g)?.map(Number) ?? [];
  if ([red, green, blue].some((channel) => channel === undefined)) {
    return '#888888';
  }
  return `#${[red, green, blue]
    .map((channel) => channel!.toString(16).padStart(2, '0'))
    .join('')}`;
}

function hexToHsl(value: string): [number, number, number] {
  const hex = colorToHex(value).slice(1);
  const channels = [0, 2, 4].map(
    (offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255,
  );
  const [red, green, blue] = channels;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) {
    return [0, 0, lightness];
  }
  const delta = max - min;
  const saturation =
    lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  const hue =
    ((max === red
      ? (green - blue) / delta + (green < blue ? 6 : 0)
      : max === green
        ? (blue - red) / delta + 2
        : (red - green) / delta + 4) /
      6) *
    360;
  return [hue, saturation, lightness];
}

function hslToHex(hue: number, saturation: number, lightness: number): string {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const match =
    hue < 60
      ? [chroma, x, 0]
      : hue < 120
        ? [x, chroma, 0]
        : hue < 180
          ? [0, chroma, x]
          : hue < 240
            ? [0, x, chroma]
            : hue < 300
              ? [x, 0, chroma]
              : [chroma, 0, x];
  const offset = lightness - chroma / 2;
  return `#${match
    .map((channel) =>
      Math.round((channel + offset) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

type ColorTokenRowProps = {
  field: VarField;
  value: string;
  placeholder: string;
  expanded: boolean;
  onExpand: () => void;
  onCollapse: () => void;
  onChange: (next: string) => void;
  onClear: () => void;
};

function ColorTokenRow({
  field,
  value,
  placeholder,
  expanded,
  onExpand,
  onCollapse,
  onChange,
  onClear,
}: ColorTokenRowProps) {
  const { t } = useTranslation(['web', 'settings']);
  const display = value || placeholder;
  const [hue, saturation, lightness] = expanded
    ? hexToHsl(display)
    : [0, 0, 0.5];
  const overridden = value.trim() !== '';

  return (
    <div
      className="border-border rounded-md border"
      data-testid={`theme-editor-token-${field.key}`}
    >
      <Button
        variant="plain"
        size="flexible"
        type="button"
        className="hover:bg-background-secondary/60 flex w-full items-center gap-2 rounded-none px-2 py-1.5 text-left whitespace-normal active:scale-100"
        aria-expanded={expanded}
        onClick={() => (expanded ? onCollapse() : onExpand())}
      >
        <span
          className="border-border size-6 shrink-0 rounded border"
          style={{ background: display }}
          aria-hidden
        />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {field.label}
        </span>
        {overridden ? (
          <span className="text-foreground-secondary font-mono text-[10px] uppercase">
            {t('settings:themeEditorBatch35.edited')}
          </span>
        ) : null}
        <ChevronDownIcon
          size={14}
          aria-hidden
          className={`text-foreground-secondary shrink-0 transition-transform ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </Button>
      {expanded ? (
        <div className="border-border flex flex-col gap-2 border-t px-2 py-2">
          <div className="flex items-center gap-2">
            <Input
              type="color"
              value={colorToHex(display)}
              onChange={(event) => onChange(event.target.value)}
              className="border-border size-8 rounded-md border p-0.5"
              aria-label={t('settings:themeEditorLabels.pickLabel', {
                label: field.label,
              })}
            />
            <Input
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder={placeholder}
              aria-label={t('settings:themeEditorBatch35.cssColor', {
                label: field.label,
              })}
              className="font-mono text-xs"
            />
            {overridden ? (
              <Tooltip
                content={t('settings:themeEditorLabels.clearLabelOverride', {
                  label: field.label,
                })}
                side="top"
              >
                <Button
                  size="icon-sm"
                  variant="text"
                  aria-label={t(
                    'settings:themeEditorLabels.clearLabelOverride',
                    {
                      label: field.label,
                    },
                  )}
                  onClick={onClear}
                >
                  <XIcon size={14} aria-hidden />
                </Button>
              </Tooltip>
            ) : null}
          </div>
          <Slider
            label={t('settings:themeEditorFields.hue')}
            value={hue}
            min={0}
            max={360}
            step={1}
            unit="°"
            showFooter={false}
            onValueChange={(next) =>
              onChange(hslToHex(next, saturation, lightness))
            }
          />
          <Slider
            label={t('settings:themeEditor.saturation')}
            value={Math.round(saturation * 100)}
            min={0}
            max={100}
            step={1}
            unit="%"
            showFooter={false}
            onValueChange={(next) =>
              onChange(hslToHex(hue, next / 100, lightness))
            }
          />
          <Slider
            label={t('settings:themeEditor.lightness')}
            value={Math.round(lightness * 100)}
            min={0}
            max={100}
            step={1}
            unit="%"
            showFooter={false}
            onValueChange={(next) =>
              onChange(hslToHex(hue, saturation, next / 100))
            }
          />
        </div>
      ) : null}
    </div>
  );
}

/** Compact custom-theme editor. Token swatches stay collapsed; click one to
 * reveal Storybook Slider HSL controls. Light/dark variant follows the
 * Settings → Themes appearance row (`ThemeController`), not a local toggle. */
/** Waits for the community presets before the editor opens, so a community
 * theme that is already active is what the editor starts from. */
export function ThemeEditor() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    void loadCommunityThemes().then(() => {
      if (alive) {
        setReady(true);
      }
    });
    return () => {
      alive = false;
    };
  }, []);
  return ready ? <ThemeEditorBody /> : null;
}

function ThemeEditorBody() {
  const { t } = useTranslation(['web', 'settings']);
  const dark = useThemeStore((state) => state.dark);
  const importCustomTheme = useThemeStore((state) => state.importCustomTheme);
  const [initialDraft] = useState(themeDraftFromActive);

  const [name, setName] = useState(initialDraft.name);
  const [lightValues, setLightValues] = useState(initialDraft.lightValues);
  const [darkValues, setDarkValues] = useState(initialDraft.darkValues);
  const [savedDraft, setSavedDraft] = useState(initialDraft);
  const [nameError, setNameError] = useState<string | undefined>();
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [importJson, setImportJson] = useState('');
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const activeValues = dark ? darkValues : lightValues;
  const setActiveValues = dark ? setDarkValues : setLightValues;

  const draft: AdvancedTheme = useMemo(
    () => ({
      version: 1,
      name: name.trim() || 'Draft',
      vars: nonEmpty(lightValues),
      dark: nonEmpty(darkValues),
    }),
    [name, lightValues, darkValues],
  );
  const currentDraft = useMemo<ThemeDraftSnapshot>(
    () => ({ name, lightValues, darkValues }),
    [name, lightValues, darkValues],
  );
  const hasUnsavedChanges = !draftsEqual(currentDraft, savedDraft);

  useEffect(() => {
    if (hasUnsavedChanges) {
      applyAdvancedTheme(draft);
      return;
    }
    const state = useThemeStore.getState();
    state.setTheme(state.themeId);
  }, [draft, dark, hasUnsavedChanges]);

  useEffect(() => {
    return () => {
      const state = useThemeStore.getState();
      state.setTheme(state.themeId);
    };
  }, []);

  useEffect(() => {
    setExpandedKey(null);
  }, [dark]);

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError(t('settings:themeEditorBatch35.nameRequired'));
      setSaveMsg(null);
      return;
    }
    setNameError(undefined);
    const result = importCustomTheme({ ...draft, name: trimmed });
    if (!result.ok) {
      setSaveMsg(result.error);
      return;
    }
    setSaveMsg(i18n.t('web:batch51.savedAndApplied'));
    setSavedDraft({
      name: trimmed,
      lightValues: { ...lightValues },
      darkValues: { ...darkValues },
    });
  };

  const discard = () => {
    setName(savedDraft.name);
    setLightValues({ ...savedDraft.lightValues });
    setDarkValues({ ...savedDraft.darkValues });
    setNameError(undefined);
    setSaveMsg(null);
    setExpandedKey(null);
  };

  const importTheme = () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(importJson);
    } catch {
      setImportMsg(t('manageDialogBatch33.invalidJson'));
      return;
    }
    const result = importCustomTheme(parsed);
    if (!result.ok) {
      setImportMsg(result.error);
      return;
    }
    const imported = useThemeStore.getState().customThemes[result.id];
    if (imported) {
      const next: ThemeDraftSnapshot = {
        name: imported.name,
        lightValues: { ...(imported.vars ?? {}) },
        darkValues: { ...(imported.dark ?? {}) },
      };
      setName(next.name);
      setLightValues(next.lightValues);
      setDarkValues(next.darkValues);
      setSavedDraft(next);
    }
    setImportJson('');
    setImportMsg(null);
    setNameError(undefined);
    setSaveMsg(i18n.t('web:batch51.themeImported'));
  };

  return (
    <div
      className="flex max-h-[min(70vh,36rem)] flex-col gap-3"
      data-testid="theme-editor"
    >
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div className="min-w-0 flex-1">
          <Input
            autoComplete="off"
            label={t('settings:themeEditor.name')}
            value={name}
            error={nameError}
            onChange={(event) => {
              setName(event.target.value);
              if (nameError && event.target.value.trim()) {
                setNameError(undefined);
              }
            }}
          />
        </div>
        {hasUnsavedChanges ? (
          <Button size="sm" variant="secondary" onClick={discard}>
            {t('settings:themeEditor.discard')}
          </Button>
        ) : null}
        <Button size="sm" type="submit">
          {t('settings:themeEditor.save')}
        </Button>
      </form>
      <p className="text-foreground-secondary text-xs">
        {t('settings:themeEditorBatch35.editingBefore')}{' '}
        <strong>
          {dark
            ? t('settings:themeEditorBatch35.dark')
            : t('settings:themeEditorBatch35.light')}
        </strong>{' '}
        {t('settings:themeEditorBatch35.editingAfter')}
      </p>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {varGroups(t).map((group) => (
          <Box
            key={group.id}
            variant="tertiary"
            shadow="none"
            className="flex-col gap-2 !p-2"
            data-testid={`theme-editor-group-${group.id}`}
          >
            <h3 className="text-foreground-secondary text-xs font-semibold tracking-wide uppercase">
              {group.title}
            </h3>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {group.fields.map((field) => (
                <ColorTokenRow
                  key={field.key}
                  field={field}
                  value={activeValues[field.key] ?? ''}
                  placeholder={currentValue(field.key)}
                  expanded={expandedKey === field.key}
                  onExpand={() => setExpandedKey(field.key)}
                  onCollapse={() => setExpandedKey(null)}
                  onChange={(next) =>
                    setActiveValues((prev) => ({
                      ...prev,
                      [field.key]: next,
                    }))
                  }
                  onClear={() =>
                    setActiveValues((prev) => {
                      const next = { ...prev };
                      delete next[field.key];
                      return next;
                    })
                  }
                />
              ))}
            </div>
          </Box>
        ))}
      </div>

      {saveMsg ? (
        <span className="text-foreground-secondary text-xs" role="status">
          {saveMsg}
        </span>
      ) : null}

      <form
        className="border-border flex flex-col gap-2 rounded-lg border p-3"
        onSubmit={(event) => {
          event.preventDefault();
          importTheme();
        }}
      >
        <h3 className="text-sm font-bold">
          {t('settings:themeEditor.importATheme')}
        </h3>
        <p className="text-foreground-secondary text-xs">
          {t('settings:themeEditor.pasteAThemeJsonVersion')}
        </p>
        <Textarea
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          tone="secondary"
          value={importJson}
          onChange={(event) => {
            setImportJson(event.target.value);
            setImportMsg(null);
          }}
          rows={6}
          className="font-mono text-xs"
          placeholder={
            '{\n  "version": 1,\n  "name": "My theme",\n  "vars": { "primary": "oklch(0.7 0.15 250)" }\n}'
          }
          aria-label={t('settings:themeEditor.themeJson')}
          submitOnModEnter
        />
        <div className="flex items-center gap-2">
          <Button type="submit" size="sm" disabled={!importJson.trim()}>
            {t('settings:themeEditor.importApply')}
          </Button>
          {importMsg ? (
            <span className="text-accent-red-strong text-xs">{importMsg}</span>
          ) : null}
        </div>
      </form>
    </div>
  );
}
