//! Memory cues and saved loops: any number of marked positions per track,
//! beside the eight hot cue pads (`hot_cues`). A cue with `loop_end` is a
//! saved loop. `add_memory_cues` and `replace_memory_cues` are the only write
//! paths, shared by the UI commands, the catalog backup restore and the DJ
//! collection importers. See `migrations/library/0026_dj_memory_cues_loops.sql`.

use serde::{Deserialize, Serialize};
use specta_typescript::Number;
use sqlx::{Row, SqliteConnection};

use super::hot_cues::{normalize_color, normalize_label, normalize_source, round_position};
use super::pool;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct MemoryCue {
    /// Row id; ignored on writes.
    #[serde(default)]
    #[specta(type = Number<i64>)]
    pub id: i64,
    /// Seconds from the start of the file (a loop's start).
    pub position: f64,
    /// A saved loop's end in seconds; none for a memory cue.
    #[serde(default)]
    pub loop_end: Option<f64>,
    #[serde(default)]
    pub label: String,
    /// `#rrggbb`, or empty for the default color.
    #[serde(default)]
    pub color: String,
    /// Who set it: `user`, or the importing app (`rekordbox`, `traktor`, `serato`).
    #[serde(default = "user_source")]
    pub source: String,
}

fn user_source() -> String {
    "user".into()
}

/// Checks and normalizes one cue: finite non-negative position, a loop end
/// after the start, `#rrggbb` (or empty) color, trimmed and bounded label/source.
pub fn normalize(cue: &MemoryCue) -> Result<MemoryCue, String> {
    if !cue.position.is_finite() || cue.position < 0.0 {
        return Err("Cue position must be zero or more seconds".into());
    }
    let position = round_position(cue.position);
    let loop_end = match cue.loop_end {
        None => None,
        Some(end) if end.is_finite() && round_position(end) > position => Some(round_position(end)),
        Some(_) => return Err("A loop must end after it starts".into()),
    };
    Ok(MemoryCue {
        id: 0,
        position,
        loop_end,
        label: normalize_label(&cue.label),
        color: normalize_color(&cue.color)?,
        source: normalize_source(&cue.source),
    })
}

pub async fn memory_cues(
    conn: &mut SqliteConnection,
    track_id: &str,
) -> Result<Vec<MemoryCue>, String> {
    let rows = sqlx::query(
        "SELECT id, position, loop_end, label, color, source FROM library_memory_cues WHERE track_id = ?
         ORDER BY position, IFNULL(loop_end, -1)",
    )
    .bind(track_id)
    .fetch_all(&mut *conn)
    .await
    .map_err(|e| e.to_string())?;
    Ok(rows
        .iter()
        .map(|r| MemoryCue {
            id: r.get(0),
            position: r.get(1),
            loop_end: r.get(2),
            label: r.get(3),
            color: r.get(4),
            source: r.get(5),
        })
        .collect())
}

/// Adds cues to one track. Every cue is validated before anything is written,
/// so a bad cue changes nothing. A cue or loop at a position the track already
/// has (same start and end) is left as it is, which makes imports idempotent.
/// Returns how many were written.
pub async fn add_memory_cues(
    conn: &mut SqliteConnection,
    track_id: &str,
    cues: &[MemoryCue],
) -> Result<usize, String> {
    let normalized = cues.iter().map(normalize).collect::<Result<Vec<_>, _>>()?;
    let exists: Option<i64> = sqlx::query_scalar("SELECT 1 FROM library_tracks WHERE id = ?")
        .bind(track_id)
        .fetch_optional(&mut *conn)
        .await
        .map_err(|e| e.to_string())?;
    if exists.is_none() {
        return Err("Track not found".into());
    }
    let mut written = 0;
    for cue in &normalized {
        let done = sqlx::query(
            "INSERT INTO library_memory_cues (track_id, position, loop_end, label, color, source) VALUES (?, ?, ?, ?, ?, ?)
             ON CONFLICT DO NOTHING",
        )
        .bind(track_id)
        .bind(cue.position)
        .bind(cue.loop_end)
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

/// Makes `cues` the track's whole set (undo, backup restore).
pub async fn replace_memory_cues(
    conn: &mut SqliteConnection,
    track_id: &str,
    cues: &[MemoryCue],
) -> Result<(), String> {
    let normalized = cues.iter().map(normalize).collect::<Result<Vec<_>, _>>()?;
    sqlx::query("DELETE FROM library_memory_cues WHERE track_id = ?")
        .bind(track_id)
        .execute(&mut *conn)
        .await
        .map_err(|e| e.to_string())?;
    add_memory_cues(conn, track_id, &normalized)
        .await
        .map(|_| ())
}

/// Removes one cue. Returns the track's cues as they were, for undo.
pub async fn delete_memory_cue(
    conn: &mut SqliteConnection,
    track_id: &str,
    cue_id: i64,
) -> Result<Vec<MemoryCue>, String> {
    let previous = memory_cues(&mut *conn, track_id).await?;
    sqlx::query("DELETE FROM library_memory_cues WHERE track_id = ? AND id = ?")
        .bind(track_id)
        .bind(cue_id)
        .execute(&mut *conn)
        .await
        .map_err(|e| e.to_string())?;
    Ok(previous)
}

#[tauri::command]
#[specta::specta]
pub async fn library_memory_cues(
    app: tauri::AppHandle,
    id: String,
) -> Result<Vec<MemoryCue>, String> {
    let mut conn = pool(&app)
        .await?
        .acquire()
        .await
        .map_err(|e| e.to_string())?;
    memory_cues(&mut conn, &id).await
}

/// Adds a memory cue or saved loop; returns the track's cues as they were, for undo.
#[tauri::command]
#[specta::specta]
pub async fn library_add_memory_cue(
    app: tauri::AppHandle,
    id: String,
    cue: MemoryCue,
) -> Result<Vec<MemoryCue>, String> {
    let mut tx = pool(&app).await?.begin().await.map_err(|e| e.to_string())?;
    let previous = memory_cues(&mut tx, &id).await?;
    add_memory_cues(&mut tx, &id, &[cue]).await?;
    tx.commit().await.map_err(|e| e.to_string())?;
    Ok(previous)
}

#[tauri::command]
#[specta::specta]
pub async fn library_delete_memory_cue(
    app: tauri::AppHandle,
    id: String,
    cue_id: u32,
) -> Result<Vec<MemoryCue>, String> {
    let mut conn = pool(&app)
        .await?
        .acquire()
        .await
        .map_err(|e| e.to_string())?;
    delete_memory_cue(&mut conn, &id, i64::from(cue_id)).await
}

/// Puts back a set returned by an add/delete (undo).
#[tauri::command]
#[specta::specta]
pub async fn library_restore_memory_cues(
    app: tauri::AppHandle,
    id: String,
    cues: Vec<MemoryCue>,
) -> Result<(), String> {
    let mut tx = pool(&app).await?.begin().await.map_err(|e| e.to_string())?;
    replace_memory_cues(&mut tx, &id, &cues).await?;
    tx.commit().await.map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::local_library::test_support::{pool, write_wav};
    use crate::local_library::{import_paths, list};

    fn cue(position: f64, loop_end: Option<f64>) -> MemoryCue {
        MemoryCue {
            id: 0,
            position,
            loop_end,
            label: String::new(),
            color: String::new(),
            source: "user".into(),
        }
    }

    fn shape(cues: &[MemoryCue]) -> Vec<(f64, Option<f64>, &str)> {
        cues.iter()
            .map(|c| (c.position, c.loop_end, c.source.as_str()))
            .collect()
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
    async fn adds_cues_and_loops_once_per_position() {
        let (pool, id, _dir) = one_track().await;
        let mut conn = pool.acquire().await.unwrap();
        let named = MemoryCue {
            label: " Break ".into(),
            color: "#00FF00".into(),
            ..cue(64.50049, None)
        };
        assert_eq!(
            add_memory_cues(
                &mut conn,
                &id,
                &[named, cue(90.0, Some(94.0)), cue(1.0, None)]
            )
            .await
            .unwrap(),
            3
        );
        let stored = memory_cues(&mut conn, &id).await.unwrap();
        assert_eq!(
            shape(&stored),
            [
                (1.0, None, "user"),
                (64.5, None, "user"),
                (90.0, Some(94.0), "user")
            ]
        );
        assert_eq!(
            (stored[1].label.as_str(), stored[1].color.as_str()),
            ("Break", "#00ff00")
        );
        assert!(stored.iter().all(|c| c.id > 0));

        // The same positions again (memory cue and loop) write nothing; a loop
        // starting where a memory cue sits is a different cue.
        let again = [cue(64.5, None), cue(90.0, Some(94.0)), cue(1.0, Some(2.0))];
        assert_eq!(add_memory_cues(&mut conn, &id, &again).await.unwrap(), 1);
        assert_eq!(memory_cues(&mut conn, &id).await.unwrap().len(), 4);
    }

    #[tokio::test]
    async fn an_invalid_cue_writes_nothing() {
        let (pool, id, _dir) = one_track().await;
        let mut conn = pool.acquire().await.unwrap();
        for bad in [
            vec![cue(1.0, None), cue(-1.0, None)],
            vec![cue(1.0, None), cue(f64::NAN, None)],
            vec![cue(1.0, None), cue(5.0, Some(5.0))],
            vec![cue(1.0, None), cue(5.0, Some(4.0))],
            vec![cue(1.0, None), cue(5.0, Some(f64::INFINITY))],
            vec![
                cue(1.0, None),
                MemoryCue {
                    color: "red".into(),
                    ..cue(2.0, None)
                },
            ],
        ] {
            assert!(
                add_memory_cues(&mut conn, &id, &bad).await.is_err(),
                "{bad:?}"
            );
        }
        assert!(memory_cues(&mut conn, &id).await.unwrap().is_empty());
        assert!(add_memory_cues(&mut conn, "nope", &[cue(1.0, None)])
            .await
            .is_err());
    }

    #[tokio::test]
    async fn delete_returns_the_set_for_undo_and_cues_go_with_the_track() {
        let (pool, id, _dir) = one_track().await;
        let mut conn = pool.acquire().await.unwrap();
        add_memory_cues(&mut conn, &id, &[cue(1.0, None), cue(8.0, Some(16.0))])
            .await
            .unwrap();
        let loop_id = memory_cues(&mut conn, &id).await.unwrap()[1].id;
        let before = delete_memory_cue(&mut conn, &id, loop_id).await.unwrap();
        assert_eq!(
            shape(&memory_cues(&mut conn, &id).await.unwrap()),
            [(1.0, None, "user")]
        );
        replace_memory_cues(&mut conn, &id, &before).await.unwrap();
        assert_eq!(
            shape(&memory_cues(&mut conn, &id).await.unwrap()),
            shape(&before)
        );

        sqlx::query("DELETE FROM library_tracks WHERE id = ?")
            .bind(&id)
            .execute(&mut *conn)
            .await
            .unwrap();
        let left: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM library_memory_cues")
            .fetch_one(&mut *conn)
            .await
            .unwrap();
        assert_eq!(left, 0);
    }
}
