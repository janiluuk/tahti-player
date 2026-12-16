import { usePlayerStore } from '../stores/playerStore';

function state() {
  return usePlayerStore.getState();
}

export function isPlaybackActive(): boolean {
  const { status } = state();
  return status === 'playing' || status === 'loading';
}

export function play(): void {
  const { queue, currentId, setStatus } = state();
  if (currentId) {
    setStatus('playing');
  } else if (queue[0]) {
    state().playQueueIndex(queue[0].id);
  }
}

export function pause(): void {
  if (state().currentId) {
    state().setStatus('paused');
  }
}

export function togglePlayback(): void {
  if (isPlaybackActive()) {
    pause();
  } else {
    play();
  }
}
