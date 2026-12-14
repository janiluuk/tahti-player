import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type MasteringFeatureState = {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
};

export const useMasteringFeatureStore = create<MasteringFeatureState>()(
  persist(
    (set) => ({
      enabled: true,
      setEnabled: (enabled) => set({ enabled }),
    }),
    { name: 'tahti-web-mastering-feature' },
  ),
);
