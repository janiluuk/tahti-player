type ConnectionHints = { saveData?: boolean; effectiveType?: string };

function connection(): ConnectionHints | undefined {
  if (typeof navigator === 'undefined') {
    return undefined;
  }
  return (navigator as Navigator & { connection?: ConnectionHints }).connection;
}

/** Whether the visitor asked to save data or is on a slow (2G/3G)
 * connection, where warming chunks nobody asked for costs more than it
 * saves. Browsers without the Network Information API count as fast. */
export function prefersLightNetwork(): boolean {
  const hints = connection();
  if (!hints) {
    return false;
  }
  if (hints.saveData === true) {
    return true;
  }
  return (
    hints.effectiveType === 'slow-2g' ||
    hints.effectiveType === '2g' ||
    hints.effectiveType === '3g'
  );
}
