import { UsersIcon, XIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Badge, Button, Toggle, Tooltip } from '@tahti-player/ui';

import type { JamParticipant } from '../api/types';

type Props = {
  participants: JamParticipant[];
  /** When set, each guest gets a "Can control" toggle (the host's view). */
  onSetControl?: (userId: string, canControl: boolean) => void;
  /** When set, each guest gets a remove button (the host's view). */
  onRemove?: (participant: JamParticipant) => void;
  /** Guests whose control change is still saving. */
  pendingUserIds?: ReadonlySet<string>;
};

function nameOf(p: JamParticipant): string {
  return p.displayName?.trim() || p.username;
}

export function JamParticipantList({
  participants,
  onSetControl,
  onRemove,
  pendingUserIds,
}: Props) {
  const { t } = useTranslation(['web', 'community']);
  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        <UsersIcon size={16} className="text-foreground-secondary" />
        <h2 className="text-sm font-bold tracking-tight">
          {participants.length} jamming
        </h2>
      </div>
      <ul className="flex flex-wrap gap-2">
        {participants.map((p) => {
          const name = nameOf(p);
          const isGuest = p.role !== 'HOST';
          return (
            <li
              key={p.userId}
              className="border-border/60 bg-background-secondary/40 flex items-center gap-2 rounded-full border py-1 pr-3 pl-1"
            >
              <span className="bg-primary/20 text-primary-strong flex size-6 items-center justify-center rounded-full text-xs font-bold">
                {name.slice(0, 1).toUpperCase()}
              </span>
              <span className="text-xs font-semibold">{name}</span>
              {p.role === 'HOST' && (
                <Badge variant="pill" color="blue">
                  {t('community:jamParticipantList.host')}
                </Badge>
              )}
              {isGuest && onSetControl ? (
                <span className="text-foreground-secondary flex items-center gap-1.5 text-xs">
                  {t('community:jamParticipantList.canControl')}
                  <Toggle
                    checked={p.canControl === true}
                    disabled={pendingUserIds?.has(p.userId)}
                    label={t(
                      'community:jamParticipantListLabels.letNameControlPlayback',
                      { name },
                    )}
                    onChange={(checked) => onSetControl(p.userId, checked)}
                  />
                </span>
              ) : isGuest && p.canControl === true ? (
                <Badge variant="pill" color="green">
                  {t('community:jamParticipantList.canControl')}
                </Badge>
              ) : null}
              {isGuest && onRemove ? (
                <Tooltip
                  content={t(
                    'community:jamParticipantListLabels.removeNameFromTheJam',
                    {
                      name,
                    },
                  )}
                  side="top"
                >
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={t(
                      'community:jamParticipantListLabels.removeNameFromTheJam',
                      { name },
                    )}
                    disabled={pendingUserIds?.has(p.userId)}
                    onClick={() => onRemove(p)}
                  >
                    <XIcon size={14} />
                  </Button>
                </Tooltip>
              ) : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}
