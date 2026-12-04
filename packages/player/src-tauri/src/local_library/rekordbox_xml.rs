//! Streaming reader for a Rekordbox collection export (File > Export
//! Collection in xml format, `DJ_PLAYLISTS`), producing the same
//! `XmlLibrary` the iTunes import consumes. Folders become `XmlPlaylist`
//! folders, so they flatten into "Folder / Playlist" names the same way.

use std::collections::HashMap;
use std::io::BufRead;

use quick_xml::events::{BytesStart, Event};
use quick_xml::Reader;

use super::dj_cues::{ImportedCue, ImportedCueKind};
use super::dj_xml::{
    attrs, catalog_date, number, positive_int, rating_from_255, text, Attrs, PlaylistTree,
};
use super::itunes_xml::{XmlLibrary, XmlTrack};

const NOT_A_COLLECTION: &str = "This is not a Rekordbox collection XML file.";
pub const ID_PREFIX: &str = "rekordbox";

fn track_from(a: &Attrs, track_id: i64) -> XmlTrack {
    let location = a
        .get("Location")
        .map(|s| s.trim().to_owned())
        .filter(|s| !s.is_empty());
    let key = location
        .clone()
        .unwrap_or_else(|| format!("id:{}", text(a, "TrackID")));
    XmlTrack {
        track_id,
        persistent_id: format!("{ID_PREFIX}:{key}"),
        name: text(a, "Name"),
        artist: text(a, "Artist"),
        album: text(a, "Album"),
        genre: text(a, "Genre"),
        composer: text(a, "Composer"),
        comments: text(a, "Comments"),
        year: positive_int(a, "Year"),
        track_number: positive_int(a, "TrackNumber"),
        disc_number: positive_int(a, "DiscNumber"),
        bpm: number(a, "AverageBpm").filter(|&b| b > 0.0),
        date_added: a.get("DateAdded").and_then(|d| catalog_date(d)),
        rating: rating_from_255(number(a, "Rating")),
        play_count: positive_int(a, "PlayCount").unwrap_or_default(),
        total_time: number(a, "TotalTime")
            .filter(|&s| s > 0.0)
            .map(|s| (s * 1000.0).round() as i64),
        location,
        ..XmlTrack::default()
    }
}

/// `POSITION_MARK`: `Type` 0 cue, 4 loop (1-3 fade and load markers are
/// skipped); `Num` -1 is a memory cue, 0-7 a hot-cue pad; times in seconds.
fn cue_from(a: &Attrs) -> Option<ImportedCue> {
    let start = number(a, "Start")?;
    let slot = number(a, "Num")
        .map(|n| n as i64)
        .filter(|&n| n >= 0)
        .map(|n| n as u32);
    let kind = match text(a, "Type").as_str() {
        "0" if slot.is_some() => ImportedCueKind::HotCue,
        "0" => ImportedCueKind::MemoryCue,
        "4" => ImportedCueKind::Loop,
        _ => return None,
    };
    let channel = |key: &str| number(a, key).map(|v| v.clamp(0.0, 255.0) as u8);
    let color = match (channel("Red"), channel("Green"), channel("Blue")) {
        (Some(r), Some(g), Some(b)) => Some([r, g, b]),
        _ => None,
    };
    Some(ImportedCue {
        kind,
        slot,
        start_secs: start,
        end_secs: if kind == ImportedCueKind::Loop {
            number(a, "End")
        } else {
            None
        },
        name: text(a, "Name"),
        color,
    })
}

struct Parser {
    library: XmlLibrary,
    tree: PlaylistTree,
    by_id: HashMap<String, i64>,
    by_location: HashMap<String, i64>,
    in_collection: bool,
    in_playlists: bool,
    track: Option<usize>,
    /// `KeyType` of the playlist being read: 0 keys by `TrackID`, 1 by `Location`.
    keyed_by_location: bool,
    saw_root: bool,
    saw_collection: bool,
}

impl Parser {
    fn element(&mut self, tag: &BytesStart, empty: bool) -> Result<(), String> {
        match tag.name().as_ref() {
            b"DJ_PLAYLISTS" => self.saw_root = true,
            b"COLLECTION" if !empty => {
                self.in_collection = true;
                self.saw_collection = true;
            }
            b"PLAYLISTS" if !empty => self.in_playlists = true,
            b"TRACK" if self.in_collection => {
                let a = attrs(tag)?;
                let id = self.library.tracks.len() as i64 + 1;
                let track = track_from(&a, id);
                self.by_id.insert(text(&a, "TrackID"), id);
                if let Some(location) = &track.location {
                    self.by_location.insert(location.clone(), id);
                }
                self.library.tracks.push(track);
                self.track = (!empty).then(|| self.library.tracks.len() - 1);
            }
            b"POSITION_MARK" => {
                if let Some(index) = self.track {
                    self.library.tracks[index]
                        .cues
                        .extend(cue_from(&attrs(tag)?));
                }
            }
            b"NODE" if self.in_playlists => {
                let a = attrs(tag)?;
                let name = text(&a, "Name");
                if text(&a, "Type") == "1" {
                    self.keyed_by_location = text(&a, "KeyType") == "1";
                    self.tree.open(&name, false, None);
                } else if self.tree.current().is_none() && name == "ROOT" {
                    self.tree.open_root();
                } else {
                    self.tree.open(&name, true, None);
                }
                if empty {
                    self.tree.close();
                }
            }
            b"TRACK" if self.in_playlists => {
                let a = attrs(tag)?;
                let key = text(&a, "Key");
                let id = if self.keyed_by_location {
                    self.by_location.get(&key)
                } else {
                    self.by_id.get(&key)
                };
                if let (Some(&id), Some(playlist)) = (id, self.tree.current()) {
                    self.tree.playlists[playlist].track_ids.push(id);
                }
            }
            _ => {}
        }
        Ok(())
    }
}

pub fn parse_collection<R: BufRead>(source: R) -> Result<XmlLibrary, String> {
    let mut reader = Reader::from_reader(source);
    let mut buf = Vec::with_capacity(4096);
    let mut p = Parser {
        library: XmlLibrary::default(),
        tree: PlaylistTree::new(ID_PREFIX),
        by_id: HashMap::new(),
        by_location: HashMap::new(),
        in_collection: false,
        in_playlists: false,
        track: None,
        keyed_by_location: false,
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
                b"TRACK" => p.track = None,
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
    p.library.playlists = p.tree.playlists;
    Ok(p.library)
}
