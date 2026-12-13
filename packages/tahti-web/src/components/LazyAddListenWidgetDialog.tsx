import { lazy, Suspense, useState } from 'react';

import { readOauthReturn } from './addListenWidgetOauth';
import { AddListenWidgetTrigger } from './AddListenWidgetTrigger';

const AddListenWidgetDialog = lazy(() =>
  import('./AddListenWidgetDialog').then((m) => ({
    default: m.AddListenWidgetDialog,
  })),
);

/** Listen's Add widget button; the dialog's code loads on first open, or at
 * once when the page is a Spotify / SoundCloud connect return. */
export function LazyAddListenWidgetDialog() {
  const [openRequest, setOpenRequest] = useState(() =>
    readOauthReturn() === null ? 0 : -1,
  );
  return (
    <>
      <AddListenWidgetTrigger
        onOpen={() => setOpenRequest((n) => Math.max(n, 0) + 1)}
      />
      {openRequest !== 0 ? (
        <Suspense fallback={null}>
          <AddListenWidgetDialog openRequest={openRequest} hideTrigger />
        </Suspense>
      ) : null}
    </>
  );
}
