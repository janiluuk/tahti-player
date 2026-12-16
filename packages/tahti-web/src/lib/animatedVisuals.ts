import { useEffect, useState } from 'react';

import { usePlaybackPrefsStore } from '../stores/playbackPrefsStore';

export const LOW_BATTERY_LEVEL = 0.2;

type BatteryManagerLike = EventTarget & { charging: boolean; level: number };

export function isLowBattery(battery: {
  charging: boolean;
  level: number;
}): boolean {
  return !battery.charging && battery.level <= LOW_BATTERY_LEVEL;
}

export function useLowBattery(): boolean {
  const [low, setLow] = useState(false);
  useEffect(() => {
    const getBattery = (
      navigator as Navigator & {
        getBattery?: () => Promise<BatteryManagerLike>;
      }
    ).getBattery;
    if (typeof getBattery !== 'function') {
      return;
    }
    let battery: BatteryManagerLike | null = null;
    let cancelled = false;
    const update = () => {
      if (battery) {
        setLow(isLowBattery(battery));
      }
    };
    getBattery
      .call(navigator)
      .then((manager) => {
        if (cancelled) {
          return;
        }
        battery = manager;
        update();
        manager.addEventListener('levelchange', update);
        manager.addEventListener('chargingchange', update);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      battery?.removeEventListener('levelchange', update);
      battery?.removeEventListener('chargingchange', update);
    };
  }, []);
  return low;
}

export function useVisualsStill({
  playing,
  animateWhenIdle,
  fullQuality,
}: {
  playing: boolean;
  animateWhenIdle: boolean;
  fullQuality: boolean;
}): boolean {
  const preference = usePlaybackPrefsStore((s) => s.animatedVisuals);
  const lowBattery = useLowBattery();
  const idle = !animateWhenIdle && !playing;
  if (fullQuality) {
    return idle;
  }
  if (preference === 'off') {
    return true;
  }
  if (preference === 'always') {
    return false;
  }
  return idle || lowBattery;
}
