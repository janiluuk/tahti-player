/** One line the desktop app logged while it started. */
export type StartupLogEntry = {
  timestamp: string;
  level: string;
  message: string;
};

/** What the desktop entry (`packages/player/src/main.tsx`) provides for bug reports. */
export type TahtiNativeDiagnostics = {
  startupLogs: () => Promise<StartupLogEntry[]>;
  isFlatpak: () => Promise<boolean>;
};

declare global {
  var __TAHTI_NATIVE_DIAGNOSTICS__: TahtiNativeDiagnostics | undefined;
}

export function getNativeDiagnostics(): TahtiNativeDiagnostics | null {
  return globalThis.__TAHTI_NATIVE_DIAGNOSTICS__ ?? null;
}

/** Plain-text report for a bug report: version, platform and the startup log. */
export function formatDiagnostics({
  version,
  userAgent,
  flatpak,
  logs,
}: {
  version: string;
  userAgent: string;
  flatpak: boolean;
  logs: StartupLogEntry[];
}): string {
  const lines = [
    `Tahti Player ${version}`,
    `Platform: ${userAgent}`,
    `Flatpak: ${flatpak ? 'yes' : 'no'}`,
    '',
    `Startup log (${logs.length} lines):`,
    ...logs.map(
      (entry) =>
        `${entry.timestamp} ${entry.level.toUpperCase()} ${entry.message}`,
    ),
  ];
  return lines.join('\n');
}

/** Collects the report from the native side; a failing call leaves its part empty. */
export async function collectDiagnostics(
  native: TahtiNativeDiagnostics,
  version: string,
  userAgent: string,
): Promise<string> {
  const [logs, flatpak] = await Promise.all([
    native.startupLogs().catch(() => [] as StartupLogEntry[]),
    native.isFlatpak().catch(() => false),
  ]);
  return formatDiagnostics({ version, userAgent, flatpak, logs });
}
