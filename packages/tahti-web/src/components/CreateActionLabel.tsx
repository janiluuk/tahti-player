import { PlusIcon } from 'lucide-react';

/** Classes for a page's labelled create button (size `sm`): it shrinks to a
 * square icon button on phones, where the label stays as its accessible
 * name. */
export const CREATE_ACTION_CLASS =
  'gap-1.5 max-sm:size-8 max-sm:justify-center max-sm:px-0';

/** The "+ New …" content of a page's create button. */
export function CreateActionLabel({ label }: { label: string }) {
  return (
    <>
      <PlusIcon size={16} aria-hidden />
      <span className="max-sm:sr-only">{label}</span>
    </>
  );
}
