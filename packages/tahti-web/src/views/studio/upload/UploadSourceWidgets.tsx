import { useNavigate } from '@tanstack/react-router';
import { DownloadIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation, type TFunction } from '@tahti-player/i18n';
import { Badge, Button, Dialog } from '@tahti-player/ui';

import type { ConnectionStatus, IntegrationId } from '../../../api/sources';
import { servicePluginsForCategory } from '../../../components/plugin-store/serviceCatalog';
import { ServiceCard } from '../../../components/plugin-store/ServiceCategory';
import { ConfigureDialogHost } from '../../../components/plugin-store/shared';
import { SourceServiceIcon } from '../../../components/SourceServiceIcon';
import {
  importSourcePlugins,
  type ImportSourcePlugin,
} from '../../../plugins/import-sources';
import { ImportWizard } from './ImportWizard';
import { WIZARD_SERVICES, type WizardService } from './importWizardCatalog';

const IMPORT_PLUGINS = servicePluginsForCategory('import');

const configurePluginFor = (id: IntegrationId) =>
  IMPORT_PLUGINS.find(
    (plugin) =>
      plugin.id === id &&
      (plugin.action.kind === 'oauth' ||
        plugin.id === 'hearthis' ||
        plugin.id === 'spotify'),
  );

const OAUTH_IMPORT_UI = new Set<IntegrationId>(['soundcloud', 'google-drive']);

const UPLOAD_SOURCES = (importSourcePlugins as ImportSourcePlugin[]).filter(
  (source) =>
    source.id !== 'upload' &&
    source.id !== 'stash' &&
    source.capabilities.import &&
    (source.kind !== 'oauth' || OAUTH_IMPORT_UI.has(source.id)) &&
    (configurePluginFor(source.id) !== undefined ||
      Boolean(source.studioDeepLink)),
);

const DIALOG_SOURCES: ImportSourcePlugin[] = [
  ...UPLOAD_SOURCES,
  ...(importSourcePlugins as ImportSourcePlugin[]).filter(
    (source) =>
      (WIZARD_SERVICES as readonly string[]).includes(source.id) &&
      !UPLOAD_SOURCES.some((known) => known.id === source.id),
  ),
];

function sourceSubtitle(
  source: ImportSourcePlugin,
  status: ConnectionStatus | undefined,
  t: TFunction<['web', 'studio']>,
): string {
  if (source.kind !== 'oauth') {
    return t('studio:library.uploadSourceReady');
  }
  if (!status) {
    return t('studio:library.uploadSourceChecking');
  }
  if (status.unavailable) {
    return t('studio:library.uploadSourceUnavailable');
  }
  if (status.connected) {
    return t('library.uploadSourceConnected');
  }
  return status.configured
    ? t('studio:library.uploadSourceNotConnected')
    : t('studio:library.uploadSourceNotAvailable');
}

export function UploadSourceWidgets() {
  const { t } = useTranslation(['web', 'studio']);
  const navigate = useNavigate();
  const [statuses, setStatuses] = useState<
    Partial<Record<IntegrationId, ConnectionStatus>>
  >({});
  const [selectedId, setSelectedId] = useState<IntegrationId | null>(null);
  const [wizard, setWizard] = useState<WizardService | 'pick' | null>(null);
  const [statusTick, setStatusTick] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    for (const source of DIALOG_SOURCES) {
      if (source.kind !== 'oauth') {
        continue;
      }
      void source
        .checkStatus()
        .then((result) => result.data)
        .catch(() => ({
          connected: false,
          configured: false,
          unavailable: true,
        }))
        .then((data) => {
          if (!cancelled) {
            setStatuses((current) => ({ ...current, [source.id]: data }));
          }
        });
    }
    return () => {
      cancelled = true;
    };
  }, [statusTick]);

  const selectedPlugin = selectedId ? configurePluginFor(selectedId) : null;

  const choose = (source: ImportSourcePlugin) => {
    const status = statuses[source.id];
    setPickerOpen(false);
    const wizardService = WIZARD_SERVICES.find((id) => id === source.id);
    if (wizardService && status?.configured !== false) {
      setWizard(wizardService);
      return;
    }
    if (configurePluginFor(source.id)) {
      setSelectedId(source.id);
    } else if (source.studioDeepLink) {
      void navigate({ to: source.studioDeepLink });
    }
  };

  return (
    <section aria-labelledby="source-widgets-title">
      <h2
        id="source-widgets-title"
        className="text-foreground-secondary mb-3 text-xs font-semibold tracking-wide uppercase"
      >
        {t('studio:library.uploadSourcesTitle')}
      </h2>
      <Button
        variant="secondary"
        className="gap-2"
        data-testid="import-open"
        onClick={() => setPickerOpen(true)}
      >
        <DownloadIcon size={16} aria-hidden />
        {t('studio:library.importButton')}
      </Button>
      {pickerOpen ? (
        <Dialog
          isOpen
          onClose={() => setPickerOpen(false)}
          title={t('studio:library.importPickerTitle')}
          description={t('studio:library.importPickerHint')}
        >
          <ul
            className="mt-3 flex flex-col gap-2 sm:grid sm:grid-cols-2"
            data-testid="import-source-list"
          >
            {DIALOG_SOURCES.map((source) => {
              const status = statuses[source.id];
              const dimmed = source.kind === 'oauth' && !status?.connected;
              return (
                <li key={source.id}>
                  <Button
                    variant="secondary"
                    size="flexible"
                    className="w-full justify-start gap-3 px-3 py-2.5 text-left"
                    data-testid={`import-source-${source.id}`}
                    onClick={() => choose(source)}
                  >
                    <span className="size-10 shrink-0 overflow-hidden rounded-lg">
                      <SourceServiceIcon id={source.id} />
                    </span>
                    <span className="flex min-w-0 flex-col items-start gap-1">
                      <span className="truncate font-semibold">
                        {source.name}
                      </span>
                      <Badge
                        variant="pill"
                        color={dimmed ? 'secondary' : 'green'}
                      >
                        {sourceSubtitle(source, status, t)}
                      </Badge>
                    </span>
                  </Button>
                </li>
              );
            })}
          </ul>
        </Dialog>
      ) : null}
      {selectedPlugin ? (
        <ConfigureDialogHost.Provider
          value={{
            onClose: () => {
              setSelectedId(null);
              setStatusTick((n) => n + 1);
            },
          }}
        >
          <ServiceCard plugin={selectedPlugin} />
        </ConfigureDialogHost.Provider>
      ) : null}
      <ImportWizard start={wizard} onClose={() => setWizard(null)} />
    </section>
  );
}
