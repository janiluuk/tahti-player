//! Reader for a Serato library folder (`_Serato_`): track metadata from
//! `database V2` and playlists from `Subcrates/*.crate`, producing the
//! `XmlLibrary` the iTunes import consumes. Cue points live in the audio
//! files' own tags and are read by the importer once a file is found
//! (`dj_cues::read_serato_file_cues`).
//!
//! Both files are a flat run of `tag (4 ASCII bytes) | u32 BE length | data`
//! records. Tags starting with `o` hold nested records, `t` and `p` UTF-16BE
//! text, `u` a u32 and `b` a single byte. Paths are relative to the root of
//! the drive the `_Serato_` folder belongs to.

use std::collections::{HashMap, HashSet};
use std::path::{Component, Path, PathBuf};

use super::itunes_xml::{path_to_location, XmlLibrary, XmlPlaylist, XmlTrack};

const NOT_A_LIBRARY: &str = "This is not a Serato library folder (_Serato_).";
pub const ID_PREFIX: &str = "serato";
const CRATE_ID_PREFIX: &str = "serato:crate:";
/// Serato writes a nested crate as `Parent%%Child.crate`.
const CRATE_SEPARATOR: &str = "%%";

pub(super) fn records(mut data: &[u8]) -> Vec<([u8; 4], &[u8])> {
    let mut out = Vec::new();
    while data.len() >= 8 {
        let tag = [data[0], data[1], data[2], data[3]];
        let len = u32::from_be_bytes([data[4], data[5], data[6], data[7]]) as usize;
        let Some(body) = data.get(8..8 + len) else {
            break;
        };
        out.push((tag, body));
        data = &data[8 + len..];
    }
    out
}

fn utf16be(data: &[u8]) -> String {
    let units: Vec<u16> = data
        .chunks_exact(2)
        .map(|c| u16::from_be_bytes([c[0], c[1]]))
        .collect();
    String::from_utf16_lossy(&units)
        .trim_end_matches('\0')
        .trim()
        .to_owned()
}

fn normalize_relative(path: &str) -> String {
    path.replace('\\', "/").trim_start_matches('/').to_owned()
}

/// `04:35.12` (or `275.12`) as milliseconds.
fn length_ms(text: &str) -> Option<i64> {
    let mut seconds = 0.0;
    for part in text.trim().split(':') {
        seconds = seconds * 60.0 + part.trim().parse::<f64>().ok()?;
    }
    (seconds > 0.0).then(|| (seconds * 1000.0).round() as i64)
}

fn track_from(fields: &[([u8; 4], &[u8])]) -> Option<(String, XmlTrack)> {
    let mut track = XmlTrack::default();
    let mut relative = None;
    for (tag, body) in fields {
        let text = || utf16be(body);
        match tag {
            b"pfil" => relative = Some(normalize_relative(&text())),
            b"tsng" => track.name = text(),
            b"tart" => track.artist = text(),
            b"talb" => track.album = text(),
            b"tgen" => track.genre = text(),
            b"tcom" => track.comments = text(),
            b"tcmp" => track.composer = text(),
            b"tbpm" => track.bpm = text().parse::<f64>().ok().filter(|&b| b > 0.0),
            b"ttyr" => {
                track.year = text()
                    .get(..4)
                    .and_then(|y| y.parse().ok())
                    .filter(|&y: &i64| y > 0)
            }
            b"tlen" => track.total_time = length_ms(&text()),
            b"uadd" if body.len() == 4 => {
                let secs = u32::from_be_bytes([body[0], body[1], body[2], body[3]]) as i64;
                track.date_added = chrono::DateTime::from_timestamp(secs, 0)
                    .filter(|_| secs > 0)
                    .map(|d| d.format("%Y-%m-%d %H:%M:%S").to_string());
            }
            _ => {}
        }
    }
    relative.filter(|p| !p.is_empty()).map(|p| (p, track))
}

pub(super) fn parse_database(data: &[u8]) -> Vec<(String, XmlTrack)> {
    records(data)
        .into_iter()
        .filter(|(tag, _)| tag == b"otrk")
        .filter_map(|(_, body)| track_from(&records(body)))
        .collect()
}

pub(super) fn parse_crate(data: &[u8]) -> Vec<String> {
    records(data)
        .into_iter()
        .filter(|(tag, _)| tag == b"otrk")
        .flat_map(|(_, body)| records(body))
        .filter(|(tag, _)| tag == b"ptrk")
        .map(|(_, body)| normalize_relative(&utf16be(body)))
        .filter(|p| !p.is_empty())
        .collect()
}

/// The drive root Serato's relative paths start from: the mount point for a
/// `_Serato_` folder at the top of an external drive (`/Volumes/<name>`),
/// otherwise the system drive's root.
pub fn volume_base(serato_dir: &Path) -> String {
    if let Some(parent) = serato_dir.parent() {
        let parts: Vec<Component> = parent.components().collect();
        if let [Component::RootDir, Component::Normal(volumes), Component::Normal(_)] = parts[..] {
            if volumes == "Volumes" {
                return format!("{}/", parent.to_string_lossy());
            }
        }
    }
    match serato_dir.components().next() {
        Some(Component::Prefix(prefix)) => format!("{}/", prefix.as_os_str().to_string_lossy()),
        _ => "/".to_owned(),
    }
}

/// Accepts the `_Serato_` folder itself or its `database V2` file.
pub fn serato_dir(picked: &Path) -> PathBuf {
    if picked.is_file() {
        picked
            .parent()
            .map(Path::to_path_buf)
            .unwrap_or_else(|| picked.to_path_buf())
    } else {
        picked.to_path_buf()
    }
}

/// Crate playlists from `(file stem, track paths)`, sorted by name so
/// parents come first. A parent that is not a crate of its own becomes a
/// folder; one that is stays a playlist and still names its children.
fn crate_playlists(crates: Vec<(String, Vec<i64>)>) -> Vec<XmlPlaylist> {
    let stems: HashSet<String> = crates.iter().map(|(stem, _)| stem.clone()).collect();
    let mut out = Vec::new();
    let mut folders = HashSet::new();
    for (stem, track_ids) in crates {
        let parts: Vec<&str> = stem.split(CRATE_SEPARATOR).collect();
        for depth in 1..parts.len() {
            let folder = parts[..depth].join(CRATE_SEPARATOR);
            if !stems.contains(&folder) && folders.insert(folder.clone()) {
                out.push(XmlPlaylist {
                    name: parts[depth - 1].to_owned(),
                    persistent_id: format!("{CRATE_ID_PREFIX}{folder}"),
                    parent_persistent_id: (depth > 1).then(|| {
                        format!(
                            "{CRATE_ID_PREFIX}{}",
                            parts[..depth - 1].join(CRATE_SEPARATOR)
                        )
                    }),
                    folder: true,
                    builtin: false,
                    track_ids: Vec::new(),
                });
            }
        }
        out.push(XmlPlaylist {
            name: parts.last().copied().unwrap_or_default().to_owned(),
            persistent_id: format!("{CRATE_ID_PREFIX}{stem}"),
            parent_persistent_id: (parts.len() > 1).then(|| {
                format!(
                    "{CRATE_ID_PREFIX}{}",
                    parts[..parts.len() - 1].join(CRATE_SEPARATOR)
                )
            }),
            folder: false,
            builtin: false,
            track_ids,
        });
    }
    out
}

/// Builds the library from the database and crate file contents; `base` is
/// the drive root the relative paths start from.
pub fn library_from(
    database: Option<&[u8]>,
    crates: Vec<(String, Vec<u8>)>,
    base: &str,
) -> XmlLibrary {
    let mut library = XmlLibrary::default();
    let mut by_path: HashMap<String, i64> = HashMap::new();
    let mut add = |library: &mut XmlLibrary, relative: String, mut track: XmlTrack| -> i64 {
        if let Some(&id) = by_path.get(&relative) {
            return id;
        }
        let id = library.tracks.len() as i64 + 1;
        track.track_id = id;
        track.persistent_id = format!("{ID_PREFIX}:{relative}");
        track.location = Some(path_to_location(&format!("{}{relative}", base)));
        by_path.insert(relative, id);
        library.tracks.push(track);
        id
    };
    for (relative, track) in database.map(parse_database).unwrap_or_default() {
        add(&mut library, relative, track);
    }
    let mut crates: Vec<(String, Vec<i64>)> = crates
        .into_iter()
        .map(|(stem, data)| {
            let ids = parse_crate(&data)
                .into_iter()
                .map(|p| add(&mut library, p, XmlTrack::default()))
                .collect();
            (stem, ids)
        })
        .collect();
    crates.sort_by(|a, b| a.0.cmp(&b.0));
    library.playlists = crate_playlists(crates);
    library
}

pub fn read_library(picked: &Path) -> Result<XmlLibrary, String> {
    let dir = serato_dir(picked);
    let database = std::fs::read(dir.join("database V2")).ok();
    let mut crates = Vec::new();
    if let Ok(entries) = std::fs::read_dir(dir.join("Subcrates")) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path
                .extension()
                .is_some_and(|e| e.eq_ignore_ascii_case("crate"))
            {
                let stem = path
                    .file_stem()
                    .map(|s| s.to_string_lossy().into_owned())
                    .unwrap_or_default();
                if let Ok(data) = std::fs::read(&path) {
                    crates.push((stem, data));
                }
            }
        }
    }
    if database.is_none() && crates.is_empty() {
        return Err(NOT_A_LIBRARY.into());
    }
    let base = volume_base(&dir);
    Ok(library_from(database.as_deref(), crates, &base))
}
