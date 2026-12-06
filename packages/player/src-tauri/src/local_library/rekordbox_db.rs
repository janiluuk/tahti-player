//! Reader for a synthetic / unencrypted Rekordbox `master.db` (Pioneer RB6+
//! `djmdContent` shape). Real device libraries are often SQLCipher-encrypted;
//! this path accepts plain SQLite fixtures so the import pipeline can be
//! tested before a real-export check.

use std::path::{Path, PathBuf};

use sqlx::sqlite::{SqliteConnectOptions, SqlitePool, SqliteRow};
use sqlx::Row;

use super::itunes_xml::{path_to_location, XmlLibrary, XmlPlaylist, XmlTrack};

const NOT_A_LIBRARY: &str =
    "This is not a Rekordbox master.db. Choose master.db (or a Pioneer Library folder that contains it).";
pub const ID_PREFIX: &str = "rekordbox-db";

pub fn resolve_db(source: &Path) -> Result<PathBuf, String> {
    if source.is_file() {
        let name = source
            .file_name()
            .map(|n| n.to_string_lossy().to_ascii_lowercase())
            .unwrap_or_default();
        if name == "master.db" {
            return Ok(source.to_path_buf());
        }
        return Err(NOT_A_LIBRARY.into());
    }
    if !source.is_dir() {
        return Err(format!("Could not read {}.", source.display()));
    }
    let candidates = [
        source.join("master.db"),
        source.join("PIONEER").join("rekordbox").join("master.db"),
        source
            .join("Library")
            .join("Pioneer")
            .join("rekordbox")
            .join("master.db"),
    ];
    for path in candidates {
        if path.is_file() {
            return Ok(path);
        }
    }
    Err(NOT_A_LIBRARY.into())
}

pub fn looks_like_rekordbox_db(source: &Path) -> bool {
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
    let result = load(&pool).await;
    pool.close().await;
    result
}

async fn load(pool: &SqlitePool) -> Result<XmlLibrary, String> {
    let has_content: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='djmdContent'",
    )
    .fetch_one(pool)
    .await
    .map_err(|e| format!("{NOT_A_LIBRARY} ({e})"))?;
    if has_content == 0 {
        return Err(NOT_A_LIBRARY.into());
    }

    let track_rows = sqlx::query(
        "SELECT ID, FolderPath, FileNameL, Title, ArtistName, AlbumName, GenreName,
                Length, BPM, Rating, Commnt
         FROM djmdContent
         ORDER BY ID",
    )
    .fetch_all(pool)
    .await
    .map_err(|e| format!("Could not read Rekordbox tracks: {e}"))?;

    let mut tracks = Vec::with_capacity(track_rows.len());
    let mut id_map: std::collections::HashMap<String, i64> =
        std::collections::HashMap::with_capacity(track_rows.len());
    for (index, row) in track_rows.into_iter().enumerate() {
        let track_id = (index as i64) + 1;
        let rb_id: String = row.get::<Option<String>, _>("ID").unwrap_or_default();
        if !rb_id.is_empty() {
            id_map.insert(rb_id, track_id);
        }
        if let Some(track) = row_to_track(&row, track_id) {
            tracks.push(track);
        }
    }

    let playlists = load_playlists(pool, &id_map).await.unwrap_or_default();
    Ok(XmlLibrary {
        music_folder: None,
        tracks,
        playlists,
    })
}

fn row_to_track(row: &SqliteRow, track_id: i64) -> Option<XmlTrack> {
    let folder: String = row
        .get::<Option<String>, _>("FolderPath")
        .unwrap_or_default();
    let file: String = row
        .get::<Option<String>, _>("FileNameL")
        .unwrap_or_default();
    if folder.trim().is_empty() && file.trim().is_empty() {
        return None;
    }
    let path = if folder.is_empty() {
        file.clone()
    } else if file.is_empty() {
        folder.clone()
    } else {
        format!(
            "{}{}{}",
            folder.trim_end_matches(['/', '\\']),
            if folder.contains('\\') { '\\' } else { '/' },
            file
        )
    };
    let title: String = row.get::<Option<String>, _>("Title").unwrap_or_default();
    let filename_stem = Path::new(&file)
        .file_stem()
        .map(|s| s.to_string_lossy().into_owned())
        .unwrap_or_default();
    let length_secs: Option<f64> = row.get("Length");
    let bpm: Option<f64> = row.get("BPM");
    let rating: Option<i64> = row.get("Rating");
    let rb_id: String = row.get::<Option<String>, _>("ID").unwrap_or_default();
    Some(XmlTrack {
        track_id,
        persistent_id: format!("{ID_PREFIX}:{rb_id}"),
        name: if title.is_empty() {
            filename_stem
        } else {
            title
        },
        artist: row
            .get::<Option<String>, _>("ArtistName")
            .unwrap_or_default(),
        album_artist: String::new(),
        album: row
            .get::<Option<String>, _>("AlbumName")
            .unwrap_or_default(),
        genre: row
            .get::<Option<String>, _>("GenreName")
            .unwrap_or_default(),
        composer: String::new(),
        comments: row.get::<Option<String>, _>("Commnt").unwrap_or_default(),
        year: None,
        track_number: None,
        disc_number: None,
        bpm: bpm.filter(|b| *b > 0.0),
        date_added: None,
        rating: rating.map(|r| (r.clamp(0, 5) * 20)),
        rating_computed: false,
        play_count: 0,
        last_played: None,
        skip_count: 0,
        loved: false,
        total_time: length_secs
            .filter(|s| *s > 0.0)
            .map(|s| (s * 1000.0).round() as i64),
        location: Some(path_to_location(&path)),
        cues: Vec::new(),
    })
}

async fn load_playlists(
    pool: &SqlitePool,
    id_map: &std::collections::HashMap<String, i64>,
) -> Result<Vec<XmlPlaylist>, String> {
    let has_playlist: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='djmdPlaylist'",
    )
    .fetch_one(pool)
    .await
    .unwrap_or(0);
    if has_playlist == 0 {
        return Ok(Vec::new());
    }

    let lists = sqlx::query(
        "SELECT ID, Name, ParentID FROM djmdPlaylist ORDER BY ID",
    )
    .fetch_all(pool)
    .await
    .map_err(|e| format!("Could not read Rekordbox playlists: {e}"))?;

    let mut playlists = Vec::with_capacity(lists.len());
    for row in lists {
        let id: String = row.get::<Option<String>, _>("ID").unwrap_or_default();
        if id.is_empty() {
            continue;
        }
        let name: String = row.get::<Option<String>, _>("Name").unwrap_or_default();
        let parent: String = row
            .get::<Option<String>, _>("ParentID")
            .unwrap_or_default();
        let song_rows = sqlx::query(
            "SELECT ContentID FROM djmdSongPlaylist WHERE PlaylistID = ? ORDER BY TrackNo, ID",
        )
        .bind(&id)
        .fetch_all(pool)
        .await
        .unwrap_or_default();
        let track_ids: Vec<i64> = song_rows
            .into_iter()
            .filter_map(|song| {
                let content: String = song
                    .get::<Option<String>, _>("ContentID")
                    .unwrap_or_default();
                id_map.get(&content).copied()
            })
            .collect();
        playlists.push(XmlPlaylist {
            name,
            persistent_id: format!("{ID_PREFIX}:playlist:{id}"),
            parent_persistent_id: if parent.is_empty() || parent == "root" {
                None
            } else {
                Some(format!("{ID_PREFIX}:playlist:{parent}"))
            },
            folder: track_ids.is_empty() && !parent.is_empty(),
            builtin: false,
            track_ids,
        });
    }
    Ok(playlists)
}

#[cfg(test)]
mod tests {
    use super::*;
    use sqlx::sqlite::SqlitePoolOptions;

    async fn write_fixture(path: &Path) {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent).unwrap();
        }
        let options = SqliteConnectOptions::new()
            .filename(path)
            .create_if_missing(true);
        let pool = SqlitePool::connect_with(options).await.unwrap();
        sqlx::query(
            "CREATE TABLE djmdContent (
                ID TEXT PRIMARY KEY,
                FolderPath TEXT,
                FileNameL TEXT,
                Title TEXT,
                ArtistName TEXT,
                AlbumName TEXT,
                GenreName TEXT,
                Length REAL,
                BPM REAL,
                Rating INTEGER,
                Commnt TEXT
            )",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "CREATE TABLE djmdPlaylist (
                ID TEXT PRIMARY KEY,
                Name TEXT,
                ParentID TEXT
            )",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "CREATE TABLE djmdSongPlaylist (
                ID TEXT PRIMARY KEY,
                PlaylistID TEXT,
                ContentID TEXT,
                TrackNo INTEGER
            )",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO djmdContent
             (ID, FolderPath, FileNameL, Title, ArtistName, AlbumName, GenreName, Length, BPM, Rating, Commnt)
             VALUES
             ('c1', '/music/Band', 'Alpha.wav', 'Alpha', 'Band', 'EP', 'Deep House', 180.0, 128.0, 4, 'peak'),
             ('c2', '/music/Band', 'Beta.wav', 'Beta', 'Band', 'EP', 'Techno', 240.5, 140.0, 0, '')",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO djmdPlaylist (ID, Name, ParentID) VALUES
             ('p1', 'Warmup', ''),
             ('p2', 'Peak', 'p1')",
        )
        .execute(&pool)
        .await
        .unwrap();
        sqlx::query(
            "INSERT INTO djmdSongPlaylist (ID, PlaylistID, ContentID, TrackNo) VALUES
             ('s1', 'p1', 'c1', 1),
             ('s2', 'p1', 'c2', 2),
             ('s3', 'p2', 'c2', 1)",
        )
        .execute(&pool)
        .await
        .unwrap();
        pool.close().await;
    }

    #[tokio::test]
    async fn reads_synthetic_master_db_fixture() {
        let dir = tempfile::tempdir().unwrap();
        let db = dir.path().join("master.db");
        write_fixture(&db).await;
        let library = read_library(&db).unwrap();
        assert_eq!(library.tracks.len(), 2);
        assert_eq!(library.tracks[0].name, "Alpha");
        assert_eq!(library.tracks[0].artist, "Band");
        assert_eq!(library.tracks[0].bpm, Some(128.0));
        assert_eq!(library.tracks[0].rating, Some(80));
        assert_eq!(library.tracks[0].total_time, Some(180_000));
        assert!(library.tracks[0]
            .location
            .as_deref()
            .unwrap()
            .contains("Band/Alpha.wav"));
        assert_eq!(library.tracks[1].bpm, Some(140.0));

        let warmup = library
            .playlists
            .iter()
            .find(|p| p.name == "Warmup")
            .unwrap();
        assert_eq!(warmup.track_ids, vec![1, 2]);
        let peak = library.playlists.iter().find(|p| p.name == "Peak").unwrap();
        assert_eq!(peak.track_ids, vec![2]);
        assert_eq!(
            peak.parent_persistent_id.as_deref(),
            Some("rekordbox-db:playlist:p1")
        );
    }

    #[test]
    fn reads_checked_in_fixture_beside_xml() {
        let fixture = Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("src/local_library/fixtures/rekordbox/master.db");
        assert!(
            fixture.is_file(),
            "checked-in fixtures/rekordbox/master.db is missing"
        );
        let library = read_library(&fixture).unwrap();
        assert_eq!(library.tracks.len(), 2);
        assert!(library.tracks.iter().any(|t| t.name == "Alpha"));
        assert!(library.playlists.iter().any(|p| p.name == "Warmup"));
    }

    #[test]
    fn resolve_db_finds_nested_layout() {
        let root = tempfile::tempdir().unwrap();
        let db = root
            .path()
            .join("PIONEER")
            .join("rekordbox")
            .join("master.db");
        std::fs::create_dir_all(db.parent().unwrap()).unwrap();
        std::fs::write(&db, b"").unwrap();
        assert_eq!(resolve_db(root.path()).unwrap(), db);
        assert_eq!(resolve_db(&db).unwrap(), db);
        assert!(looks_like_rekordbox_db(root.path()));
    }

    #[tokio::test]
    async fn rejects_sqlite_without_djmd_content() {
        let dir = tempfile::tempdir().unwrap();
        let db = dir.path().join("master.db");
        let pool = SqlitePoolOptions::new()
            .connect(&format!("sqlite:{}?mode=rwc", db.display()))
            .await
            .unwrap();
        sqlx::query("CREATE TABLE other (id INTEGER PRIMARY KEY)")
            .execute(&pool)
            .await
            .unwrap();
        pool.close().await;
        let err = read_library(&db).unwrap_err();
        assert!(err.contains("master.db"));
    }
}
