//! Rekordbox, Traktor and Serato collection import: picks the reader for a
//! format and exposes the commands. Everything after reading (planning,
//! preview, commit, idempotent re-import) is the iTunes import's pipeline.

use std::collections::HashMap;
use std::path::Path;

use tauri::Emitter;
use tauri_plugin_dialog::DialogExt;

use super::backup::RootMapping;
use super::dj_cues::read_serato_file_cues;
use super::itunes_import::{
    commit_format, preview_format, ItunesImportProgress, ItunesImportResult, ItunesPreview,
    Planned, Status, PROGRESS_EVENT,
};
use super::itunes_xml::{parse_library, XmlLibrary};
use super::{
    engine_dj, playlist_files, pool, rekordbox_db, rekordbox_xml, serato_crates, traktor_nml,
};

/// DJ software whose collection can be imported like an iTunes library.
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Deserialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub enum DjFormat {
    /// Collection exported as XML (`rekordbox.xml`).
    Rekordbox,
    /// `collection.nml`.
    Traktor,
    /// The `_Serato_` folder (database V2 and Subcrates).
    Serato,
    /// Engine DJ `m.db` (under `Engine Library/Database2`).
    Engine,
    /// M3U, M3U8, PLS, Traktor `.nml`, Rekordbox XML, VirtualDJ, or a folder of them.
    Playlists,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LibraryFormat {
    Itunes,
    Dj(DjFormat),
}

impl LibraryFormat {
    /// Added to a playlist name that is already taken.
    pub(super) fn label(self) -> &'static str {
        match self {
            LibraryFormat::Itunes => "iTunes",
            LibraryFormat::Dj(DjFormat::Rekordbox) => "Rekordbox",
            LibraryFormat::Dj(DjFormat::Traktor) => "Traktor",
            LibraryFormat::Dj(DjFormat::Serato) => "Serato",
            LibraryFormat::Dj(DjFormat::Engine) => "Engine DJ",
            LibraryFormat::Dj(DjFormat::Playlists) => "Playlists",
        }
    }
}

pub(super) fn read_library(format: LibraryFormat, source: &Path) -> Result<XmlLibrary, String> {
    if format == LibraryFormat::Dj(DjFormat::Serato) {
        return serato_crates::read_library(source);
    }
    if format == LibraryFormat::Dj(DjFormat::Engine) {
        return engine_dj::read_library(source);
    }
    if format == LibraryFormat::Dj(DjFormat::Playlists) {
        return playlist_files::read_library(source);
    }
    if format == LibraryFormat::Dj(DjFormat::Rekordbox)
        && rekordbox_db::looks_like_rekordbox_db(source)
    {
        return rekordbox_db::read_library(source);
    }
    let file = std::fs::File::open(source).map_err(|e| format!("Could not read the file: {e}"))?;
    let reader = std::io::BufReader::with_capacity(1 << 16, file);
    match format {
        LibraryFormat::Itunes => parse_library(reader),
        LibraryFormat::Dj(DjFormat::Rekordbox) => rekordbox_xml::parse_collection(reader),
        LibraryFormat::Dj(DjFormat::Traktor) => {
            let mut mounts: HashMap<String, Option<String>> = HashMap::new();
            traktor_nml::parse_collection(reader, |volume| {
                mounts
                    .entry(volume.to_owned())
                    .or_insert_with(|| traktor_nml::mounted_volume(volume))
                    .clone()
            })
        }
        LibraryFormat::Dj(DjFormat::Serato)
        | LibraryFormat::Dj(DjFormat::Engine)
        | LibraryFormat::Dj(DjFormat::Playlists) => {
            unreachable!("read above")
        }
    }
}

/// Serato keeps cue points in the files, so they can only be read once a
/// track's file has been found.
pub(super) fn read_file_cues(format: LibraryFormat, library: &mut XmlLibrary, plans: &[Planned]) {
    if format != LibraryFormat::Dj(DjFormat::Serato) {
        return;
    }
    for (track, plan) in library.tracks.iter_mut().zip(plans) {
        let linkable = matches!(plan.status, Status::InCatalog(_) | Status::ToImport);
        if let (true, false, Some(path)) = (linkable, plan.duplicate, &plan.path) {
            track.cues = read_serato_file_cues(Path::new(path));
        }
    }
}

/// The deepest folder every local track sits under, offered as the prefix
/// to remap when the export has no music folder of its own.
pub(super) fn common_folder<'a>(paths: impl Iterator<Item = &'a str>) -> Option<String> {
    let mut common: Option<Vec<&str>> = None;
    for path in paths {
        let parts: Vec<&str> = path.split(['/', '\\']).collect();
        let dir = &parts[..parts.len().saturating_sub(1)];
        common = Some(match common {
            None => dir.to_vec(),
            Some(prefix) => prefix
                .iter()
                .zip(dir)
                .take_while(|(a, b)| a == b)
                .map(|(a, _)| *a)
                .collect(),
        });
    }
    let joined = common?.join("/");
    (joined.trim_matches('/').len() > 0).then_some(joined)
}

#[tauri::command]
#[specta::specta]
pub async fn library_dj_pick(
    app: tauri::AppHandle,
    format: DjFormat,
) -> Result<Option<String>, String> {
    if matches!(format, DjFormat::Serato | DjFormat::Engine) {
        super::folder_picker::require_desktop_folder_picker()?;
    }
    let dialog_app = app.clone();
    let picked = tauri::async_runtime::spawn_blocking(move || {
        let dialog = dialog_app.dialog().file();
        let picked = match format {
            DjFormat::Rekordbox => dialog
                .add_filter("Rekordbox collection", &["xml", "db"])
                .blocking_pick_file(),
            DjFormat::Traktor => dialog
                .add_filter("Traktor collection", &["nml"])
                .blocking_pick_file(),
            DjFormat::Serato | DjFormat::Engine => {
                super::folder_picker::blocking_pick_folder(dialog)
            }
            DjFormat::Playlists => dialog
                .add_filter(
                    "Playlist",
                    &["m3u", "m3u8", "pls", "nml", "xml", "vdjfolder", "db"],
                )
                .blocking_pick_file(),
        };
        picked.and_then(|file| file.into_path().ok())
    })
    .await
    .map_err(|e| e.to_string())?;
    Ok(picked.map(|p| p.to_string_lossy().into_owned()))
}

#[tauri::command]
#[specta::specta]
pub async fn library_dj_preview(
    app: tauri::AppHandle,
    format: DjFormat,
    source_path: String,
    mappings: Vec<RootMapping>,
) -> Result<ItunesPreview, String> {
    preview_format(
        &pool(&app).await?,
        LibraryFormat::Dj(format),
        Path::new(&source_path),
        &mappings,
    )
    .await
}

/// Reports progress on the iTunes import's event; only one import runs at a time.
#[tauri::command]
#[specta::specta]
pub async fn library_dj_commit(
    app: tauri::AppHandle,
    format: DjFormat,
    source_path: String,
    mappings: Vec<RootMapping>,
) -> Result<ItunesImportResult, String> {
    let emitter = app.clone();
    commit_format(
        &pool(&app).await?,
        LibraryFormat::Dj(format),
        Path::new(&source_path),
        &mappings,
        &move |stage, done, total| {
            let _ = emitter.emit(PROGRESS_EVENT, ItunesImportProgress { stage, done, total });
        },
    )
    .await
}
