import {
  GlobeIcon,
  ListPlusIcon,
  LockIcon,
  RadioIcon,
  XIcon,
} from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Alert,
  Button,
  ButtonLink,
  CopyButton,
  Tooltip,
} from '@tahti-player/ui';

/** Shown on a sound's page right after its upload: whether it is public and
 * where it plays, then the next things an artist usually does with it. */
export function UploadedNextSteps({
  soundId,
  isPublic,
  inRotation,
  processing,
  canAddToRelease,
  onAddToRelease,
  onDismiss,
}: {
  soundId: string;
  isPublic: boolean;
  inRotation: boolean;
  processing: boolean;
  canAddToRelease: boolean;
  onAddToRelease: () => void;
  onDismiss: () => void;
}) {
  const { t } = useTranslation(['web', 'studio']);
  const trackUrl = `${window.location.origin}/t/${soundId}`;

  const body = isPublic
    ? [
        inRotation
          ? t('studio:uploadedNextSteps.publicRotationBody')
          : t('studio:uploadedNextSteps.publicBody'),
        processing ? t('studio:uploadedNextSteps.processingNote') : null,
      ]
    : [
        t('studio:uploadedNextSteps.privateBody'),
        processing ? t('studio:uploadedNextSteps.processingNotePrivate') : null,
      ];

  return (
    <Alert
      tone={isPublic ? 'success' : 'neutral'}
      icon={
        isPublic ? (
          <GlobeIcon size={16} aria-hidden />
        ) : (
          <LockIcon size={16} aria-hidden />
        )
      }
      title={
        isPublic
          ? t('studio:uploadedNextSteps.publicTitle')
          : t('studio:uploadedNextSteps.privateTitle')
      }
      data-testid="uploaded-next-steps"
      className="relative pr-12"
    >
      <p>{body.filter(Boolean).join(' ')}</p>
      <div className="text-foreground mt-3 flex flex-wrap gap-2">
        {isPublic ? (
          <CopyButton
            text={trackUrl}
            label={t('studio:uploadedNextSteps.copyLink')}
            toastMessage={t('studio:uploadedNextSteps.linkCopied')}
            size="sm"
          />
        ) : null}
        {canAddToRelease ? (
          <Button
            size="sm"
            variant={isPublic ? 'tertiary' : 'default'}
            onClick={onAddToRelease}
          >
            <ListPlusIcon size={16} aria-hidden className="mr-1.5" />
            {t('studio:uploadedNextSteps.addToRelease')}
          </Button>
        ) : null}
        <ButtonLink to="/studio/go-live" size="sm" variant="tertiary">
          <RadioIcon size={16} aria-hidden className="mr-1.5" />
          {t('studio:uploadedNextSteps.goLive')}
        </ButtonLink>
      </div>
      <Tooltip
        content={t('studio:uploadedNextSteps.dismiss')}
        side="left"
        wrapperClassName="absolute top-2 right-2"
      >
        <Button
          variant="text"
          size="icon-sm"
          aria-label={t('studio:uploadedNextSteps.dismiss')}
          onClick={onDismiss}
        >
          <XIcon size={16} aria-hidden />
        </Button>
      </Tooltip>
    </Alert>
  );
}
