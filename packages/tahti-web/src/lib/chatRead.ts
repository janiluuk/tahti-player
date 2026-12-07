const STORAGE_KEY = 'tahti-web-chat-last-read';

type ReadMap = Record<string, number>;

function readMap(): ReadMap {
  if (typeof localStorage === 'undefined') {
    return {};
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {};
    }
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ReadMap) : {};
  } catch {
    return {};
  }
}

function writeMap(map: ReadMap) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

/** Last time the listener opened this channel’s chat (ms), or 0. */
export function chatLastReadAt(slug: string): number {
  const value = readMap()[slug];
  return typeof value === 'number' && value > 0 ? value : 0;
}

/** Mark the room as read up to `at` (defaults to now). */
export function markChatRead(slug: string, at: number = Date.now()) {
  const map = readMap();
  const previous = map[slug] ?? 0;
  if (at <= previous) {
    return;
  }
  map[slug] = at;
  writeMap(map);
}

/** How many non-system messages are newer than the last read time. */
export function chatUnreadCount(
  messages: ReadonlyArray<{ system?: boolean; ts: number }>,
  lastReadAt: number,
): number {
  return messages.filter(
    (message) => !message.system && message.ts > lastReadAt,
  ).length;
}

/** Rooms the listener has opened, most recently read first. */
export function chatReadRooms(): Array<{ slug: string; lastReadAt: number }> {
  return Object.entries(readMap())
    .filter(([, at]) => typeof at === 'number' && at > 0)
    .map(([slug, lastReadAt]) => ({ slug, lastReadAt }))
    .sort((a, b) => b.lastReadAt - a.lastReadAt);
}
