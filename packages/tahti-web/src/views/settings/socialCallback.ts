import { settingsT } from '../../lib/webT';

const PLATFORM_NAMES: Record<string, string> = {
  twitter: 'X / Twitter',
  instagram: 'Instagram',
};

export type SocialCallbackToast = {
  kind: 'success' | 'error';
  message: string;
};

export function socialCallbackToast(
  value: string | null,
): SocialCallbackToast | null {
  const match = value?.match(/^([a-z]+)_(connected|error)$/);
  const name = match ? PLATFORM_NAMES[match[1]!] : undefined;
  if (!match || !name) {
    return null;
  }
  return match[2] === 'connected'
    ? {
        kind: 'success',
        message: settingsT()('settings:socialCallbackToast.connected', {
          name,
        }),
      }
    : {
        kind: 'error',
        message: settingsT()('settings:socialCallbackToast.failed', { name }),
      };
}
