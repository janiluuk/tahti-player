//! Incremental reconciliation steps used by root scans (Phase 6): moved-file
//! detection so a rename keeps its catalog ID, and re-reading known files
//! that changed on disk (external tag edits).

use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use sqlx::SqlitePool;

use super::{folder_of, import_batch, ImportResult, LibraryRoot};

pub(super) fn mtime_secs(path: &Path) -> Option<i64> {
    let modified = std::fs::metadata(path).ok()?.modified().ok()?;
    Some(modified.duration_since(UNIX_EPOCH).ok()?.as_secs() as i64)
}

/// Pairs vanished tracks with newly seen files by identical file name and
/// byte size, only when the pairing is one-to-one on both sides. Returns
/// `(track id, new path)` pairs; anything ambiguous is left to import as new.
pub fn pair_moves(
    vanished: &[(String, PathBuf, i64)],
    fresh: &[(PathBuf, i64)],
) -> Vec<(String, PathBuf)> {
    let key = |path: &Path, size: i64| (path.file_name().map(|n| n.to_os_string()), size);
    let mut old: HashMap<_, Vec<&String>> = HashMap::new();
    for (id, path, size) in vanished {
        old.entry(key(path, *size)).or_default().push(id);
    }
    let mut new: HashMap<_, Vec<&PathBuf>> = HashMap::new();
    for (path, size) in fresh {
        new.entry(key(path, *size)).or_default().push(path);
    }
    old.into_iter()
        .filter_map(|(k, ids)| {
            let paths = new.get(&k)?;
            (ids.len() == 1 && paths.len() == 1).then(|| (ids[0].clone(), paths[0].clone()))
        })
        .collect()
}

/// Second pass for renames that also change the file name: pairs the
/// remaining vanished tracks with new files by identical byte size *and*
/// modification time (a rename keeps both), again only one-to-one. Tracks
/// with no stored mtime never match.
pub fn pair_renames(
    vanished: &[(String, i64, Option<i64>)],
    fresh: &[(PathBuf, i64, Option<i64>)],
) -> Vec<(String, PathBuf)> {
    let mut old: HashMap<(i64, i64), Vec<&String>> = HashMap::new();
    for (id, size, mtime) in vanished {
        if let Some(mtime) = mtime {
            old.entry((*size, *mtime)).or_default().push(id);
        }
    }
    let mut new: HashMap<(i64, i64), Vec<&PathBuf>> = HashMap::new();
    for (path, size, mtime) in fresh {
        if let Some(mtime) = mtime {
            new.entry((*size, *mtime)).or_default().push(path);
        }
    }
    old.into_iter()
        .filter_map(|(k, ids)| {
            let paths = new.get(&k)?;
            (ids.len() == 1 && paths.len() == 1).then(|| (ids[0].clone(), paths[0].clone()))
        })
        .collect()
}

/// The audio itself, as far as the catalog knows it: format, sample rate and
/// duration to the millisecond. A tag edit or a rename leaves all three alone.
pub type AudioKey = (String, i64, i64);

pub fn audio_key(format: &str, sample_rate: i64, duration_secs: f64) -> Option<AudioKey> {
    (duration_secs >= 1.0).then(|| {
        (
            format.to_ascii_lowercase(),
            sample_rate,
            (duration_secs * 1000.0).round() as i64,
        )
    })
}

/// Third pass for a file that was renamed *and* re-tagged (new name, new
/// size, new mtime): pairs the remaining vanished tracks with new files by
/// their audio key, again only one-to-one, so two copies of one recording
/// never match.
pub fn pair_retagged(
    vanished: &[(String, AudioKey)],
    fresh: &[(PathBuf, AudioKey)],
) -> Vec<(String, PathBuf)> {
    let mut old: HashMap<&AudioKey, Vec<&String>> = HashMap::new();
    for (id, key) in vanished {
        old.entry(key).or_default().push(id);
    }
    let mut new: HashMap<&AudioKey, Vec<&PathBuf>> = HashMap::new();
    for (path, key) in fresh {
        new.entry(key).or_default().push(path);
    }
    old.into_iter()
        .filter_map(|(k, ids)| {
            let paths = new.get(k)?;
            (ids.len() == 1 && paths.len() == 1).then(|| (ids[0].clone(), paths[0].clone()))
        })
        .collect()
}

/// Re-points tracks whose file vanished at a new file that appeared in this
/// root's scan (a rename or move), adopting them into the root. Candidates
/// come from the whole catalog, so a file moved here from another watched
/// folder or from an ad hoc import keeps its ID. Returns the moved count and
/// the fresh paths that were *not* consumed as moves.
pub async fn relink_moved(
    pool: &SqlitePool,
    root: &LibraryRoot,
    fresh: Vec<PathBuf>,
) -> Result<(usize, Vec<PathBuf>), String> {
    if fresh.is_empty() {
        return Ok((0, fresh));
    }
    // Tracks of a root whose folder is gone (an unplugged drive) only look
    // vanished; letting them pair would move them off a drive that returns.
    let offline_roots: std::collections::HashSet<String> = super::list_roots(pool)
        .await?
        .into_iter()
        .filter(|r| !r.available)
        .map(|r| r.id)
        .collect();
    let rows = sqlx::query_as::<_, (String, String, i64, Option<i64>, String, i64, f64, Option<String>)>(
        "SELECT id, path, size_bytes, mtime, format, sample_rate, duration, root_id FROM library_tracks",
    )
    .fetch_all(pool)
    .await
    .map_err(|err| err.to_string())?;
    let rows: Vec<(String, String, i64, Option<i64>, String, i64, f64)> = rows
        .into_iter()
        .filter(|row| !row.7.as_ref().is_some_and(|id| offline_roots.contains(id)))
        .map(|(id, path, size, mtime, format, rate, duration, _)| {
            (id, path, size, mtime, format, rate, duration)
        })
        .collect();
    let (pairs, retagged, fresh) = tauri::async_runtime::spawn_blocking(move || {
        let audio: HashMap<String, Option<AudioKey>> = rows
            .iter()
            .map(|(id, _, _, _, format, rate, duration)| {
                (id.clone(), audio_key(format, *rate, *duration))
            })
            .collect();
        let vanished: Vec<(String, PathBuf, i64, Option<i64>)> = rows
            .into_iter()
            .map(|(id, path, size, mtime, ..)| (id, PathBuf::from(path), size, mtime))
            .filter(|(_, path, _, _)| !path.is_file())
            .collect();
        let sized: Vec<(PathBuf, i64)> = fresh
            .iter()
            .filter_map(|path| Some((path.clone(), std::fs::metadata(path).ok()?.len() as i64)))
            .collect();
        let named: Vec<(String, PathBuf, i64)> = vanished
            .iter()
            .map(|(id, path, size, _)| (id.clone(), path.clone(), *size))
            .collect();
        let mut pairs = pair_moves(&named, &sized);
        let claimed: std::collections::HashSet<&String> = pairs.iter().map(|(id, _)| id).collect();
        let taken: std::collections::HashSet<&PathBuf> = pairs.iter().map(|(_, p)| p).collect();
        let left_old: Vec<(String, i64, Option<i64>)> = vanished
            .iter()
            .filter(|(id, ..)| !claimed.contains(id))
            .map(|(id, _, size, mtime)| (id.clone(), *size, *mtime))
            .collect();
        let left_new: Vec<(PathBuf, i64, Option<i64>)> = sized
            .iter()
            .filter(|(p, _)| !taken.contains(p))
            .map(|(p, size)| (p.clone(), *size, mtime_secs(p)))
            .collect();
        let renamed = pair_renames(&left_old, &left_new);
        pairs.extend(renamed);
        let claimed: std::collections::HashSet<String> =
            pairs.iter().map(|(id, _)| id.clone()).collect();
        let taken: std::collections::HashSet<PathBuf> =
            pairs.iter().map(|(_, p)| p.clone()).collect();
        let retag_old: Vec<(String, AudioKey)> = vanished
            .iter()
            .filter(|(id, ..)| !claimed.contains(id))
            .filter_map(|(id, ..)| Some((id.clone(), audio.get(id)?.clone()?)))
            .collect();
        let mut retagged_paths = std::collections::HashSet::new();
        if !retag_old.is_empty() {
            let retag_new: Vec<(PathBuf, AudioKey)> = sized
                .iter()
                .filter(|(p, _)| !taken.contains(p))
                .filter_map(|(p, _)| {
                    let track = super::metadata::read(p).ok()?;
                    Some((
                        p.clone(),
                        audio_key(&track.format, track.sample_rate, track.duration)?,
                    ))
                })
                .collect();
            let retagged = pair_retagged(&retag_old, &retag_new);
            retagged_paths.extend(retagged.iter().map(|(_, p)| p.clone()));
            pairs.extend(retagged);
        }
        (pairs, retagged_paths, fresh)
    })
    .await
    .map_err(|err| err.to_string())?;
    let mut moved = 0usize;
    let mut consumed = std::collections::HashSet::new();
    for (id, path) in pairs {
        let text = path.to_string_lossy().into_owned();
        let done = sqlx::query(
            "UPDATE library_tracks SET path=?, folder=?, root_id=?, available=1, unavailable_since=NULL WHERE id=?",
        )
        .bind(&text)
        .bind(folder_of(&text))
        .bind(&root.id)
        .bind(&id)
        .execute(pool)
        .await;
        if done.is_ok() {
            moved += 1;
            consumed.insert(path);
        }
    }
    let reread: Vec<PathBuf> = retagged
        .into_iter()
        .filter(|p| consumed.contains(p))
        .collect();
    if !reread.is_empty() {
        reread_and_stamp(pool, &root.id, reread).await?;
    }
    Ok((
        moved,
        fresh
            .into_iter()
            .filter(|p| !consumed.contains(p))
            .collect(),
    ))
}

/// Re-reads available root tracks whose size or mtime changed since they
/// were last read, and records the mtime for tracks that have none yet
/// (without re-reading them). Returns how many were re-read.
pub async fn refresh_changed(pool: &SqlitePool, root: &LibraryRoot) -> Result<usize, String> {
    let rows = sqlx::query_as::<_, (String, String, i64, Option<i64>)>(
        "SELECT id, path, size_bytes, mtime FROM library_tracks WHERE root_id = ? AND available = 1",
    )
    .bind(&root.id)
    .fetch_all(pool)
    .await
    .map_err(|err| err.to_string())?;
    let (changed, stamps) = tauri::async_runtime::spawn_blocking(move || {
        let mut changed = Vec::new();
        let mut stamps = Vec::new();
        for (id, path, size, stored) in rows {
            let meta = std::fs::metadata(&path).ok();
            let (Some(meta), Some(now)) = (meta, mtime_secs(Path::new(&path))) else {
                continue;
            };
            let size_changed = meta.len() as i64 != size;
            match stored {
                Some(then) if size_changed || then != now => changed.push(PathBuf::from(path)),
                Some(_) => {}
                None if size_changed => changed.push(PathBuf::from(path)),
                None => stamps.push((id, now)),
            }
        }
        (changed, stamps)
    })
    .await
    .map_err(|err| err.to_string())?;
    if !stamps.is_empty() {
        let mut tx = pool.begin().await.map_err(|err| err.to_string())?;
        for (id, mtime) in stamps {
            sqlx::query("UPDATE library_tracks SET mtime=? WHERE id=?")
                .bind(mtime)
                .bind(id)
                .execute(&mut *tx)
                .await
                .map_err(|err| err.to_string())?;
        }
        tx.commit().await.map_err(|err| err.to_string())?;
    }
    if changed.is_empty() {
        return Ok(0);
    }
    reread_and_stamp(pool, &root.id, changed).await
}

/// Re-reads catalog files in place (same rows, user overrides reapplied) and
/// records their current mtime so the next scan does not read them again.
/// Returns how many were read without error.
async fn reread_and_stamp(
    pool: &SqlitePool,
    root_id: &str,
    paths: Vec<PathBuf>,
) -> Result<usize, String> {
    let count = paths.len();
    let mut result = ImportResult::default();
    for batch in paths.chunks(50) {
        import_batch(pool, batch.to_vec(), Some(root_id), &mut result).await;
    }
    let stamped = tauri::async_runtime::spawn_blocking(move || {
        paths
            .into_iter()
            .filter_map(|p| Some((p.to_string_lossy().into_owned(), mtime_secs(&p)?)))
            .collect::<Vec<_>>()
    })
    .await
    .map_err(|err| err.to_string())?;
    for (path, mtime) in stamped {
        let _ = sqlx::query("UPDATE library_tracks SET mtime=? WHERE path=?")
            .bind(mtime)
            .bind(path)
            .execute(pool)
            .await;
    }
    Ok(count.saturating_sub(result.errors.len()))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn v(id: &str, path: &str, size: i64) -> (String, PathBuf, i64) {
        (id.into(), PathBuf::from(path), size)
    }

    #[test]
    fn a_unique_name_and_size_match_is_a_move() {
        let pairs = pair_moves(
            &[v("t1", "/m/a/song.flac", 100)],
            &[(PathBuf::from("/m/b/song.flac"), 100)],
        );
        assert_eq!(
            pairs,
            vec![("t1".to_string(), PathBuf::from("/m/b/song.flac"))]
        );
    }

    #[test]
    fn a_rename_with_the_same_size_and_mtime_is_a_move() {
        let pairs = pair_renames(
            &[("t1".to_string(), 100, Some(5))],
            &[(PathBuf::from("/m/new name.flac"), 100, Some(5))],
        );
        assert_eq!(
            pairs,
            vec![("t1".to_string(), PathBuf::from("/m/new name.flac"))]
        );
    }

    #[test]
    fn renames_need_a_stored_mtime_and_a_unique_match() {
        let fresh = [(PathBuf::from("/m/x.flac"), 100, Some(5))];
        assert!(pair_renames(&[("t1".to_string(), 100, None)], &fresh).is_empty());
        assert!(pair_renames(&[("t1".to_string(), 100, Some(6))], &fresh).is_empty());
        assert!(pair_renames(
            &[
                ("t1".to_string(), 100, Some(5)),
                ("t2".to_string(), 100, Some(5))
            ],
            &fresh
        )
        .is_empty());
    }

    #[test]
    fn different_size_or_ambiguous_pairings_are_not_moves() {
        assert!(pair_moves(
            &[v("t1", "/m/a/song.flac", 100)],
            &[(PathBuf::from("/m/b/song.flac"), 101)],
        )
        .is_empty());
        assert!(pair_moves(
            &[v("t1", "/m/a/song.flac", 100)],
            &[
                (PathBuf::from("/m/b/song.flac"), 100),
                (PathBuf::from("/m/c/song.flac"), 100),
            ],
        )
        .is_empty());
    }
}
