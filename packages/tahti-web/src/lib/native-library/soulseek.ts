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

export type NativeSoulseekSearchResult = {
  username: string;
  /** The peer's own path, usually Windows-style (`@@share\\Artist\\x.flac`). */
  filename: string;
  size: number;
  bitrate: number | null;
  /** Seconds. */
  duration: number | null;
  freeSlot: boolean;
  speed: number;
  queue: number;
};

export type NativeSoulseekDownloadProgress = {
  id: string;
  received: number;
  total: number;
};

export type NativeSoulseekDownloadResult = {
  path: string;
  import: {
    imported: number;
    skipped: number;
    errors: { path: string; error: string }[];
    cancelled: boolean;
  };
};

/**
 * Soulseek add-on settings, connection test, search and download. The desktop app connects to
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
  /** Missing in desktop builds before search shipped. Rejects with a code. */
  search?: (query: string) => Promise<NativeSoulseekSearchResult[]>;
  /** Downloads into the Music folder's Soulseek folder, then imports it. */
  download?: (input: {
    id: string;
    username: string;
    filename: string;
  }) => Promise<NativeSoulseekDownloadResult>;
  cancelDownload?: (id: string) => Promise<void>;
  onDownloadProgress?: (
    listener: (progress: NativeSoulseekDownloadProgress) => void,
  ) => () => void;
};
