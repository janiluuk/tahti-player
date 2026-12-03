type RotationEntry = { id: string; soundId: string; title: string };

type StationNowPlaying =
  { title: string; soundId?: string | null } | null | undefined;

export function findOnAirRotationItemId(
  items: readonly RotationEntry[],
  nowPlaying: StationNowPlaying,
): string | null {
  if (!nowPlaying) {
    return null;
  }
  if (nowPlaying.soundId) {
    return (
      items.find((item) => item.soundId === nowPlaying.soundId)?.id ?? null
    );
  }
  return items.find((item) => item.title === nowPlaying.title)?.id ?? null;
}

export function nextRotationItemId(
  items: readonly { id: string }[],
  currentId: string | null,
): string | null {
  if (!currentId || items.length < 2) {
    return null;
  }
  const index = items.findIndex((item) => item.id === currentId);
  if (index < 0) {
    return null;
  }
  return items[(index + 1) % items.length]?.id ?? null;
}

export function sortRotationByPosition<T extends { position?: number | null }>(
  items: readonly T[],
): T[] {
  if (!items.every((item) => typeof item.position === 'number')) {
    return [...items];
  }
  return [...items].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
}
