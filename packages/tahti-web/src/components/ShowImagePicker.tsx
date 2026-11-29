import type { ImageSlot } from '../lib/imageSlots';
import { ImageUploadField } from './ImageUploadField';

export function ShowImagePicker({
  label,
  description,
  value,
  onUrlChange,
  slot = 'cover',
}: {
  label: string;
  description: string;
  value: string;
  file?: File | null;
  onFile?: (file: File | null) => void;
  onUrlChange: (value: string) => void;
  slot?: ImageSlot;
}) {
  return (
    <div className="flex flex-col gap-2">
      <ImageUploadField
        label={label}
        description={description}
        value={value}
        onChange={onUrlChange}
        slot={slot}
      />
    </div>
  );
}
