//! Optional "organize files" workflow (desktop-pro-library.md Phase 7): copy
//! or move catalog tracks into a folder layout built from their tags, with a
//! preview first. Nothing here runs unless the user asks. Files are never
//! overwritten; a move (which changes the originals) additionally needs an
//! explicit confirmation flag.
//!
//! Track IDs, playlists and user overrides are kept: after a file lands, the
//! track row is re-pointed at its new path. A *copy* re-points the catalog at
//! the copy and leaves the original file alone.

use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};
use specta_typescript::Number;
use sqlx::{Row, SqlitePool};

use super::{folder_of, list_roots, pool};

pub const DEFAULT_TEMPLATE: &str = "{albumArtist}/{album}/{disc}{track} - {title}";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub enum OrganizeMode {
    /// Copy the file into the destination; the catalog then points at the copy.
    Copy,
    /// Move the file (changes the original location).
    Move,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub enum Collision {
    /// Leave a track alone when its target already exists.
    Skip,
    /// Keep both: append " (2)", " (3)"… to the new file name.
    Suffix,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub enum OrganizeStatus {
    Ready,
    /// Already at its target path.
    Unchanged,
    /// Target exists (on disk or planned for another track).
    Collision,
    /// The source file is not there.
    Missing,
}

#[derive(Debug, Clone, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct OrganizeItem {
    pub id: String,
    pub from: String,
    pub to: String,
    pub status: OrganizeStatus,
}

#[derive(Debug, Default, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct OrganizePlan {
    pub items: Vec<OrganizeItem>,
    #[specta(type = Number<usize>)]
    pub ready: usize,
    #[specta(type = Number<usize>)]
    pub unchanged: usize,
    #[specta(type = Number<usize>)]
    pub collisions: usize,
    #[specta(type = Number<usize>)]
    pub missing: usize,
    /// Copy only: originals inside a watched folder would be picked up again
    /// by the next scan as new tracks.
    #[specta(type = Number<usize>)]
    pub originals_in_watched_folders: usize,
}

#[derive(Debug, Default, Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct OrganizeResult {
    #[specta(type = Number<usize>)]
    pub done: usize,
    #[specta(type = Number<usize>)]
    pub skipped: usize,
    pub errors: Vec<String>,
    /// What `undo` needs to put the files and catalog back. Empty when nothing
    /// was placed (and after an undo).
    #[serde(default)]
    pub undo: Option<OrganizeUndo>,
}

/// One placed file: where it came from and the folder it belonged to then.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct OrganizeStep {
    pub id: String,
    pub from: String,
    pub to: String,
    pub root_id: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct OrganizeUndo {
    pub mode: OrganizeMode,
    pub destination: String,
    pub steps: Vec<OrganizeStep>,
}

struct Source {
    id: String,
    path: String,
    root_id: Option<String>,
    title: String,
    artist: String,
    album_artist: String,
    album: String,
    track_no: Option<i64>,
    disc_no: Option<i64>,
    year: Option<i64>,
    genre: String,
}

/// One path segment made safe on every platform: no separators or reserved
/// characters, no leading/trailing dots or spaces, bounded length.
pub(crate) fn clean(part: &str) -> String {
    let replaced: String = part
        .chars()
        .map(|c| {
            if c.is_control() || "/\\:*?\"<>|".contains(c) {
                '_'
            } else {
                c
            }
        })
        .collect();
    let trimmed = replaced.trim_matches(|c: char| c == '.' || c.is_whitespace());
    trimmed
        .chars()
        .take(120)
        .collect::<String>()
        .trim_end()
        .to_string()
}

fn or_unknown(value: &str, fallback: &str) -> String {
    let cleaned = clean(value);
    if cleaned.is_empty() {
        fallback.to_string()
    } else {
        cleaned
    }
}

/// Renders `template` for one track. `/` in the template separates folders;
/// values never can, so a tag like "AC/DC" cannot escape its folder. The
/// extension of the source file is always kept.
fn render(template: &str, source: &Source) -> Option<PathBuf> {
    let artist = or_unknown(&source.artist, "Unknown Artist");
    let album_artist = if source.album_artist.trim().is_empty() {
        artist.clone()
    } else {
        or_unknown(&source.album_artist, "Unknown Artist")
    };
    let number = |n: Option<i64>| {
        n.filter(|n| *n > 0)
            .map(|n| format!("{n:02}"))
            .unwrap_or_default()
    };
    let disc = source
        .disc_no
        .filter(|d| *d > 1)
        .map(|d| format!("{d}-"))
        .unwrap_or_default();
    let mut path = PathBuf::new();
    let segments: Vec<&str> = template
        .split('/')
        .filter(|s| !s.trim().is_empty())
        .collect();
    if segments.is_empty() {
        return None;
    }
    for (index, segment) in segments.iter().enumerate() {
        let text = segment
            .replace("{artist}", &artist)
            .replace("{albumArtist}", &album_artist)
            .replace("{album}", &or_unknown(&source.album, "Unknown Album"))
            .replace("{title}", &or_unknown(&source.title, "Untitled"))
            .replace("{track}", &number(source.track_no))
            .replace("{disc}", &disc)
            .replace(
                "{year}",
                &source
                    .year
                    .filter(|y| *y > 0)
                    .map(|y| y.to_string())
                    .unwrap_or_default(),
            )
            .replace("{genre}", &or_unknown(&source.genre, "Unknown Genre"));
        // A blank {track} leaves a dangling " - " at the start.
        let text = text.trim_start_matches([' ', '-', '_']).to_string();
        let text = clean(&text);
        if text.is_empty() {
            return None;
        }
        path.push(if index + 1 == segments.len() {
            match Path::new(&source.path).extension().and_then(|e| e.to_str()) {
                Some(ext) => format!("{text}.{ext}"),
                None => text,
            }
        } else {
            text
        });
    }
    Some(path)
}

fn with_suffix(path: &Path, n: usize) -> PathBuf {
    let stem = path
        .file_stem()
        .map(|s| s.to_string_lossy().into_owned())
        .unwrap_or_default();
    let name = match path.extension() {
        Some(ext) => format!("{stem} ({n}).{}", ext.to_string_lossy()),
        None => format!("{stem} ({n})"),
    };
    path.with_file_name(name)
}

async fn load(pool: &SqlitePool, ids: &[String]) -> Result<Vec<Source>, String> {
    let mut rows = Vec::new();
    for chunk in ids.chunks(500) {
        let marks = vec!["?"; chunk.len()].join(",");
        let sql = format!(
            "SELECT id, path, title, artist, album_artist, album, track_no, disc_no, year, genre, root_id FROM library_tracks WHERE id IN ({marks})"
        );
        let mut query = sqlx::query(&sql);
        for id in chunk {
            query = query.bind(id);
        }
        rows.extend(query.fetch_all(pool).await.map_err(|e| e.to_string())?);
    }
    let mut sources: Vec<Source> = rows
        .iter()
        .map(|r| Source {
            id: r.get(0),
            path: r.get(1),
            title: r.get(2),
            artist: r.get(3),
            album_artist: r.get(4),
            album: r.get(5),
            track_no: r.get(6),
            disc_no: r.get(7),
            year: r.get(8),
            genre: r.get(9),
            root_id: r.get(10),
        })
        .collect();
    // Plan in the caller's order so suffixes are assigned predictably.
    let position: std::collections::HashMap<&str, usize> = ids
        .iter()
        .enumerate()
        .map(|(i, id)| (id.as_str(), i))
        .collect();
    sources.sort_by_key(|s| position.get(s.id.as_str()).copied().unwrap_or(usize::MAX));
    Ok(sources)
}

/// Per-track layout templates (track id -> template) that replace the shared
/// one for those tracks.
pub type TrackTemplates = HashMap<String, String>;

fn template_for<'a>(template: &'a str, overrides: &'a TrackTemplates, id: &str) -> &'a str {
    overrides
        .get(id)
        .map(String::as_str)
        .filter(|t| !t.trim().is_empty())
        .unwrap_or(template)
}

fn plan_sources(
    sources: &[Source],
    destination: &Path,
    template: &str,
    overrides: &TrackTemplates,
    collision: Collision,
    watched: &[PathBuf],
    mode: OrganizeMode,
) -> OrganizePlan {
    let mut plan = OrganizePlan::default();
    let mut taken: HashSet<String> = HashSet::new();
    let key = |p: &Path| p.to_string_lossy().to_lowercase();
    // Files already sitting at a planned target are "unchanged", so reserve
    // those first: nobody else may be suffixed onto them.
    for source in sources {
        if let Some(relative) = render(template_for(template, overrides, &source.id), source) {
            let target = destination.join(relative);
            if Path::new(&source.path) == target {
                taken.insert(key(&target));
            }
        }
    }
    for source in sources {
        let from = PathBuf::from(&source.path);
        let mut item = OrganizeItem {
            id: source.id.clone(),
            from: source.path.clone(),
            to: String::new(),
            status: OrganizeStatus::Ready,
        };
        let Some(relative) = render(template_for(template, overrides, &source.id), source) else {
            item.status = OrganizeStatus::Collision;
            plan.items.push(item);
            plan.collisions += 1;
            continue;
        };
        let mut target = destination.join(relative);
        if from == target {
            item.to = target.to_string_lossy().into_owned();
            item.status = OrganizeStatus::Unchanged;
            plan.unchanged += 1;
            plan.items.push(item);
            continue;
        }
        if !from.is_file() {
            item.to = target.to_string_lossy().into_owned();
            item.status = OrganizeStatus::Missing;
            plan.missing += 1;
            plan.items.push(item);
            continue;
        }
        let clashes = |t: &Path, taken: &HashSet<String>| taken.contains(&key(t)) || t.exists();
        if clashes(&target, &taken) {
            match collision {
                Collision::Skip => item.status = OrganizeStatus::Collision,
                Collision::Suffix => {
                    let base = target.clone();
                    let mut n = 2;
                    while target != from && clashes(&target, &taken) {
                        target = with_suffix(&base, n);
                        n += 1;
                    }
                    // Its suffixed name is where it already is.
                    if target == from {
                        item.to = target.to_string_lossy().into_owned();
                        item.status = OrganizeStatus::Unchanged;
                        taken.insert(key(&target));
                        plan.unchanged += 1;
                        plan.items.push(item);
                        continue;
                    }
                }
            }
        }
        item.to = target.to_string_lossy().into_owned();
        if item.status == OrganizeStatus::Collision {
            plan.collisions += 1;
        } else {
            taken.insert(key(&target));
            plan.ready += 1;
            if mode == OrganizeMode::Copy && watched.iter().any(|root| from.starts_with(root)) {
                plan.originals_in_watched_folders += 1;
            }
        }
        plan.items.push(item);
    }
    plan
}

/// Everything a preview or apply needs besides the track ids.
#[derive(Debug, Clone)]
pub struct OrganizeOptions<'a> {
    pub destination: &'a Path,
    pub template: &'a str,
    pub overrides: &'a TrackTemplates,
    pub collision: Collision,
    pub mode: OrganizeMode,
}

pub async fn preview(
    pool: &SqlitePool,
    ids: &[String],
    options: &OrganizeOptions<'_>,
) -> Result<OrganizePlan, String> {
    Ok(plan(pool, ids, options).await?.0)
}

async fn plan(
    pool: &SqlitePool,
    ids: &[String],
    options: &OrganizeOptions<'_>,
) -> Result<(OrganizePlan, HashMap<String, Option<String>>), String> {
    check_destination(options.destination)?;
    let sources = load(pool, ids).await?;
    let roots_before: HashMap<String, Option<String>> = sources
        .iter()
        .map(|s| (s.id.clone(), s.root_id.clone()))
        .collect();
    let watched: Vec<PathBuf> = list_roots(pool)
        .await?
        .into_iter()
        .map(|r| PathBuf::from(r.path))
        .collect();
    let (destination, template, overrides) = (
        options.destination.to_path_buf(),
        options.template.to_string(),
        options.overrides.clone(),
    );
    let (collision, mode) = (options.collision, options.mode);
    let plan = tauri::async_runtime::spawn_blocking(move || {
        plan_sources(
            &sources,
            &destination,
            &template,
            &overrides,
            collision,
            &watched,
            mode,
        )
    })
    .await
    .map_err(|e| e.to_string())?;
    Ok((plan, roots_before))
}

fn check_destination(destination: &Path) -> Result<(), String> {
    if !destination.is_absolute() {
        return Err("Choose an absolute destination folder".into());
    }
    if destination.exists() && !destination.is_dir() {
        return Err("The destination is not a folder".into());
    }
    Ok(())
}

/// Copies `from` to `to` through a temp file beside the target and verifies
/// the size before the final rename, so a crash never leaves a partial file
/// at the real name. Refuses to replace an existing file.
fn copy_verified(from: &Path, to: &Path) -> Result<(), String> {
    if to.exists() {
        return Err("target already exists".into());
    }
    let parent = to.parent().ok_or("no parent folder")?;
    std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    let temp = parent.join(format!(".tahti-organize-{}.tmp", std::process::id()));
    let copied = std::fs::copy(from, &temp).map_err(|e| {
        let _ = std::fs::remove_file(&temp);
        e.to_string()
    })?;
    let expected = std::fs::metadata(from).map_err(|e| e.to_string())?.len();
    if copied != expected {
        let _ = std::fs::remove_file(&temp);
        return Err("copy is incomplete".into());
    }
    std::fs::rename(&temp, to).map_err(|e| {
        let _ = std::fs::remove_file(&temp);
        e.to_string()
    })
}

fn place(from: &Path, to: &Path, mode: OrganizeMode) -> Result<(), String> {
    match mode {
        OrganizeMode::Copy => copy_verified(from, to),
        OrganizeMode::Move => {
            if to.exists() {
                return Err("target already exists".into());
            }
            if let Some(parent) = to.parent() {
                std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
            }
            if std::fs::rename(from, to).is_ok() {
                return Ok(());
            }
            // Different volume: verified copy, then remove the original.
            copy_verified(from, to)?;
            std::fs::remove_file(from)
                .map_err(|e| format!("copied, but could not remove the original: {e}"))
        }
    }
}

/// Runs the plan for `ids`. A move must be confirmed explicitly. The plan is
/// rebuilt at apply time so it reflects the disk as it is now.
pub async fn apply(
    pool: &SqlitePool,
    ids: &[String],
    options: &OrganizeOptions<'_>,
    confirmed: bool,
) -> Result<OrganizeResult, String> {
    let mode = options.mode;
    if mode == OrganizeMode::Move && !confirmed {
        return Err("Moving files changes your originals and needs confirmation".into());
    }
    let (plan, roots_before) = plan(pool, ids, options).await?;
    let roots = list_roots(pool).await?;
    let mut result = OrganizeResult::default();
    let mut steps = Vec::new();
    for item in plan.items {
        if item.status != OrganizeStatus::Ready {
            result.skipped += 1;
            continue;
        }
        let (from, to) = (PathBuf::from(&item.from), PathBuf::from(&item.to));
        let placed = {
            let (from, to) = (from.clone(), to.clone());
            tauri::async_runtime::spawn_blocking(move || place(&from, &to, mode))
                .await
                .map_err(|e| e.to_string())?
        };
        if let Err(error) = placed {
            result.errors.push(format!("{}: {error}", item.from));
            continue;
        }
        let text = to.to_string_lossy().into_owned();
        let root_id = roots
            .iter()
            .find(|r| to.starts_with(&r.path))
            .map(|r| r.id.clone());
        let updated = sqlx::query(
            "UPDATE library_tracks SET path=?, folder=?, root_id=?, available=1, unavailable_since=NULL, mtime=NULL WHERE id=?",
        )
        .bind(&text)
        .bind(folder_of(&text))
        .bind(root_id)
        .bind(&item.id)
        .execute(pool)
        .await;
        match updated {
            Ok(_) => {
                result.done += 1;
                steps.push(OrganizeStep {
                    root_id: roots_before.get(&item.id).cloned().flatten(),
                    id: item.id,
                    from: item.from,
                    to: text,
                });
            }
            Err(error) => {
                // Keep the catalog and disk consistent: undo a copy; a move is
                // put back where it was.
                let _ = match mode {
                    OrganizeMode::Copy => std::fs::remove_file(&to),
                    OrganizeMode::Move => std::fs::rename(&to, &from),
                };
                result.errors.push(format!("{}: {error}", item.from));
            }
        }
    }
    if !steps.is_empty() {
        result.undo = Some(OrganizeUndo {
            mode,
            destination: options.destination.to_string_lossy().into_owned(),
            steps,
        });
    }
    Ok(result)
}

/// Removes `folder` and its parents while they are empty, never going above
/// `stop` (the organize destination) and never removing `stop` itself.
fn remove_empty_folders(folder: Option<&Path>, stop: &Path) {
    let mut current = folder;
    while let Some(dir) = current {
        if dir == stop || !dir.starts_with(stop) || std::fs::remove_dir(dir).is_err() {
            break;
        }
        current = dir.parent();
    }
}

/// Puts back what an `apply` did, newest first: a moved file goes back to
/// where it was, a copy is deleted once the catalog points at the original
/// again. A track whose file or catalog entry changed since is left alone and
/// reported, never overwritten: the original location must be free (move) or
/// still hold the original (copy), and the catalog must still point at the
/// organized file.
pub async fn undo(pool: &SqlitePool, undo: &OrganizeUndo) -> Result<OrganizeResult, String> {
    let destination = PathBuf::from(&undo.destination);
    let mut result = OrganizeResult::default();
    for step in undo.steps.iter().rev() {
        let (from, to) = (PathBuf::from(&step.from), PathBuf::from(&step.to));
        let current: Option<String> =
            sqlx::query_scalar("SELECT path FROM library_tracks WHERE id = ?")
                .bind(&step.id)
                .fetch_optional(pool)
                .await
                .map_err(|e| e.to_string())?;
        if current.as_deref() != Some(step.to.as_str()) || !to.is_file() {
            result.skipped += 1;
            result
                .errors
                .push(format!("{}: changed since it was organized", step.to));
            continue;
        }
        let restored = {
            let (from, to, mode) = (from.clone(), to.clone(), undo.mode);
            tauri::async_runtime::spawn_blocking(move || match mode {
                OrganizeMode::Move if from.exists() => {
                    Err("the original location is taken".to_string())
                }
                OrganizeMode::Move => place(&to, &from, OrganizeMode::Move),
                OrganizeMode::Copy if !from.is_file() => Err("the original is gone".to_string()),
                OrganizeMode::Copy => Ok(()),
            })
            .await
            .map_err(|e| e.to_string())?
        };
        if let Err(error) = restored {
            result.errors.push(format!("{}: {error}", step.to));
            continue;
        }
        let updated = sqlx::query(
            "UPDATE library_tracks SET path=?, folder=?, root_id=?, available=1, unavailable_since=NULL, mtime=NULL WHERE id=?",
        )
        .bind(&step.from)
        .bind(folder_of(&step.from))
        .bind(&step.root_id)
        .bind(&step.id)
        .execute(pool)
        .await;
        if let Err(error) = updated {
            if undo.mode == OrganizeMode::Move {
                let _ = std::fs::rename(&from, &to);
            }
            result.errors.push(format!("{}: {error}", step.to));
            continue;
        }
        if undo.mode == OrganizeMode::Copy {
            if let Err(error) = std::fs::remove_file(&to) {
                result.errors.push(format!(
                    "{}: catalog restored, but the copy could not be removed: {error}",
                    step.to
                ));
            }
        }
        remove_empty_folders(to.parent(), &destination);
        result.done += 1;
    }
    Ok(result)
}

/// Asks for the destination folder; `None` if cancelled.
#[tauri::command]
#[specta::specta]
pub async fn library_organize_pick_destination(
    app: tauri::AppHandle,
) -> Result<Option<String>, String> {
    super::folder_picker::require_desktop_folder_picker()?;
    use tauri_plugin_dialog::DialogExt;
    let picked = tauri::async_runtime::spawn_blocking(move || {
        super::folder_picker::blocking_pick_folder(app.dialog().file())
    })
    .await
    .map_err(|e| e.to_string())?;
    Ok(picked
        .and_then(|p| p.into_path().ok())
        .map(|p| p.to_string_lossy().into_owned()))
}

#[tauri::command]
#[specta::specta]
pub async fn library_organize_preview(
    app: tauri::AppHandle,
    ids: Vec<String>,
    destination: String,
    template: String,
    collision: Collision,
    mode: OrganizeMode,
    track_templates: Option<TrackTemplates>,
) -> Result<OrganizePlan, String> {
    let overrides = track_templates.unwrap_or_default();
    let options = OrganizeOptions {
        destination: Path::new(&destination),
        template: &template,
        overrides: &overrides,
        collision,
        mode,
    };
    preview(&pool(&app).await?, &ids, &options).await
}

#[tauri::command]
#[specta::specta]
pub async fn library_organize_apply(
    app: tauri::AppHandle,
    ids: Vec<String>,
    destination: String,
    template: String,
    collision: Collision,
    mode: OrganizeMode,
    confirmed: bool,
    track_templates: Option<TrackTemplates>,
) -> Result<OrganizeResult, String> {
    let overrides = track_templates.unwrap_or_default();
    let options = OrganizeOptions {
        destination: Path::new(&destination),
        template: &template,
        overrides: &overrides,
        collision,
        mode,
    };
    apply(&pool(&app).await?, &ids, &options, confirmed).await
}

/// Undoes an organize with the `undo` its result returned.
#[tauri::command]
#[specta::specta]
pub async fn library_organize_undo(
    app: tauri::AppHandle,
    undo: OrganizeUndo,
) -> Result<OrganizeResult, String> {
    self::undo(&pool(&app).await?, &undo).await
}

#[cfg(test)]
#[path = "organize_tests.rs"]
mod tests;
