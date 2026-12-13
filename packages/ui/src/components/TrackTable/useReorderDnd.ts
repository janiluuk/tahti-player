import { useEffect, useState } from 'react';

type ReorderDndModule = typeof import('./reorderDnd');

let loaded: ReorderDndModule | null = null;
let pending: Promise<ReorderDndModule> | null = null;

function loadReorderDnd(): Promise<ReorderDndModule> {
  pending ??= import('./reorderDnd').then((module) => {
    loaded = module;
    return module;
  });
  return pending;
}

/** dnd-kit loads the first time a table can be reordered; tables that only
 * list tracks never fetch it. */
export function useReorderDnd(wanted: boolean): ReorderDndModule | null {
  const [module, setModule] = useState<ReorderDndModule | null>(loaded);
  if (wanted && !module && loaded) {
    setModule(loaded);
  }
  useEffect(() => {
    if (!wanted || module) {
      return;
    }
    let cancelled = false;
    void loadReorderDnd().then((next) => {
      if (!cancelled) {
        setModule(next);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [wanted, module]);
  return module;
}
