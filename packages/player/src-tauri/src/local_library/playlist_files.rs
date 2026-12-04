//! Playlist files from Native Instruments (Traktor) through Pioneer
//! (rekordbox), and the playlist files those programs share with other decks.
//!
//! One file or a folder. A folder keeps subfolders as playlist folders and
//! reads every M3U, M3U8, PLS, VirtualDJ `.vdjfolder`, Traktor `.nml` and
//! Rekordbox or VirtualDJ XML inside it. A `_Serato_` library folder is read
//! by the Serato importer.

use std::collections::{HashMap, HashSet};
use std::fs::File;
use std::io::{BufReader, Read};
use std::path::{Path, PathBuf};

use quick_xml::events::Event;
use quick_xml::Reader;

use super::dj_cues::{ImportedCue, ImportedCueKind};
use super::dj_xml::{attrs, number, positive_int, text, Attrs};
use super::itunes_xml::{path_to_location, XmlLibrary, XmlPlaylist, XmlTrack};
use super::m3u::{decode, parse_m3u, resolve_playlist_path};
use super::{rekordbox_xml, serato_crates, traktor_nml};

const MAX_FILES: usize = 2_000;
const MAX_DEPTH: usize = 8;
const NOT_PLAYLISTS: &str = "Choose an M3U, M3U8, PLS, Traktor .nml, Rekordbox XML, VirtualDJ playlist or database, or a folder of those files.";

#[derive(Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
enum Kind {
    Nml,
    Xml,
    VdjFolder,
    M3u,
    Pls,
}

struct Built {
    library: XmlLibrary,
    by_location: HashMap<String, i64>,
    playlist_ids: HashSet<String>,
    dir_ids: HashMap<String, String>,
}

pub fn read_library(source: &Path) -> Result<XmlLibrary, String> {
    if source.is_dir() {
        if source.join("database V2").is_file() {
            return serato_crates::read_library(source);
        }
        let files = collect(source)?;
        if files.is_empty() {
            return Err(NOT_PLAYLISTS.into());
        }
        let mut built = Built::default();
        let mut any = false;
        for file in files {
            let Some(parsed) = read_file(&file, true)? else {
                continue;
            };
            any = true;
            match parsed {
                Parsed::Collection(library) => built.absorb(library, None),
                Parsed::Loose(library) => {
                    let parent = file.parent().unwrap_or(source);
                    let rel = parent.strip_prefix(source).unwrap_or(Path::new(""));
                    let folder = built.ensure_dir(rel);
                    built.absorb(library, folder);
                }
            }
        }
        if !any || (built.library.tracks.is_empty() && built.library.playlists.is_empty()) {
            return Err(NOT_PLAYLISTS.into());
        }
        return Ok(built.library);
    }
    if !source.is_file() {
        return Err(format!("Could not read {}.", source.display()));
    }
    match read_file(source, false)? {
        Some(Parsed::Collection(library) | Parsed::Loose(library)) => Ok(library),
        None => Err(NOT_PLAYLISTS.into()),
    }
}

enum Parsed {
    Collection(XmlLibrary),
    Loose(XmlLibrary),
}

fn read_file(path: &Path, in_folder: bool) -> Result<Option<Parsed>, String> {
    let kind = kind_of(path)
        .ok_or_else(|| format!("{} is not a playlist file Tahti can read.", path.display()))?;
    let missing = |err: String| format!("Could not read {}: {err}", path.display());
    match kind {
        Kind::M3u => Ok(Some(Parsed::Loose(from_m3u(path).map_err(missing)?))),
        Kind::Pls => Ok(Some(Parsed::Loose(from_pls(path).map_err(missing)?))),
        Kind::VdjFolder => Ok(Some(Parsed::Loose(from_vdjfolder(path).map_err(missing)?))),
        Kind::Nml => Ok(Some(Parsed::Collection(
            read_traktor(path).map_err(missing)?,
        ))),
        Kind::Xml => match sniff_xml(path).map_err(missing)? {
            XmlKind::Rekordbox => {
                let file = File::open(path).map_err(|e| missing(e.to_string()))?;
                Ok(Some(Parsed::Collection(
                    rekordbox_xml::parse_collection(BufReader::with_capacity(1 << 16, file))
                        .map_err(missing)?,
                )))
            }
            XmlKind::VirtualDj => Ok(Some(Parsed::Collection(
                from_virtualdj(path).map_err(missing)?,
            ))),
            XmlKind::VirtualFolder => {
                Ok(Some(Parsed::Loose(from_vdjfolder(path).map_err(missing)?)))
            }
            XmlKind::Traktor => Ok(Some(Parsed::Collection(
                read_traktor(path).map_err(missing)?,
            ))),
            XmlKind::Itunes if in_folder => Ok(None),
            XmlKind::Itunes => {
                Err("This is an iTunes or Music library. Use Import iTunes library.".into())
            }
            XmlKind::Other if in_folder => Ok(None),
            XmlKind::Other => Err(NOT_PLAYLISTS.into()),
        },
    }
}

fn read_traktor(path: &Path) -> Result<XmlLibrary, String> {
    let file = File::open(path).map_err(|e| e.to_string())?;
    let reader = BufReader::with_capacity(1 << 16, file);
    let mut mounts: HashMap<String, Option<String>> = HashMap::new();
    traktor_nml::parse_collection(reader, |volume| {
        mounts
            .entry(volume.to_owned())
            .or_insert_with(|| traktor_nml::mounted_volume(volume))
            .clone()
    })
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum XmlKind {
    Rekordbox,
    VirtualDj,
    VirtualFolder,
    Traktor,
    Itunes,
    Other,
}

fn sniff_xml(path: &Path) -> Result<XmlKind, String> {
    let mut file = File::open(path).map_err(|e| e.to_string())?;
    let mut buf = [0u8; 8192];
    let n = file.read(&mut buf).map_err(|e| e.to_string())?;
    let head = String::from_utf8_lossy(&buf[..n]).to_ascii_lowercase();
    Ok(if head.contains("<dj_playlists") {
        XmlKind::Rekordbox
    } else if head.contains("<virtualdj_database") {
        XmlKind::VirtualDj
    } else if head.contains("<virtualfolder") {
        XmlKind::VirtualFolder
    } else if head.contains("<nml") {
        XmlKind::Traktor
    } else if head.contains("<plist") {
        XmlKind::Itunes
    } else {
        XmlKind::Other
    })
}

fn kind_of(path: &Path) -> Option<Kind> {
    let name = path.file_name()?.to_string_lossy().to_ascii_lowercase();
    if name.ends_with(".m3u8") || name.ends_with(".m3u") {
        Some(Kind::M3u)
    } else if name.ends_with(".pls") {
        Some(Kind::Pls)
    } else if name.ends_with(".vdjfolder") {
        Some(Kind::VdjFolder)
    } else if name.ends_with(".nml") {
        Some(Kind::Nml)
    } else if name.ends_with(".xml") {
        Some(Kind::Xml)
    } else {
        None
    }
}

fn collect(root: &Path) -> Result<Vec<PathBuf>, String> {
    let mut out = Vec::new();
    let mut stack = vec![(root.to_path_buf(), 0usize)];
    let mut seen = HashSet::new();
    while let Some((dir, depth)) = stack.pop() {
        if depth > MAX_DEPTH {
            continue;
        }
        let canon = std::fs::canonicalize(&dir).unwrap_or_else(|_| dir.clone());
        if !seen.insert(canon) {
            continue;
        }
        let entries = std::fs::read_dir(&dir)
            .map_err(|e| format!("Could not read {}: {e}", dir.display()))?;
        for entry in entries {
            let entry = entry.map_err(|e| e.to_string())?;
            let name = entry.file_name();
            let name = name.to_string_lossy();
            if name.starts_with('.') || name.eq_ignore_ascii_case("node_modules") {
                continue;
            }
            let path = entry.path();
            let ft = entry.file_type().map_err(|e| e.to_string())?;
            if ft.is_dir() {
                stack.push((path, depth + 1));
            } else if ft.is_file() && kind_of(&path).is_some() {
                out.push(path);
                if out.len() > MAX_FILES {
                    return Err(format!("This folder has more than {MAX_FILES} playlist files. Choose a smaller folder."));
                }
            }
        }
    }
    out.sort_by(|a, b| kind_of(a).cmp(&kind_of(b)).then(a.cmp(b)));
    Ok(out)
}

impl Default for Built {
    fn default() -> Self {
        Self {
            library: XmlLibrary::default(),
            by_location: HashMap::new(),
            playlist_ids: HashSet::new(),
            dir_ids: HashMap::new(),
        }
    }
}

impl Built {
    fn ensure_dir(&mut self, rel: &Path) -> Option<String> {
        let key = rel.to_string_lossy().replace('\\', "/");
        let key = key.trim_matches('/');
        if key.is_empty() {
            return None;
        }
        if let Some(id) = self.dir_ids.get(key) {
            return Some(id.clone());
        }
        let path = Path::new(key);
        let parent = path
            .parent()
            .filter(|p| !p.as_os_str().is_empty())
            .map(Path::to_path_buf);
        let parent_id = parent.as_deref().and_then(|p| self.ensure_dir(p));
        let name = path
            .file_name()
            .map(|n| n.to_string_lossy().into_owned())
            .unwrap_or_else(|| "Folder".into());
        let id = format!("playlist:dir:{key}");
        self.library.playlists.push(XmlPlaylist {
            name,
            persistent_id: id.clone(),
            parent_persistent_id: parent_id,
            folder: true,
            builtin: false,
            track_ids: Vec::new(),
        });
        self.dir_ids.insert(key.to_owned(), id.clone());
        self.playlist_ids.insert(id.clone());
        Some(id)
    }

    fn absorb(&mut self, extra: XmlLibrary, loose_parent: Option<String>) {
        let mut map: HashMap<i64, i64> = HashMap::new();
        for track in extra.tracks {
            let old = track.track_id;
            map.insert(old, self.intern(track));
        }
        for mut playlist in extra.playlists {
            if !self.playlist_ids.insert(playlist.persistent_id.clone()) {
                continue;
            }
            if playlist.parent_persistent_id.is_none() {
                playlist.parent_persistent_id = loose_parent.clone();
            }
            playlist.track_ids = playlist
                .track_ids
                .iter()
                .filter_map(|id| map.get(id).copied())
                .collect();
            self.library.playlists.push(playlist);
        }
    }

    fn intern(&mut self, mut track: XmlTrack) -> i64 {
        if let Some(location) = track.location.clone() {
            if let Some(&id) = self.by_location.get(&location) {
                fill_empty(&mut self.library.tracks[(id as usize) - 1], &track);
                return id;
            }
        }
        let id = self.library.tracks.len() as i64 + 1;
        track.track_id = id;
        if track.persistent_id.is_empty() {
            track.persistent_id = track
                .location
                .clone()
                .map(|location| format!("playlist:{location}"))
                .unwrap_or_else(|| format!("playlist:row:{id}"));
        }
        if let Some(location) = track.location.clone() {
            self.by_location.insert(location, id);
        }
        self.library.tracks.push(track);
        id
    }
}

fn fill_empty(existing: &mut XmlTrack, incoming: &XmlTrack) {
    if existing.name.is_empty() {
        existing.name.clone_from(&incoming.name);
    }
    if existing.artist.is_empty() {
        existing.artist.clone_from(&incoming.artist);
    }
    if existing.album.is_empty() {
        existing.album.clone_from(&incoming.album);
    }
    if existing.genre.is_empty() {
        existing.genre.clone_from(&incoming.genre);
    }
    if existing.composer.is_empty() {
        existing.composer.clone_from(&incoming.composer);
    }
    if existing.comments.is_empty() {
        existing.comments.clone_from(&incoming.comments);
    }
    if existing.year.is_none() {
        existing.year = incoming.year;
    }
    if existing.track_number.is_none() {
        existing.track_number = incoming.track_number;
    }
    if existing.bpm.is_none() {
        existing.bpm = incoming.bpm;
    }
    if existing.rating.is_none() {
        existing.rating = incoming.rating;
    }
    if existing.total_time.is_none() {
        existing.total_time = incoming.total_time;
    }
    if existing.play_count == 0 {
        existing.play_count = incoming.play_count;
    }
    if existing.cues.is_empty() && !incoming.cues.is_empty() {
        existing.cues.clone_from(&incoming.cues);
    }
}

fn stem(path: &Path) -> String {
    path.file_stem()
        .map(|s| s.to_string_lossy().into_owned())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "Playlist".into())
}

fn from_m3u(path: &Path) -> Result<XmlLibrary, String> {
    let bytes = std::fs::read(path).map_err(|e| e.to_string())?;
    let base = path.parent().unwrap_or(Path::new("."));
    let parsed = parse_m3u(&bytes, base);
    Ok(from_entries(path, &parsed))
}

fn from_pls(path: &Path) -> Result<XmlLibrary, String> {
    let bytes = std::fs::read(path).map_err(|e| e.to_string())?;
    let text = decode(&bytes);
    let mut files: HashMap<u32, String> = HashMap::new();
    let mut titles: HashMap<u32, String> = HashMap::new();
    let mut lengths: HashMap<u32, String> = HashMap::new();
    for line in text.lines() {
        let line = line.trim();
        let Some((key, value)) = line.split_once('=') else {
            continue;
        };
        let value = value.trim();
        if value.is_empty() {
            continue;
        }
        let key = key.trim().to_ascii_lowercase();
        let (prefix, index) = if let Some(rest) = key.strip_prefix("file") {
            ("file", rest)
        } else if let Some(rest) = key.strip_prefix("title") {
            ("title", rest)
        } else if let Some(rest) = key.strip_prefix("length") {
            ("length", rest)
        } else {
            continue;
        };
        let Ok(index) = index.parse::<u32>() else {
            continue;
        };
        match prefix {
            "file" => {
                files.insert(index, value.to_owned());
            }
            "title" => {
                titles.insert(index, value.to_owned());
            }
            _ => {
                lengths.insert(index, value.to_owned());
            }
        }
    }
    let mut lines = String::from("#EXTM3U\n");
    let mut indexes: Vec<u32> = files.keys().copied().collect();
    indexes.sort_unstable();
    for index in indexes {
        let Some(file) = files.get(&index) else {
            continue;
        };
        let title = titles.get(&index).map(String::as_str).unwrap_or("");
        let length = lengths.get(&index).map(String::as_str).unwrap_or("-1");
        lines.push_str(&format!("#EXTINF:{length},{title}\n{file}\n"));
    }
    let base = path.parent().unwrap_or(Path::new("."));
    let parsed = parse_m3u(lines.as_bytes(), base);
    Ok(from_entries(path, &parsed))
}

fn from_entries(path: &Path, parsed: &super::m3u::ParsedM3u) -> XmlLibrary {
    let mut library = XmlLibrary::default();
    let mut ids = Vec::new();
    for entry in &parsed.entries {
        let id = library.tracks.len() as i64 + 1;
        let location = if entry.remote {
            None
        } else {
            Some(path_to_location(&entry.path.to_string_lossy()))
        };
        library.tracks.push(XmlTrack {
            track_id: id,
            persistent_id: location
                .clone()
                .map(|location| format!("playlist:{location}"))
                .unwrap_or_else(|| format!("playlist:remote:{id}")),
            name: entry
                .title
                .clone()
                .filter(|t| !t.is_empty())
                .unwrap_or_else(|| stem(&entry.path)),
            artist: entry.artist.clone().unwrap_or_default(),
            total_time: entry
                .duration
                .filter(|s| *s > 0.0)
                .map(|s| (s * 1000.0).round() as i64),
            location,
            ..XmlTrack::default()
        });
        ids.push(id);
    }
    library.playlists.push(XmlPlaylist {
        name: parsed
            .name
            .clone()
            .filter(|n| !n.is_empty())
            .unwrap_or_else(|| stem(path)),
        persistent_id: format!(
            "playlist:file:{}",
            path.file_name()
                .map(|n| n.to_string_lossy().into_owned())
                .unwrap_or_default()
        ),
        parent_persistent_id: None,
        folder: false,
        builtin: false,
        track_ids: ids,
    });
    library
}

fn from_vdjfolder(path: &Path) -> Result<XmlLibrary, String> {
    let bytes = std::fs::read(path).map_err(|e| e.to_string())?;
    let mut reader = Reader::from_reader(bytes.as_slice());
    reader.config_mut().trim_text(true);
    let mut buf = Vec::new();
    let base = path.parent().unwrap_or(Path::new("."));
    let mut library = XmlLibrary::default();
    let mut playlists: Vec<XmlPlaylist> = Vec::new();
    let mut stack: Vec<usize> = Vec::new();
    let mut saw = false;
    let open = |playlists: &mut Vec<XmlPlaylist>,
                stack: &mut Vec<usize>,
                name: String,
                id_suffix: String| {
        let parent = stack.last().map(|&i| playlists[i].persistent_id.clone());
        playlists.push(XmlPlaylist {
            name,
            persistent_id: format!(
                "playlist:vdj:{}:{id_suffix}",
                path.file_name()
                    .map(|n| n.to_string_lossy().into_owned())
                    .unwrap_or_default()
            ),
            parent_persistent_id: parent,
            folder: false,
            builtin: false,
            track_ids: Vec::new(),
        });
        stack.push(playlists.len() - 1);
    };
    loop {
        buf.clear();
        match reader
            .read_event_into(&mut buf)
            .map_err(|e| format!("{NOT_PLAYLISTS} ({e})"))?
        {
            Event::Start(tag) => match tag.name().as_ref() {
                b"VirtualFolder" => {
                    saw = true;
                    open(&mut playlists, &mut stack, stem(path), "root".into());
                }
                b"folder" => {
                    let a = attrs(&tag).map_err(|e| e.to_string())?;
                    let name = text(&a, "name");
                    let name = if name.is_empty() {
                        "Folder".into()
                    } else {
                        name
                    };
                    let suffix = format!("f{}", playlists.len());
                    open(&mut playlists, &mut stack, name, suffix);
                }
                b"song" => push_song(
                    &mut library,
                    &mut playlists,
                    stack.last().copied(),
                    base,
                    &attrs(&tag).map_err(|e| e.to_string())?,
                )?,
                _ => {}
            },
            Event::Empty(tag) => match tag.name().as_ref() {
                b"VirtualFolder" => saw = true,
                b"song" => push_song(
                    &mut library,
                    &mut playlists,
                    stack.last().copied(),
                    base,
                    &attrs(&tag).map_err(|e| e.to_string())?,
                )?,
                b"folder" => {
                    let a = attrs(&tag).map_err(|e| e.to_string())?;
                    let name = text(&a, "name");
                    let name = if name.is_empty() {
                        "Folder".into()
                    } else {
                        name
                    };
                    let suffix = format!("f{}", playlists.len());
                    open(&mut playlists, &mut stack, name, suffix);
                    stack.pop();
                }
                _ => {}
            },
            Event::End(tag) => match tag.name().as_ref() {
                b"folder" | b"VirtualFolder" => {
                    stack.pop();
                }
                _ => {}
            },
            Event::Eof => break,
            _ => {}
        }
    }
    if !saw {
        return Err(NOT_PLAYLISTS.into());
    }
    if let Some(root) = playlists.first_mut() {
        if root.track_ids.is_empty() {
            root.folder = true;
        }
    }
    library.playlists = playlists;
    Ok(library)
}

fn push_song(
    library: &mut XmlLibrary,
    playlists: &mut [XmlPlaylist],
    current: Option<usize>,
    base: &Path,
    a: &Attrs,
) -> Result<(), String> {
    let raw = text(a, "path");
    if raw.is_empty() {
        return Ok(());
    }
    let (resolved, remote) = resolve_playlist_path(&raw, base);
    let id = library.tracks.len() as i64 + 1;
    let location = if remote {
        None
    } else {
        Some(path_to_location(&resolved.to_string_lossy()))
    };
    library.tracks.push(XmlTrack {
        track_id: id,
        persistent_id: location
            .clone()
            .map(|l| format!("playlist:{l}"))
            .unwrap_or_else(|| format!("playlist:remote:{id}")),
        name: stem(&resolved),
        location,
        ..XmlTrack::default()
    });
    if let Some(index) = current {
        playlists[index].track_ids.push(id);
    }
    Ok(())
}

struct VdjSong {
    path: String,
    name: String,
    artist: String,
    album: String,
    genre: String,
    composer: String,
    comments: String,
    year: Option<i64>,
    track_number: Option<i64>,
    bpm: Option<f64>,
    total_time: Option<i64>,
    play_count: i64,
    rating: Option<i64>,
    cues: Vec<ImportedCue>,
}

fn from_virtualdj(path: &Path) -> Result<XmlLibrary, String> {
    let file = File::open(path).map_err(|e| e.to_string())?;
    let mut reader = Reader::from_reader(BufReader::with_capacity(1 << 16, file));
    let mut buf = Vec::new();
    let base = path.parent().unwrap_or(Path::new("."));
    let mut library = XmlLibrary::default();
    let mut song: Option<VdjSong> = None;
    let mut saw = false;
    loop {
        buf.clear();
        match reader
            .read_event_into(&mut buf)
            .map_err(|e| format!("{NOT_PLAYLISTS} ({e})"))?
        {
            Event::Start(tag) | Event::Empty(tag) => {
                let a = attrs(&tag).unwrap_or_default();
                match tag.name().as_ref() {
                    b"VirtualDJ_Database" => saw = true,
                    b"Song" => {
                        song = Some(VdjSong {
                            path: text(&a, "FilePath"),
                            name: String::new(),
                            artist: String::new(),
                            album: String::new(),
                            genre: String::new(),
                            composer: String::new(),
                            comments: String::new(),
                            year: None,
                            track_number: None,
                            bpm: None,
                            total_time: None,
                            play_count: 0,
                            rating: None,
                            cues: Vec::new(),
                        });
                    }
                    b"Tags" => {
                        if let Some(song) = song.as_mut() {
                            song.name = text(&a, "Title");
                            song.artist = text(&a, "Author");
                            song.album = text(&a, "Album");
                            song.genre = text(&a, "Genre");
                            song.composer = text(&a, "Composer");
                            song.comments = text(&a, "Comment");
                            song.year = positive_int(&a, "Year");
                            song.track_number = positive_int(&a, "TrackNumber");
                            song.bpm = number(&a, "Bpm").filter(|b| *b > 0.0);
                            song.rating = positive_int(&a, "Stars")
                                .filter(|s| *s <= 5)
                                .map(|s| s * 20);
                        }
                    }
                    b"Infos" => {
                        if let Some(song) = song.as_mut() {
                            song.total_time = number(&a, "SongLength")
                                .filter(|s| *s > 0.0)
                                .map(|s| (s * 1000.0).round() as i64);
                            song.play_count = positive_int(&a, "PlayCount").unwrap_or(0);
                        }
                    }
                    b"Scan" => {
                        if let Some(song) = song.as_mut() {
                            if song.bpm.is_none() {
                                song.bpm = number(&a, "Bpm").filter(|b| *b > 0.0);
                            }
                        }
                    }
                    b"Poi" => {
                        if let Some(song) = song.as_mut() {
                            song.cues.extend(vdj_cue(&a, song.bpm));
                        }
                    }
                    _ => {}
                }
            }
            Event::End(tag) if tag.name().as_ref() == b"Song" => {
                if let Some(song) = song.take() {
                    push_vdj_song(&mut library, base, song);
                }
            }
            Event::Eof => break,
            _ => {}
        }
    }
    if !saw {
        return Err(NOT_PLAYLISTS.into());
    }
    Ok(library)
}

fn push_vdj_song(library: &mut XmlLibrary, base: &Path, song: VdjSong) {
    if song.path.is_empty() {
        return;
    }
    let (resolved, remote) = resolve_playlist_path(&song.path, base);
    let id = library.tracks.len() as i64 + 1;
    let location = if remote {
        None
    } else {
        Some(path_to_location(&resolved.to_string_lossy()))
    };
    library.tracks.push(XmlTrack {
        track_id: id,
        persistent_id: location
            .clone()
            .map(|l| format!("playlist:{l}"))
            .unwrap_or_else(|| format!("playlist:remote:{id}")),
        name: if song.name.is_empty() {
            stem(&resolved)
        } else {
            song.name
        },
        artist: song.artist,
        album: song.album,
        genre: song.genre,
        composer: song.composer,
        comments: song.comments,
        year: song.year,
        track_number: song.track_number,
        bpm: song.bpm,
        rating: song.rating,
        play_count: song.play_count,
        total_time: song.total_time,
        location,
        cues: song.cues,
        ..XmlTrack::default()
    });
}

fn vdj_cue(a: &Attrs, bpm: Option<f64>) -> Option<ImportedCue> {
    let start = number(a, "Pos")?;
    let slot = number(a, "Num")
        .map(|n| n as i64)
        .filter(|n| (0..8).contains(n))
        .map(|n| n as u32)
        .or_else(|| {
            number(a, "Point")
                .map(|n| n as i64)
                .filter(|n| (1..=8).contains(n))
                .map(|n| (n - 1) as u32)
        });
    let size = number(a, "Size").filter(|s| *s > 0.0);
    let end = size
        .and_then(|beats| {
            bpm.filter(|b| *b > 0.0)
                .map(|bpm| start + beats * 60.0 / bpm)
        })
        .filter(|end| *end > start);
    let kind = match text(a, "Type").to_ascii_lowercase().as_str() {
        "cue" if slot.is_some() => ImportedCueKind::HotCue,
        "cue" => ImportedCueKind::MemoryCue,
        "loop" if end.is_some() => ImportedCueKind::Loop,
        "loop" => ImportedCueKind::MemoryCue,
        _ => return None,
    };
    Some(ImportedCue {
        kind,
        slot: (kind == ImportedCueKind::HotCue).then_some(slot).flatten(),
        start_secs: start,
        end_secs: (kind == ImportedCueKind::Loop).then_some(end).flatten(),
        name: text(a, "Name"),
        color: vdj_color(a),
    })
}

fn vdj_color(a: &Attrs) -> Option<[u8; 3]> {
    let raw = a.get("Color")?.trim().trim_start_matches('#');
    if raw.len() != 6 {
        return None;
    }
    Some([
        u8::from_str_radix(&raw[0..2], 16).ok()?,
        u8::from_str_radix(&raw[2..4], 16).ok()?,
        u8::from_str_radix(&raw[4..6], 16).ok()?,
    ])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_folder_of_m3u_and_pls_without_duplicating_a_shared_track() {
        let root = tempfile::tempdir().unwrap();
        std::fs::create_dir(root.path().join("Friday")).unwrap();
        std::fs::write(
            root.path().join("Friday/peak.m3u"),
            "#EXTM3U\n#PLAYLIST:Peak\n#EXTINF:180,Band - Alpha\n/music/Band/Alpha.wav\n/music/Band/Beta.wav\n",
        )
        .unwrap();
        std::fs::write(
            root.path().join("closing.pls"),
            "[playlist]\nFile1=/music/Band/Beta.wav\nTitle1=Band - Beta\nLength1=200\nNumberOfEntries=1\n",
        )
        .unwrap();
        let library = read_library(root.path()).unwrap();
        assert_eq!(library.tracks.len(), 2, "Beta is on both lists");
        let names: Vec<(&str, bool)> = library
            .playlists
            .iter()
            .map(|p| (p.name.as_str(), p.folder))
            .collect();
        assert_eq!(
            names,
            [("Friday", true), ("Peak", false), ("closing", false)]
        );
        assert_eq!(
            library.playlists[1].parent_persistent_id.as_deref(),
            Some(library.playlists[0].persistent_id.as_str())
        );
        assert_eq!(library.playlists[1].track_ids.len(), 2);
        assert_eq!(
            library.playlists[2].track_ids,
            [library.playlists[1].track_ids[1]]
        );
        assert!(read_library(Path::new("/no/such/playlist-folder-tahti")).is_err());
    }

    #[test]
    fn reads_virtualdj_cues_and_a_vdjfolder() {
        let root = tempfile::tempdir().unwrap();
        std::fs::write(
            root.path().join("database.xml"),
            r##"<?xml version="1.0" encoding="UTF-8"?>
<VirtualDJ_Database Version="2024">
 <Song FilePath="/music/Band/Alpha.wav" FileSize="12">
  <Tags Author="Band" Title="Alpha" Album="Night" Genre="House" Bpm="120.00" Year="2019" TrackNumber="2" Stars="4"/>
  <Infos SongLength="180" PlayCount="3"/>
  <Poi Pos="1.5" Type="cue" Num="0" Name="Intro" Color="#28e214"/>
  <Poi Pos="16" Type="loop" Num="1" Size="4" Name="Roll"/>
  <Poi Pos="0" Type="automix" Point="realStart"/>
 </Song>
</VirtualDJ_Database>"##,
        )
        .unwrap();
        std::fs::create_dir(root.path().join("Playlists")).unwrap();
        std::fs::write(
            root.path().join("Playlists/set.vdjfolder"),
            r#"<?xml version="1.0" encoding="UTF-8"?>
<VirtualFolder>
 <song path="/music/Band/Alpha.wav"/>
 <folder name="Encore">
  <song path="/music/Band/Beta.wav"/>
 </folder>
</VirtualFolder>"#,
        )
        .unwrap();
        let library = read_library(root.path()).unwrap();
        assert_eq!(library.tracks.len(), 2);
        let alpha = &library.tracks[0];
        assert_eq!(
            (
                alpha.name.as_str(),
                alpha.artist.as_str(),
                alpha.bpm,
                alpha.stars()
            ),
            ("Alpha", "Band", Some(120.0), Some(4))
        );
        assert_eq!(alpha.cues.len(), 2, "the automix point is skipped");
        assert_eq!(alpha.cues[0].kind, ImportedCueKind::HotCue);
        assert_eq!(alpha.cues[0].color, Some([0x28, 0xe2, 0x14]));
        assert_eq!(
            (alpha.cues[1].kind, alpha.cues[1].end_secs),
            (ImportedCueKind::Loop, Some(18.0))
        );
        let names: Vec<&str> = library.playlists.iter().map(|p| p.name.as_str()).collect();
        assert!(
            names.contains(&"Playlists") && names.contains(&"set") && names.contains(&"Encore"),
            "{names:?}"
        );
    }
}
