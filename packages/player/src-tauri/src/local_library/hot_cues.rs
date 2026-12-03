//! Hot cues: up to eight numbered positions per track (slots 0-7, shown as
//! A-H) that a DJ jumps to. `write_hot_cues` is the only write path, shared by
//! the UI commands below, the catalog backup restore and collection importers
//! (Rekordbox, Traktor, Serato), so validation lives in one place. See
//! `migrations/library/0025_dj_cues_energy_beatgrid.sql`.

use serde::{Deserialize, Serialize};
use specta_typescript::Number;
use sqlx::{Row, SqliteConnection};

use super::pool;

pub const SLOTS: i64 = 8;
const MAX_LABEL: usize = 64;
const MAX_SOURCE: usize = 32;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct HotCue {
    /// 0-7 (A-H).
    #[specta(type = Number<i64>)]
    pub slot: i64,
    /// Seconds from the start of the file.
    pub position: f64,
    #[serde(default)]
    pub label: String,
    /// `#rrggbb`, or empty for the slot's default color.
    #[serde(default)]
    pub color: String,
    /// Who set it: `user`, or the importing app (`rekordbox`, `traktor`, `serato`).
    #[serde(default = "user_source")]
    pub source: String,
}

fn user_source() -> String {
    "user".into()
}

/// How `write_hot_cues` treats cues the track already has.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub enum CueWrite {
    /// The given cues become the track's whole set; other slots are cleared.
    ReplaceAll,
    /// The given slots are set (replacing what was there); others are kept.
    SetSlots,
    /// Only empty slots are filled; existing cues win. For imports that must
    /// not overwrite cues set in Tahti.
    FillEmptySlots,
}

/// Checks and normalizes one cue: slot in range, finite non-negative
/// position, `#rrggbb` (or empty) color, trimmed and bounded label/source.
pub fn normalize(cue: &HotCue) -> Result<HotCue, String> {
    if !(0..SLOTS).contains(&cue.slot) {
        return Err(format!("Hot cue slot must be 0-{}", SLOTS - 1));
    }
    if !cue.position.is_finite() || cue.position < 0.0 {
        return Err("Hot cue position must be zero or more seconds".into());
    }
    Ok(HotCue {
        slot: cue.slot,
        position: round_position(cue.position),
        label: normalize_label(&cue.label),
        color: normalize_color(&cue.color)?,
        source: normalize_source(&cue.source),
    })
}

/// Millisecond precision, the finest any supported app stores.
pub(super) fn round_position(seconds: f64) -> f64 {
    (seconds * 1000.0).round() / 1000.0
}

pub(super) fn normalize_label(label: &str) -> String {
    label.trim().chars().take(MAX_LABEL).collect()
}

/// `#rrggbb` in lower case, or empty.
pub(super) fn normalize_color(color: &str) -> Result<String, String> {
    let normalized = color.trim().to_ascii_lowercase();
    let valid = normalized.is_empty()
        || (normalized.len() == 7
            && normalized.starts_with('#')
            && normalized[1..].chars().all(|c| c.is_ascii_hexdigit()));
    if valid {
        Ok(normalized)
    } else {
        Err(format!("Not a color (#rrggbb): {color}"))
    }
}

pub(super) fn normalize_source(source: &str) -> String {
    let source = source.trim().to_ascii_lowercase();
    if source.is_empty() {
        user_source()
    } else {
        source.chars().take(MAX_SOURCE).collect()
    }
}

pub async fn hot_cues(conn: &mut SqliteConnection, track_id: &str) -> Result<Vec<HotCue>, String> {
    let rows = sqlx::query("SELECT slot, position, label, color, source FROM library_hot_cues WHERE track_id = ? ORDER BY slot")
        .bind(track_id)
        .fetch_all(&mut *conn)
        .await
        .map_err(|e| e.to_string())?;
    Ok(rows
        .iter()
        .map(|r| HotCue {
            slot: r.get(0),
            position: r.get(1),
            label: r.get(2),
            color: r.get(3),
            source: r.get(4),
        })
        .collect())
}

/// Writes hot cues for one track. Every cue is validated before anything is
/// written, so a bad cue changes nothing; a slot given twice is an error.
/// Pass a transaction (`&mut tx`) to make it part of a larger import.
/// Returns how many cues were written (skipped `FillEmptySlots` ones excluded).
pub async fn write_hot_cues(
    conn: &mut SqliteConnection,
    track_id: &str,
    cues: &[HotCue],
    mode: CueWrite,
) -> Result<usize, String> {
    let mut normalized = Vec::with_capacity(cues.len());
    for cue in cues {
        let cue = normalize(cue)?;
        if normalized.iter().any(|c: &HotCue| c.slot == cue.slot) {
            return Err(format!("Hot cue slot {} given twice", cue.slot));
        }
        normalized.push(cue);
    }
    let exists: Option<i64> = sqlx::query_scalar("SELECT 1 FROM library_tracks WHERE id = ?")
        .bind(track_id)
        .fetch_optional(&mut *conn)
        .await
        .map_err(|e| e.to_string())?;
    if exists.is_none() {
        return Err("Track not found".into());
    }
    if mode == CueWrite::ReplaceAll {
        sqlx::query("DELETE FROM library_hot_cues WHERE track_id = ?")
            .bind(track_id)
            .execute(&mut *conn)
            .await
            .map_err(|e| e.to_string())?;
    }
    let conflict = if mode == CueWrite::FillEmptySlots {
        "DO NOTHING"
    } else {
        "DO UPDATE SET position = excluded.position, label = excluded.label, color = excluded.color,
           source = excluded.source, updated_at = CURRENT_TIMESTAMP"
    };
    let sql = format!(
        "INSERT INTO library_hot_cues (track_id, slot, position, label, color, source) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(track_id, slot) {conflict}"
    );
    let mut written = 0;
    for cue in &normalized {
        let done = sqlx::query(&sql)
            .bind(track_id)
            .bind(cue.slot)
            .bind(cue.position)
            .bind(&cue.label)
            .bind(&cue.color)
            .bind(&cue.source)
            .execute(&mut *conn)
            .await
            .map_err(|e| e.to_string())?;
        written += done.rows_affected() as usize;
    }
    Ok(written)
}

/// Clears one slot. Returns the track's cues as they were, for undo.
pub async fn delete_hot_cue(
    conn: &mut SqliteConnection,
    track_id: &str,
    slot: i64,
) -> Result<Vec<HotCue>, String> {
    let previous = hot_cues(&mut *conn, track_id).await?;
    sqlx::query("DELETE FROM library_hot_cues WHERE track_id = ? AND slot = ?")
        .bind(track_id)
        .bind(slot)
        .execute(&mut *conn)
        .await
        .map_err(|e| e.to_string())?;
    Ok(previous)
}

#[tauri::command]
#[specta::specta]
pub async fn library_hot_cues(app: tauri::AppHandle, id: String) -> Result<Vec<HotCue>, String> {
    let mut conn = pool(&app)
        .await?
        .acquire()
        .await
        .map_err(|e| e.to_string())?;
    hot_cues(&mut conn, &id).await
}

/// Sets one slot; returns the track's cues as they were, for undo.
#[tauri::command]
#[specta::specta]
pub async fn library_set_hot_cue(
    app: tauri::AppHandle,
    id: String,
    cue: HotCue,
) -> Result<Vec<HotCue>, String> {
    let mut tx = pool(&app).await?.begin().await.map_err(|e| e.to_string())?;
    let previous = hot_cues(&mut tx, &id).await?;
    write_hot_cues(&mut tx, &id, &[cue], CueWrite::SetSlots).await?;
    tx.commit().await.map_err(|e| e.to_string())?;
    Ok(previous)
}

#[tauri::command]
#[specta::specta]
pub async fn library_delete_hot_cue(
    app: tauri::AppHandle,
    id: String,
    slot: u32,
) -> Result<Vec<HotCue>, String> {
    let mut conn = pool(&app)
        .await?
        .acquire()
        .await
        .map_err(|e| e.to_string())?;
    delete_hot_cue(&mut conn, &id, i64::from(slot)).await
}

/// Puts back a set returned by a set/delete (undo).
#[tauri::command]
#[specta::specta]
pub async fn library_restore_hot_cues(
    app: tauri::AppHandle,
    id: String,
    cues: Vec<HotCue>,
) -> Result<(), String> {
    let mut tx = pool(&app).await?.begin().await.map_err(|e| e.to_string())?;
    write_hot_cues(&mut tx, &id, &cues, CueWrite::ReplaceAll).await?;
    tx.commit().await.map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::local_library::test_support::{pool, write_wav};
    use crate::local_library::{import_paths, list};

    fn cue(slot: i64, position: f64) -> HotCue {
        HotCue {
            slot,
            position,
            label: String::new(),
            color: String::new(),
            source: "user".into(),
        }
    }

    async fn one_track() -> (sqlx::SqlitePool, String, tempfile::TempDir) {
        let dir = tempfile::tempdir().unwrap();
        let pool = pool().await;
        let path = dir.path().join("a.wav");
        write_wav(&path, "Song", "Band");
        import_paths(&pool, vec![path]).await;
        let id = list(&pool, "", 0).await.unwrap().tracks.remove(0).id;
        (pool, id, dir)
    }

    #[tokio::test]
    async fn set_replace_and_fill_empty_slots() {
        let (pool, id, _dir) = one_track().await;
        let mut conn = pool.acquire().await.unwrap();
        let first = HotCue {
            label: " Drop ".into(),
            color: "#FF0000".into(),
            ..cue(0, 12.34567)
        };
        assert_eq!(
            write_hot_cues(&mut conn, &id, &[first, cue(2, 30.0)], CueWrite::SetSlots)
                .await
                .unwrap(),
            2
        );
        let stored = hot_cues(&mut conn, &id).await.unwrap();
        assert_eq!(
            stored[0],
            HotCue {
                slot: 0,
                position: 12.346,
                label: "Drop".into(),
                color: "#ff0000".into(),
                source: "user".into()
            }
        );

        // An import fills only the empty slot and leaves the user's cues alone.
        let imported = [
            HotCue {
                source: "Rekordbox".into(),
                ..cue(0, 1.0)
            },
            HotCue {
                source: "rekordbox".into(),
                ..cue(1, 5.0)
            },
        ];
        assert_eq!(
            write_hot_cues(&mut conn, &id, &imported, CueWrite::FillEmptySlots)
                .await
                .unwrap(),
            1
        );
        let stored = hot_cues(&mut conn, &id).await.unwrap();
        assert_eq!(
            stored
                .iter()
                .map(|c| (c.slot, c.position, c.source.as_str()))
                .collect::<Vec<_>>(),
            [
                (0, 12.346, "user"),
                (1, 5.0, "rekordbox"),
                (2, 30.0, "user")
            ]
        );

        write_hot_cues(&mut conn, &id, &[cue(7, 60.0)], CueWrite::ReplaceAll)
            .await
            .unwrap();
        assert_eq!(hot_cues(&mut conn, &id).await.unwrap(), [cue(7, 60.0)]);
    }

    #[tokio::test]
    async fn an_invalid_cue_writes_nothing() {
        let (pool, id, _dir) = one_track().await;
        let mut conn = pool.acquire().await.unwrap();
        write_hot_cues(&mut conn, &id, &[cue(0, 1.0)], CueWrite::SetSlots)
            .await
            .unwrap();
        for bad in [
            vec![cue(1, 2.0), cue(8, 1.0)],
            vec![cue(1, 2.0), cue(2, -1.0)],
            vec![cue(1, 2.0), cue(2, f64::NAN)],
            vec![
                cue(1, 2.0),
                HotCue {
                    color: "red".into(),
                    ..cue(2, 1.0)
                },
            ],
            vec![cue(1, 2.0), cue(1, 3.0)],
        ] {
            assert!(
                write_hot_cues(&mut conn, &id, &bad, CueWrite::ReplaceAll)
                    .await
                    .is_err(),
                "{bad:?}"
            );
        }
        assert_eq!(hot_cues(&mut conn, &id).await.unwrap(), [cue(0, 1.0)]);
        assert!(
            write_hot_cues(&mut conn, "nope", &[cue(0, 1.0)], CueWrite::SetSlots)
                .await
                .is_err()
        );
    }

    #[tokio::test]
    async fn delete_returns_the_set_for_undo_and_cues_go_with_the_track() {
        let (pool, id, _dir) = one_track().await;
        let mut conn = pool.acquire().await.unwrap();
        write_hot_cues(
            &mut conn,
            &id,
            &[cue(0, 1.0), cue(3, 9.5)],
            CueWrite::SetSlots,
        )
        .await
        .unwrap();
        let before = delete_hot_cue(&mut conn, &id, 3).await.unwrap();
        assert_eq!(hot_cues(&mut conn, &id).await.unwrap(), [cue(0, 1.0)]);
        write_hot_cues(&mut conn, &id, &before, CueWrite::ReplaceAll)
            .await
            .unwrap();
        assert_eq!(hot_cues(&mut conn, &id).await.unwrap(), before);

        sqlx::query("DELETE FROM library_tracks WHERE id = ?")
            .bind(&id)
            .execute(&mut *conn)
            .await
            .unwrap();
        let left: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM library_hot_cues")
            .fetch_one(&mut *conn)
            .await
            .unwrap();
        assert_eq!(left, 0);
    }
}
