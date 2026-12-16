use std::path::{Path, PathBuf};

use super::convert::{convert_file, ffmpeg_path, targets_for, ConvertTarget, Source};
use super::test_support::write_wav;

fn decoded_shape(path: &Path) -> (u32, usize, usize) {
    let source = Source::open(path).unwrap();
    let (rate, channels) = (source.sample_rate, source.channels);
    let mut frames = 0usize;
    source
        .for_each(|chunk| {
            frames += chunk.len() / channels;
            Ok(())
        })
        .unwrap();
    (rate, channels, frames)
}

fn wav_in(dir: &tempfile::TempDir) -> PathBuf {
    let path = dir.path().join("Song.wav");
    write_wav(&path, "Song", "Artist");
    path
}

#[test]
fn wav_is_offered_flac_mp3_and_aac() {
    assert_eq!(
        targets_for("wav"),
        vec![ConvertTarget::Flac, ConvertTarget::Mp3, ConvertTarget::Aac]
    );
    assert_eq!(targets_for("aiff"), targets_for("wav"));
    assert_eq!(targets_for("WAV"), targets_for("wav"));
}

#[test]
fn flac_is_offered_mp3_and_aac_only() {
    assert_eq!(
        targets_for("flac"),
        vec![ConvertTarget::Mp3, ConvertTarget::Aac]
    );
}

#[test]
fn lossy_sources_offer_nothing() {
    for format in ["mp3", "aac", "m4a", "ogg"] {
        assert!(targets_for(format).is_empty(), "{format}");
    }
}

#[test]
fn flac_keeps_rate_length_and_tags() {
    let dir = tempfile::tempdir().unwrap();
    let source = wav_in(&dir);
    let out = convert_file(&source, ConvertTarget::Flac).unwrap();
    assert_eq!(out.file_name().unwrap(), "Song.flac");
    assert_eq!(decoded_shape(&out), (44_100, 1, 4_410));
    let tagged = lofty::read_from_path(&out).unwrap();
    use lofty::prelude::*;
    assert_eq!(
        tagged.primary_tag().and_then(|t| t.title()).as_deref(),
        Some("Song")
    );
    assert_eq!(
        tagged.primary_tag().and_then(|t| t.artist()).as_deref(),
        Some("Artist")
    );
}

#[test]
fn mp3_is_320_kbps_and_keeps_tags() {
    let dir = tempfile::tempdir().unwrap();
    let source = wav_in(&dir);
    let out = convert_file(&source, ConvertTarget::Mp3).unwrap();
    let (rate, channels, frames) = decoded_shape(&out);
    assert_eq!((rate, channels), (44_100, 1));
    assert!((4_000..=5_000).contains(&frames), "{frames}");
    use lofty::prelude::*;
    let tagged = lofty::read_from_path(&out).unwrap();
    assert_eq!(
        tagged.primary_tag().and_then(|t| t.title()).as_deref(),
        Some("Song")
    );
    let bitrate = tagged.properties().audio_bitrate();
    assert_eq!(bitrate, Some(320));
}

#[test]
fn converted_name_avoids_overwriting_an_existing_file() {
    let dir = tempfile::tempdir().unwrap();
    let source = wav_in(&dir);
    let first = convert_file(&source, ConvertTarget::Flac).unwrap();
    let second = convert_file(&source, ConvertTarget::Flac).unwrap();
    assert_eq!(first.file_name().unwrap(), "Song.flac");
    assert_eq!(second.file_name().unwrap(), "Song (2).flac");
}

#[test]
fn aac_is_written_when_ffmpeg_is_installed() {
    if ffmpeg_path().is_none() {
        return;
    }
    let dir = tempfile::tempdir().unwrap();
    let source = wav_in(&dir);
    let out = convert_file(&source, ConvertTarget::Aac).unwrap();
    let (rate, channels, frames) = decoded_shape(&out);
    assert_eq!((rate, channels), (44_100, 1));
    assert!(frames > 4_000, "{frames}");
}
