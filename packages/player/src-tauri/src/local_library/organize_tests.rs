use super::*;
use crate::local_library::test_support::{pool, write_wav};
use crate::local_library::{add_root, discover_new_paths, import_paths, list};

fn source(title: &str, artist: &str, album: &str, track: Option<i64>) -> Source {
    Source {
        id: "x".into(),
        path: "/music/in/a.flac".into(),
        title: title.into(),
        artist: artist.into(),
        album_artist: String::new(),
        album: album.into(),
        track_no: track,
        disc_no: None,
        year: None,
        genre: String::new(),
        root_id: None,
    }
}

static NO_OVERRIDES: std::sync::LazyLock<TrackTemplates> = std::sync::LazyLock::new(HashMap::new);

fn opts(destination: &Path, collision: Collision, mode: OrganizeMode) -> OrganizeOptions<'_> {
    OrganizeOptions {
        destination,
        template: DEFAULT_TEMPLATE,
        overrides: &NO_OVERRIDES,
        collision,
        mode,
    }
}

#[test]
fn renders_the_layout_and_keeps_the_extension() {
    let path = render(DEFAULT_TEMPLATE, &source("Song", "Band", "Record", Some(3))).unwrap();
    assert_eq!(path, PathBuf::from("Band/Record/03 - Song.flac"));
}

#[test]
fn tag_values_cannot_escape_their_folder_and_blanks_get_fallbacks() {
    let path = render(DEFAULT_TEMPLATE, &source("Why?", "AC/DC", "", None)).unwrap();
    assert_eq!(path, PathBuf::from("AC_DC/Unknown Album/Why_.flac"));
    let dots = render(DEFAULT_TEMPLATE, &source("..", "..", "..", None)).unwrap();
    assert_eq!(
        dots,
        PathBuf::from("Unknown Artist/Unknown Album/Untitled.flac")
    );
}

#[test]
fn an_empty_template_renders_nothing() {
    assert!(render(" / ", &source("a", "b", "c", None)).is_none());
}

async fn library(dir: &Path, names: &[(&str, &str, &str)]) -> (sqlx::SqlitePool, Vec<String>) {
    let pool = pool().await;
    let mut paths = Vec::new();
    for (file, title, artist) in names {
        let path = dir.join("in").join(file);
        std::fs::create_dir_all(path.parent().unwrap()).unwrap();
        write_wav(&path, title, artist);
        paths.push(path);
    }
    assert_eq!(import_paths(&pool, paths).await.imported, names.len());
    let ids = list(&pool, "", 0)
        .await
        .unwrap()
        .tracks
        .into_iter()
        .map(|t| t.id)
        .collect();
    (pool, ids)
}

#[tokio::test]
async fn copy_keeps_originals_and_repoints_the_catalog_with_ids_kept() {
    let dir = tempfile::tempdir().unwrap();
    let (pool, ids) = library(dir.path(), &[("a.wav", "Song", "Band")]).await;
    let out = dir.path().join("managed");
    let plan = preview(
        &pool,
        &ids,
        &opts(&out, Collision::Skip, OrganizeMode::Copy),
    )
    .await
    .unwrap();
    assert_eq!((plan.ready, plan.collisions), (1, 0));
    assert!(!out.exists(), "a preview touches nothing");

    let result = apply(
        &pool,
        &ids,
        &opts(&out, Collision::Skip, OrganizeMode::Copy),
        false,
    )
    .await
    .unwrap();
    assert_eq!((result.done, result.errors.len()), (1, 0));
    assert!(dir.path().join("in/a.wav").is_file(), "original untouched");
    let track = list(&pool, "", 0).await.unwrap().tracks.remove(0);
    assert_eq!(track.id, ids[0]);
    assert!(
        track.path.ends_with("managed/Band/Unknown Album/Song.wav"),
        "{}",
        track.path
    );
    assert!(Path::new(&track.path).is_file());
}

#[tokio::test]
async fn move_needs_confirmation_then_moves_the_file() {
    let dir = tempfile::tempdir().unwrap();
    let (pool, ids) = library(dir.path(), &[("a.wav", "Song", "Band")]).await;
    let out = dir.path().join("managed");
    let refused = apply(
        &pool,
        &ids,
        &opts(&out, Collision::Skip, OrganizeMode::Move),
        false,
    )
    .await;
    assert!(refused.is_err());
    assert!(dir.path().join("in/a.wav").is_file() && !out.exists());

    let result = apply(
        &pool,
        &ids,
        &opts(&out, Collision::Skip, OrganizeMode::Move),
        true,
    )
    .await
    .unwrap();
    assert_eq!(result.done, 1);
    assert!(!dir.path().join("in/a.wav").exists());
    assert!(Path::new(&list(&pool, "", 0).await.unwrap().tracks[0].path).is_file());
}

#[tokio::test]
async fn collisions_skip_or_suffix_and_never_overwrite() {
    let dir = tempfile::tempdir().unwrap();
    // Two different files that render to the same target.
    let (pool, ids) = library(
        dir.path(),
        &[("a.wav", "Song", "Band"), ("b.wav", "Song", "Band")],
    )
    .await;
    let out = dir.path().join("managed");
    let skip = preview(
        &pool,
        &ids,
        &opts(&out, Collision::Skip, OrganizeMode::Copy),
    )
    .await
    .unwrap();
    assert_eq!((skip.ready, skip.collisions), (1, 1));
    let suffix = preview(
        &pool,
        &ids,
        &opts(&out, Collision::Suffix, OrganizeMode::Copy),
    )
    .await
    .unwrap();
    assert_eq!((suffix.ready, suffix.collisions), (2, 0));
    assert!(suffix.items.iter().any(|i| i.to.ends_with("Song (2).wav")));

    apply(
        &pool,
        &ids,
        &opts(&out, Collision::Suffix, OrganizeMode::Copy),
        false,
    )
    .await
    .unwrap();
    // Run again: everything is already in place, nothing is created or replaced.
    let again = preview(
        &pool,
        &ids,
        &opts(&out, Collision::Suffix, OrganizeMode::Copy),
    )
    .await
    .unwrap();
    assert_eq!((again.ready, again.unchanged), (0, 2));
}

#[tokio::test]
async fn an_existing_file_at_the_target_is_kept() {
    let dir = tempfile::tempdir().unwrap();
    let (pool, ids) = library(dir.path(), &[("a.wav", "Song", "Band")]).await;
    let out = dir.path().join("managed");
    let taken = out.join("Band/Unknown Album/Song.wav");
    std::fs::create_dir_all(taken.parent().unwrap()).unwrap();
    std::fs::write(&taken, b"someone else's file").unwrap();
    let result = apply(
        &pool,
        &ids,
        &opts(&out, Collision::Skip, OrganizeMode::Copy),
        false,
    )
    .await
    .unwrap();
    assert_eq!((result.done, result.skipped), (0, 1));
    assert_eq!(std::fs::read(&taken).unwrap(), b"someone else's file");
}

#[tokio::test]
async fn a_copy_out_of_a_watched_folder_warns_and_a_move_into_one_joins_it() {
    let dir = tempfile::tempdir().unwrap();
    let pool = pool().await;
    let watched = dir.path().join("watched");
    std::fs::create_dir_all(&watched).unwrap();
    write_wav(&watched.join("a.wav"), "Song", "Band");
    let root = add_root(&pool, &watched).await.unwrap();
    let (fresh, _) = discover_new_paths(&pool, &root).await.unwrap();
    let mut result = crate::local_library::ImportResult::default();
    crate::local_library::import_batch(&pool, fresh, Some(&root.id), &mut result).await;
    let ids: Vec<String> = list(&pool, "", 0)
        .await
        .unwrap()
        .tracks
        .into_iter()
        .map(|t| t.id)
        .collect();

    let plan = preview(
        &pool,
        &ids,
        &opts(&dir.path().join("out"), Collision::Skip, OrganizeMode::Copy),
    )
    .await
    .unwrap();
    assert_eq!(plan.originals_in_watched_folders, 1);

    apply(
        &pool,
        &ids,
        &opts(&dir.path().join("out"), Collision::Skip, OrganizeMode::Move),
        true,
    )
    .await
    .unwrap();
    let root_of: Option<String> =
        sqlx::query_scalar("SELECT root_id FROM library_tracks WHERE id = ?")
            .bind(&ids[0])
            .fetch_one(&pool)
            .await
            .unwrap();
    assert!(root_of.is_none(), "moved outside every watched folder");
}

#[tokio::test]
async fn undo_moves_files_back_and_restores_the_watched_folder() {
    let dir = tempfile::tempdir().unwrap();
    let pool = pool().await;
    let watched = dir.path().join("watched");
    std::fs::create_dir_all(&watched).unwrap();
    write_wav(&watched.join("a.wav"), "Song", "Band");
    let root = add_root(&pool, &watched).await.unwrap();
    let (fresh, _) = discover_new_paths(&pool, &root).await.unwrap();
    let mut imported = crate::local_library::ImportResult::default();
    crate::local_library::import_batch(&pool, fresh, Some(&root.id), &mut imported).await;
    let ids: Vec<String> = list(&pool, "", 0)
        .await
        .unwrap()
        .tracks
        .into_iter()
        .map(|t| t.id)
        .collect();
    let original = list(&pool, "", 0).await.unwrap().tracks.remove(0).path;
    let out = dir.path().join("out");
    std::fs::create_dir_all(&out).unwrap();

    let result = apply(
        &pool,
        &ids,
        &opts(&out, Collision::Skip, OrganizeMode::Move),
        true,
    )
    .await
    .unwrap();
    let undo_with = result.undo.expect("a move can be undone");
    assert_eq!(undo_with.steps.len(), 1);
    assert!(!Path::new(&original).exists());

    let undone = undo(&pool, &undo_with).await.unwrap();
    assert_eq!((undone.done, undone.errors.len()), (1, 0));
    assert!(Path::new(&original).is_file(), "the file is back");
    let track = list(&pool, "", 0).await.unwrap().tracks.remove(0);
    assert_eq!(
        (track.id.as_str(), track.path.as_str()),
        (ids[0].as_str(), original.as_str())
    );
    let root_of: Option<String> =
        sqlx::query_scalar("SELECT root_id FROM library_tracks WHERE id = ?")
            .bind(&ids[0])
            .fetch_one(&pool)
            .await
            .unwrap();
    assert_eq!(root_of, Some(root.id));
    assert!(out.is_dir(), "the destination itself stays");
    assert!(
        !out.join("Band").exists(),
        "folders the organize created are removed once empty"
    );

    // Undoing again finds the catalog no longer at the organized path and touches nothing.
    let again = undo(&pool, &undo_with).await.unwrap();
    assert_eq!((again.done, again.skipped), (0, 1));
    assert!(Path::new(&original).is_file());
}

#[tokio::test]
async fn undo_of_a_copy_deletes_the_copy_and_never_overwrites_a_taken_original() {
    let dir = tempfile::tempdir().unwrap();
    let (pool, ids) = library(
        dir.path(),
        &[("a.wav", "Song", "Band"), ("b.wav", "Other", "Band")],
    )
    .await;
    let out = dir.path().join("managed");
    let copied = apply(
        &pool,
        &ids,
        &opts(&out, Collision::Skip, OrganizeMode::Copy),
        false,
    )
    .await
    .unwrap();
    let undone = undo(&pool, &copied.undo.unwrap()).await.unwrap();
    assert_eq!(undone.done, 2);
    assert!(dir.path().join("in/a.wav").is_file() && dir.path().join("in/b.wav").is_file());
    assert!(!out.join("Band").exists(), "copies removed");
    let paths: Vec<String> = list(&pool, "", 0)
        .await
        .unwrap()
        .tracks
        .into_iter()
        .map(|t| t.path)
        .collect();
    assert!(paths.iter().all(|p| p.contains("/in/")), "{paths:?}");

    let moved = apply(
        &pool,
        &ids,
        &opts(&out, Collision::Skip, OrganizeMode::Move),
        true,
    )
    .await
    .unwrap();
    std::fs::write(dir.path().join("in/a.wav"), b"a new file in the old place").unwrap();
    let undone = undo(&pool, &moved.undo.unwrap()).await.unwrap();
    assert_eq!((undone.done, undone.errors.len()), (1, 1));
    assert_eq!(
        std::fs::read(dir.path().join("in/a.wav")).unwrap(),
        b"a new file in the old place"
    );
    assert!(
        out.join("Band/Unknown Album/Song.wav").is_file(),
        "left where it was"
    );
}

#[tokio::test]
async fn a_track_can_have_its_own_layout() {
    let dir = tempfile::tempdir().unwrap();
    let (pool, ids) = library(
        dir.path(),
        &[("a.wav", "Song", "Band"), ("b.wav", "Other", "Band")],
    )
    .await;
    let out = dir.path().join("managed");
    let first = list(&pool, "", 0)
        .await
        .unwrap()
        .tracks
        .into_iter()
        .find(|t| t.title == "Song")
        .unwrap()
        .id;
    let other = ids.iter().find(|id| **id != first).unwrap().clone();
    let overrides: TrackTemplates = [
        (first.clone(), "Singles/{title}".to_string()),
        (other.clone(), "  ".to_string()),
    ]
    .into();
    let options = OrganizeOptions {
        destination: &out,
        template: DEFAULT_TEMPLATE,
        overrides: &overrides,
        collision: Collision::Skip,
        mode: OrganizeMode::Copy,
    };
    let plan = preview(&pool, &ids, &options).await.unwrap();
    let to = |id: &str| plan.items.iter().find(|i| i.id == id).unwrap().to.clone();
    assert!(
        to(&first).ends_with("managed/Singles/Song.wav"),
        "{}",
        to(&first)
    );
    assert!(
        to(&other).ends_with("managed/Band/Unknown Album/Other.wav"),
        "a blank override falls back to the shared layout"
    );
    apply(&pool, &ids, &options, false).await.unwrap();
    assert!(out.join("Singles/Song.wav").is_file());
}
