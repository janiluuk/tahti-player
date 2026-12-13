import { useCallback, useEffect, useRef, useState } from 'react';

import { i18n } from '@tahti-player/i18n';

import {
  createAuditSession,
  type AuditEngineRequest,
  type AuditEngineResponse,
  type TrackAuditFix,
  type TrackAuditMetrics,
} from '../../../../lib/trackAudit';

const DECODE_RATE = 48000;

export type TrackAuditAnalysis = {
  metrics: TrackAuditMetrics;
  peaks: number[];
  buffer: AudioBuffer;
};

export type TrackAuditPreview = {
  metrics: TrackAuditMetrics;
  peaks: number[];
  channels: Float32Array[];
  offsetSec: number;
};

export type TrackAuditState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; analysis: TrackAuditAnalysis };

type Engine = {
  send: (
    request: AuditEngineRequest,
    transfer?: Transferable[],
  ) => Promise<AuditEngineResponse | null>;
  dispose: () => void;
};

function createEngine(): Engine {
  if (typeof Worker === 'undefined') {
    const handle = createAuditSession();
    return {
      send: async (request) => handle(request),
      dispose: () => undefined,
    };
  }
  const worker = new Worker(
    new URL('./trackAudit.worker.ts', import.meta.url),
    { type: 'module' },
  );
  const pending: Array<{
    resolve: (value: AuditEngineResponse) => void;
    reject: (error: Error) => void;
  }> = [];
  worker.onmessage = (event: MessageEvent<AuditEngineResponse>) => {
    pending.shift()?.resolve(event.data);
  };
  worker.onerror = (event) => {
    const error = new Error(event.message);
    pending.splice(0).forEach((waiter) => waiter.reject(error));
  };
  return {
    send: (request, transfer = []) =>
      new Promise((resolve, reject) => {
        pending.push({ resolve, reject });
        worker.postMessage(request, transfer);
      }),
    dispose: () => worker.terminate(),
  };
}

async function decode(url: string): Promise<AudioBuffer> {
  if (url.includes('.m3u8')) {
    throw new Error(i18n.t('studio:trackAudit.noAudio'));
  }
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(i18n.t('web:batch57.couldNotLoadTrackAudio'));
  }
  const context = new OfflineAudioContext(1, 1, DECODE_RATE);
  return context.decodeAudioData(await res.arrayBuffer());
}

/** Decodes a track once, measures it off the main thread and previews
 * chosen fixes for the A/B view. */
export function useTrackAudit() {
  const [state, setState] = useState<TrackAuditState>({ status: 'idle' });
  const [preview, setPreview] = useState<TrackAuditPreview | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const engine = useRef<Engine | null>(null);
  const run = useRef(0);
  const previewRun = useRef(0);

  useEffect(
    () => () => {
      run.current += 1;
      engine.current?.dispose();
      engine.current = null;
    },
    [],
  );

  const audit = useCallback(async (loadUrl: () => Promise<string>) => {
    const id = ++run.current;
    engine.current?.dispose();
    engine.current = createEngine();
    const current = engine.current;
    setState({ status: 'loading' });
    setPreview(null);
    try {
      const buffer = await decode(await loadUrl());
      const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
        buffer.getChannelData(i).slice(),
      );
      const response = await current.send(
        { type: 'load', channels, sampleRate: buffer.sampleRate },
        channels.map((channel) => channel.buffer),
      );
      if (id !== run.current || response?.type !== 'measured') {
        return;
      }
      setState({
        status: 'ready',
        analysis: { metrics: response.metrics, peaks: response.peaks, buffer },
      });
    } catch (err) {
      if (id === run.current) {
        setState({
          status: 'error',
          message:
            err instanceof Error && err.message
              ? err.message
              : i18n.t('studio:trackAudit.failed'),
        });
      }
    }
  }, []);

  const previewFixes = useCallback(
    async (fixes: ReadonlySet<TrackAuditFix>) => {
      const current = engine.current;
      const id = ++previewRun.current;
      if (!current || fixes.size === 0) {
        setPreview(null);
        setPreviewing(false);
        return;
      }
      setPreviewing(true);
      try {
        const response = await current.send({
          type: 'preview',
          fixes: [...fixes],
        });
        if (id === previewRun.current && response?.type === 'preview') {
          setPreview({
            metrics: response.metrics,
            peaks: response.peaks,
            channels: response.channels,
            offsetSec: response.offsetSec,
          });
        }
      } catch {
        if (id === previewRun.current) {
          setPreview(null);
        }
      } finally {
        if (id === previewRun.current) {
          setPreviewing(false);
        }
      }
    },
    [],
  );

  return { state, audit, preview, previewing, previewFixes };
}
