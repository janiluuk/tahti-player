import {
  AudioWaveformIcon,
  ChevronDownIcon,
  DownloadIcon,
  HistoryIcon,
  LayoutGridIcon,
  PaletteIcon,
  RadioIcon,
  RadioTowerIcon,
  RocketIcon,
  WrenchIcon,
  type LucideIcon,
} from 'lucide-react';
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { loadDiscoverNamespace, useTranslation } from '@tahti-player/i18n';
import { Box, Button, Loader, Tabs } from '@tahti-player/ui';

import {
  pluginAudienceForTarget,
  pluginCategories,
  pluginCategoriesForRole,
  type PluginCategoryId,
  type PluginCategoryTarget,
} from '../content/pluginStoreCategories';
import { getAccountRole } from '../lib/accountRoles';
import { hasNativePlayer } from '../lib/nativeCapabilities';
import { useAuthStore } from '../stores/authStore';
import { useSettingsModalStore } from '../stores/settingsModalStore';
import {
  ColorfulAddonIcon,
  type AddonIconTone,
} from './plugin-store/ColorfulAddonIcon';

const RadioCategory = lazy(() =>
  import('./plugin-store/RadioCategory').then((module) => ({
    default: module.RadioCategory,
  })),
);
const ListenAddonsPanel = lazy(() =>
  import('./ListenAddonsPanel').then((module) => ({
    default: module.ListenAddonsPanel,
  })),
);
const loadRemainingCategories = () =>
  Promise.all([
    import('./plugin-store/RemainingCategories'),
    loadDiscoverNamespace(),
  ]).then(([module]) => module);
const DiscoveryCategory = lazy(() =>
  loadRemainingCategories().then((module) => ({
    default: module.DiscoveryCategory,
  })),
);
const ImportTutorial = lazy(() =>
  import('./plugin-store/ImportTutorial').then((module) => ({
    default: module.ImportTutorial,
  })),
);
const ServiceCategory = lazy(() =>
  import('./plugin-store/ServiceCategory').then((module) => ({
    default: module.ServiceCategory,
  })),
);
const DspUrlPasteCard = lazy(() =>
  import('./plugin-store/ServiceCategory').then((module) => ({
    default: module.DspUrlPasteCard,
  })),
);
const SoulseekAddonCard = lazy(() =>
  import('../plugins/soulseek/SoulseekAddonCard').then((module) => ({
    default: module.SoulseekAddonCard,
  })),
);
const MulticastCategory = lazy(() =>
  loadRemainingCategories().then((module) => ({
    default: module.MulticastCategory,
  })),
);
const VisualizersCategory = lazy(() =>
  import('./plugin-store/VisualizersCategory').then((module) => ({
    default: module.VisualizersCategory,
  })),
);
const ChannelCategory = lazy(() =>
  loadRemainingCategories().then((module) => ({
    default: module.ChannelCategory,
  })),
);
const AudioPluginsCategory = lazy(() =>
  loadRemainingCategories().then((module) => ({
    default: module.AudioPluginsCategory,
  })),
);
const ToolsCategory = lazy(() =>
  loadRemainingCategories().then((module) => ({
    default: module.ToolsCategory,
  })),
);

const categoryKey = (id: PluginCategoryId) =>
  id === 'listener' ? 'Listener' : id === 'artist' ? 'Artist' : 'Admin';

export function PluginStorePanel() {
  const { t } = useTranslation(['web', 'settings']);
  const isOpen = useSettingsModalStore((state) => state.isOpen);
  const pluginCategory = useSettingsModalStore((state) => state.pluginCategory);
  const user = useAuthStore((state) => state.user);
  const role = user ? getAccountRole(user) : 'LISTENER';
  const categories = useMemo(() => pluginCategoriesForRole(role), [role]);
  const [category, setCategory] = useState<PluginCategoryId>('listener');

  useEffect(() => {
    if (isOpen && pluginCategory) {
      setCategory(pluginAudienceForTarget(pluginCategory));
    }
  }, [isOpen, pluginCategory]);

  useEffect(() => {
    if (!categories.some((candidate) => candidate.id === category)) {
      setCategory('listener');
    }
  }, [categories, category]);

  const selectedIndex = Math.max(
    0,
    categories.findIndex((candidate) => candidate.id === category),
  );

  return (
    <div className="@container min-w-0">
      <Tabs
        vertical
        className="flex min-w-0 flex-col gap-4 @2xl:flex-row"
        listClassName="flex min-w-0 w-full flex-wrap gap-1 @2xl:w-40 @2xl:flex-nowrap @2xl:flex-col shrink-0"
        panelClassName="min-w-0 flex-1"
        selectedIndex={selectedIndex}
        onChange={(index) => setCategory(categories[index]!.id)}
        items={categories.map((candidate) => ({
          id: candidate.id,
          label: (
            <span className="flex min-w-0 items-center gap-2">
              <candidate.icon
                size={14}
                aria-hidden
                className={`shrink-0 ${
                  candidate.id === 'listener'
                    ? 'text-accent-blue-strong'
                    : candidate.id === 'artist'
                      ? 'text-accent-purple-strong'
                      : 'text-accent-orange-strong'
                }`}
              />
              <span className="truncate">
                {t(
                  `settings:settingsAddOns.category${categoryKey(candidate.id)}`,
                )}
              </span>
            </span>
          ),
          content: (
            <AudienceBody
              key={`${candidate.id}:${pluginCategory ?? ''}`}
              categoryId={candidate.id}
              target={pluginCategory}
            />
          ),
        }))}
      />
    </div>
  );
}

function ScrobblingMovedNotice() {
  const { t } = useTranslation(['web', 'settings']);
  return (
    <Box
      variant="tertiary"
      className="items-start gap-3 py-3"
      data-testid="scrobbling-moved-notice"
    >
      <p className="text-foreground text-sm">
        {t('settings:settingsAddOns.scrobblingMoved')}
      </p>
      <Button
        size="sm"
        variant="secondary"
        onClick={() =>
          useSettingsModalStore
            .getState()
            .open('playback', undefined, undefined, undefined, 'integrations')
        }
      >
        {t('settings:settingsAddOns.openIntegrations')}
      </Button>
    </Box>
  );
}

function AudienceBody({
  categoryId,
  target,
}: {
  categoryId: PluginCategoryId;
  target: PluginCategoryTarget | null;
}) {
  const { t } = useTranslation(['web', 'settings']);
  const category = pluginCategories(t).find(
    (candidate) => candidate.id === categoryId,
  )!;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-foreground-secondary text-sm">
        {t(
          `settings:settingsAddOns.category${categoryKey(category.id)}Description`,
        )}
      </p>
      {categoryId === 'listener' ? <ListenerAddons target={target} /> : null}
      {categoryId === 'artist' ? <ArtistAddons target={target} /> : null}
      {categoryId === 'admin' ? <AdminAddons /> : null}
    </div>
  );
}

function AddonGroup({
  title,
  description,
  Icon,
  tone,
  defaultOpen = false,
  children,
}: {
  title: string;
  description: string;
  Icon: LucideIcon;
  tone: AddonIconTone;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const { t } = useTranslation(['web', 'settings']);
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    if (defaultOpen) {
      setOpen(true);
    }
  }, [defaultOpen]);

  return (
    <section className="border-border rounded-md border">
      <h2 className="m-0">
        <Button
          variant="text"
          size="flexible"
          className="w-full gap-3 rounded-none p-3 text-left whitespace-normal active:scale-100"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="size-9 shrink-0 overflow-hidden rounded-md">
            <ColorfulAddonIcon tone={tone}>
              <Icon size={18} />
            </ColorfulAddonIcon>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{title}</span>
            <span className="text-foreground-secondary block text-xs">
              {description}
            </span>
          </span>
          <ChevronDownIcon
            size={16}
            aria-hidden
            className={open ? 'rotate-180' : undefined}
          />
        </Button>
      </h2>
      {open ? (
        <Suspense
          fallback={
            <div className="border-border flex min-h-24 items-center justify-center border-t p-3">
              <Loader label={t('settings:settingsAddOns.loading')} />
            </div>
          }
        >
          <div className="border-border flex flex-col gap-3 border-t p-3">
            {children}
          </div>
        </Suspense>
      ) : null}
    </section>
  );
}

function ListenerAddons({ target }: { target: PluginCategoryTarget | null }) {
  const { t } = useTranslation(['web', 'settings']);
  const initial =
    target === 'listen'
      ? 'listen'
      : target === 'discovery'
        ? 'discovery'
        : target === 'scrobbling'
          ? 'history'
          : 'radio';

  return (
    <>
      <AddonGroup
        title={t('settings:settingsAddOns.radio')}
        description={t('settings:settingsAddOns.radioDescription')}
        Icon={RadioIcon}
        tone="purple"
        defaultOpen={initial === 'radio'}
      >
        <RadioCategory />
      </AddonGroup>
      <AddonGroup
        title={t('settings:settingsAddOns.listenWidgets')}
        description={t('settings:settingsAddOns.listenWidgetsDescription')}
        Icon={LayoutGridIcon}
        tone="blue"
        defaultOpen={initial === 'listen'}
      >
        <ListenAddonsPanel />
      </AddonGroup>
      <AddonGroup
        title={t('settings:settingsAddOns.discoverWidgets')}
        description={t('settings:settingsAddOns.discoverWidgetsDescription')}
        Icon={RocketIcon}
        tone="orange"
        defaultOpen={initial === 'discovery'}
      >
        <DiscoveryCategory />
      </AddonGroup>
      <AddonGroup
        title={t('settings:settingsAddOns.history')}
        description={t('settings:settingsAddOns.historyDescription')}
        Icon={HistoryIcon}
        tone="green"
        defaultOpen={initial === 'history'}
      >
        <ScrobblingMovedNotice />
      </AddonGroup>
    </>
  );
}

function ArtistAddons({ target }: { target: PluginCategoryTarget | null }) {
  const { t } = useTranslation(['web', 'settings']);
  const initial =
    target === 'export' || target === 'fingerprinting'
      ? 'releasing'
      : target === 'multicast'
        ? 'broadcast'
        : target === 'visualizers' || target === 'channel'
          ? 'channel'
          : target === 'audio-plugins'
            ? 'production'
            : 'import';

  return (
    <>
      <AddonGroup
        title={t('settings:settingsAddOns.import')}
        description={t('settings:settingsAddOns.importDescription')}
        Icon={DownloadIcon}
        tone="cyan"
        defaultOpen={initial === 'import'}
      >
        <ImportTutorial />
        <ServiceCategory categoryId="import" />
        {hasNativePlayer() ? <SoulseekAddonCard /> : null}
      </AddonGroup>
      <AddonGroup
        title={t('settings:settingsAddOns.releasing')}
        description={t('settings:settingsAddOns.releasingDescription')}
        Icon={RocketIcon}
        tone="orange"
        defaultOpen={initial === 'releasing'}
      >
        <DspUrlPasteCard />
        <ServiceCategory categoryId="export" />
        <ServiceCategory categoryId="fingerprinting" />
      </AddonGroup>
      <AddonGroup
        title={t('settings:settingsAddOns.broadcast')}
        description={t('settings:settingsAddOns.broadcastDescription')}
        Icon={RadioTowerIcon}
        tone="red"
        defaultOpen={initial === 'broadcast'}
      >
        <MulticastCategory />
      </AddonGroup>
      <AddonGroup
        title={t('settings:settingsAddOns.channel')}
        description={t('settings:settingsAddOns.channelDescription')}
        Icon={PaletteIcon}
        tone="purple"
        defaultOpen={initial === 'channel'}
      >
        <VisualizersCategory />
        <ChannelCategory />
      </AddonGroup>
      <AddonGroup
        title={t('settings:settingsAddOns.production')}
        description={t('settings:settingsAddOns.productionDescription')}
        Icon={AudioWaveformIcon}
        tone="yellow"
        defaultOpen={initial === 'production'}
      >
        <AudioPluginsCategory />
      </AddonGroup>
    </>
  );
}

function AdminAddons() {
  const { t } = useTranslation(['web', 'settings']);
  return (
    <AddonGroup
      title={t('settings:settingsAddOns.operations')}
      description={t('settings:settingsAddOns.operationsDescription')}
      Icon={WrenchIcon}
      tone="blue"
      defaultOpen
    >
      <ToolsCategory />
    </AddonGroup>
  );
}
