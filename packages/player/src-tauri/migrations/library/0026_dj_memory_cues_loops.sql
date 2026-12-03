-- Memory cues (a marked position without a pad) and saved loops, set by hand
-- or brought in by a Rekordbox, Traktor or Serato import. A row with
-- `loop_end` is a saved loop from `position` to `loop_end` (seconds).
CREATE TABLE library_memory_cues (
    id INTEGER PRIMARY KEY,
    track_id TEXT NOT NULL REFERENCES library_tracks(id) ON DELETE CASCADE,
    position REAL NOT NULL CHECK (position >= 0),
    loop_end REAL CHECK (loop_end IS NULL OR loop_end > position),
    label TEXT NOT NULL DEFAULT '',
    -- `#rrggbb`, or empty for the default color.
    color TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT 'user',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- One cue or loop per position: a repeated import of the same collection adds
-- nothing. IFNULL because SQLite treats NULLs as distinct in a unique index.
CREATE UNIQUE INDEX library_memory_cues_unique
    ON library_memory_cues(track_id, position, IFNULL(loop_end, -1));
