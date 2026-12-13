/// <reference lib="webworker" />
import {
  createAuditSession,
  type AuditEngineRequest,
} from '../../../../lib/trackAudit';

const handle = createAuditSession();

self.onmessage = (event: MessageEvent<AuditEngineRequest>) => {
  const response = handle(event.data);
  if (!response) {
    return;
  }
  const transfer =
    response.type === 'preview'
      ? response.channels.map((channel) => channel.buffer)
      : [];
  (self as unknown as Worker).postMessage(response, transfer);
};
