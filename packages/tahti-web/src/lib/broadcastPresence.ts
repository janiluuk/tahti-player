import { i18n } from '@tahti-player/i18n';

export type BroadcastPresenceKind = 'live' | 'rotation' | 'preview' | 'offline';

export type BroadcastPresence = {
  kind: BroadcastPresenceKind;
  label: string;
};

/** Channel `LIVE` is also used for 24/7 rotation. Only an ingest signal
 * plus LIVE is a real broadcast. */
export function resolveBroadcastPresence(input: {
  signalConnected: boolean;
  channelState?: string | null;
}): BroadcastPresence {
  if (input.signalConnected && input.channelState === 'LIVE') {
    return { kind: 'live', label: i18n.t('web:broadcastPresence.live') };
  }
  if (input.signalConnected && input.channelState === 'PREVIEW') {
    return { kind: 'preview', label: i18n.t('web:broadcastPresence.preview') };
  }
  if (input.channelState === 'LIVE') {
    return {
      kind: 'rotation',
      label: i18n.t('web:broadcastPresence.rotation'),
    };
  }
  return { kind: 'offline', label: i18n.t('web:broadcastPresence.offline') };
}
