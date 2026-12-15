import type {
  PersonalMailFolder,
  PersonalMailMessage,
  PersonalMailRow,
  PersonalMailStatus,
} from './personal-mail';

export const mock = {
  active: false,
  inbox: [
    {
      uid: 3,
      subject: 'Booking enquiry for March',
      from: 'Kuudes Linja <booking@example.fi>',
      to: 'demo@tahti.live',
      date: '2026-12-14T16:05:00.000Z',
      seen: false,
      text: 'Hi! Would you play a two-hour ambient set on Friday 12 March? We can offer the usual door split.',
      html: null,
      messageId: '<mock-3@example.fi>',
    },
    {
      uid: 2,
      subject: 'Your mix on the community radio',
      from: 'Radio Helsinki <music@example.com>',
      to: 'demo@tahti.live',
      date: '2026-12-12T09:30:00.000Z',
      seen: true,
      text: 'We would love to play your latest release on Sunday night. Could you send a short intro line?',
      html: null,
      messageId: '<mock-2@example.com>',
    },
  ] as PersonalMailMessage[],
  sent: [] as PersonalMailMessage[],
};

export function rows(list: PersonalMailMessage[]): PersonalMailRow[] {
  return list.map((m) => ({
    uid: m.uid,
    subject: m.subject,
    from: m.from,
    to: m.to,
    date: m.date,
    seen: m.seen,
    snippet: m.text.slice(0, 160),
  }));
}

export function mockStatus(): PersonalMailStatus {
  return {
    available: true,
    eligible: true,
    blocked: null,
    address: 'demo@tahti.live',
    active: mock.active,
    activatedAt: mock.active ? '2026-12-15T08:00:00.000Z' : null,
    unseen: mock.active ? mock.inbox.filter((m) => !m.seen).length : 0,
    total: mock.active ? mock.inbox.length : 0,
  };
}

export function mockSent(to: string, subject: string, text: string) {
  mock.sent.unshift({
    uid: mock.sent.length + 1,
    subject,
    from: 'demo@tahti.live',
    to,
    date: new Date().toISOString(),
    seen: true,
    text,
    html: null,
    messageId: null,
  });
  return { ok: true as const };
}

export function mockMessage(
  folder: PersonalMailFolder,
  uid: number,
): PersonalMailMessage {
  const found = mock[folder].find((m) => m.uid === uid);
  if (!found) {
    throw new Error('Message not found');
  }
  found.seen = true;
  return { ...found };
}
