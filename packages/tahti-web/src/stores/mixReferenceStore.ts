import { create } from 'zustand';

export type MixReference = {
  bpm: number | null;
  musicalKey: string | null;
};

type MixReferenceState = {
  known: Record<string, MixReference>;
  remember: (playableId: string, reference: MixReference) => void;
};

export const useMixReferenceStore = create<MixReferenceState>()((set) => ({
  known: {},
  remember: (playableId, reference) =>
    set((state) =>
      state.known[playableId]?.bpm === reference.bpm &&
      state.known[playableId]?.musicalKey === reference.musicalKey
        ? state
        : { known: { ...state.known, [playableId]: reference } },
    ),
}));
