import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type PlayerWaveformState = {
  /** Whether the player bar shows the track's waveform. Open by default. */
  open: boolean;
  setOpen: (open: boolean) => void;
};

/** The player's waveform view. Persisted, so the choice survives reloads. */
export const usePlayerWaveformStore = create<PlayerWaveformState>()(
  persist(
    (set) => ({
      open: true,
      setOpen: (open) => set({ open }),
    }),
    { name: 'tahti-web:player-waveform', version: 1 },
  ),
);
