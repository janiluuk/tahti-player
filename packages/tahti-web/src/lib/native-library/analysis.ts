import type { NativePlaylistSummary } from './playlists';
import type { NativeLibraryPage, NativeSortColumn } from './tracks';

/** What analysis found for one track, kept apart from tags and your corrections. */
export type NativeAnalysisDetail = {
  analyzed: boolean;
  /** Made by an older algorithm, or the file changed since. */
  stale: boolean;
  /** 400 values, 0-255: waveform peak of each slice. Empty until analyzed. */
  peaks: number[];
  loudnessLufs: number | null;
  truePeakDbtp: number | null;
  tagBpm: number | null;
  tagKey: string | null;
  bpmEstimate: number | null;
  /** 0-1 heuristic. */
  bpmConfidence: number | null;
  keyEstimate: string | null;
  keyConfidence: number | null;
  userBpm: number | null;
  userKey: string | null;
  /** What filters and sorting use. */
  bpm: number | null;
  key: string | null;
  analyzedAt: string | null;
  /** 1-10 from analysis. Missing in older desktop builds. */
  energy?: number | null;
  /** Beatgrid start in seconds: the estimate, your correction, and the one the grid uses (yours first). */
  firstBeatEstimate?: number | null;
  userFirstBeat?: number | null;
  firstBeat?: number | null;
  /** ReplayGain from the file's tags (dB, linear peak); stored only. Missing in older desktop builds. */
  replaygainTrackGain?: number | null;
  replaygainTrackPeak?: number | null;
  replaygainAlbumGain?: number | null;
  replaygainAlbumPeak?: number | null;
};

export type NativeAnalysisResult = {
  analyzed: number;
  reused: number;
  failed: number;
  cancelled: boolean;
};

export type NativeAnalysisProgress = {
  done: number;
  total: number;
  currentTitle: string | null;
};

export type NativeAnalysisSummary = {
  analyzed: number;
  total: number;
  running: boolean;
  paused: boolean;
};

/** A user correction as it was before a change, for undo. */
export type NativeCorrectionSnapshot = {
  id: string;
  bpm: number | null;
  key: string | null;
};

export type NativeRuleField =
  | 'title'
  | 'artist'
  | 'album'
  | 'genre'
  | 'composer'
  | 'format'
  | 'tag'
  | 'year'
  | 'rating'
  | 'playCount'
  | 'duration'
  | 'bpm'
  | 'key'
  | 'loudness'
  | 'energy'
  | 'lastPlayed'
  | 'added'
  | 'analyzed';

export type NativeRuleOp =
  | 'is'
  | 'isNot'
  | 'contains'
  | 'notContains'
  | 'atLeast'
  | 'atMost'
  | 'above'
  | 'below'
  | 'startsWith'
  | 'between'
  | 'inLastDays'
  | 'notInLastDays'
  | 'before'
  | 'after'
  | 'isSet'
  | 'isNotSet';

/** A hot cue: slot 0-7 (shown A-H), position in seconds. */
export type NativeHotCue = {
  slot: number;
  position: number;
  label: string;
  /** `#rrggbb`, or empty for the slot's default color. */
  color: string;
  /** `user`, or the app it was imported from. */
  source: string;
};

/** A memory cue, or a saved loop when `loopEnd` is set; positions in seconds. */
export type NativeMemoryCue = {
  /** Row id; 0 for a cue not saved yet. */
  id: number;
  position: number;
  loopEnd: number | null;
  label: string;
  /** `#rrggbb`, or empty for the default color. */
  color: string;
  /** `user`, or the app it was imported from. */
  source: string;
};

export type NativeSmartRule = {
  field: NativeRuleField;
  op: NativeRuleOp;
  value?: string;
  /** Upper bound for `between`. */
  value2?: string;
};

export type NativeSmartDefinition = {
  name: string;
  matchAll: boolean;
  rules: NativeSmartRule[];
  sort: NativeSortColumn;
  descending: boolean;
  limit: number | null;
};

export type NativeSmartPlaylist = NativeSmartDefinition & {
  id: string;
  createdAt: string;
};

export type NativeAnalysis = {
  /** Analyzes tracks one at a time in the background (all when `ids` is empty); finished ones are reused unless `force`. */
  analyze: (ids: string[], force: boolean) => Promise<NativeAnalysisResult>;
  cancel: () => Promise<void>;
  pause: (paused: boolean) => Promise<void>;
  summary: () => Promise<NativeAnalysisSummary>;
  onProgress: (
    listener: (progress: NativeAnalysisProgress) => void,
  ) => () => void;
  detail: (id: string) => Promise<NativeAnalysisDetail>;
  /** Sets your BPM/key (null leaves it, 0 / empty clears it); returns the previous values for undo. */
  setCorrections: (
    ids: string[],
    bpm: number | null,
    key: string | null,
  ) => Promise<NativeCorrectionSnapshot[]>;
  restoreCorrections: (
    snapshots: NativeCorrectionSnapshot[],
  ) => Promise<number>;
  clear: (ids: string[]) => Promise<void>;
  /** Sets (null clears) your beatgrid start in seconds; returns the previous value for undo. */
  setFirstBeat: (id: string, seconds: number | null) => Promise<number | null>;
  hotCues: {
    list: (id: string) => Promise<NativeHotCue[]>;
    /** Sets one slot; returns the cues as they were, for undo. */
    set: (id: string, cue: NativeHotCue) => Promise<NativeHotCue[]>;
    remove: (id: string, slot: number) => Promise<NativeHotCue[]>;
    /** Puts back a set returned by `set`/`remove`. */
    restore: (id: string, cues: NativeHotCue[]) => Promise<void>;
  };
  memoryCues: {
    list: (id: string) => Promise<NativeMemoryCue[]>;
    /** Adds a cue or loop; returns the cues as they were, for undo. */
    add: (id: string, cue: NativeMemoryCue) => Promise<NativeMemoryCue[]>;
    remove: (id: string, cueId: number) => Promise<NativeMemoryCue[]>;
    /** Puts back a set returned by `add`/`remove`. */
    restore: (id: string, cues: NativeMemoryCue[]) => Promise<void>;
  };
  smart: {
    list: () => Promise<NativeSmartPlaylist[]>;
    save: (
      id: string | null,
      definition: NativeSmartDefinition,
    ) => Promise<NativeSmartPlaylist>;
    remove: (id: string) => Promise<void>;
    /** A saved list (`id`) or an unsaved draft (`definition`), re-evaluated now. 100 per page. */
    evaluate: (
      id: string | null,
      definition: NativeSmartDefinition | null,
      offset: number,
    ) => Promise<NativeLibraryPage>;
    trackIds: (id: string) => Promise<string[]>;
    /** Saves the current result as an ordinary playlist that no longer changes. */
    snapshot: (id: string, name: string) => Promise<NativePlaylistSummary>;
  };
};
