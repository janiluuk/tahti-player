import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import type { RepeatMode } from '@tahti-player/model';
import {
  Input,
  SectionShell,
  SegmentedControl,
  Slider,
  Tabs,
} from '@tahti-player/ui';

import { formatPercent } from '../../../lib/locale';
import { getNativeLibrary } from '../../../lib/nativeLibrary';
import type { NormalizationMode } from '../../../lib/replayGain';
import { useAuthStore } from '../../../stores/authStore';
import {
  clampSkipSeconds,
  CROSSFADE_SECONDS_MAX,
  SKIP_SECONDS_MAX,
  SKIP_SECONDS_MIN,
  usePlaybackPrefsStore,
} from '../../../stores/playbackPrefsStore';
import { usePlayerStore } from '../../../stores/playerStore';
import { MyRadioStations } from '../MyRadioStations';
import { SettingsToggle } from '../SettingsFields';
import { FullPlayerTitleTransitionSetting } from './FullPlayerTitleTransitionSetting';

function NormalizationField() {
  const { t } = useTranslation(['web', 'settings']);
  const options = [
    { id: 'off', label: t('settings:settingsPlayback.off') },
    { id: 'track', label: t('settings:settingsPlayback.track') },
    { id: 'album', label: t('settings:settingsPlayback.album') },
  ] as const satisfies readonly { id: NormalizationMode; label: string }[];
  const normalization = usePlaybackPrefsStore((s) => s.normalization);
  const setNormalization = usePlaybackPrefsStore((s) => s.setNormalization);
  return (
    <div className="flex flex-col gap-2">
      <span className="text-foreground text-sm font-semibold">
        {t('settings:settingsPlayback.normalization')}
      </span>
      <SegmentedControl
        aria-label={t('settings:settingsPlayback.normalization')}
        options={options}
        value={normalization}
        onChange={setNormalization}
        className="self-start"
      />
      <p className="text-foreground-secondary text-sm select-none">
        {t('settings:settingsPlayback.normalizationDescription')}
      </p>
    </div>
  );
}

const SECTION_DIVIDER = 'border-border border-t pt-6';
const TAB_BODY = 'flex w-full max-w-xl flex-col gap-6';

function SkipDurationField() {
  const { t } = useTranslation(['web', 'settings']);
  const skipSeconds = usePlaybackPrefsStore((s) => s.skipSeconds);
  const setSkipSeconds = usePlaybackPrefsStore((s) => s.setSkipSeconds);
  const [draft, setDraft] = useState(String(skipSeconds));

  useEffect(() => {
    setDraft(String(skipSeconds));
  }, [skipSeconds]);

  const commit = () => {
    const next = clampSkipSeconds(Number(draft));
    setSkipSeconds(next);
    setDraft(String(next));
  };

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        commit();
      }}
    >
      <Input
        enterKeyHint="done"
        variant="number"
        min={SKIP_SECONDS_MIN}
        max={SKIP_SECONDS_MAX}
        label={t('settings:settingsPlayback.skipDuration')}
        description={t('settings:settingsPlayback.skipDurationDescription', {
          min: SKIP_SECONDS_MIN,
          max: SKIP_SECONDS_MAX,
        })}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
      />
    </form>
  );
}

function OutputTab() {
  const { t } = useTranslation(['web', 'settings']);
  const volume = usePlayerStore((s) => s.volume);
  const muted = usePlayerStore((s) => s.muted);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const hasLocalAnalysis = Boolean(getNativeLibrary()?.analysis);
  return (
    <div className={TAB_BODY}>
      <SectionShell title={t('settings:settingsPlayback.output')}>
        <div className="flex flex-col gap-6">
          <div className="px-2">
            <Slider
              label={t('settings:settingsPlayback.volume')}
              description={t('settings:settingsPlayback.volumeDescription')}
              showFooter
              formatValue={(value) => formatPercent(value / 100)}
              min={0}
              max={100}
              step={1}
              startLabel={t('settings:settingsPlayback.quiet')}
              endLabel={t('settings:settingsPlayback.loud')}
              value={Math.round(volume * 100)}
              onValueChange={(value) => setVolume(value / 100)}
            />
          </div>
          <SettingsToggle
            label={t('settings:settingsPlayback.mute')}
            description={t('settings:settingsPlayback.muteDescription')}
            value={muted}
            onChange={() => toggleMute()}
          />
          {hasLocalAnalysis ? <NormalizationField /> : null}
        </div>
      </SectionShell>
    </div>
  );
}

function CrossfadeField() {
  const { t } = useTranslation(['web', 'settings']);
  const seconds = usePlaybackPrefsStore((s) => s.crossfadeSeconds);
  const setSeconds = usePlaybackPrefsStore((s) => s.setCrossfadeSeconds);
  return (
    <div className="px-2" data-testid="settings-crossfade">
      <Slider
        label={t('settings:settingsPlayback.crossfade')}
        description={t('settings:settingsPlayback.crossfadeDescription')}
        showFooter
        unit=" s"
        min={0}
        max={CROSSFADE_SECONDS_MAX}
        step={1}
        startLabel={t('settings:settingsPlayback.crossfadeOff')}
        endLabel={`${CROSSFADE_SECONDS_MAX} s`}
        value={seconds}
        onValueChange={setSeconds}
      />
    </div>
  );
}

function QueueTab() {
  const { t } = useTranslation(['web', 'settings']);
  const repeatOptions = [
    { id: 'off', label: t('settings:settingsPlayback.off') },
    { id: 'all', label: t('settings:settingsPlayback.repeatQueue') },
    { id: 'one', label: t('settings:settingsPlayback.repeatTrack') },
  ] as const satisfies readonly { id: RepeatMode; label: string }[];
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeatMode = usePlayerStore((s) => s.repeatMode);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const setRepeatMode = usePlayerStore((s) => s.setRepeatMode);
  return (
    <div className={TAB_BODY}>
      <SectionShell title={t('settings:settingsPlayback.queue')}>
        <div className="flex flex-col gap-6">
          <SettingsToggle
            label={t('settings:settingsPlayback.shuffle')}
            description={t('settings:settingsPlayback.shuffleDescription')}
            value={shuffle}
            onChange={() => toggleShuffle()}
          />
          <div className="flex flex-col gap-2">
            <span className="text-foreground text-sm font-semibold">
              {t('settings:settingsPlayback.repeat')}
            </span>
            <SegmentedControl
              aria-label={t('settings:settingsPlayback.repeat')}
              options={repeatOptions}
              value={repeatMode}
              onChange={setRepeatMode}
              className="self-start"
            />
            <p className="text-foreground-secondary text-sm select-none">
              {t('settings:settingsPlayback.repeatDescription')}
            </p>
          </div>
        </div>
      </SectionShell>
      <SectionShell
        title={t('settings:settingsPlayback.skipping')}
        className={SECTION_DIVIDER}
      >
        <div className="flex flex-col gap-6">
          <SkipDurationField />
          <CrossfadeField />
        </div>
      </SectionShell>
    </div>
  );
}

function PlayerTab() {
  const { t } = useTranslation(['web', 'settings']);
  const keepScreenOn = usePlaybackPrefsStore((s) => s.keepScreenOn);
  const setKeepScreenOn = usePlaybackPrefsStore((s) => s.setKeepScreenOn);
  return (
    <div className={TAB_BODY}>
      <SectionShell title={t('settings:settingsPlayback.fullScreenPlayer')}>
        <div className="flex flex-col gap-6">
          <FullPlayerTitleTransitionSetting />
          {'wakeLock' in navigator ? (
            <SettingsToggle
              label={t('settings:settingsPlayback.keepScreenOn')}
              description={t(
                'settings:settingsPlayback.keepScreenOnDescription',
              )}
              value={keepScreenOn}
              onChange={(value) => setKeepScreenOn(value)}
            />
          ) : null}
        </div>
      </SectionShell>
    </div>
  );
}

function RadioTab() {
  const { t } = useTranslation(['web', 'settings']);
  const channelAutoplay = usePlaybackPrefsStore((s) => s.channelAutoplay);
  const setChannelAutoplay = usePlaybackPrefsStore((s) => s.setChannelAutoplay);
  const signedIn = useAuthStore((s) => Boolean(s.user));
  return (
    <div className={TAB_BODY}>
      <SectionShell title={t('settings:settingsPlayback.channels')}>
        <SettingsToggle
          label={t('settings:settingsPlayback.channelAutoplay')}
          description={t(
            'settings:settingsPlayback.channelAutoplayDescription',
          )}
          value={channelAutoplay}
          onChange={(value) => setChannelAutoplay(value)}
        />
      </SectionShell>
      {signedIn ? (
        <SectionShell
          title={t('settings:settingsPlayback.myRadioStations')}
          className={SECTION_DIVIDER}
        >
          <MyRadioStations />
        </SectionShell>
      ) : null}
    </div>
  );
}

export function PlaybackPanel() {
  const { t } = useTranslation(['web', 'settings']);
  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <div className="flex w-full max-w-xl flex-col" data-testid="playback-panel">
      <Tabs
        variant="underline"
        selectedIndex={selectedIndex}
        onChange={setSelectedIndex}
        listClassName="flex-wrap"
        panelClassName="pt-4"
        items={[
          {
            id: 'output',
            label: t('settings:settingsPlayback.tabOutput'),
            content: <OutputTab />,
          },
          {
            id: 'queue',
            label: t('settings:settingsPlayback.tabQueue'),
            content: <QueueTab />,
          },
          {
            id: 'player',
            label: t('settings:settingsPlayback.tabPlayer'),
            content: <PlayerTab />,
          },
          {
            id: 'radio',
            label: t('settings:settingsPlayback.tabRadio'),
            content: <RadioTab />,
          },
        ]}
      />
    </div>
  );
}
