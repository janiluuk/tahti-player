import { CropIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

import { useTranslation } from '@tahti-player/i18n';
import { Button } from '@tahti-player/ui';

/** Opens the kept original of an image in the crop editor again. */
export function RecropButton({
  onClick,
  disabled,
  size,
  ...rest
}: Pick<
  ComponentProps<typeof Button>,
  'onClick' | 'disabled' | 'size' | 'className'
> & {
  'data-testid'?: string;
}) {
  const { t } = useTranslation('web');
  return (
    <Button
      variant="secondary"
      size={size}
      disabled={disabled}
      onClick={onClick}
      {...rest}
    >
      <CropIcon size={16} aria-hidden />
      {t('coverArt.recrop')}
    </Button>
  );
}
