import { lazy, Suspense, useState, type ReactNode } from 'react';

import type { Track } from '@tahti-player/model';

import { useTrackLikes } from '../hooks/useTrackLikes';

export { PlayableTrackResolverContext } from './PlayableTrackResolverContext';

type ContentModule = {
  default: typeof import('./PlayableTrackContextMenuContent').PlayableTrackContextMenuContent;
};

let loadedContent: ContentModule | null = null;
const loadContent = () =>
  import('./PlayableTrackContextMenuContent').then((module) => {
    loadedContent = { default: module.PlayableTrackContextMenuContent };
    return loadedContent;
  });

const PlayableTrackContextMenuContent = lazy(() =>
  loadedContent
    ? ({
        then: (resolve: (module: ContentModule) => void) =>
          resolve(loadedContent!),
      } as unknown as Promise<ContentModule>)
    : loadContent(),
);

export function PlayableTrackContextMenu({
  track,
  children,
  open,
  onOpenChange,
  align,
}: {
  track: Track;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: 'start' | 'center' | 'end';
}) {
  useTrackLikes();
  const [activated, setActivated] = useState(
    () => Boolean(loadedContent) || Boolean(open),
  );
  const [openOnMount, setOpenOnMount] = useState(false);

  if (activated || open) {
    return (
      <Suspense fallback={<span className="inline-flex">{children}</span>}>
        <PlayableTrackContextMenuContent
          track={track}
          defaultOpen={open === undefined ? openOnMount : undefined}
          open={open}
          onOpenChange={onOpenChange}
          align={align}
        >
          {children}
        </PlayableTrackContextMenuContent>
      </Suspense>
    );
  }

  return (
    <span
      className="inline-flex"
      onPointerEnter={() => void loadContent()}
      onFocus={() => void loadContent()}
      onClick={(event) => {
        event.stopPropagation();
        setOpenOnMount(true);
        setActivated(true);
      }}
    >
      {children}
    </span>
  );
}
