//! Streaming reader for a Traktor collection (`collection.nml`), producing
//! the `XmlLibrary` the iTunes import consumes. Playlist folders become
//! `XmlPlaylist` folders, so they flatten into "Folder / Playlist" names.

use std::collections::HashMap;
use std::io::BufRead;
use std::path::Path;

use quick_xml::events::{BytesStart, Event};
use quick_xml::Reader;

use super::dj_cues::{ImportedCue, ImportedCueKind};
use super::dj_xml::{
    attrs, catalog_date, number, positive_int, rating_from_255, text, Attrs, PlaylistTree,
};
use super::itunes_xml::{path_to_location, XmlLibrary, XmlTrack};

const NOT_A_COLLECTION: &str = "This is not a Traktor collection (.nml) file.";
pub const ID_PREFIX: &str = "traktor";
/// Lists Traktor makes and fills itself.
const BUILTIN_PLAYLISTS: [&str; 3] = ["_LOOPS", "_RECORDINGS", "Preparation"];

/// macOS mounts other drives under `/Volumes/<name>`; the boot volume shows
/// up there too, as a link back to `/`.
pub fn mounted_volume(volume: &str) -> Option<String> {
    if !cfg!(target_os = "macos") || volume.is_empty() {
        return None;
    }
    let mount = Path::new("/Volumes").join(volume);
    let canonical = std::fs::canonicalize(&mount).ok()?;
    (canonical != Path::new("/")).then(|| mount.to_string_lossy().into_owned())
}

/// The primary key Traktor playlists use for a track: volume, then the
/// `/:`-separated folder, then the file name.
fn primary_key(location: &Attrs) -> String {
    format!(
        "{}{}{}",
        text(location, "VOLUME"),
        text(location, "DIR"),
        text(location, "FILE")
    )
}

fn local_path(
    location: &Attrs,
    volume_root: &mut impl FnMut(&str) -> Option<String>,
) -> Option<String> {
    let file = text(location, "FILE");
    if file.is_empty() {
        return None;
    }
    let dir = text(location, "DIR").replace("/:", "/");
    let relative = format!("{}/{file}", dir.trim_end_matches('/'));
    let volume = text(location, "VOLUME");
    let is_drive =
        volume.len() == 2 && volume.ends_with(':') && volume.as_bytes()[0].is_ascii_alphabetic();
    let prefix = if is_drive {
        Some(volume)
    } else {
        volume_root(&volume)
    };
    Some(match prefix {
        Some(prefix) => format!("{}{relative}", prefix.trim_end_matches('/')),
        None => relative,
    })
}

/// `CUE_V2`: `TYPE` 0 cue, 3 load marker, 5 loop (fades and the beatgrid
/// anchor are skipped); `HOTCUE` -1 has no pad; times in milliseconds.
fn cue_from(a: &Attrs) -> Option<ImportedCue> {
    let start = number(a, "START")?;
    let slot = number(a, "HOTCUE")
        .map(|n| n as i64)
        .filter(|&n| n >= 0)
        .map(|n| n as u32);
    let kind = match text(a, "TYPE").as_str() {
        "0" | "3" if slot.is_some() => ImportedCueKind::HotCue,
        "0" | "3" => ImportedCueKind::MemoryCue,
        "5" => ImportedCueKind::Loop,
        _ => return None,
    };
    let name = text(a, "NAME");
    Some(ImportedCue {
        kind,
        slot,
        start_secs: start / 1000.0,
        end_secs: (kind == ImportedCueKind::Loop)
            .then(|| (start + number(a, "LEN").unwrap_or(0.0)) / 1000.0),
        name: if name == "n.n." { String::new() } else { name },
        color: None,
    })
}

struct Parser<F> {
    library: XmlLibrary,
    tree: PlaylistTree,
    by_key: HashMap<String, i64>,
    volume_root: F,
    in_collection: bool,
    in_playlists: bool,
    entry: Option<usize>,
    saw_root: bool,
    saw_collection: bool,
}

impl<F: FnMut(&str) -> Option<String>> Parser<F> {
    fn element(&mut self, tag: &BytesStart, empty: bool) -> Result<(), String> {
        let current = self.entry.map(|i| &mut self.library.tracks[i]);
        match (tag.name().as_ref(), current) {
            (b"NML", _) => self.saw_root = true,
            (b"COLLECTION", _) if !empty => {
                self.in_collection = true;
                self.saw_collection = true;
            }
            (b"PLAYLISTS", _) if !empty => self.in_playlists = true,
            (b"ENTRY", _) if self.in_collection => {
                let a = attrs(tag)?;
                let id = self.library.tracks.len() as i64 + 1;
                self.library.tracks.push(XmlTrack {
                    track_id: id,
                    name: text(&a, "TITLE"),
                    artist: text(&a, "ARTIST"),
                    ..XmlTrack::default()
                });
                self.entry = (!empty).then(|| self.library.tracks.len() - 1);
            }
            (b"LOCATION", Some(track)) => {
                let a = attrs(tag)?;
                let key = primary_key(&a);
                track.persistent_id = format!("{ID_PREFIX}:{key}");
                track.location =
                    local_path(&a, &mut self.volume_root).map(|p| path_to_location(&p));
                self.by_key.insert(key, track.track_id);
            }
            (b"ALBUM", Some(track)) => {
                let a = attrs(tag)?;
                track.album = text(&a, "TITLE");
                track.track_number = positive_int(&a, "TRACK");
            }
            (b"INFO", Some(track)) => {
                let a = attrs(tag)?;
                track.genre = text(&a, "GENRE");
                track.comments = text(&a, "COMMENT");
                track.composer = text(&a, "COMPOSER");
                track.play_count = positive_int(&a, "PLAYCOUNT").unwrap_or_default();
                track.rating = rating_from_255(number(&a, "RANKING"));
                track.total_time = number(&a, "PLAYTIME_FLOAT")
                    .or_else(|| number(&a, "PLAYTIME"))
                    .filter(|&s| s > 0.0)
                    .map(|s| (s * 1000.0).round() as i64);
                track.date_added = a.get("IMPORT_DATE").and_then(|d| catalog_date(d));
                track.last_played = a.get("LAST_PLAYED").and_then(|d| catalog_date(d));
                track.year = a
                    .get("RELEASE_DATE")
                    .and_then(|d| d.split('/').next())
                    .and_then(|y| y.trim().parse::<i64>().ok())
                    .filter(|&y| y > 0);
            }
            (b"TEMPO", Some(track)) => track.bpm = number(&attrs(tag)?, "BPM").filter(|&b| b > 0.0),
            (b"CUE_V2", Some(track)) => track.cues.extend(cue_from(&attrs(tag)?)),
            (b"NODE", _) if self.in_playlists => {
                let a = attrs(tag)?;
                let name = text(&a, "NAME");
                match text(&a, "TYPE").as_str() {
                    "PLAYLIST" => {
                        let index = self.tree.open(&name, false, None);
                        self.tree.playlists[index].builtin =
                            BUILTIN_PLAYLISTS.contains(&name.as_str());
                    }
                    "FOLDER" if self.tree.current().is_none() && name == "$ROOT" => {
                        self.tree.open_root()
                    }
                    "FOLDER" => {
                        self.tree.open(&name, true, None);
                    }
                    // Smartlists have no stored entries; keep the stack balanced.
                    _ => self.tree.open_root(),
                }
                if empty {
                    self.tree.close();
                }
            }
            (b"PLAYLIST", _) if self.in_playlists => {
                let uuid = text(&attrs(tag)?, "UUID");
                if let (Some(index), false) = (self.tree.current(), uuid.is_empty()) {
                    self.tree.playlists[index].persistent_id = format!("{ID_PREFIX}:{uuid}");
                }
            }
            (b"PRIMARYKEY", _) if self.in_playlists => {
                let a = attrs(tag)?;
                if let (Some(&id), Some(index)) =
                    (self.by_key.get(&text(&a, "KEY")), self.tree.current())
                {
                    self.tree.playlists[index].track_ids.push(id);
                }
            }
            _ => {}
        }
        Ok(())
    }
}

/// `volume_root` says where a Traktor volume name is mounted, for volumes
/// other than the one the system runs from (whose paths are already absolute).
pub fn parse_collection<R: BufRead>(
    source: R,
    volume_root: impl FnMut(&str) -> Option<String>,
) -> Result<XmlLibrary, String> {
    let mut reader = Reader::from_reader(source);
    let mut buf = Vec::with_capacity(4096);
    let mut p = Parser {
        library: XmlLibrary::default(),
        tree: PlaylistTree::new(ID_PREFIX),
        by_key: HashMap::new(),
        volume_root,
        in_collection: false,
        in_playlists: false,
        entry: None,
        saw_root: false,
        saw_collection: false,
    };
    loop {
        buf.clear();
        match reader
            .read_event_into(&mut buf)
            .map_err(|e| format!("{NOT_A_COLLECTION} ({e})"))?
        {
            Event::Start(tag) => p.element(&tag, false)?,
            Event::Empty(tag) => p.element(&tag, true)?,
            Event::End(tag) => match tag.name().as_ref() {
                b"COLLECTION" => p.in_collection = false,
                b"PLAYLISTS" => p.in_playlists = false,
                b"ENTRY" if p.in_collection => p.entry = None,
                b"NODE" if p.in_playlists => p.tree.close(),
                _ => {}
            },
            Event::Eof => break,
            _ => {}
        }
    }
    if !p.saw_root || !p.saw_collection {
        return Err(NOT_A_COLLECTION.into());
    }
    for track in &mut p.library.tracks {
        if track.persistent_id.is_empty() {
            track.persistent_id = format!("{ID_PREFIX}:entry:{}", track.track_id);
        }
    }
    p.library.playlists = p.tree.playlists;
    Ok(p.library)
}
