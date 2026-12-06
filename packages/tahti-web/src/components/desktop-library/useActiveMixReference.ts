import {
  useMixReferenceStore,
  type MixReference,
} from '../../stores/mixReferenceStore';
import {
  playableFromQueueItem,
  usePlayerStore,
} from '../../stores/playerStore';

export function useActiveMixReference(): MixReference | null {
  const playableId = usePlayerStore((state) => {
    const item = state.queue.find((entry) => entry.id === state.currentId);
    return item ? (playableFromQueueItem(item)?.id ?? null) : null;
  });
  return useMixReferenceStore((state) =>
    playableId ? (state.known[playableId] ?? null) : null,
  );
}
