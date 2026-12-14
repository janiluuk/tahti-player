import type { TFunction } from '@tahti-player/i18n';

import type {
  NativeRuleField,
  NativeRuleOp,
  NativeSmartDefinition,
  NativeSmartRule,
  NativeSortColumn,
} from '../lib/nativeLibrary';
import { libraryT } from '../lib/webT';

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
  const t = libraryT();
  switch (op) {
    case 'is':
      return t('library:smartRuleOps.is');
    case 'isNot':
      return t('library:smartRuleOps.isNot');
    case 'contains':
      return t('library:smartRuleOps.contains');
    case 'notContains':
      return t('library:smartRuleOps.notContains');
    case 'atLeast':
      return t('library:smartRuleOps.atLeast');
    case 'atMost':
      return t('library:smartRuleOps.atMost');
    case 'above':
      return t('library:smartRuleOps.above');
    case 'below':
      return t('library:smartRuleOps.below');
    case 'startsWith':
      return t('library:smartRuleOps.startsWith');
    case 'between':
      return t('library:smartRuleOps.between');
    case 'inLastDays':
      return t('library:smartRuleOps.inLastDays');
    case 'notInLastDays':
      return t('library:smartRuleOps.notInLastDays');
    case 'before':
      return t('library:smartRuleOps.before');
    case 'after':
      return t('library:smartRuleOps.after');
    case 'isSet':
      return t('library:smartRuleOps.isSet');
    default:
      return t('library:smartRuleOps.isNotSet');
  }
}

export function ruleFieldLabel(field: NativeRuleField): string {
  const t = libraryT();
  switch (field) {
    case 'genre':
      return t('library:smartRuleFields.genre');
    case 'artist':
      return t('library:smartRuleFields.artist');
    case 'album':
      return t('library:smartRuleFields.album');
    case 'composer':
      return t('library:smartRuleFields.composer');
    case 'title':
      return t('library:smartRuleFields.title');
    case 'format':
      return t('library:smartRuleFields.format');
    case 'tag':
      return t('library:smartRuleFields.tag');
    case 'rating':
      return t('library:smartRuleFields.rating');
    case 'playCount':
      return t('library:smartRuleFields.playCount');
    case 'lastPlayed':
      return t('library:smartRuleFields.lastPlayed');
    case 'added':
      return t('library:smartRuleFields.added');
    case 'year':
      return t('library:smartRuleFields.year');
    case 'duration':
      return t('library:smartRuleFields.duration');
    case 'bpm':
      return t('library:smartRuleFields.bpm');
    case 'key':
      return t('library:smartRuleFields.key');
    case 'loudness':
      return t('library:smartRuleFields.loudness');
    case 'energy':
      return t('library:smartRuleFields.energy');
    default:
      return t('library:smartRuleFields.analyzed');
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
          ? libraryT()('library:smartRuleOps.analyzed')
          : libraryT()('library:smartRuleOps.notAnalyzed')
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
  t: TFunction<['web', 'library']>,
): Array<{ id: NativeSortColumn; label: string }> {
  return [
    { id: 'title', label: t('library:smartPlaylistRules.title') },
    { id: 'artist', label: t('library:smartPlaylistRules.artist') },
    { id: 'album', label: t('library:smartPlaylistRules.album') },
    { id: 'composer', label: t('library:smartPlaylistRules.composer') },
    { id: 'bpm', label: 'BPM' },
    { id: 'key', label: t('library:smartPlaylistRules.key') },
    { id: 'rating', label: t('library:smartPlaylistRules.rating') },
    { id: 'plays', label: t('library:smartPlaylistRules.playCount') },
    { id: 'lastPlayed', label: t('library:smartPlaylistRules.lastPlayed') },
    { id: 'added', label: t('library:smartPlaylistRules.dateAdded') },
    { id: 'year', label: t('library:smartPlaylistRules.year') },
    { id: 'duration', label: t('library:smartPlaylistRules.length') },
    { id: 'loudness', label: t('library:smartPlaylistRules.loudness') },
    { id: 'energy', label: t('library:smartPlaylistRules.energy') },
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
    return libraryT()('library:smartRuleSummary.everyTrack');
  }
  const joiner = definition.matchAll
    ? libraryT()('library:smartRuleSummary.and')
    : libraryT()('library:smartRuleSummary.or');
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
        ? libraryT()('library:smartRuleSummary.range', {
            from: rule.value ?? '',
            to: rule.value2 ?? '',
          })
        : (rule.value ?? '');
      return `${label} ${op.replace('…', String(rule.value ?? ''))}${rule.op.includes('LastDays') ? '' : ` ${value}`}`;
    })
    .join(joiner);
}
