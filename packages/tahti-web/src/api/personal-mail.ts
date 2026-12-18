import { getJson, sendJson } from './http';
import {
  mock,
  mockMessage,
  mockSent,
  mockStatus,
  rows,
} from './lazy-mock/personal-mail.mock';
import { isStudioMock } from './mode';

export type PersonalMailBlock =
  'not-eligible' | 'reserved-name' | 'unavailable';
export type PersonalMailFolder = 'inbox' | 'sent';

export type PersonalMailStatus = {
  available: boolean;
  eligible: boolean;
  blocked: PersonalMailBlock | null;
  address: string;
  active: boolean;
  activatedAt: string | null;
  unseen: number;
  total: number;
};

export type PersonalMailRow = {
  uid: number;
  subject: string;
  from: string;
  to: string;
  date: string;
  seen: boolean;
  snippet: string;
};

export type PersonalMailMessage = Omit<PersonalMailRow, 'snippet'> & {
  text: string;
  html: string | null;
  messageId: string | null;
};

export async function fetchPersonalMailStatus(): Promise<PersonalMailStatus> {
  if (isStudioMock()) {
    return mockStatus();
  }
  return getJson<PersonalMailStatus>('/api/me/mail');
}

export async function activatePersonalMail(): Promise<PersonalMailStatus> {
  if (isStudioMock()) {
    mock.active = true;
    return mockStatus();
  }
  return sendJson<PersonalMailStatus>('/api/me/mail/activate', 'POST', {});
}

export async function fetchPersonalMailMessages(
  folder: PersonalMailFolder,
): Promise<{ messages: PersonalMailRow[]; total: number }> {
  if (isStudioMock()) {
    const list = mock[folder];
    return { messages: rows(list), total: list.length };
  }
  return getJson(`/api/me/mail/messages?folder=${folder}&limit=50`);
}

export async function fetchPersonalMailMessage(
  folder: PersonalMailFolder,
  uid: number,
): Promise<PersonalMailMessage> {
  if (isStudioMock()) {
    return mockMessage(folder, uid);
  }
  return getJson<PersonalMailMessage>(
    `/api/me/mail/messages/${uid}?folder=${folder}`,
  );
}

export async function replyPersonalMail(
  uid: number,
  body: string,
): Promise<{ ok: true }> {
  if (isStudioMock()) {
    const original = mock.inbox.find((m) => m.uid === uid);
    return mockSent(
      original?.from ?? '',
      `Re: ${original?.subject ?? ''}`,
      body,
    );
  }
  return sendJson(`/api/me/mail/messages/${uid}/reply`, 'POST', { body });
}

export async function sendPersonalMail(mail: {
  to: string;
  subject: string;
  body: string;
}): Promise<{ ok: true }> {
  if (isStudioMock()) {
    return mockSent(mail.to, mail.subject, mail.body);
  }
  return sendJson('/api/me/mail/messages', 'POST', mail);
}
