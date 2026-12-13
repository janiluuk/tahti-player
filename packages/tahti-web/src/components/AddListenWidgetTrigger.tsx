import { PlusIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import { Button, Tooltip } from '@tahti-player/ui';

export function AddListenWidgetTrigger({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation(['web', 'listen']);
  return (
    <Tooltip content={t('listen:addListenWidget.open')} side="top">
      <Button
        size="icon"
        variant="secondary"
        onClick={onOpen}
        aria-label={t('listen:addListenWidget.open')}
        data-testid="add-listen-widget"
        className="md:w-auto md:gap-2 md:px-4"
      >
        <PlusIcon size={17} aria-hidden />
        <span aria-hidden className="hidden md:inline">
          {t('listen.addWidget')}
        </span>
      </Button>
    </Tooltip>
  );
}
