import {
  Cast,
  InfoIcon,
  LayoutGridIcon,
  SettingsIcon,
  XIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation, type ParseKeys } from '@tahti-player/i18n';
import { Box, Button, PluginStoreItem, Tooltip } from '@tahti-player/ui';

import {
  deleteRtmpTarget,
  fetchRtmpTargets,
  type RtmpTarget,
} from '../../api/broadcast';
import { webT } from '../../lib/webT';
import {
  ALL_PLUGIN_IDS,
  AUDIO_FX_PLUGINS,
  useAudioFxStore,
} from '../../plugins/audio-fx';
import { DiscordBotAddonCard } from '../../plugins/discord-bot/DiscordBotAddonCard';
import { useMasteringFeatureStore } from '../../plugins/mastering/store';
import { multicastProviders } from '../../plugins/multicast';
import { useAuthStore } from '../../stores/authStore';
import {
  ALL_WIDGET_IDS,
  useDiscoverStore,
  type DiscoverWidgetId,
} from '../../stores/discoverStore';
import { ConfirmDialog } from '../ConfirmDialog';
import { DiscoWidgetManagerPanel } from '../disco-widgets/DiscoWidgetManagerPanel';
import { WIDGET_LABEL_KEYS } from '../discover/widgetMeta';
import {
  MulticastConfigureDialog,
  type MulticastConfiguring,
} from '../MulticastConfigureDialog';
import { PageEmpty, PageError, PageLoading } from '../PageStates';
import { ColorfulAddonIcon, type AddonIconTone } from './ColorfulAddonIcon';
import { AudioPluginToggleRow } from './shared';

// ── Multicast / Audio tools ─────────────────────────────────────────────────

export function MulticastCategory() {
  const { t } = useTranslation(['web', 'settings']);
  const [targets, setTargets] = useState<RtmpTarget[] | null>(null);
  const [configuring, setConfiguring] = useState<MulticastConfiguring | null>(
    null,
  );

  const [loadError, setLoadError] = useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = useState<RtmpTarget | null>(null);

  const reload = () => {
    void fetchRtmpTargets().then((r) => {
      setTargets(r.data);
      setLoadError(r.meta.source === 'api' ? (r.meta.reason ?? null) : null);
    });
  };

  useEffect(reload, []);

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-foreground-secondary text-xs font-semibold tracking-wide uppercase">
        {t('settings:remainingCategories.streamDestinations')}
      </h3>
      {targets == null ? (
        <PageLoading label={t('loading.loadingMultistreamDestinations')} />
      ) : loadError && targets.length === 0 ? (
        <PageError
          title={t('loadErrors.couldNotLoadStreamDestinations')}
          description={loadError}
          onRetry={reload}
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {multicastProviders.map((destination, index) => {
            const target = targets.find((t) => t.provider === destination.id);
            const configured = Boolean(target);
            return (
              <PluginStoreItem
                key={destination.id}
                icon={
                  <ColorfulAddonIcon
                    tone={
                      (['red', 'purple', 'orange', 'blue'][index % 4] ??
                        'red') as AddonIconTone
                    }
                  >
                    <Cast size={22} />
                  </ColorfulAddonIcon>
                }
                name={destination.label}
                author="Multicast"
                description={
                  target
                    ? target.keyLast4
                      ? t('settings:remainingCategoriesBatch31.targetWithKey', {
                          url: target.rtmpUrl,
                          last4: target.keyLast4,
                        })
                      : target.rtmpUrl
                    : destination.rtmpUrlHint
                      ? t('settings:remainingCategoriesBatch31.mirrorVia', {
                          hint: destination.rtmpUrlHint,
                        })
                      : t('settings:remainingCategoriesBatch31.mirrorCustom')
                }
                categories={[
                  target
                    ? target.enabled
                      ? t('settings:remainingCategoriesStates.enabled')
                      : t('settings:remainingCategoriesStates.disabled')
                    : t('settings:remainingCategoriesBatch31.notConfigured'),
                ]}
                isInstalled={configured}
                onInstall={() =>
                  setConfiguring({
                    provider: destination.id,
                    existing: target ?? null,
                  })
                }
                labels={{
                  install: t('settings:remainingCategories.configure'),
                  installed: t(
                    'settings:remainingCategoriesBatch31.configured',
                  ),
                }}
                accessory={
                  <div className="flex items-center gap-1">
                    <Tooltip
                      content={t('settings:remainingCategories.configure')}
                      side="top"
                    >
                      <Button
                        size="icon-sm"
                        variant="secondary"
                        aria-label={t(
                          'settings:remainingCategoriesLabels.configureLabel',
                          { label: destination.label },
                        )}
                        onClick={() =>
                          setConfiguring({
                            provider: destination.id,
                            existing: target ?? null,
                          })
                        }
                      >
                        <SettingsIcon size={15} aria-hidden />
                      </Button>
                    </Tooltip>
                    {target ? (
                      <Tooltip
                        content={t('settings:remainingCategories.remove')}
                        side="top"
                      >
                        <Button
                          size="icon-sm"
                          variant="text"
                          intent="danger"
                          aria-label={t(
                            'settings:remainingCategoriesLabels.removeLabel',
                            { label: destination.label },
                          )}
                          onClick={() => setPendingRemove(target)}
                        >
                          <XIcon size={15} aria-hidden />
                        </Button>
                      </Tooltip>
                    ) : null}
                  </div>
                }
              />
            );
          })}
        </ul>
      )}
      {configuring ? (
        <MulticastConfigureDialog
          configuring={configuring}
          onClose={() => setConfiguring(null)}
          onSaved={() => {
            setConfiguring(null);
            reload();
          }}
        />
      ) : null}
      <ConfirmDialog
        isOpen={pendingRemove !== null}
        title={
          pendingRemove
            ? webT()('a11yNamed.removeQuestion', {
                name:
                  pendingRemove.label ??
                  t('settings:remainingCategoriesBatch31.thisDestination'),
              })
            : t('multistream.removeTitle')
        }
        description={t(
          'settings:remainingCategories.thisStreamDestinationStopsReceiving',
        )}
        confirmLabel={t('settings:remainingCategories.remove')}
        destructive
        onCancel={() => setPendingRemove(null)}
        onConfirm={() => {
          const target = pendingRemove;
          if (!target) {
            return;
          }
          setPendingRemove(null);
          void deleteRtmpTarget(target.id).then((result) => {
            if (!result.ok) {
              setLoadError(result.error);
              return;
            }
            reload();
          });
        }}
      />
    </div>
  );
}

export function AudioPluginsCategory() {
  const { t } = useTranslation(['web', 'settings']);
  const enabledPluginIds = useAudioFxStore((state) => state.enabledPluginIds);
  const togglePlugin = useAudioFxStore((state) => state.togglePlugin);
  const masteringEnabled = useMasteringFeatureStore((state) => state.enabled);
  const setMasteringEnabled = useMasteringFeatureStore(
    (state) => state.setEnabled,
  );

  return (
    <div className="flex flex-col gap-2">
      {/* Not the same "Mastering" as the Pro Editor's own EQ/Comp/Limiter/
       * Filter chain panel below (also confusingly labeled "Mastering"
       * there) — this is the client-side reference-track matching tool,
       * see plugins/mastering/README.md. */}
      <AudioPluginToggleRow
        name="Reference Match"
        author="Pro Editor"
        description={t('settings:remainingCategories.matchATrackSLoudness')}
        enabled={masteringEnabled}
        onToggle={() => setMasteringEnabled(!masteringEnabled)}
      />
      <p className="text-foreground-secondary text-xs">
        {t('settings:remainingCategories.enabledByDefaultTurningThis')}
      </p>
      <div className="border-border my-1 border-t" />
      {ALL_PLUGIN_IDS.map((id) => {
        const meta = AUDIO_FX_PLUGINS[id];
        const enabled = enabledPluginIds.includes(id);
        return (
          <AudioPluginToggleRow
            key={id}
            name={meta.label}
            author="Pro Editor"
            description={meta.description}
            enabled={enabled}
            onToggle={() => togglePlugin(id)}
          />
        );
      })}
      <p className="text-foreground-secondary text-xs">
        {t('settings:remainingCategories.onlyActivatedAudioPluginsAre')}
      </p>
    </div>
  );
}

/** Board-only platform utilities (not DSP, not per-page widgets). */
export function ToolsCategory() {
  return (
    <div className="flex flex-col gap-3">
      <DiscordBotAddonCard />
    </div>
  );
}

// ── Radio / Embed / Discovery / Channel: per-page listener & artist
// widgets, each configured here rather than in a separate settings
// section — see the file-level doc comment on PluginCategoryId. ───────────

export function DiscoveryCategory() {
  const { t } = useTranslation(['web', 'settings']);
  const user = useAuthStore((s) => s.user);

  if (!user) {
    return (
      <PageEmpty
        title={t('empties.signInToInstallDiscoverAdd')}
        description={t('empties.addOnsOnYourListenAnd')}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <DiscoverWidgetPlugins />
      <DiscoWidgetManagerPanel scope="LISTENER" />
    </div>
  );
}

const DISCOVER_WIDGET_DETAIL_KEYS = {
  'this-week-most-played':
    'remainingCategoriesBatch31.widgetThisWeekMostPlayed',
  'this-week-least-played':
    'remainingCategoriesBatch31.widgetThisWeekLeastPlayed',
  'new-to-you': 'remainingCategoriesBatch31.widgetNewToYou',
  'latest-tracks': 'remainingCategoriesBatch31.widgetLatestTracks',
  'latest-dj-sets': 'remainingCategoriesBatch31.widgetLatestDjSets',
  'most-played': 'remainingCategoriesBatch31.widgetMostPlayed',
  loved: 'remainingCategoriesBatch31.widgetLoved',
  'artist-of-the-week': 'remainingCategoriesBatch31.widgetArtistOfTheWeek',
  'random-artist': 'remainingCategoriesBatch31.widgetRandomArtist',
  'public-playlists': 'remainingCategoriesBatch31.widgetPublicPlaylists',
  'tahti-selects': 'remainingCategoriesBatch31.widgetTahtiSelects',
  'latest-releases': 'remainingCategoriesBatch31.widgetLatestReleases',
  'random-track': 'remainingCategoriesBatch31.widgetRandomTrack',
  'upcoming-events': 'remainingCategoriesBatch31.widgetUpcomingEvents',
} as const satisfies Record<DiscoverWidgetId, ParseKeys<'settings'>>;

function DiscoverWidgetPlugins() {
  const { t } = useTranslation(['web', 'discover', 'settings']);
  const enabledWidgets = useDiscoverStore((state) => state.enabledWidgets);
  const addWidget = useDiscoverStore((state) => state.addWidget);
  const [showInfo, setShowInfo] = useState(false);

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold tracking-wide uppercase">
          {t('settings:settingsAddOns.discoverWidgetsHeading')}
        </h3>
        <Tooltip
          content={t('settings:settingsAddOns.discoverWidgetsAbout')}
          side="top"
        >
          <Button
            size="icon-sm"
            variant="secondary"
            aria-label={t('settings:settingsAddOns.discoverWidgetsAbout')}
            aria-expanded={showInfo}
            onClick={() => setShowInfo((value) => !value)}
          >
            <InfoIcon size={16} aria-hidden />
          </Button>
        </Tooltip>
      </div>
      {showInfo ? (
        <Box
          variant="tertiary"
          role="note"
          className="border-primary/40 bg-primary/10 flex-row items-start gap-2 py-3"
        >
          <InfoIcon
            className="text-primary-strong mt-0.5 shrink-0"
            size={16}
            aria-hidden
          />
          <p className="text-foreground text-sm">
            {t('settings:settingsAddOns.discoverWidgetsInfo')}
          </p>
        </Box>
      ) : null}
      <div className="flex flex-col gap-3">
        {ALL_WIDGET_IDS.map((id, index) => (
          <PluginStoreItem
            key={id}
            icon={
              <ColorfulAddonIcon
                tone={
                  (['blue', 'green', 'purple', 'yellow', 'cyan', 'orange'][
                    index % 6
                  ] ?? 'blue') as AddonIconTone
                }
              >
                <LayoutGridIcon size={22} />
              </ColorfulAddonIcon>
            }
            name={t(WIDGET_LABEL_KEYS[id])}
            author="Tahti"
            description={t(DISCOVER_WIDGET_DETAIL_KEYS[id], { ns: 'settings' })}
            category={t('nav.discover')}
            isInstalled={enabledWidgets.includes(id)}
            onInstall={() => addWidget(id)}
            labels={{ installed: t('settings:settingsAddOns.added') }}
          />
        ))}
      </div>
    </section>
  );
}

export function ChannelCategory() {
  const { t } = useTranslation(['web', 'settings']);
  const user = useAuthStore((s) => s.user);

  if (!user?.channel) {
    return (
      <PageEmpty
        title={t('empties.setUpAChannelFirst')}
        description={t('empties.goLiveOrFinishChannelSetup')}
      />
    );
  }

  return <DiscoWidgetManagerPanel scope="ARTIST" />;
}
