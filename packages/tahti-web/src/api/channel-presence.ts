import { getJson } from './http';
import { isStudioMock } from './mode';

export async function fetchChannelPresence(
  slug: string,
): Promise<number | null> {
  if (isStudioMock()) {
    return 12;
  }
  try {
    const data = await getJson<{ numClients: number }>(
      `/api/channels/${encodeURIComponent(slug)}/presence`,
    );
    return typeof data.numClients === 'number' ? data.numClients : null;
  } catch {
    return null;
  }
}

export type ChatMember = {
  handle: string;
  supporter: boolean;
  countryCode: string | null;
  channelRole: 'owner' | 'moderator' | null;
};

export type ChatMembers = {
  members: ChatMember[];
  count: number;
};

const MOCK_CHAT_MEMBERS: ChatMembers = {
  members: [
    {
      handle: 'Mira',
      supporter: true,
      countryCode: 'FI',
      channelRole: 'owner',
    },
    { handle: 'lauri', supporter: false, countryCode: 'FI', channelRole: null },
    { handle: 'sara_k', supporter: true, countryCode: null, channelRole: null },
  ],
  count: 3,
};

export async function fetchChannelChatMembers(
  slug: string,
): Promise<ChatMembers | null> {
  if (isStudioMock()) {
    return MOCK_CHAT_MEMBERS;
  }
  try {
    const data = await getJson<ChatMembers>(
      `/api/channels/${encodeURIComponent(slug)}/chat-members`,
    );
    return Array.isArray(data.members) ? data : null;
  } catch {
    return null;
  }
}
