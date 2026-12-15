// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthStore } from '../../stores/authStore';
import { renderWithRouter } from '../../test/renderWithRouter';
import { StudioMailView } from './StudioMailView';

const api = vi.hoisted(() => ({
  fetchPersonalMailStatus: vi.fn(),
  activatePersonalMail: vi.fn(),
  fetchPersonalMailMessages: vi.fn(),
  fetchPersonalMailMessage: vi.fn(),
  replyPersonalMail: vi.fn(),
  sendPersonalMail: vi.fn(),
}));
vi.mock('../../api/personal-mail', () => api);

const inactive = {
  available: true,
  eligible: true,
  blocked: null,
  address: 'artist@tahti.live',
  active: false,
  activatedAt: null,
  unseen: 0,
  total: 0,
};
const active = {
  ...inactive,
  active: true,
  activatedAt: '2026-12-15T08:00:00.000Z',
};
const message = {
  uid: 7,
  subject: 'Booking enquiry',
  from: 'Club <booking@example.fi>',
  to: 'artist@tahti.live',
  date: '2026-12-14T16:05:00.000Z',
  seen: false,
};

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({
    user: {
      id: 'user-1',
      email: 'artist@example.com',
      username: 'artist',
      displayName: 'An Artist',
      role: 'ARTIST',
      isBoard: false,
      isMember: true,
      channel: { slug: 'artist', state: 'OFFLINE' },
    },
    hydrated: true,
    loading: false,
    profileLoaded: true,
  } as never);
  api.fetchPersonalMailMessages.mockResolvedValue({
    messages: [{ ...message, snippet: 'Would you play…' }],
    total: 1,
  });
  api.fetchPersonalMailMessage.mockResolvedValue({
    ...message,
    seen: true,
    text: 'Would you play on Friday?',
    html: null,
    messageId: '<m7@example.fi>',
  });
  api.replyPersonalMail.mockResolvedValue({ ok: true });
});

afterEach(() => {
  cleanup();
  useAuthStore.setState({ user: null, hydrated: true, loading: false });
});

describe('StudioMailView', () => {
  it('turns on the Tahti address and then shows the inbox', async () => {
    api.fetchPersonalMailStatus.mockResolvedValue(inactive);
    api.activatePersonalMail.mockResolvedValue(active);
    await renderWithRouter(<StudioMailView />);

    const button = await screen.findByRole('button', {
      name: 'Activate artist@tahti.live',
    });
    fireEvent.click(button);

    expect(await screen.findByTestId('personal-mailbox')).toBeTruthy();
    expect(screen.getByTestId('personal-mail-address').textContent).toBe(
      'artist@tahti.live',
    );
    expect(await screen.findByText('Booking enquiry')).toBeTruthy();
    expect(screen.getByText('1 unread')).toBeTruthy();
  });

  it('explains why a listener cannot get an address', async () => {
    api.fetchPersonalMailStatus.mockResolvedValue({
      ...inactive,
      eligible: false,
      blocked: 'not-eligible',
    });
    await renderWithRouter(<StudioMailView />);

    expect(
      (await screen.findByTestId('personal-mail-blocked')).textContent,
    ).toContain('artists with a channel and for board members');
    expect(screen.queryByRole('button', { name: /Activate/ })).toBeNull();
  });

  it('reads a message and replies to it', async () => {
    api.fetchPersonalMailStatus.mockResolvedValue(active);
    await renderWithRouter(<StudioMailView />);

    const list = await screen.findByTestId('personal-mail-list');
    fireEvent.click(
      within(list).getByRole('button', { name: /Booking enquiry/ }),
    );

    expect((await screen.findByTestId('personal-mail-body')).textContent).toBe(
      'Would you play on Friday?',
    );
    expect(api.fetchPersonalMailMessage).toHaveBeenCalledWith('inbox', 7);
    fireEvent.change(screen.getByLabelText('Your reply'), {
      target: { value: 'Yes, happy to.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send reply' }));

    await waitFor(() =>
      expect(api.replyPersonalMail).toHaveBeenCalledWith(7, 'Yes, happy to.'),
    );
    expect(await screen.findByText('Reply sent.')).toBeTruthy();
  });

  it('writes a new message', async () => {
    api.fetchPersonalMailStatus.mockResolvedValue(active);
    api.sendPersonalMail.mockResolvedValue({ ok: true });
    await renderWithRouter(<StudioMailView />);

    fireEvent.click(await screen.findByRole('button', { name: 'Write' }));
    fireEvent.change(await screen.findByLabelText('To'), {
      target: { value: 'press@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Subject'), {
      target: { value: 'Press kit' },
    });
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: 'Here it is.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() =>
      expect(api.sendPersonalMail).toHaveBeenCalledWith({
        to: 'press@example.com',
        subject: 'Press kit',
        body: 'Here it is.',
      }),
    );
    expect(await screen.findByText('Message sent.')).toBeTruthy();
  });
});
