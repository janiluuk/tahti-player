import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState, type CSSProperties, type ReactNode } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Box, Button, Tabs, Tooltip, type TabsItem } from '@tahti-player/ui';

import type { PublicChannel } from '../../api/types';
import { useDominantColor } from '../../lib/useDominantColor';
import {
  RadioVisualizerHero,
  type RadioHeroLiveChannel,
} from './RadioVisualizerHero';

const AMBIENT_FALLBACK = '12 12 16';
const AMBIENT_DARKEN = 0.55;

export function radioAmbient(rgb: [number, number, number] | null): string {
  if (!rgb) {
    return AMBIENT_FALLBACK;
  }
  return rgb.map((c) => Math.round(c * AMBIENT_DARKEN)).join(' ');
}

export function RadioPlayerWidget({
  station,
  logoUrl,
  artworkUrl = null,
  liveChannel = null,
  online,
  offlineContent,
  info,
  actions,
  onPlay,
  isPlaying = false,
  playLabel,
  pauseLabel,
  notice,
  tabs,
  selectedTabIndex,
  onTabChange,
  defaultExpanded = false,
}: {
  station: PublicChannel;
  logoUrl: string | null;
  artworkUrl?: string | null;
  liveChannel?: RadioHeroLiveChannel | null;
  online: boolean;
  offlineContent?: ReactNode;
  info: ReactNode;
  actions: ReactNode;
  onPlay?: () => void;
  isPlaying?: boolean;
  playLabel?: string;
  pauseLabel?: string;
  notice?: ReactNode;
  tabs: TabsItem[];
  selectedTabIndex: number;
  onTabChange: (index: number) => void;
  defaultExpanded?: boolean;
}) {
  const { t } = useTranslation('web');
  const [expanded, setExpanded] = useState(defaultExpanded);
  const toggleLabel = expanded
    ? t('radio.minimizePlayer')
    : t('radio.expandPlayer');
  const ToggleIcon = expanded ? ChevronUpIcon : ChevronDownIcon;
  const ambient = radioAmbient(useDominantColor(artworkUrl));
  const reducedMotion = useReducedMotion();

  return (
    <div className="relative pb-5 md:pb-4">
      <Box
        variant="secondary"
        className="relative flex flex-col overflow-hidden rounded-xl p-0"
        data-testid="radio-player-widget"
        data-expanded={expanded}
        style={{ '--radio-ambient': ambient } as CSSProperties}
      >
        {online ? (
          <RadioVisualizerHero
            station={station}
            logoUrl={logoUrl}
            artworkUrl={artworkUrl}
            liveChannel={liveChannel}
            info={info}
            actions={actions}
            onPlay={onPlay}
            isPlaying={isPlaying}
            playLabel={playLabel}
            pauseLabel={pauseLabel}
            embedded
            compact={!expanded}
          />
        ) : (
          <div className="p-4 sm:p-6" data-testid="radio-player-widget-offline">
            {offlineContent}
          </div>
        )}
        {notice ? (
          // Overlaid on the top of the hero, not in the flow, so an
          // unavailable-station banner never pushes the layout around.
          <div className="pointer-events-none absolute inset-x-0 top-0 z-30 p-2 sm:p-3">
            <div className="pointer-events-auto">{notice}</div>
          </div>
        ) : null}
        <AnimatePresence initial={false}>
          {expanded ? (
            <motion.div
              key="radio-player-tabs"
              className="border-border overflow-hidden border-t"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{
                duration: reducedMotion ? 0 : 0.35,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <Tabs
                listClassName="border-border border-b px-2.5 pt-1.5 sm:px-3"
                panelClassName="h-[min(22rem,36dvh)] overflow-y-auto p-2 sm:p-3"
                selectedIndex={selectedTabIndex}
                onChange={onTabChange}
                items={tabs}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </Box>
      <Tooltip content={toggleLabel} side="bottom">
        <Button
          size="flexible"
          variant="plain"
          data-testid="radio-player-widget-toggle"
          aria-label={toggleLabel}
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          className="border-border bg-background text-foreground-secondary hover:text-foreground focus-visible:ring-focus-ring absolute bottom-0 left-1/2 z-20 inline-flex h-10 w-14 -translate-x-1/2 items-center justify-center rounded-full border p-0 shadow-sm transition-colors focus-visible:ring-2 active:scale-100 md:h-7 md:w-12"
        >
          <ToggleIcon size={16} aria-hidden />
        </Button>
      </Tooltip>
    </div>
  );
}
