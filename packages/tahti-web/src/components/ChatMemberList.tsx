import { UsersIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Dialog } from '@tahti-player/ui';

import {
  fetchChannelChatMembers,
  type ChatMember,
} from '../api/channel-presence';
import { ChatAvatar } from './ChatAvatar';

const REFRESH_MS = 30_000;

type MemberRole = 'owner' | 'moderator' | 'supporter';

function memberRole(member: ChatMember): MemberRole | null {
  if (member.channelRole === 'owner') {
    return 'owner';
  }
  if (member.channelRole === 'moderator') {
    return 'moderator';
  }
  if (member.supporter) {
    return 'supporter';
  }
  return null;
}

function useChatMembers(slug: string) {
  const [members, setMembers] = useState<ChatMember[] | null>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      void fetchChannelChatMembers(slug).then((result) => {
        if (cancelled || !result) {
          return;
        }
        setMembers(result.members);
        setCount(result.count);
      });
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [slug]);

  return { members, count };
}

function ChatMemberItems({ members }: { members: ChatMember[] | null }) {
  const { t } = useTranslation('web');
  return (
    <ul
      data-testid="chat-member-list"
      className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 pb-3 text-sm"
    >
      {members !== null && members.length === 0 && (
        <li className="text-foreground-secondary text-xs">
          {t('channelChatPanel.nobodyInChatYet')}
        </li>
      )}
      {(members ?? []).map((member) => {
        const role = memberRole(member);
        return (
          <li key={member.handle} className="flex items-center gap-1.5">
            <ChatAvatar handle={member.handle} />
            <span
              className={
                member.channelRole === 'owner'
                  ? 'text-primary-strong min-w-0 truncate font-semibold'
                  : member.supporter
                    ? 'text-foreground min-w-0 truncate font-semibold'
                    : 'text-foreground-secondary min-w-0 truncate font-medium'
              }
            >
              {member.handle}
            </span>
            {role && (
              <span className="text-foreground-secondary ms-auto shrink-0 font-mono text-[10px] uppercase">
                {role === 'owner' && t('channelChatPanel.roleOwner')}
                {role === 'moderator' && t('channelChatPanel.roleModerator')}
                {role === 'supporter' && t('channelChatPanel.roleSupporter')}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ChatMemberList({ slug }: { slug: string }) {
  const { t } = useTranslation('web');
  const { members, count } = useChatMembers(slug);

  return (
    <aside
      aria-label={t('channelChatPanel.membersInChat')}
      className="border-border hidden w-44 shrink-0 flex-col border-l sm:flex"
    >
      <div className="text-foreground-secondary px-3 py-2 font-mono text-[10px] tracking-wide uppercase">
        {t('channelChatPanel.membersInChat')}
        {count > 0 ? ` · ${count}` : ''}
      </div>
      <ChatMemberItems members={members} />
    </aside>
  );
}

export function ChatMemberListButton({ slug }: { slug: string }) {
  const { t } = useTranslation('web');
  const { members, count } = useChatMembers(slug);
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="xs"
        variant="ghost"
        className="gap-1 sm:hidden"
        aria-label={t('channelChatPanel.membersInChat')}
        data-testid="chat-members-mobile-button"
        onClick={() => setOpen(true)}
      >
        <UsersIcon size={12} aria-hidden />
        {count > 0 ? count : null}
      </Button>
      <Dialog
        isOpen={open}
        onClose={() => setOpen(false)}
        title={
          count > 0
            ? `${t('channelChatPanel.membersInChat')} · ${count}`
            : t('channelChatPanel.membersInChat')
        }
        actions={<Dialog.Close>{t('actions.close')}</Dialog.Close>}
      >
        <div className="max-h-[60vh] overflow-y-auto pt-1">
          <ChatMemberItems members={members} />
        </div>
      </Dialog>
    </>
  );
}
