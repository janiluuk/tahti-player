//! Reader for an Engine DJ library (`m.db` under `Engine Library/Database2/`).
//!
//! Maps tracks and playlists into the `XmlLibrary` the iTunes / DJ import
//! pipeline already consumes. Paths in the DB are relative to `Database2`
//! (usually `../Artist/track.mp3`); we resolve them against that folder.

use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};

use sqlx::sqlite::{SqliteConnectOptions, SqlitePool, SqliteRow};
use sqlx::Row;

use super::itunes_xml::{path_to_location, XmlLibrary, XmlPlaylist, XmlTrack};

const NOT_A_LIBRARY: &str =
    "This is not an Engine DJ library. Choose m.db (under Engine Library/Database2) or that folder.";
pub const ID_PREFIX: &str = "engine";

/// Resolve `m.db` from a file path, `Database2`, or `Engine Library` folder.
pub fn resolve_db(source: &Path) -> Result<PathBuf, String> {
    if source.is_file() {
        let name = source
            .file_name()
            .map(|n| n.to_string_lossy().to_ascii_lowercase())
            .unwrap_or_default();
        if name == "m.db" || name.ends_with(".db") {
            return Ok(source.to_path_buf());
        }
        return Err(NOT_A_LIBRARY.into());
    }
    if !source.is_dir() {
        return Err(format!("Could not read {}.", source.display()));
    }
    let candidates = [
        source.join("m.db"),
        source.join("Database2").join("m.db"),
        source.join("Engine Library").join("Database2").join("m.db"),
    ];
    for path in candidates {
        if path.is_file() {
            return Ok(path);
        }
    }
    Err(NOT_A_LIBRARY.into())
}

pub fn looks_like_engine(source: &Path) -> bool {
    resolve_db(source).is_ok()
}

pub fn read_library(source: &Path) -> Result<XmlLibrary, String> {
    let db = resolve_db(source)?;
    let runtime = tokio::runtime::Builder::new_current_thread()
        .enable_all()
        .build()
        .map_err(|e| e.to_string())?;
    runtime.block_on(read_library_async(&db))
}

async fn read_library_async(db: &Path) -> Result<XmlLibrary, String> {
    let options = SqliteConnectOptions::new()
        .filename(db)
        .create_if_missing(false)
        .read_only(true);
    let pool = SqlitePool::connect_with(options)
        .await
        .map_err(|e| format!("{NOT_A_LIBRARY} ({e})"))?;
    let result = load(&pool, db).await;
    pool.close().await;
    result
}

async fn load(pool: &SqlitePool, db: &Path) -> Result<XmlLibrary, String> {
    let has_track: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='Track'",
    )
    .fetch_one(pool)
    .await
    .map_err(|e| format!("{NOT_A_LIBRARY} ({e})"))?;
    if has_track == 0 {
        return Err(NOT_A_LIBRARY.into());
    }

    let base = db.parent().unwrap_or(Path::new("."));
    let music_folder = base
        .parent()
        .map(|p| path_to_location(&p.to_string_lossy()));

    let track_rows = sqlx::query(
        "SELECT id, path, title, artist, album, genre, composer, comment, year,
                length, bpm, bpmAnalyzed, rating, playedIndicator
         FROM Track
         ORDER BY id",
    )
    .fetch_all(pool)
    .await
    .map_err(|e| format!("Could not read Engine DJ tracks: {e}"))?;

    let mut tracks = Vec::with_capacity(track_rows.len());
    let mut id_map: HashMap<i64, i64> = HashMap::with_capacity(track_rows.len());
    for row in track_rows {
        let engine_id: i64 = row.get("id");
        let relative: String = row.get::<Option<String>, _>("path").unwrap_or_default();
        if relative.trim().is_empty() {
            continue;
        }
        let resolved = resolve_engine_path(base, &relative);
        let location = path_to_location(&resolved.to_string_lossy());
        let title: String = row.get::<Option<String>, _>("title").unwrap_or_default();
        let filename = resolved
            .file_stem()
            .map(|s| s.to_string_lossy().into_owned())
            .unwrap_or_default();
        let bpm_int: Option<i64> = row.get("bpm");
        let bpm_analyzed: Option<f64> = row.get("bpmAnalyzed");
        let bpm = bpm_analyzed
            .filter(|b| *b > 0.0)
            .or_else(|| bpm_int.map(|b| b as f64).filter(|b| *b > 0.0));
        let length_secs: Option<i64> = row.get("length");
        let rating_stars: Option<i64> = row.get("rating");
        let play_count: i64 = row
            .get::<Option<i64>, _>("playedIndicator")
            .unwrap_or(0)
            .max(0);
        let track_id = tracks.len() as i64 + 1;
        id_map.insert(engine_id, track_id);
        tracks.push(XmlTrack {
            track_id,
            persistent_id: format!("{ID_PREFIX}:{engine_id}"),
            name: if title.trim().is_empty() {
                filename
            } else {
                title
            },
            artist: row.get::<Option<String>, _>("artist").unwrap_or_default(),
            album: row.get::<Option<String>, _>("album").unwrap_or_default(),
            genre: row.get::<Option<String>, _>("genre").unwrap_or_default(),
            composer: row.get::<Option<String>, _>("composer").unwrap_or_default(),
            comments: row.get::<Option<String>, _>("comment").unwrap_or_default(),
            year: row.get::<Option<i64>, _>("year").filter(|y| *y > 0),
            bpm,
            rating: rating_stars.filter(|s| *s > 0).map(|s| s.clamp(0, 5) * 20),
            play_count,
            total_time: length_secs
                .filter(|s| *s > 0)
                .map(|s| s.saturating_mul(1000)),
            location: Some(location),
            ..XmlTrack::default()
        });
    }

    let playlist_rows =
        sqlx::query("SELECT id, title, parentListId, nextListId FROM Playlist ORDER BY id")
            .fetch_all(pool)
            .await
            .unwrap_or_default();

    let entity_rows =
        sqlx::query("SELECT id, listId, trackId, nextEntityId FROM PlaylistEntity ORDER BY id")
            .fetch_all(pool)
            .await
            .unwrap_or_default();

    let playlists = build_playlists(&playlist_rows, &entity_rows, &id_map);

    if tracks.is_empty() && playlists.is_empty() {
        return Err(NOT_A_LIBRARY.into());
    }

    Ok(XmlLibrary {
        music_folder,
        tracks,
        playlists,
    })
}

fn resolve_engine_path(database2: &Path, relative: &str) -> PathBuf {
    let cleaned = relative.replace('\\', "/");
    let joined = database2.join(cleaned);
    std::fs::canonicalize(&joined).unwrap_or(joined)
}

fn build_playlists(
    playlists: &[SqliteRow],
    entities: &[SqliteRow],
    id_map: &HashMap<i64, i64>,
) -> Vec<XmlPlaylist> {
    if playlists.is_empty() {
        return Vec::new();
    }

    let mut by_id: HashMap<i64, (String, i64, i64)> = HashMap::new();
    let mut children: HashMap<i64, Vec<(i64, i64)>> = HashMap::new();
    for row in playlists {
        let id: i64 = row.get("id");
        let title: String = row.get::<Option<String>, _>("title").unwrap_or_default();
        let parent: i64 = row.get::<Option<i64>, _>("parentListId").unwrap_or(0);
        let next: i64 = row.get::<Option<i64>, _>("nextListId").unwrap_or(0);
        by_id.insert(id, (title, parent, next));
        children.entry(parent).or_default().push((id, next));
    }

    let parents_with_children: HashSet<i64> = by_id
        .values()
        .map(|(_, parent, _)| *parent)
        .filter(|p| *p != 0)
        .collect();

    let mut tracks_by_list: HashMap<i64, Vec<(i64, i64)>> = HashMap::new();
    for row in entities {
        let list_id: i64 = row.get("listId");
        let track_id: i64 = row.get("trackId");
        let next: i64 = row.get::<Option<i64>, _>("nextEntityId").unwrap_or(0);
        let Some(&mapped) = id_map.get(&track_id) else {
            continue;
        };
        tracks_by_list
            .entry(list_id)
            .or_default()
            .push((mapped, next));
    }

    let ordered_ids = order_siblings(&children, 0);
    let mut out = Vec::with_capacity(by_id.len());
    let mut stack: Vec<(i64, Option<String>)> =
        ordered_ids.into_iter().rev().map(|id| (id, None)).collect();
    let mut seen = HashSet::new();
    while let Some((id, parent_persistent)) = stack.pop() {
        if !seen.insert(id) {
            continue;
        }
        let Some((title, _, _)) = by_id.get(&id) else {
            continue;
        };
        let persistent_id = format!("{ID_PREFIX}:playlist:{id}");
        let track_ids = order_linked(tracks_by_list.get(&id).cloned().unwrap_or_default());
        let is_folder = parents_with_children.contains(&id) && track_ids.is_empty();
        out.push(XmlPlaylist {
            name: if title.trim().is_empty() {
                format!("Playlist {id}")
            } else {
                title.clone()
            },
            persistent_id: persistent_id.clone(),
            parent_persistent_id: parent_persistent,
            folder: is_folder,
            builtin: false,
            track_ids,
        });
        let kids = order_siblings(&children, id);
        for child in kids.into_iter().rev() {
            stack.push((child, Some(persistent_id.clone())));
        }
    }
    out
}

fn order_siblings(children: &HashMap<i64, Vec<(i64, i64)>>, parent: i64) -> Vec<i64> {
    let Some(list) = children.get(&parent) else {
        return Vec::new();
    };
    order_linked(list.clone())
}

/// Follow a `(id, next_id)` linked list; fall back to insertion order when the
/// chain is broken (some Engine exports leave next pointers unset).
fn order_linked(items: Vec<(i64, i64)>) -> Vec<i64> {
    if items.is_empty() {
        return Vec::new();
    }
    let by_id: HashMap<i64, i64> = items.iter().copied().collect();
    let pointed: HashSet<i64> = items
        .iter()
        .map(|(_, next)| *next)
        .filter(|n| *n != 0)
        .collect();
    let mut start = items
        .iter()
        .map(|(id, _)| *id)
        .find(|id| !pointed.contains(id))
        .unwrap_or(items[0].0);
    let mut out = Vec::with_capacity(items.len());
    let mut seen = HashSet::new();
    while start != 0 && seen.insert(start) {
        out.push(start);
        start = by_id.get(&start).copied().unwrap_or(0);
    }
    if out.len() < items.len() {
        for (id, _) in items {
            if seen.insert(id) {
                out.push(id);
            }
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use sqlx::sqlite::SqlitePoolOptions;

    async fn fixture_pool() -> SqlitePool {
        let pool = SqlitePoolOptions::new()
            .connect("sqlite::memory:")
            .await
            .unwrap();
        sqlx::query(
            "CREATE TABLE Track (
                id INTEGER PRIMARY KEY,
                path TEXT,
                title TEXT,
                artist TEXT,
                album TEXT,
                genre TEXT,
                composer TEXT,
                comment TEXT,
                year INTEGER,
                length INTEGER,
                bpm INTEGER,
                bpmAnalyzed REAL,
                rating INTEGER,
                playedIndicator INTEGER
            )",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "CREATE TABLE Playlist (
                id INTEGER PRIMARY KEY,
                title TEXT,
                parentListId INTEGER,
                nextListId INTEGER
            )",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "CREATE TABLE PlaylistEntity (
                id INTEGER PRIMARY KEY,
                listId INTEGER,
                trackId INTEGER,
                nextEntityId INTEGER
            )",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO Track (id, path, title, artist, album, genre, composer, comment, year, length, bpm, bpmAnalyzed, rating, playedIndicator)
             VALUES
             (1, '../Music/a.mp3', 'Alpha', 'Artist A', 'Album', 'House', '', '', 2024, 180, 128, 128.1, 4, 2),
             (2, '../Music/b.flac', 'Beta', 'Artist B', '', 'Techno', 'Comp', 'note', 2023, 240, 0, 140.0, 0, 0)",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO Playlist (id, title, parentListId, nextListId) VALUES
             (10, 'Sets', 0, 11),
             (11, 'Warmup', 0, 0),
             (12, 'Peak', 10, 0)",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO PlaylistEntity (id, listId, trackId, nextEntityId) VALUES
             (1, 11, 1, 2),
             (2, 11, 2, 0),
             (3, 12, 2, 0)",
        )
        .execute(&pool)
        .await
        .unwrap();
        pool
    }

    #[tokio::test]
    async fn reads_tracks_and_playlist_tree() {
        let pool = fixture_pool().await;
        let db = Path::new("/tmp/Engine Library/Database2/m.db");
        let library = load(&pool, db).await.unwrap();
        assert_eq!(library.tracks.len(), 2);
        assert_eq!(library.tracks[0].name, "Alpha");
        assert_eq!(library.tracks[0].bpm, Some(128.1));
        assert_eq!(library.tracks[0].rating, Some(80));
        assert_eq!(library.tracks[0].total_time, Some(180_000));
        assert!(library.tracks[0]
            .location
            .as_deref()
            .unwrap()
            .contains("Music/a.mp3"));
        assert_eq!(library.tracks[1].bpm, Some(140.0));

        let names: Vec<_> = library.playlists.iter().map(|p| p.name.as_str()).collect();
        assert!(names.contains(&"Sets"));
        assert!(names.contains(&"Warmup"));
        assert!(names.contains(&"Peak"));
        let sets = library.playlists.iter().find(|p| p.name == "Sets").unwrap();
        assert!(sets.folder);
        let warmup = library
            .playlists
            .iter()
            .find(|p| p.name == "Warmup")
            .unwrap();
        assert_eq!(warmup.track_ids, vec![1, 2]);
        let peak = library.playlists.iter().find(|p| p.name == "Peak").unwrap();
        assert_eq!(
            peak.parent_persistent_id.as_deref(),
            Some("engine:playlist:10")
        );
        assert_eq!(peak.track_ids, vec![2]);
        pool.close().await;
    }

    #[test]
    fn resolve_db_finds_nested_layout() {
        let root = tempfile::tempdir().unwrap();
        let db = root
            .path()
            .join("Engine Library")
            .join("Database2")
            .join("m.db");
        std::fs::create_dir_all(db.parent().unwrap()).unwrap();
        std::fs::write(&db, b"").unwrap();
        assert_eq!(resolve_db(root.path()).unwrap(), db);
        assert_eq!(
            resolve_db(root.path().join("Engine Library").as_path()).unwrap(),
            db
        );
        assert_eq!(
            resolve_db(
                root.path()
                    .join("Engine Library")
                    .join("Database2")
                    .as_path()
            )
            .unwrap(),
            db
        );
        assert_eq!(resolve_db(&db).unwrap(), db);
    }
}
