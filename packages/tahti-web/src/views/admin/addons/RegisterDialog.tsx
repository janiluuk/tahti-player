import { PlusIcon, SaveIcon } from 'lucide-react';

import { useTranslation } from '@tahti-player/i18n';
import {
  Button,
  Dialog,
  InlineError,
  Input,
  Select,
  Textarea,
} from '@tahti-player/ui';

import {
  type AdminAddonRegisterInput,
  type AdminAddonScope,
} from '../../../api/admin';
import { ImageUploadField } from '../../../components/ImageUploadField';
import { adminT } from '../../../lib/webT';
import { addonScopes } from './shared';

/** Registers a new add-on, or with `editing` edits one's metadata (slug and
 * type are fixed once registered). */
export function RegisterDialog({
  editing = null,
  isOpen,
  draft,
  pending,
  error,
  onChange,
  onClose,
  onSave,
}: {
  editing?: string | null;
  isOpen: boolean;
  draft: AdminAddonRegisterInput;
  pending: boolean;
  error: string | null;
  onChange: (next: AdminAddonRegisterInput) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const { t } = useTranslation(['web', 'admin']);
  return (
    <Dialog.Root isOpen={isOpen} onClose={onClose} className="max-w-2xl">
      <Dialog.Title>
        {editing
          ? adminT()('admin:a11yNamed.edit', { name: editing })
          : t('admin:registerDialogBatch33.title')}
      </Dialog.Title>
      <Dialog.Description>
        {editing
          ? t('admin:registerDialogStates.changesTheNameDescriptionAuthor')
          : t('admin:registerDialogStates.createsADraftAddOn')}
      </Dialog.Description>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              label={t('admin:addonRegister.slug')}
              value={draft.slug}
              placeholder="live-status"
              disabled={editing !== null}
              onChange={(event) =>
                onChange({ ...draft, slug: event.target.value })
              }
              description={t(
                'admin:addonRegister.lowercaseLettersNumbersAndHyphens',
              )}
            />
            <Select
              label={t('admin:addonRegister.addOnType')}
              value={draft.scope}
              disabled={editing !== null}
              onValueChange={(value) =>
                onChange({ ...draft, scope: value as AdminAddonScope })
              }
              options={addonScopes(t).map((scope) => ({
                id: scope.id,
                label: scope.label,
              }))}
            />
          </div>
          <Input
            autoComplete="off"
            label={t('admin:addonRegister.name')}
            value={draft.name}
            placeholder={t('admin:addonRegister.liveStatus')}
            onChange={(event) =>
              onChange({ ...draft, name: event.target.value })
            }
          />
          <Textarea
            submitOnModEnter
            label={t('admin:addonRegister.description')}
            value={draft.description}
            rows={3}
            placeholder={t('admin:addonRegister.whatDoesThisAddOn')}
            onChange={(event) =>
              onChange({ ...draft, description: event.target.value })
            }
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={t('admin:addonRegister.author')}
              value={draft.authorName}
              placeholder="Tahti"
              onChange={(event) =>
                onChange({ ...draft, authorName: event.target.value })
              }
            />
            <ImageUploadField
              label={t('admin:addonRegister.addOnCover')}
              description={t('admin:addonRegister.jpegPngWebpOrGif')}
              value={draft.iconUrl ?? ''}
              onChange={(iconUrl) => onChange({ ...draft, iconUrl })}
              slot="icon"
            />
          </div>
          <Input
            label={t('admin:addonRegister.parametersCategories')}
            value={draft.categories.join(', ')}
            placeholder="stats, social, events"
            description={t(
              'admin:addonRegister.commaSeparatedCategoriesUsedTo',
            )}
            onChange={(event) =>
              onChange({
                ...draft,
                categories: event.target.value
                  .split(',')
                  .map((category) => category.trim())
                  .filter(Boolean),
              })
            }
          />
          {error ? <InlineError>{error}</InlineError> : null}
        </div>
        <Dialog.Actions>
          <Dialog.Close>{t('admin:addonRegister.cancel')}</Dialog.Close>
          <Button
            disabled={
              pending ||
              !draft.slug.trim() ||
              !draft.name.trim() ||
              !draft.description.trim() ||
              !draft.authorName.trim() ||
              draft.categories.length === 0
            }
            type="submit"
          >
            {editing ? (
              <>
                <SaveIcon size={15} aria-hidden className="mr-1.5" />
                {t('admin:addonRegister.saveChanges')}
              </>
            ) : (
              <>
                <PlusIcon size={15} aria-hidden className="mr-1.5" />
                {t('admin:addonRegister.registerAddOn')}
              </>
            )}
          </Button>
        </Dialog.Actions>
      </form>
    </Dialog.Root>
  );
}
