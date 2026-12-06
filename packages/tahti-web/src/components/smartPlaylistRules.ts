import type { TFunction } from '@tahti-player/i18n';

import type {
  NativeRuleField,
  NativeRuleOp,
  NativeSmartDefinition,
  NativeSmartRule,
  NativeSortColumn,
} from '../lib/nativeLibrary';
import { webT } from '../lib/webT';

type FieldKind = 'text' | 'number' | 'days' | 'tag' | 'key' | 'flag';

export const RULE_FIELDS: Array<{
  id: NativeRuleField;
  label: string;
  kind: FieldKind;
  unit?: string;
}> = [
  { id: 'genre', label: 'Genre', kind: 'text' },
  { id: 'artist', label: 'Artist', kind: 'text' },
  { id: 'album', label: 'Album', kind: 'text' },
  { id: 'composer', label: 'Composer', kind: 'text' },
  { id: 'title', label: 'Title', kind: 'text' },
  { id: 'format', label: 'Format', kind: 'text' },
  { id: 'tag', label: 'Tag', kind: 'tag' },
  { id: 'rating', label: 'Rating (stars)', kind: 'number' },
  { id: 'playCount', label: 'Play count', kind: 'number' },
  { id: 'lastPlayed', label: 'Last played', kind: 'days' },
  { id: 'added', label: 'Date added', kind: 'days' },
  { id: 'year', label: 'Year', kind: 'number' },
  { id: 'duration', label: 'Length (seconds)', kind: 'number' },
  { id: 'bpm', label: 'BPM', kind: 'number' },
  { id: 'key', label: 'Key', kind: 'key' },
  { id: 'loudness', label: 'Loudness (LUFS)', kind: 'number' },
  { id: 'energy', label: 'Energy (1-10)', kind: 'number' },
  { id: 'analyzed', label: 'Analysis', kind: 'flag' },
];

function opLabel(op: NativeRuleOp): string {
  const t = webT();
  switch (op) {
    case 'is':
      return t('smartRuleOps.is');
    case 'isNot':
      return t('smartRuleOps.isNot');
    case 'contains':
      return t('smartRuleOps.contains');
    case 'notContains':
      return t('smartRuleOps.notContains');
    case 'atLeast':
      return t('smartRuleOps.atLeast');
    case 'atMost':
      return t('smartRuleOps.atMost');
    case 'above':
      return t('smartRuleOps.above');
    case 'below':
      return t('smartRuleOps.below');
    case 'startsWith':
      return t('smartRuleOps.startsWith');
    case 'between':
      return t('smartRuleOps.between');
    case 'inLastDays':
      return t('smartRuleOps.inLastDays');
    case 'notInLastDays':
      return t('smartRuleOps.notInLastDays');
    case 'before':
      return t('smartRuleOps.before');
    case 'after':
      return t('smartRuleOps.after');
    case 'isSet':
      return t('smartRuleOps.isSet');
    default:
      return t('smartRuleOps.isNotSet');
  }
}

export function ruleFieldLabel(field: NativeRuleField): string {
  const t = webT();
  switch (field) {
    case 'genre':
      return t('smartRuleFields.genre');
    case 'artist':
      return t('smartRuleFields.artist');
    case 'album':
      return t('smartRuleFields.album');
    case 'composer':
      return t('smartRuleFields.composer');
    case 'title':
      return t('smartRuleFields.title');
    case 'format':
      return t('smartRuleFields.format');
    case 'tag':
      return t('smartRuleFields.tag');
    case 'rating':
      return t('smartRuleFields.rating');
    case 'playCount':
      return t('smartRuleFields.playCount');
    case 'lastPlayed':
      return t('smartRuleFields.lastPlayed');
    case 'added':
      return t('smartRuleFields.added');
    case 'year':
      return t('smartRuleFields.year');
    case 'duration':
      return t('smartRuleFields.duration');
    case 'bpm':
      return t('smartRuleFields.bpm');
    case 'key':
      return t('smartRuleFields.key');
    case 'loudness':
      return t('smartRuleFields.loudness');
    case 'energy':
      return t('smartRuleFields.energy');
    default:
      return t('smartRuleFields.analyzed');
  }
}

const OPS_BY_KIND: Record<FieldKind, NativeRuleOp[]> = {
  text: [
    'is',
    'isNot',
    'contains',
    'notContains',
    'startsWith',
    'isSet',
    'isNotSet',
  ],
  number: [
    'is',
    'isNot',
    'above',
    'atLeast',
    'below',
    'atMost',
    'between',
    'isSet',
    'isNotSet',
  ],
  days: [
    'inLastDays',
    'notInLastDays',
    'before',
    'after',
    'between',
    'isSet',
    'isNotSet',
  ],
  tag: ['is', 'isNot', 'isSet', 'isNotSet'],
  key: ['is', 'isNot', 'isSet', 'isNotSet'],
  flag: ['isSet', 'isNotSet'],
};

const fieldOf = (field: NativeRuleField) =>
  RULE_FIELDS.find((item) => item.id === field) ?? RULE_FIELDS[0]!;

export function opsFor(field: NativeRuleField) {
  return OPS_BY_KIND[fieldOf(field).kind].map((id) => ({
    id,
    label:
      field === 'analyzed'
        ? id === 'isSet'
          ? webT()('smartRuleOps.analyzed')
          : webT()('smartRuleOps.notAnalyzed')
        : opLabel(id),
  }));
}

export function needsValue(op: NativeRuleOp): boolean {
  return op !== 'isSet' && op !== 'isNotSet';
}

export function needsSecondValue(op: NativeRuleOp): boolean {
  return op === 'between';
}

export function fieldKind(field: NativeRuleField): FieldKind {
  return fieldOf(field).kind;
}

function defaultValue(field: NativeRuleField): string {
  if (field === 'rating') {
    return '4';
  }
  if (field === 'key') {
    return 'C';
  }
  return '';
}

export function newRule(field: NativeRuleField = 'genre'): NativeSmartRule {
  return {
    field,
    op: opsFor(field)[0]!.id,
    value: defaultValue(field),
    value2: '',
  };
}

export function withField(
  rule: NativeSmartRule,
  field: NativeRuleField,
): NativeSmartRule {
  const allowed = opsFor(field).map((op) => op.id);
  if (rule.field === field) {
    return rule;
  }
  return {
    field,
    op: allowed.includes(rule.op) ? rule.op : allowed[0]!,
    value: defaultValue(field),
    value2: '',
  };
}

export function smartSorts(
  t: TFunction<'web'>,
): Array<{ id: NativeSortColumn; label: string }> {
  return [
    { id: 'title', label: t('smartPlaylistRules.title') },
    { id: 'artist', label: t('smartPlaylistRules.artist') },
    { id: 'album', label: t('smartPlaylistRules.album') },
    { id: 'composer', label: t('smartPlaylistRules.composer') },
    { id: 'bpm', label: 'BPM' },
    { id: 'key', label: t('smartPlaylistRules.key') },
    { id: 'rating', label: t('smartPlaylistRules.rating') },
    { id: 'plays', label: t('smartPlaylistRules.playCount') },
    { id: 'lastPlayed', label: t('smartPlaylistRules.lastPlayed') },
    { id: 'added', label: t('smartPlaylistRules.dateAdded') },
    { id: 'year', label: t('smartPlaylistRules.year') },
    { id: 'duration', label: t('smartPlaylistRules.length') },
    { id: 'loudness', label: t('smartPlaylistRules.loudness') },
    { id: 'energy', label: t('smartPlaylistRules.energy') },
  ];
}

export const EMPTY_SMART: NativeSmartDefinition = {
  name: '',
  matchAll: true,
  rules: [newRule()],
  sort: 'title',
  descending: false,
  limit: null,
};

export function describeRules(definition: NativeSmartDefinition): string {
  if (definition.rules.length === 0) {
    return webT()('smartRuleSummary.everyTrack');
  }
  const joiner = definition.matchAll
    ? webT()('smartRuleSummary.and')
    : webT()('smartRuleSummary.or');
  return definition.rules
    .map((rule) => {
      const label = ruleFieldLabel(rule.field).replace(/ \(.*\)$/, '');
      const op =
        opsFor(rule.field).find((item) => item.id === rule.op)?.label ??
        rule.op;
      if (!needsValue(rule.op)) {
        return `${label} ${op}`;
      }
      const value = needsSecondValue(rule.op)
        ? webT()('smartRuleSummary.range', {
            from: rule.value ?? '',
            to: rule.value2 ?? '',
          })
        : (rule.value ?? '');
      return `${label} ${op.replace('…', String(rule.value ?? ''))}${rule.op.includes('LastDays') ? '' : ` ${value}`}`;
    })
    .join(joiner);
}
