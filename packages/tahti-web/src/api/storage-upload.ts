import { i18n } from '@tahti-player/i18n';

/** A presigned PUT to object storage that did not store the file. `status`
 * is 0 when the request never got an answer. */
export class StorageUploadError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(storageErrorMessage(status));
    this.name = 'StorageUploadError';
    this.status = status;
  }
}

/** A sentence for a failed storage PUT. Storage answers in XML meant for
 * developers, so only the status decides the wording. */
export function storageErrorMessage(status: number): string {
  if (status === 0) {
    return i18n.t('web:uploadErrors.network');
  }
  if (status === 403) {
    return i18n.t('web:uploadErrors.linkExpired');
  }
  if (status === 413) {
    return i18n.t('web:uploadErrors.tooLarge');
  }
  return i18n.t('web:uploadErrors.storage');
}

/** @throws {StorageUploadError} when the file was not stored. */
export async function putToStorage(
  url: string,
  body: Blob,
  contentType: string,
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'PUT',
      body,
      headers: { 'Content-Type': contentType },
    });
  } catch {
    throw new StorageUploadError(0);
  }
  if (!response.ok) {
    throw new StorageUploadError(response.status);
  }
}
