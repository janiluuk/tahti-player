-- DJ data: hot cues, an energy rating and the beatgrid's first beat.
--
-- Hot cues are user data (set by hand or brought in by a collection import);
-- `source` says which. Positions are seconds from the start of the file.
CREATE TABLE library_hot_cues (
    track_id TEXT NOT NULL REFERENCES library_tracks(id) ON DELETE CASCADE,
    slot INTEGER NOT NULL CHECK (slot BETWEEN 0 AND 7),
    position REAL NOT NULL CHECK (position >= 0),
    label TEXT NOT NULL DEFAULT '',
    -- `#rrggbb`, or empty for the slot's default color.
    color TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT 'user',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (track_id, slot)
);

-- Energy 1-10 and the first beat (seconds) as analysis estimated them.
ALTER TABLE library_analysis ADD COLUMN energy INTEGER;
ALTER TABLE library_analysis ADD COLUMN first_beat_estimate REAL;
-- The user's first-beat correction, beside their BPM/key corrections.
ALTER TABLE library_analysis_user ADD COLUMN first_beat REAL;

-- Copied from `library_analysis` by `analysis::refresh_effective`, like `loudness_lufs`.
ALTER TABLE library_tracks ADD COLUMN energy INTEGER;
CREATE INDEX library_tracks_energy ON library_tracks(energy);
