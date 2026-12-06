import { ChevronDownIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Input, Select, Tooltip } from '@tahti-player/ui';

import {
  RELEASE_CREDIT_ROLES,
  type ReleaseCredit,
  type ReleaseCreditRole,
} from '../api/studio-types';
import { cn } from '../lib/cn';
import { webT } from '../lib/webT';
import { PageEmpty } from './PageStates';

type Props = {
  value: ReleaseCredit[];
  onChange: (next: ReleaseCredit[]) => void;
  disabled?: boolean;
};

/** Extra contributor credits (beyond the channel's Members/Credits roster)
 * for a single track — collapsed by default since most tracks don't need
 * this, same role vocabulary as release credits (StudioDistributionView's
 * "Credits & roles" editor). */
export function TrackCreditsEditor({ value, onChange, disabled }: Props) {
  const { t } = useTranslation('web');
  const [expanded, setExpanded] = useState(false);
  const addCredit = () => onChange([...value, { role: 'writer', name: '' }]);

  return (
    <div className="border-border rounded-xl border">
      <Button
        variant="plain"
        size="flexible"
        type="button"
        onClick={() => setExpanded((current) => !current)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 rounded-none p-4 text-left whitespace-normal active:scale-100"
      >
        <span>
          <span className="block font-medium">
            {t('jsxText30j.extraCredits')}
            {value.length > 0 ? ` (${value.length})` : ''}
          </span>
          <span className="text-foreground-secondary block text-xs">
            {t('trackCreditsEditor.writersPerformersProducersEtcBeyond')}
          </span>
        </span>
        <ChevronDownIcon
          size={18}
          aria-hidden
          className={cn('transition-transform', expanded && 'rotate-180')}
        />
      </Button>
      {expanded && (
        <div className="border-border border-t p-4 pt-3">
          {value.length === 0 && (
            <PageEmpty
              title={t('empties.noExtraCredits')}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={disabled}
                  onClick={addCredit}
                >
                  <PlusIcon size={16} aria-hidden />
                  {t('emptyActions.addCredit')}
                </Button>
              }
            />
          )}
          <ul className="flex flex-col gap-2">
            {value.map((credit, index) => (
              <li
                key={index}
                className="grid gap-2 sm:grid-cols-[8rem_1fr_8rem_auto]"
              >
                <Select
                  className="text-xs"
                  options={RELEASE_CREDIT_ROLES.map((role) => ({
                    id: role,
                    label: role,
                  }))}
                  value={credit.role}
                  disabled={disabled}
                  label={t('trackCreditsEditor.creditRole')}
                  onValueChange={(role) => {
                    const next = [...value];
                    next[index] = {
                      ...credit,
                      role: role as ReleaseCreditRole,
                    };
                    onChange(next);
                  }}
                />
                <Input
                  value={credit.name}
                  placeholder={t('trackCreditsEditor.name')}
                  disabled={disabled}
                  aria-label={t('trackCreditsEditor.creditName')}
                  onChange={(event) => {
                    const next = [...value];
                    next[index] = { ...credit, name: event.target.value };
                    onChange(next);
                  }}
                />
                <Input
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={
                    credit.artistUsername ? `@${credit.artistUsername}` : ''
                  }
                  placeholder="@username"
                  disabled={disabled}
                  maxLength={33}
                  aria-label={t('trackCreditsEditor.tahtiUsername')}
                  onChange={(event) => {
                    const raw = event.target.value
                      .trim()
                      .replace(/^@/, '')
                      .toLowerCase();
                    const next = [...value];
                    next[index] = {
                      ...credit,
                      artistUsername: raw.length > 0 ? raw : undefined,
                    };
                    onChange(next);
                  }}
                />
                <Tooltip
                  content={webT()('a11yNamed.removeCredit', {
                    name: credit.name || index + 1,
                  })}
                  side="top"
                >
                  <Button
                    size="icon-sm"
                    variant="text"
                    disabled={disabled}
                    aria-label={webT()('a11yNamed.removeCredit', {
                      name: credit.name || index + 1,
                    })}
                    onClick={() =>
                      onChange(value.filter((_, i) => i !== index))
                    }
                  >
                    <Trash2Icon
                      className="text-accent-red-strong"
                      size={14}
                      aria-hidden
                    />
                  </Button>
                </Tooltip>
              </li>
            ))}
          </ul>
          {value.length > 0 && (
            <Button
              size="sm"
              variant="secondary"
              className="mt-2"
              disabled={disabled}
              onClick={addCredit}
            >
              <PlusIcon size={14} aria-hidden className="mr-1.5" />
              {t('emptyActions.addCredit')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
