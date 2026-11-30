import { usePlayerStore } from '../../../stores/playerStore';

export function toggleSoundPlayback(soundId: string, start: () => void): void {
  const player = usePlayerStore.getState();
  if (player.currentId !== `sound:${soundId}`) {
    start();
    return;
  }
  player.setStatus(
    player.status === 'playing' || player.status === 'loading'
      ? 'paused'
      : 'playing',
  );
}
