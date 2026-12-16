import { useState } from 'react';
import { toast } from 'sonner';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

import {
  collectDiagnostics,
  getNativeDiagnostics,
} from '../lib/diagnostics/desktopDiagnostics';

/** Settings → Integrations in the desktop app: copies version, platform and the startup log for a bug report. */
export function DesktopDiagnosticsRow() {
  const { t } = useTranslation(['settings']);
  const [copying, setCopying] = useState(false);
  const native = getNativeDiagnostics();
  if (!native) {
    return null;
  }
  const copy = async () => {
    setCopying(true);
    try {
      const report = await collectDiagnostics(
        native,
        __APP_VERSION__.split('+')[0] ?? __APP_VERSION__,
        navigator.userAgent,
      );
      await navigator.clipboard.writeText(report);
      toast.success(t('settings:desktopDiagnosticsRow.copied'));
    } catch {
      toast.error(t('settings:desktopDiagnosticsRow.copyFailed'));
    } finally {
      setCopying(false);
    }
  };
  return (
    <div className="flex flex-col gap-2" data-testid="integration-diagnostics">
      <p className="text-sm font-medium">
        {t('settings:desktopDiagnosticsRow.title')}
      </p>
      <p className="text-foreground-secondary text-sm">
        {t('settings:desktopDiagnosticsRow.description')}
      </p>
      <div>
        <Button
          size="sm"
          variant="secondary"
          disabled={copying}
          onClick={() => void copy()}
          data-testid="integration-diagnostics-copy"
        >
          {t('settings:desktopDiagnosticsRow.copy')}
        </Button>
      </div>
    </div>
  );
}
