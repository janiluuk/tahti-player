import { i18n } from '@tahti-player/i18n';

import { webT } from '../lib/webT';
import { isStudioMock } from './mode';
import { requestJson } from './request-json';
import { putToStorage } from './storage-upload';
import type { LogoPlacement } from './studio-extras/profile';

const LOGO_TYPES = ['image/png', 'image/webp'];

/** Logo fields on the public artist object (`GET /api/v1/u/:username/profile`). */
export type ArtistLogoFields = {
  logoUrl?: string | null;
  logoPlacement?: LogoPlacement | null;
};

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const message = (err: unknown, fallback: string) =>
  err instanceof Error ? err.message : fallback;

const patchProfile = (body: Record<string, unknown>) =>
  requestJson('/api/me/profile', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });

/** Transparent logo drawn over the avatar and/or cover (`User.logoUrl`). */
export async function uploadProfileLogo(
  file: File,
): Promise<Result<{ logoUrl: string; logoKey?: string }>> {
  const contentType = file.type;
  if (!LOGO_TYPES.includes(contentType)) {
    return {
      ok: false,
      error: webT()('apiErrors.usePNGOrWebPSoTheLogoKeepsItsTransparency'),
    };
  }
  if (isStudioMock()) {
    return { ok: true, data: { logoUrl: URL.createObjectURL(file) } };
  }
  try {
    const { data: prep } = await requestJson<{
      uploadKey: string;
      uploadUrl: string;
    }>('/api/me/profile/logo/prepare', {
      method: 'POST',
      body: JSON.stringify({ filename: file.name, contentType }),
    });
    await putToStorage(prep.uploadUrl, file, contentType);
    const { data } = await requestJson<{ logoUrl: string | null }>(
      '/api/me/profile/logo/complete',
      { method: 'POST', body: JSON.stringify({ uploadKey: prep.uploadKey }) },
    );
    if (!data.logoUrl) {
      throw new Error(i18n.t('web:batch56.logoNoUrl'));
    }
    return {
      ok: true,
      data: { logoUrl: data.logoUrl, logoKey: prep.uploadKey },
    };
  } catch (err) {
    return {
      ok: false,
      error: message(
        err,
        i18n.t('web:accountStringsBatch39.couldNotUploadLogo'),
      ),
    };
  }
}

export async function setProfileLogoPlacement(
  logoPlacement: LogoPlacement,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (isStudioMock()) {
    return { ok: true };
  }
  try {
    await patchProfile({ logoPlacement });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: message(
        err,
        i18n.t('web:accountStringsBatch39.couldNotSavePlacement'),
      ),
    };
  }
}

export async function removeProfileLogo(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  if (isStudioMock()) {
    return { ok: true };
  }
  try {
    await patchProfile({ logoUrl: null });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: message(
        err,
        i18n.t('web:accountStringsBatch39.couldNotRemoveLogo'),
      ),
    };
  }
}

/** The header logo, or null when none is set. Placement defaults to the
 * avatar, as in the Branding editor. */
export function artistLogo(
  artist: ArtistLogoFields,
): { url: string; placement: LogoPlacement } | null {
  return artist.logoUrl
    ? { url: artist.logoUrl, placement: artist.logoPlacement ?? 'AVATAR' }
    : null;
}
