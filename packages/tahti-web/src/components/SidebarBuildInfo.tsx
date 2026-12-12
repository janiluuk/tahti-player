import { useState } from 'react';

import { usePolling } from '../hooks/usePolling';
import { webT } from '../lib/webT';

const RELATIVE_TIME_UPDATE_MS = 60_000;

function relativeBuildTime(now: number): string {
  const buildTime = new Date(__BUILD_TIME__).getTime();
  if (Number.isNaN(buildTime)) {
    return webT()('buildAge30j.recently');
  }

  const elapsedSeconds = Math.max(0, Math.floor((now - buildTime) / 1000));
  if (elapsedSeconds < 60) {
    return webT()('buildAge30j.justNow');
  }
  if (elapsedSeconds < 3600) {
    const minutes = Math.floor(elapsedSeconds / 60);
    return webT()('buildAge30j.minutes', { count: minutes });
  }
  if (elapsedSeconds < 86_400) {
    const hours = Math.floor(elapsedSeconds / 3600);
    return webT()('buildAge30j.hours', { count: hours });
  }
  const days = Math.floor(elapsedSeconds / 86_400);
  return webT()('buildAge30j.days', { count: days });
}

export function SidebarBuildInfo() {
  const [now, setNow] = useState(() => Date.now());

  usePolling(() => setNow(Date.now()), RELATIVE_TIME_UPDATE_MS);

  return (
    <div className="text-foreground-secondary px-2 py-1 text-[11px] leading-tight select-text">
      {webT()('buildAge30j.updatedWhen', { when: relativeBuildTime(now) })}
    </div>
  );
}
