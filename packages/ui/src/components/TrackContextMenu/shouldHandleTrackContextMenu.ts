export function shouldHandleTrackContextMenu(event: {
  shiftKey: boolean;
  target: EventTarget | null;
}): boolean {
  if (event.shiftKey) {
    return false;
  }
  const target = event.target;
  if (
    target instanceof Element &&
    target.closest(
      'input, textarea, select, [contenteditable="true"], [contenteditable=""]',
    )
  ) {
    return false;
  }
  return true;
}
