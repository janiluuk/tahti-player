import type { ConnectionTestResult } from '../configureLifecycle';

export type NativeSoulseekSettings = {
  username: string;
  listenPort: number;
  enabled: boolean;
  passwordSaved: boolean;
};

export type NativeSoulseekSettingsInput = {
  username: string;
  /** `null` or empty keeps the saved password. */
  password: string | null;
  listenPort: number;
};

/**
 * Soulseek add-on settings and connection test. The desktop app connects to
 * the Soulseek server itself; Tahti servers never relay searches or files.
 */
export type NativeSoulseek = {
  getSettings: () => Promise<NativeSoulseekSettings>;
  /** Never enables; a changed account turns the add-on off until re-tested. */
  saveSettings: (
    input: NativeSoulseekSettingsInput,
  ) => Promise<NativeSoulseekSettings>;
  setEnabled: (enabled: boolean) => Promise<NativeSoulseekSettings>;
  /** Signs in once and disconnects. `error` is a code from the native side. */
  testConnection: (input: {
    username: string;
    password: string | null;
  }) => Promise<ConnectionTestResult>;
};
