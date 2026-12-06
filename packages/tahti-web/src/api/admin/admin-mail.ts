import { getJson, sendJson } from '../http';
import { isForceMock } from '../mode';

export type AdminMailStatus = {
  configured: boolean;
  replyFrom: string;
  aliases: string[];
  unseen: number;
  total: number;
};

export type AdminMailMessage = {
  uid: number;
  subject: string;
  from: string;
  to: string;
  date: string;
  seen: boolean;
  snippet: string;
};

export type AdminMailMessageDetail = {
  uid: number;
  subject: string;
  from: string;
  to: string;
  date: string;
  seen: boolean;
  text: string;
  html: string | null;
  messageId: string | null;
};

export type AdminMailMessageList = {
  configured: boolean;
  messages: AdminMailMessage[];
  total: number;
};

const MOCK_MESSAGES: AdminMailMessageDetail[] = [
  {
    uid: 101,
    subject: 'OBS keeps dropping on multistream',
    from: 'DJ Moonlight <moon@example.com>',
    to: 'support@tahti.live',
    date: '2026-12-05T14:22:00.000Z',
    seen: false,
    text: 'Hi — OBS disconnects from the Twitch target after about two minutes. Stream key looks right. Can you help?',
    html: null,
    messageId: '<mock-101@example.com>',
  },
  {
    uid: 100,
    subject: 'Press kit request',
    from: 'Aino Journalist <aino@example.fi>',
    to: 'press@tahti.live',
    date: '2026-12-04T09:10:00.000Z',
    seen: true,
    text: 'Writing a piece on Finnish co-op platforms — could you send a short board quote?',
    html: null,
    messageId: '<mock-100@example.fi>',
  },
];

function mockStatus(): AdminMailStatus {
  return {
    configured: true,
    replyFrom: 'support@tahti.live',
    aliases: [
      'hello@tahti.live',
      'support@tahti.live',
      'hi@tahti.live',
      'help@tahti.live',
      'info@tahti.live',
      'press@tahti.live',
      'tech@tahti.live',
      'legal@tahti.live',
      'tietosuoja@tahti.live',
      'hallitus@tahti.live',
      'ops@tahti.live',
      'admin@tahti.live',
      'board@tahti.live',
    ],
    unseen: MOCK_MESSAGES.filter((m) => !m.seen).length,
    total: MOCK_MESSAGES.length,
  };
}

export async function fetchAdminMailStatus(): Promise<AdminMailStatus> {
  if (isForceMock()) {
    return mockStatus();
  }
  return getJson<AdminMailStatus>('/api/admin/mail/status');
}

export async function fetchAdminMailMessages(params?: {
  limit?: number;
  offset?: number;
}): Promise<AdminMailMessageList> {
  if (isForceMock()) {
    return {
      configured: true,
      messages: MOCK_MESSAGES.map(
        ({ uid, subject, from, to, date, seen, text }) => ({
          uid,
          subject,
          from,
          to,
          date,
          seen,
          snippet: text.slice(0, 160),
        }),
      ),
      total: MOCK_MESSAGES.length,
    };
  }
  const search = new URLSearchParams();
  if (params?.limit != null) {
    search.set('limit', String(params.limit));
  }
  if (params?.offset != null) {
    search.set('offset', String(params.offset));
  }
  const q = search.toString();
  return getJson<AdminMailMessageList>(
    `/api/admin/mail/messages${q ? `?${q}` : ''}`,
  );
}

export async function fetchAdminMailMessage(
  uid: number,
): Promise<AdminMailMessageDetail> {
  if (isForceMock()) {
    const found = MOCK_MESSAGES.find((m) => m.uid === uid);
    if (!found) {
      throw new Error('Message not found');
    }
    found.seen = true;
    return { ...found };
  }
  return getJson<AdminMailMessageDetail>(`/api/admin/mail/messages/${uid}`);
}

export async function replyAdminMailMessage(
  uid: number,
  body: string,
  subject?: string,
): Promise<AdminMailMessageDetail> {
  if (isForceMock()) {
    const found = MOCK_MESSAGES.find((m) => m.uid === uid);
    if (!found) {
      throw new Error('Message not found');
    }
    found.seen = true;
    return { ...found };
  }
  return sendJson<AdminMailMessageDetail>(
    `/api/admin/mail/messages/${uid}/reply`,
    'POST',
    { body, ...(subject ? { subject } : {}) },
  );
}
