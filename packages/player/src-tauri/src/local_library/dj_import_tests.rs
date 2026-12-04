use std::io::Cursor;
use std::path::{Path, PathBuf};

use base64::Engine;
use sqlx::SqlitePool;

use super::dj_cues::{
    parse_serato_markers2, parse_serato_markers2_comment, read_serato_file_cues, ImportedCue,
    ImportedCueKind,
};
use super::dj_import::{DjFormat, LibraryFormat};
use super::itunes_import::{commit_format, preview_format};
use super::itunes_xml::{location_to_path, path_to_location};
use super::playlists::{create_playlist, list_playlists};
use super::test_support::{entry_titles, pool, write_wav_tagged};
use super::{list_query, rekordbox_xml, serato_crates, traktor_nml, LibraryTrack, ListQuery};

const REKORDBOX: &str = include_str!("fixtures/rekordbox/collection.xml");
const TRAKTOR: &str = include_str!("fixtures/traktor/collection.nml");
const REKORDBOX_FORMAT: LibraryFormat = LibraryFormat::Dj(DjFormat::Rekordbox);
const TRAKTOR_FORMAT: LibraryFormat = LibraryFormat::Dj(DjFormat::Traktor);
const SERATO_FORMAT: LibraryFormat = LibraryFormat::Dj(DjFormat::Serato);

async fn tracks(pool: &SqlitePool) -> Vec<LibraryTrack> {
    let query = ListQuery {
        search: "",
        filter: None,
        filters: None,
        sort: None,
    };
    list_query(pool, &query, 0).await.unwrap().tracks
}

fn by_title(all: &[LibraryTrack], title: &str) -> LibraryTrack {
    all.iter()
        .find(|t| t.title == title)
        .unwrap_or_else(|| panic!("no track {title}"))
        .clone()
}

/// `Band/Alpha.wav` and `Band/Beta.wav` exist (Alpha with only a title
/// tag, so the collection fills the rest); `Gone.flac` is deliberately absent.
fn make_music() -> (tempfile::TempDir, PathBuf) {
    let dir = tempfile::tempdir().unwrap();
    let root = std::fs::canonicalize(dir.path()).unwrap();
    std::fs::create_dir_all(root.join("Band")).unwrap();
    write_wav_tagged(&root.join("Band/Alpha.wav"), &[("INAM", "Alpha")]);
    write_wav_tagged(
        &root.join("Band/Beta.wav"),
        &[("INAM", "Beta"), ("IART", "Band")],
    );
    (dir, root)
}

/// (slot, position, label, color, source) of a track's stored hot cues.
async fn stored_cues(pool: &SqlitePool, id: &str) -> Vec<(i64, f64, String, String, String)> {
    let mut conn = pool.acquire().await.unwrap();
    super::hot_cues::hot_cues(&mut conn, id)
        .await
        .unwrap()
        .into_iter()
        .map(|c| (c.slot, c.position, c.label, c.color, c.source))
        .collect()
}

/// (position, loop end, label, color, source) of a track's memory cues and saved loops.
async fn stored_memory(
    pool: &SqlitePool,
    id: &str,
) -> Vec<(f64, Option<f64>, String, String, String)> {
    let mut conn = pool.acquire().await.unwrap();
    super::memory_cues::memory_cues(&mut conn, id)
        .await
        .unwrap()
        .into_iter()
        .map(|c| (c.position, c.loop_end, c.label, c.color, c.source))
        .collect()
}

fn memory_row(
    position: f64,
    loop_end: Option<f64>,
    label: &str,
    color: &str,
    source: &str,
) -> (f64, Option<f64>, String, String, String) {
    (
        position,
        loop_end,
        label.into(),
        color.into(),
        source.into(),
    )
}

fn cue_row(
    slot: i64,
    position: f64,
    label: &str,
    color: &str,
    source: &str,
) -> (i64, f64, String, String, String) {
    (slot, position, label.into(), color.into(), source.into())
}

fn hot(slot: u32, start: f64, name: &str) -> ImportedCue {
    ImportedCue {
        kind: ImportedCueKind::HotCue,
        slot: Some(slot),
        start_secs: start,
        end_secs: None,
        name: name.into(),
        color: None,
    }
}

#[test]
fn file_locations_round_trip() {
    for path in [
        "/Users/me/Music/A B/c#1.mp3",
        "/Users/me/Björk/Jóga 100%.wav",
    ] {
        assert_eq!(
            location_to_path(&path_to_location(path)).as_deref(),
            Some(path)
        );
    }
    let windows = location_to_path(&path_to_location("C:\\Music\\x.mp3")).unwrap();
    assert_eq!(windows.replace('\\', "/"), "C:/Music/x.mp3");
}

#[test]
fn reads_rekordbox_tracks_cues_and_folders() {
    let library =
        rekordbox_xml::parse_collection(Cursor::new(REKORDBOX.replace("{ROOT}", "/music")))
            .unwrap();
    assert_eq!(library.tracks.len(), 4);
    let alpha = &library.tracks[0];
    assert_eq!(
        alpha.persistent_id,
        "rekordbox:file://localhost/music/Band/Alpha.wav"
    );
    assert_eq!(
        (
            alpha.name.as_str(),
            alpha.genre.as_str(),
            alpha.comments.as_str()
        ),
        ("Alpha", "Deep House", "peak & drive")
    );
    assert_eq!(
        (alpha.year, alpha.track_number, alpha.disc_number),
        (Some(2015), Some(2), None)
    );
    assert_eq!(
        (alpha.bpm, alpha.play_count, alpha.stars(), alpha.total_time),
        (Some(122.5), 7, Some(4), Some(300_000))
    );
    assert_eq!(alpha.date_added.as_deref(), Some("2019-04-02 00:00:00"));
    assert_eq!(alpha.cues.len(), 3, "the load marker is skipped");
    assert_eq!(
        alpha.cues[0],
        ImportedCue {
            color: Some([40, 226, 20]),
            ..hot(0, 0.025, "Intro")
        }
    );
    assert_eq!(
        (
            alpha.cues[1].kind,
            alpha.cues[1].slot,
            alpha.cues[1].start_secs
        ),
        (ImportedCueKind::MemoryCue, None, 64.5)
    );
    let looped = &alpha.cues[2];
    assert_eq!(
        (looped.kind, looped.slot, looped.start_secs, looped.end_secs),
        (ImportedCueKind::Loop, Some(1), 96.0, Some(104.0))
    );
    assert_eq!(library.tracks[1].bpm, None, "a zero BPM is no BPM");

    let names: Vec<(&str, bool)> = library
        .playlists
        .iter()
        .map(|p| (p.name.as_str(), p.folder))
        .collect();
    assert_eq!(
        names,
        [
            ("Sets", true),
            ("Friday", false),
            ("By path", false),
            ("Empty", false)
        ]
    );
    let friday = &library.playlists[1];
    assert_eq!(
        friday.parent_persistent_id.as_deref(),
        Some(library.playlists[0].persistent_id.as_str())
    );
    assert_eq!(friday.track_ids, [2, 1, 3], "keyed by TrackID, in order");
    assert_eq!(library.playlists[2].track_ids, [1], "keyed by Location");
    assert!(rekordbox_xml::parse_collection(Cursor::new("<plist><dict/></plist>")).is_err());
}

#[tokio::test]
async fn rekordbox_import_previews_commits_and_reimports_idempotently() {
    let pool = pool().await;
    let (_dir, music) = make_music();
    let xml_dir = tempfile::tempdir().unwrap();
    let xml = xml_dir.path().join("rekordbox.xml");
    std::fs::write(&xml, REKORDBOX.replace("{ROOT}", &music.to_string_lossy())).unwrap();
    create_playlist(&pool, "Empty").await.unwrap();

    let p = preview_format(&pool, REKORDBOX_FORMAT, &xml, &[])
        .await
        .unwrap();
    assert_eq!(
        (
            p.tracks,
            p.tracks_in_catalog,
            p.tracks_to_import,
            p.tracks_missing,
            p.tracks_not_local
        ),
        (4, 0, 2, 1, 1)
    );
    assert_eq!(
        (p.playlists, p.playlist_folders, p.playlist_entries, p.cues),
        (3, 1, 4, 3)
    );
    assert_eq!(
        p.music_folder.as_deref(),
        Some(music.to_string_lossy().as_ref()),
        "the common folder is offered for remapping"
    );
    assert!(tracks(&pool).await.is_empty(), "preview writes nothing");
    assert_eq!(list_playlists(&pool).await.unwrap().len(), 1);

    let r = commit_format(&pool, REKORDBOX_FORMAT, &xml, &[], &|_, _, _| {})
        .await
        .unwrap();
    assert_eq!(
        (r.tracks_imported, r.tracks_missing, r.tracks_not_local),
        (2, 1, 1)
    );
    assert_eq!((r.plays_added, r.ratings_applied, r.bpm_applied), (7, 1, 1));
    assert_eq!(
        (
            r.playlists_created,
            r.playlists_renamed,
            r.playlist_entries,
            r.playlist_entries_unavailable
        ),
        (3, 1, 4, 1)
    );
    let all = tracks(&pool).await;
    let alpha = by_title(&all, "Alpha");
    assert_eq!(
        (alpha.artist.as_str(), alpha.genre.as_str(), alpha.year),
        ("Band", "Deep House", Some(2015))
    );
    assert_eq!(
        (alpha.play_count, alpha.rating, alpha.bpm),
        (7, 4, Some(122.5))
    );
    let playlists = list_playlists(&pool).await.unwrap();
    let names: Vec<&str> = playlists.iter().map(|p| p.name.as_str()).collect();
    assert!(
        names.contains(&"Sets / Friday")
            && names.contains(&"Empty (Rekordbox)")
            && names.contains(&"By path"),
        "{names:?}"
    );
    let friday = playlists
        .iter()
        .find(|p| p.name == "Sets / Friday")
        .unwrap();
    assert_eq!(
        entry_titles(&pool, &friday.id).await,
        ["Beta", "Alpha", "Gone"]
    );
    assert_eq!(
        (r.cues_stored, r.memory_cues_stored, r.cues_skipped),
        (1, 2, 0)
    );
    assert_eq!(
        stored_cues(&pool, &alpha.id).await,
        [cue_row(0, 0.025, "Intro", "#28e214", "rekordbox")]
    );
    let memory = [
        memory_row(64.5, None, "", "", "rekordbox"),
        memory_row(96.0, Some(104.0), "Build loop", "#ff8c00", "rekordbox"),
    ];
    assert_eq!(stored_memory(&pool, &alpha.id).await, memory);
    // A cue set in Tahti is never replaced by a later import.
    let mine = super::hot_cues::HotCue {
        slot: 0,
        position: 3.0,
        label: "Mine".into(),
        color: String::new(),
        source: "user".into(),
    };
    super::hot_cues::write_hot_cues(
        &mut pool.acquire().await.unwrap(),
        &alpha.id,
        &[mine],
        super::hot_cues::CueWrite::ReplaceAll,
    )
    .await
    .unwrap();

    let again = preview_format(&pool, REKORDBOX_FORMAT, &xml, &[])
        .await
        .unwrap();
    assert_eq!(
        (
            again.tracks_in_catalog,
            again.tracks_to_import,
            again.playlists,
            again.playlists_already_imported
        ),
        (2, 0, 0, 3)
    );
    assert_eq!(again.previously_imported, 2);
    let r2 = commit_format(&pool, REKORDBOX_FORMAT, &xml, &[], &|_, _, _| {})
        .await
        .unwrap();
    assert_eq!(
        (
            r2.tracks_imported,
            r2.plays_added,
            r2.ratings_applied,
            r2.fields_filled,
            r2.playlists_created
        ),
        (0, 0, 0, 0, 0)
    );
    assert_eq!((r2.cues_stored, r2.memory_cues_stored), (0, 0));
    assert_eq!(
        stored_cues(&pool, &alpha.id).await,
        [cue_row(0, 3.0, "Mine", "", "user")]
    );
    assert_eq!(
        stored_memory(&pool, &alpha.id).await,
        memory,
        "a re-import adds no second copy"
    );
    assert_eq!(by_title(&tracks(&pool).await, "Alpha").play_count, 7);
    assert_eq!(list_playlists(&pool).await.unwrap().len(), 4);
}

#[tokio::test]
async fn rekordbox_paths_follow_a_folder_remap() {
    let pool = pool().await;
    let (_dir, music) = make_music();
    let xml_dir = tempfile::tempdir().unwrap();
    let xml = xml_dir.path().join("rekordbox.xml");
    std::fs::write(&xml, REKORDBOX.replace("{ROOT}", "/Old/Drive/Music")).unwrap();
    let unmapped = preview_format(&pool, REKORDBOX_FORMAT, &xml, &[])
        .await
        .unwrap();
    assert_eq!(
        (unmapped.tracks_missing, unmapped.music_folder.as_deref()),
        (3, Some("/Old/Drive/Music"))
    );
    let mapping = super::backup::RootMapping {
        from: "/Old/Drive/Music".into(),
        to: music.to_string_lossy().into_owned(),
    };
    let mapped = preview_format(&pool, REKORDBOX_FORMAT, &xml, &[mapping])
        .await
        .unwrap();
    assert_eq!((mapped.tracks_to_import, mapped.tracks_missing), (2, 1));
}

fn traktor_dir(root: &Path) -> String {
    root.to_string_lossy().replace('/', "/:")
}

#[test]
fn reads_traktor_tracks_cues_volumes_and_folders() {
    let nml = TRAKTOR
        .replace("{DIR}", "/:Users/:me/:Music")
        .replace("{VOLUME}", "Crate Disk");
    let library = traktor_nml::parse_collection(Cursor::new(nml.clone()), |_| None).unwrap();
    assert_eq!(library.tracks.len(), 3);
    let alpha = &library.tracks[0];
    assert_eq!(
        alpha.persistent_id,
        "traktor:Crate Disk/:Users/:me/:Music/:Band/:Alpha.wav"
    );
    assert_eq!(
        alpha
            .location
            .as_deref()
            .and_then(location_to_path)
            .as_deref(),
        Some("/Users/me/Music/Band/Alpha.wav")
    );
    assert_eq!(
        (
            alpha.album.as_str(),
            alpha.track_number,
            alpha.genre.as_str()
        ),
        ("Night Record", Some(2), "Techno")
    );
    assert_eq!(
        (
            alpha.play_count,
            alpha.stars(),
            alpha.bpm,
            alpha.year,
            alpha.total_time
        ),
        (4, Some(3), Some(126.0), Some(2014), Some(299_500))
    );
    assert_eq!(alpha.last_played.as_deref(), Some("2022-04-30 00:00:00"));
    assert_eq!(alpha.cues.len(), 3, "the beatgrid anchor is not a cue");
    assert_eq!(alpha.cues[0], hot(1, 61.0, "Drop"));
    assert_eq!(
        (
            alpha.cues[1].kind,
            alpha.cues[1].name.as_str(),
            alpha.cues[1].start_secs
        ),
        (ImportedCueKind::MemoryCue, "", 0.5)
    );
    assert_eq!(
        (
            alpha.cues[2].kind,
            alpha.cues[2].slot,
            alpha.cues[2].end_secs
        ),
        (ImportedCueKind::Loop, Some(2), Some(94.0))
    );

    let shape: Vec<(&str, bool, bool)> = library
        .playlists
        .iter()
        .map(|p| (p.name.as_str(), p.folder, p.builtin))
        .collect();
    assert_eq!(
        shape,
        [
            ("_LOOPS", false, true),
            ("Gigs", true, false),
            ("Club", false, false)
        ]
    );
    let club = &library.playlists[2];
    assert_eq!(
        (club.persistent_id.as_str(), club.track_ids.as_slice()),
        ("traktor:club-uuid", &[2, 1, 3][..])
    );

    let mounted =
        traktor_nml::parse_collection(Cursor::new(nml), |v| Some(format!("/Volumes/{v}"))).unwrap();
    assert_eq!(
        mounted.tracks[1]
            .location
            .as_deref()
            .and_then(location_to_path)
            .as_deref(),
        Some("/Volumes/Crate Disk/Users/me/Music/Band/Beta.wav")
    );
    let windows = TRAKTOR.replace("{DIR}", "/:DJ").replace("{VOLUME}", "D:");
    let windows = traktor_nml::parse_collection(Cursor::new(windows), |_| None).unwrap();
    let path = windows.tracks[0]
        .location
        .as_deref()
        .and_then(location_to_path)
        .unwrap();
    assert_eq!(path.replace('\\', "/"), "D:/DJ/Band/Alpha.wav");
}

#[tokio::test]
async fn traktor_import_previews_commits_and_reimports_idempotently() {
    let pool = pool().await;
    let (_dir, music) = make_music();
    let nml_dir = tempfile::tempdir().unwrap();
    let nml = nml_dir.path().join("collection.nml");
    // A volume name with no mount point: the paths are taken as absolute.
    std::fs::write(
        &nml,
        TRAKTOR
            .replace("{DIR}", &traktor_dir(&music))
            .replace("{VOLUME}", "tahti-test-no-such-volume"),
    )
    .unwrap();

    let p = preview_format(&pool, TRAKTOR_FORMAT, &nml, &[])
        .await
        .unwrap();
    assert_eq!(
        (
            p.tracks_to_import,
            p.tracks_missing,
            p.playlists,
            p.playlist_folders,
            p.builtin_playlists_skipped
        ),
        (2, 1, 1, 1, 1)
    );
    assert_eq!((p.playlist_entries, p.cues), (3, 3));
    assert!(tracks(&pool).await.is_empty(), "preview writes nothing");

    let r = commit_format(&pool, TRAKTOR_FORMAT, &nml, &[], &|_, _, _| {})
        .await
        .unwrap();
    assert_eq!(
        (
            r.tracks_imported,
            r.plays_added,
            r.ratings_applied,
            r.bpm_applied,
            r.playlists_created
        ),
        (2, 5, 1, 1, 1)
    );
    let all = tracks(&pool).await;
    let alpha = by_title(&all, "Alpha");
    assert_eq!(
        (
            alpha.album.as_str(),
            alpha.genre.as_str(),
            alpha.rating,
            alpha.play_count
        ),
        ("Night Record", "Techno", 3, 4)
    );
    assert_eq!(alpha.added_at, "2020-02-03 00:00:00");
    let playlists = list_playlists(&pool).await.unwrap();
    assert_eq!(
        playlists
            .iter()
            .map(|p| p.name.as_str())
            .collect::<Vec<_>>(),
        ["Gigs / Club"]
    );
    assert_eq!(
        entry_titles(&pool, &playlists[0].id).await,
        ["Beta", "Alpha", "Gone"]
    );
    assert_eq!(
        (r.cues_stored, r.memory_cues_stored, r.cues_skipped),
        (1, 2, 0)
    );
    let cues = stored_cues(&pool, &alpha.id).await;
    assert_eq!(cues, [cue_row(1, 61.0, "Drop", "", "traktor")]);
    let memory = [
        memory_row(0.5, None, "", "", "traktor"),
        memory_row(90.0, Some(94.0), "Roll", "", "traktor"),
    ];
    assert_eq!(stored_memory(&pool, &alpha.id).await, memory);

    let r2 = commit_format(&pool, TRAKTOR_FORMAT, &nml, &[], &|_, _, _| {})
        .await
        .unwrap();
    assert_eq!(
        (
            r2.tracks_imported,
            r2.plays_added,
            r2.playlists_created,
            r2.playlists_already_imported
        ),
        (0, 0, 0, 1)
    );
    assert_eq!((r2.cues_stored, r2.memory_cues_stored), (0, 0));
    assert_eq!(stored_cues(&pool, &alpha.id).await, cues);
    assert_eq!(stored_memory(&pool, &alpha.id).await, memory);
    assert_eq!(by_title(&tracks(&pool).await, "Alpha").play_count, 4);
}

fn record(tag: &[u8; 4], body: &[u8]) -> Vec<u8> {
    let mut out = tag.to_vec();
    out.extend_from_slice(&(body.len() as u32).to_be_bytes());
    out.extend_from_slice(body);
    out
}

fn utf16(text: &str) -> Vec<u8> {
    text.encode_utf16().flat_map(u16::to_be_bytes).collect()
}

fn serato_track(path: &str, fields: &[(&[u8; 4], &str)]) -> Vec<u8> {
    let mut body = record(b"pfil", &utf16(path));
    for (tag, value) in fields {
        body.extend(record(tag, &utf16(value)));
    }
    record(b"otrk", &body)
}

fn serato_crate(paths: &[&str]) -> Vec<u8> {
    let mut out = record(b"vrsn", &utf16("1.0/Serato ScratchLive Crate"));
    out.extend(record(b"osrt", &record(b"tvcn", &utf16("song"))));
    for path in paths {
        out.extend(record(b"otrk", &record(b"ptrk", &utf16(path))));
    }
    out
}

/// A `Serato Markers2` GEOB payload: hot cue 0 at 1.5 s and a loop on pad 1.
fn markers2_geob() -> Vec<u8> {
    let mut cue = vec![0, 0];
    cue.extend(1500u32.to_be_bytes());
    cue.extend([0, 0xcc, 0, 0, 0, 0]);
    cue.extend(b"Intro\0");
    let mut looped = vec![0, 1];
    looped.extend(8000u32.to_be_bytes());
    looped.extend(12000u32.to_be_bytes());
    looped.extend([0xff, 0xff, 0xff, 0xff, 0, 0, 0x27, 0xaa, 0xe1, 0, 0]);
    looped.extend(b"Roll\0");
    let mut inner = vec![1, 1];
    for (name, data) in [
        (&b"COLOR"[..], &[0u8, 0xff, 0xff, 0xff][..]),
        (b"CUE", &cue),
        (b"LOOP", &looped),
    ] {
        inner.extend(name);
        inner.push(0);
        inner.extend((data.len() as u32).to_be_bytes());
        inner.extend(data);
    }
    inner.push(0);
    let encoded = base64::engine::general_purpose::STANDARD_NO_PAD.encode(&inner);
    let mut geob = vec![1, 1];
    for line in encoded.as_bytes().chunks(72) {
        geob.extend(line);
        geob.push(b'\n');
    }
    geob.extend([0; 16]);
    geob
}

#[test]
fn reads_serato_markers_from_both_tag_forms() {
    let expected = vec![
        ImportedCue {
            color: Some([0xcc, 0, 0]),
            ..hot(0, 1.5, "Intro")
        },
        ImportedCue {
            kind: ImportedCueKind::Loop,
            slot: Some(1),
            start_secs: 8.0,
            end_secs: Some(12.0),
            name: "Roll".into(),
            color: None,
        },
    ];
    assert_eq!(parse_serato_markers2(&markers2_geob()), expected);
    let mut body = b"application/octet-stream\0\0Serato Markers2\0".to_vec();
    body.extend(markers2_geob());
    let comment = base64::engine::general_purpose::STANDARD.encode(&body);
    assert_eq!(parse_serato_markers2_comment(&comment), expected);
    assert!(parse_serato_markers2(b"\x01\x01not base64!").is_empty());
    assert!(parse_serato_markers2(b"").is_empty());
}

/// Saves `markers2_geob()` as Serato's `GEOB` frame in the file's ID3v2 tag.
fn write_markers2(path: &Path) {
    use lofty::config::WriteOptions;
    use lofty::id3::v2::{BinaryFrame, Frame, FrameId, GeneralEncapsulatedObject, Id3v2Tag};
    use lofty::tag::TagExt;
    use lofty::TextEncoding;

    let object = GeneralEncapsulatedObject::new(
        TextEncoding::Latin1,
        Some("application/octet-stream".into()),
        Some(String::new()),
        Some("Serato Markers2".into()),
        markers2_geob(),
    );
    let mut tag = Id3v2Tag::new();
    tag.insert(Frame::Binary(BinaryFrame::new(
        FrameId::Valid("GEOB".into()),
        object.as_bytes(),
    )));
    tag.save_to_path(path, WriteOptions::default()).unwrap();
}

#[test]
fn reads_serato_cues_from_an_mp3_geob_frame() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("cued.mp3");
    std::fs::copy(
        concat!(
            env!("CARGO_MANIFEST_DIR"),
            "/src/local_library/fixtures/tone.mp3"
        ),
        &path,
    )
    .unwrap();
    assert!(read_serato_file_cues(&path).is_empty());
    write_markers2(&path);
    let cues = read_serato_file_cues(&path);
    assert_eq!(
        cues.iter()
            .map(|c| (c.kind, c.start_secs))
            .collect::<Vec<_>>(),
        [(ImportedCueKind::HotCue, 1.5), (ImportedCueKind::Loop, 8.0)]
    );
}

#[test]
fn serato_paths_start_at_the_drive_root() {
    assert_eq!(
        serato_crates::volume_base(Path::new("/Volumes/USB/_Serato_")),
        "/Volumes/USB/"
    );
    assert_eq!(
        serato_crates::volume_base(Path::new("/Users/me/Music/_Serato_")),
        "/"
    );
    let library = serato_crates::library_from(
        Some(&serato_track(
            "Users/me/Music/a.mp3",
            &[(b"tsng", "A"), (b"tbpm", "124.00"), (b"tlen", "05:01.50")],
        )),
        vec![(
            "Sets%%Friday".into(),
            serato_crate(&["Users/me/Music/a.mp3", "Users/me/Music/b.mp3"]),
        )],
        "/",
    );
    assert_eq!(
        library.tracks.len(),
        2,
        "a crate track missing from the database is still listed"
    );
    let a = &library.tracks[0];
    assert_eq!(
        (a.name.as_str(), a.bpm, a.total_time),
        ("A", Some(124.0), Some(301_500))
    );
    assert_eq!(
        a.location.as_deref().and_then(location_to_path).as_deref(),
        Some("/Users/me/Music/a.mp3")
    );
    let shape: Vec<(&str, bool, Vec<i64>)> = library
        .playlists
        .iter()
        .map(|p| (p.name.as_str(), p.folder, p.track_ids.clone()))
        .collect();
    assert_eq!(
        shape,
        [("Sets", true, vec![]), ("Friday", false, vec![1, 2])]
    );
}

#[tokio::test]
async fn serato_import_previews_commits_and_reimports_idempotently() {
    let pool = pool().await;
    let (_dir, music) = make_music();
    let relative = |name: &str| {
        music
            .join(name)
            .to_string_lossy()
            .trim_start_matches('/')
            .to_owned()
    };
    write_markers2(&music.join("Band/Alpha.wav"));
    let serato = tempfile::tempdir().unwrap();
    let serato = serato.path().join("_Serato_");
    std::fs::create_dir_all(serato.join("Subcrates")).unwrap();
    let mut database = record(b"vrsn", &utf16("2.0/Serato Scratch LIVE Database"));
    database.extend(serato_track(
        &relative("Band/Alpha.wav"),
        &[
            (b"tsng", "Alpha"),
            (b"tart", "Band"),
            (b"tgen", "Disco"),
            (b"tbpm", "118.5"),
        ],
    ));
    database.extend(serato_track(
        &relative("Band/Beta.wav"),
        &[(b"tsng", "Beta")],
    ));
    database.extend(serato_track(&relative("Gone.flac"), &[(b"tsng", "Gone")]));
    std::fs::write(serato.join("database V2"), database).unwrap();
    std::fs::write(
        serato.join("Subcrates/Gigs.crate"),
        serato_crate(&[&relative("Band/Beta.wav")]),
    )
    .unwrap();
    std::fs::write(
        serato.join("Subcrates/Gigs%%Club.crate"),
        serato_crate(&[&relative("Band/Alpha.wav"), &relative("Gone.flac")]),
    )
    .unwrap();

    let p = preview_format(&pool, SERATO_FORMAT, &serato.join("database V2"), &[])
        .await
        .unwrap();
    assert_eq!(
        (
            p.tracks,
            p.tracks_to_import,
            p.tracks_missing,
            p.playlists,
            p.playlist_entries
        ),
        (3, 2, 1, 2, 3)
    );
    assert!(tracks(&pool).await.is_empty(), "preview writes nothing");

    let r = commit_format(&pool, SERATO_FORMAT, &serato, &[], &|_, _, _| {})
        .await
        .unwrap();
    assert_eq!(
        (
            r.tracks_imported,
            r.bpm_applied,
            r.playlists_created,
            r.playlist_entries
        ),
        (2, 1, 2, 3)
    );
    let alpha = by_title(&tracks(&pool).await, "Alpha");
    assert_eq!(
        (alpha.artist.as_str(), alpha.genre.as_str(), alpha.bpm),
        ("Band", "Disco", Some(118.5))
    );
    let mut names: Vec<String> = list_playlists(&pool)
        .await
        .unwrap()
        .into_iter()
        .map(|p| p.name)
        .collect();
    names.sort();
    assert_eq!(names, ["Gigs", "Gigs / Club"]);

    assert_eq!(
        (r.cues_stored, r.memory_cues_stored, r.cues_skipped),
        (1, 1, 0)
    );
    assert_eq!(
        stored_memory(&pool, &alpha.id).await,
        [memory_row(8.0, Some(12.0), "Roll", "", "serato")]
    );
    assert_eq!(
        stored_cues(&pool, &alpha.id).await,
        [cue_row(0, 1.5, "Intro", "#cc0000", "serato")]
    );

    let r2 = commit_format(&pool, SERATO_FORMAT, &serato, &[], &|_, _, _| {})
        .await
        .unwrap();
    assert_eq!(
        (
            r2.tracks_imported,
            r2.playlists_created,
            r2.playlists_already_imported,
            r2.fields_filled
        ),
        (0, 0, 2, 0)
    );
    assert_eq!((r2.cues_stored, r2.memory_cues_stored), (0, 0));
    assert_eq!(
        stored_cues(&pool, &alpha.id).await,
        [cue_row(0, 1.5, "Intro", "#cc0000", "serato")]
    );
    assert_eq!(stored_memory(&pool, &alpha.id).await.len(), 1);
}
