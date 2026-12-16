import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

type Props = {
  inFanRoom: boolean;
  canJoinFanChat: boolean;
  onPublicRoom: () => void;
  onFanRoom: () => void;
};

export function ChatRoomTabs({
  inFanRoom,
  canJoinFanChat,
  onPublicRoom,
  onFanRoom,
}: Props) {
  const { t } = useTranslation('web');
  return (
    <div
      role="tablist"
      aria-label={t('channelChatPanel.chatTabs')}
      className="flex min-w-0 items-center gap-1"
    >
      <Button
        role="tab"
        aria-selected={!inFanRoom}
        size="xs"
        variant={inFanRoom ? 'text' : 'secondary'}
        onClick={onPublicRoom}
      >
        {t('channelChatPanel.chat')}
      </Button>
      {canJoinFanChat && (
        <Button
          role="tab"
          aria-selected={inFanRoom}
          size="xs"
          variant={inFanRoom ? 'secondary' : 'text'}
          onClick={onFanRoom}
        >
          {t('channelChatPanel.fanRoom')}
        </Button>
      )}
    </div>
  );
}
