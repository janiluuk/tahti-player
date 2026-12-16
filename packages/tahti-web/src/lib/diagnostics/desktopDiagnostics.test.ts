import { describe, expect, it } from 'vitest';

import { collectDiagnostics, formatDiagnostics } from './desktopDiagnostics';

describe('desktop diagnostics', () => {
  it('formats version, platform and every startup line', () => {
    const report = formatDiagnostics({
      version: '0.0.650',
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64)',
      flatpak: true,
      logs: [
        {
          timestamp: '2026-12-16T03:00:00Z',
          level: 'info',
          message: 'Library opened',
        },
        {
          timestamp: '2026-12-16T03:00:01Z',
          level: 'warn',
          message: 'MPD port busy',
        },
      ],
    });
    expect(report).toBe(
      [
        'Tahti Player 0.0.650',
        'Platform: Mozilla/5.0 (X11; Linux x86_64)',
        'Flatpak: yes',
        '',
        'Startup log (2 lines):',
        '2026-12-16T03:00:00Z INFO Library opened',
        '2026-12-16T03:00:01Z WARN MPD port busy',
      ].join('\n'),
    );
  });

  it('still reports when the native calls fail', async () => {
    const report = await collectDiagnostics(
      {
        startupLogs: () => Promise.reject(new Error('gone')),
        isFlatpak: () => Promise.reject(new Error('gone')),
      },
      '0.0.650',
      'UA',
    );
    expect(report).toContain('Flatpak: no');
    expect(report).toContain('Startup log (0 lines):');
  });
});
