import { useTranslation } from '@tahti-player/i18n';
import { SegmentedControl } from '@tahti-player/ui';

type Props = {
  isPublic: boolean;
  onChange: (isPublic: boolean) => void;
};

export function UploadVisibilityControl({ isPublic, onChange }: Props) {
  const { t } = useTranslation('web');
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-foreground-secondary text-xs font-medium">
        {t('library.uploadVisibility')}
      </span>
      <SegmentedControl
        aria-label={t('library.uploadVisibility')}
        options={[
          { id: 'public', label: t('library.uploadVisibilityPublic') },
          { id: 'private', label: t('library.uploadVisibilityPrivate') },
        ]}
        value={isPublic ? 'public' : 'private'}
        onChange={(id) => onChange(id === 'public')}
      />
      <span className="text-foreground-secondary text-xs" aria-live="polite">
        {isPublic
          ? t('library.uploadVisibilityPublicHint')
          : t('library.uploadVisibilityPrivateHint')}
      </span>
    </div>
  );
}
