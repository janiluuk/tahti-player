//! Cue points read from DJ software (Rekordbox, Traktor, Serato) during a
//! library import, and the one place an import hands them to the catalog.

use std::path::Path;

use base64::alphabet::STANDARD;
use base64::engine::general_purpose::{GeneralPurpose, GeneralPurposeConfig};
use base64::engine::DecodePaddingMode;
use base64::Engine;
use sqlx::SqliteConnection;

use super::hot_cues::{normalize, write_hot_cues, CueWrite, HotCue, SLOTS};
use super::memory_cues::{add_memory_cues, MemoryCue};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ImportedCueKind {
    HotCue,
    /// A cue without a pad (Rekordbox memory cue, Traktor cue or load marker
    /// without a hot-cue slot).
    MemoryCue,
    Loop,
}

#[derive(Debug, Clone, PartialEq)]
pub struct ImportedCue {
    pub kind: ImportedCueKind,
    /// Zero-based pad number for hot cues (and saved loops on a pad).
    pub slot: Option<u32>,
    pub start_secs: f64,
    /// Loops only.
    pub end_secs: Option<f64>,
    pub name: String,
    pub color: Option<[u8; 3]>,
}

/// What happened to one track's imported cues.
#[derive(Debug, Default, Clone, Copy, PartialEq, Eq)]
pub struct StoredCues {
    /// Written into an empty hot-cue slot.
    pub stored: usize,
    /// Memory cues and saved loops written (positions the track did not have yet).
    pub memory_stored: usize,
    /// Pads past H, unusable positions, loops without an end and repeats of a
    /// slot; never stored.
    pub skipped: usize,
}

fn color_hex(color: Option<[u8; 3]>) -> String {
    color
        .map(|[r, g, b]| format!("#{r:02x}{g:02x}{b:02x}"))
        .unwrap_or_default()
}

/// Hands the cues of one catalog track to the cue stores.
///
/// Every import format routes its cues through here and nowhere else. Hot
/// cues on pads 0-7 fill empty slots only (`CueWrite::FillEmptySlots`), so
/// cues set in Tahti win. Memory cues and loops (with or without a pad) go to
/// `memory_cues`, which keeps one cue per position. Running the same import
/// again writes nothing. `source` names the app (`rekordbox`).
pub(super) async fn store_imported_cues(
    conn: &mut SqliteConnection,
    track_id: &str,
    cues: &[ImportedCue],
    source: &str,
) -> Result<StoredCues, String> {
    let mut counts = StoredCues::default();
    let mut hot: Vec<HotCue> = Vec::new();
    let mut memory: Vec<MemoryCue> = Vec::new();
    for cue in cues {
        if cue.kind != ImportedCueKind::HotCue {
            let loop_end = match (cue.kind, cue.end_secs) {
                (ImportedCueKind::Loop, None) => None,
                (ImportedCueKind::Loop, end) => Some(end),
                _ => Some(None),
            };
            let candidate = loop_end.map(|loop_end| MemoryCue {
                id: 0,
                position: cue.start_secs,
                loop_end,
                label: cue.name.clone(),
                color: color_hex(cue.color),
                source: source.to_owned(),
            });
            match candidate.as_ref().map(super::memory_cues::normalize) {
                Some(Ok(valid)) => memory.push(valid),
                _ => counts.skipped += 1,
            }
            continue;
        }
        let Some(slot) = cue.slot.map(i64::from).filter(|&slot| slot < SLOTS) else {
            counts.skipped += 1;
            continue;
        };
        let candidate = HotCue {
            slot,
            position: cue.start_secs,
            label: cue.name.clone(),
            color: color_hex(cue.color),
            source: source.to_owned(),
        };
        if hot.iter().any(|c| c.slot == slot) || normalize(&candidate).is_err() {
            counts.skipped += 1;
            continue;
        }
        hot.push(candidate);
    }
    if !hot.is_empty() {
        counts.stored = write_hot_cues(conn, track_id, &hot, CueWrite::FillEmptySlots).await?;
    }
    if !memory.is_empty() {
        counts.memory_stored = add_memory_cues(conn, track_id, &memory).await?;
    }
    Ok(counts)
}

fn lenient_base64() -> GeneralPurpose {
    GeneralPurpose::new(
        &STANDARD,
        GeneralPurposeConfig::new().with_decode_padding_mode(DecodePaddingMode::Indifferent),
    )
}

/// Decodes Serato's base64, which wraps lines and may end on a lone sextet
/// (a length of 1 mod 4) that a strict decoder rejects.
fn serato_base64(text: &[u8]) -> Option<Vec<u8>> {
    let end = text.iter().position(|&b| b == 0).unwrap_or(text.len());
    let mut clean: Vec<u8> = text[..end]
        .iter()
        .copied()
        .filter(|b| !b.is_ascii_whitespace())
        .collect();
    if clean.len() % 4 == 1 {
        clean.push(b'A');
    }
    lenient_base64().decode(clean).ok()
}

fn cstr(data: &[u8]) -> (String, &[u8]) {
    let end = data.iter().position(|&b| b == 0).unwrap_or(data.len());
    let text = String::from_utf8_lossy(&data[..end]).into_owned();
    (text, data.get(end + 1..).unwrap_or(&[]))
}

fn be_u32(data: &[u8], at: usize) -> Option<u32> {
    data.get(at..at + 4)
        .map(|b| u32::from_be_bytes([b[0], b[1], b[2], b[3]]))
}

fn serato_entry(kind: &str, data: &[u8]) -> Option<ImportedCue> {
    match kind {
        "CUE" => {
            let slot = *data.get(1)? as u32;
            let start = be_u32(data, 2)?;
            let color = data.get(7..10).map(|c| [c[0], c[1], c[2]]);
            let (name, _) = cstr(data.get(12..).unwrap_or(&[]));
            Some(ImportedCue {
                kind: ImportedCueKind::HotCue,
                slot: Some(slot),
                start_secs: start as f64 / 1000.0,
                end_secs: None,
                name,
                color,
            })
        }
        "LOOP" => {
            let slot = *data.get(1)? as u32;
            let (start, end) = (be_u32(data, 2)?, be_u32(data, 6)?);
            let (name, _) = cstr(data.get(21..).unwrap_or(&[]));
            Some(ImportedCue {
                kind: ImportedCueKind::Loop,
                slot: Some(slot),
                start_secs: start as f64 / 1000.0,
                end_secs: Some(end as f64 / 1000.0),
                name,
                color: None,
            })
        }
        _ => None,
    }
}

/// Cues and loops from the payload of a `Serato Markers2` GEOB frame
/// (a `0x01 0x01` header, then base64 of a `0x01 0x01` header and
/// `NAME\0 | u32 length | data` entries).
pub fn parse_serato_markers2(geob: &[u8]) -> Vec<ImportedCue> {
    let Some(text) = geob.strip_prefix(&[1, 1]) else {
        return Vec::new();
    };
    let Some(decoded) = serato_base64(text) else {
        return Vec::new();
    };
    let Some(mut rest) = decoded.strip_prefix(&[1, 1]) else {
        return Vec::new();
    };
    let mut cues = Vec::new();
    while !rest.is_empty() && rest[0] != 0 {
        let (kind, after) = cstr(rest);
        let Some(len) = be_u32(after, 0).map(|n| n as usize) else {
            break;
        };
        let Some(data) = after.get(4..4 + len) else {
            break;
        };
        cues.extend(serato_entry(&kind, data));
        rest = &after[4 + len..];
    }
    cues
}

/// The FLAC / Ogg form: a `SERATO_MARKERS_V2` comment holding base64 of the
/// whole GEOB frame body (mime type, file name, description, payload).
pub fn parse_serato_markers2_comment(value: &str) -> Vec<ImportedCue> {
    const DESCRIPTION: &[u8] = b"Serato Markers2\0";
    let Some(body) = serato_base64(value.as_bytes()) else {
        return Vec::new();
    };
    match body
        .windows(DESCRIPTION.len())
        .position(|w| w == DESCRIPTION)
    {
        Some(at) => parse_serato_markers2(&body[at + DESCRIPTION.len()..]),
        None => Vec::new(),
    }
}

/// Serato keeps cues inside the audio file's own tags. Unreadable files and
/// formats without a known Serato tag give no cues.
pub fn read_serato_file_cues(path: &Path) -> Vec<ImportedCue> {
    use lofty::config::ParseOptions;
    use lofty::file::AudioFile;
    use lofty::id3::v2::{Frame, GeneralEncapsulatedObject, Id3v2Tag};

    let ext = path
        .extension()
        .map(|e| e.to_string_lossy().to_ascii_lowercase())
        .unwrap_or_default();
    let Ok(mut file) = std::fs::File::open(path) else {
        return Vec::new();
    };
    let options = ParseOptions::new().read_properties(false);
    let from_id3 = |tag: Option<&Id3v2Tag>| -> Vec<ImportedCue> {
        let Some(tag) = tag else { return Vec::new() };
        for frame in tag.clone() {
            let Frame::Binary(binary) = frame else {
                continue;
            };
            if binary.id().as_str() != "GEOB" {
                continue;
            }
            let Ok(object) = GeneralEncapsulatedObject::parse(&binary.data, binary.flags()) else {
                continue;
            };
            if object.descriptor.as_deref() == Some("Serato Markers2") {
                return parse_serato_markers2(&object.data);
            }
        }
        Vec::new()
    };
    match ext.as_str() {
        "mp3" => lofty::mpeg::MpegFile::read_from(&mut file, options)
            .map(|f| from_id3(f.id3v2()))
            .unwrap_or_default(),
        "aif" | "aiff" => lofty::iff::aiff::AiffFile::read_from(&mut file, options)
            .map(|f| from_id3(f.id3v2()))
            .unwrap_or_default(),
        "wav" => lofty::iff::wav::WavFile::read_from(&mut file, options)
            .map(|f| from_id3(f.id3v2()))
            .unwrap_or_default(),
        "flac" => lofty::flac::FlacFile::read_from(&mut file, options)
            .ok()
            .and_then(|f| {
                f.vorbis_comments()
                    .and_then(|c| c.get("SERATO_MARKERS_V2"))
                    .map(parse_serato_markers2_comment)
            })
            .unwrap_or_default(),
        _ => Vec::new(),
    }
}
