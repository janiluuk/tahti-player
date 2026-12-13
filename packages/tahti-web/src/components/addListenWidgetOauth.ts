import {
  LISTENER_WIDGET_TYPES,
  type ListenerWidgetType,
} from '../content/listenerWidgets';

type OauthReturn = { service: ListenerWidgetType; status: string };

/** The Spotify / SoundCloud connect redirect back to Listen, if this page
 * load is one. */
export function readOauthReturn(): OauthReturn | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const params = new URLSearchParams(window.location.search);
  const spotify = params.get('spotify');
  const sc = params.get('sc');
  const id = spotify ? 'spotify' : sc ? 'soundcloud' : null;
  const service = LISTENER_WIDGET_TYPES.find((entry) => entry.id === id);
  if (!service) {
    return null;
  }
  return { service, status: (spotify ?? sc) as string };
}
