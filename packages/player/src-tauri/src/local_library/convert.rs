//! Converting a library track to a lower-tier format, plus its Tauri commands.
//!
//! The tier rule matches the web app (`lib/audioConversion.ts`): uncompressed
//! (`wav`, `aiff`) > lossless compressed (`flac`) > lossy (everything else).
//! Only targets below the source's tier are offered. Decoding streams through
//! symphonia; MP3 and AAC encode as they go, FLAC gathers its 24-bit samples
//! first because flacenc takes the whole buffer at once.

use super::*;
use std::fs::File;
use std::io::{BufWriter, Write};
use std::process::Command;
use symphonia::core::audio::SampleBuffer;
use symphonia::core::codecs::{Decoder as AudioDecoder, DecoderOptions};
use symphonia::core::errors::Error as SymphoniaError;
use symphonia::core::formats::{FormatOptions, FormatReader};
use symphonia::core::io::MediaSourceStream;
use symphonia::core::meta::MetadataOptions;
use symphonia::core::probe::Hint;

use flacenc::error::Verify;

const AAC_BITRATE: &str = "256k";
const FLUSH_RESERVE: usize = 7_200;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, specta::Type)]
#[serde(rename_all = "lowercase")]
pub enum ConvertTarget {
    Flac,
    Mp3,
    Aac,
}

impl ConvertTarget {
    fn tier(self) -> u8 {
        match self {
            Self::Flac => 2,
            Self::Mp3 | Self::Aac => 1,
        }
    }

    fn extension(self) -> &'static str {
        match self {
            Self::Flac => "flac",
            Self::Mp3 => "mp3",
            Self::Aac => "aac",
        }
    }
}

#[derive(Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct ConvertCapabilities {
    pub aac: bool,
}

#[derive(Serialize, specta::Type)]
#[serde(rename_all = "camelCase")]
pub struct ConvertResult {
    pub path: String,
    #[specta(type = specta_typescript::Number<usize>)]
    pub imported: usize,
}

fn source_tier(format: &str) -> u8 {
    match format {
        "wav" | "aif" | "aiff" => 3,
        "flac" => 2,
        _ => 1,
    }
}

pub fn targets_for(format: &str) -> Vec<ConvertTarget> {
    let tier = source_tier(&format.to_ascii_lowercase());
    [ConvertTarget::Flac, ConvertTarget::Mp3, ConvertTarget::Aac]
        .into_iter()
        .filter(|target| target.tier() < tier)
        .collect()
}

pub(crate) fn ffmpeg_path() -> Option<PathBuf> {
    let name = if cfg!(windows) {
        "ffmpeg.exe"
    } else {
        "ffmpeg"
    };
    let mut dirs: Vec<PathBuf> = std::env::var_os("PATH")
        .map(|path| std::env::split_paths(&path).collect())
        .unwrap_or_default();
    dirs.extend(["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"].map(PathBuf::from));
    dirs.into_iter()
        .map(|dir| dir.join(name))
        .find(|candidate| candidate.is_file())
}

pub(crate) struct Source {
    format: Box<dyn FormatReader>,
    decoder: Box<dyn AudioDecoder>,
    track_id: u32,
    pub(crate) channels: usize,
    pub(crate) sample_rate: u32,
}

impl Source {
    pub(crate) fn open(path: &Path) -> Result<Self, String> {
        let file = File::open(path).map_err(|e| e.to_string())?;
        let mut hint = Hint::new();
        if let Some(ext) = path.extension().and_then(|e| e.to_str()) {
            hint.with_extension(&super::metadata::detect_format(path, ext));
        }
        let stream = MediaSourceStream::new(Box::new(file), Default::default());
        let format = symphonia::default::get_probe()
            .format(
                &hint,
                stream,
                &FormatOptions::default(),
                &MetadataOptions::default(),
            )
            .map_err(|e| format!("Unsupported audio: {e}"))?
            .format;
        let track = format
            .default_track()
            .ok_or_else(|| "No audio track".to_owned())?;
        let (track_id, params) = (track.id, track.codec_params.clone());
        let decoder = symphonia::default::get_codecs()
            .make(&params, &DecoderOptions::default())
            .map_err(|e| format!("Unsupported encoding: {e}"))?;
        let sample_rate = params
            .sample_rate
            .ok_or_else(|| "Unknown sample rate".to_owned())?;
        let channels = params.channels.map(|c| c.count()).unwrap_or(2).max(1);
        Ok(Self {
            format,
            decoder,
            track_id,
            channels,
            sample_rate,
        })
    }

    pub(crate) fn for_each(
        mut self,
        mut each: impl FnMut(&[f32]) -> Result<(), String>,
    ) -> Result<(), String> {
        let mut buffer: Option<SampleBuffer<f32>> = None;
        let mut decoded_any = false;
        loop {
            let packet = match self.format.next_packet() {
                Ok(packet) => packet,
                Err(SymphoniaError::IoError(e))
                    if e.kind() == std::io::ErrorKind::UnexpectedEof =>
                {
                    break
                }
                Err(SymphoniaError::ResetRequired) => break,
                Err(e) => return Err(e.to_string()),
            };
            if packet.track_id() != self.track_id {
                continue;
            }
            match self.decoder.decode(&packet) {
                Ok(audio) => {
                    let spec = *audio.spec();
                    if spec.channels.count() != self.channels {
                        continue;
                    }
                    let capacity = audio.capacity() as u64;
                    let buf =
                        buffer.get_or_insert_with(|| SampleBuffer::<f32>::new(capacity, spec));
                    if buf.capacity() < audio.frames() * spec.channels.count() {
                        *buf = SampleBuffer::<f32>::new(capacity, spec);
                    }
                    buf.copy_interleaved_ref(audio);
                    each(buf.samples())?;
                    decoded_any = true;
                }
                Err(SymphoniaError::DecodeError(_)) => continue,
                Err(e) => return Err(e.to_string()),
            }
        }
        if decoded_any {
            Ok(())
        } else {
            Err("No decodable audio".to_owned())
        }
    }
}

fn to_i16(sample: f32) -> i16 {
    (sample.clamp(-1.0, 1.0) * 32767.0).round() as i16
}

fn to_i24(sample: f32) -> i32 {
    (sample.clamp(-1.0, 1.0) as f64 * 8_388_607.0).round() as i32
}

fn encode_flac(source: &Path, out: &Path) -> Result<(), String> {
    let src = Source::open(source)?;
    if src.channels > 8 {
        return Err("FLAC supports up to eight channels".to_owned());
    }
    let (channels, sample_rate) = (src.channels, src.sample_rate);
    let mut samples: Vec<i32> = Vec::new();
    src.for_each(|chunk| {
        samples.extend(chunk.iter().map(|sample| to_i24(*sample)));
        Ok(())
    })?;
    let config = flacenc::config::Encoder::default()
        .into_verified()
        .map_err(|_| "Invalid FLAC encoder configuration".to_owned())?;
    let block_size = config.block_size;
    let memory =
        flacenc::source::MemSource::from_samples(&samples, channels, 24, sample_rate as usize);
    let stream = flacenc::encode_with_fixed_block_size(&config, memory, block_size)
        .map_err(|_| "FLAC encoding failed".to_owned())?;
    let mut sink = flacenc::bitsink::ByteSink::new();
    flacenc::component::BitRepr::write(&stream, &mut sink)
        .map_err(|_| "FLAC encoding failed".to_owned())?;
    let stream_info_end = 4 + 4 + 34;
    let mut bytes = sink.as_slice().to_vec();
    if bytes.len() < stream_info_end || bytes[4] & 0x80 == 0 {
        return Err("FLAC encoding failed".to_owned());
    }
    bytes[4] &= 0x7F;
    let max_block: [u8; 2] = [bytes[10], bytes[11]];
    bytes[8..10].copy_from_slice(&max_block);
    bytes.splice(stream_info_end..stream_info_end, [0x81, 0, 0, 0]);
    std::fs::write(out, bytes).map_err(|e| e.to_string())
}

fn encode_mp3(source: &Path, out: &Path) -> Result<(), String> {
    use mp3lame_encoder::{
        max_required_buffer_size, Bitrate, Builder, DualPcm, FlushNoGap, MonoPcm, Quality,
    };

    let src = Source::open(source)?;
    if src.channels > 2 {
        return Err("MP3 supports one or two channels".to_owned());
    }
    let (channels, sample_rate) = (src.channels, src.sample_rate);
    let lame_error = |e: &dyn std::fmt::Display| format!("MP3 encoding failed: {e}");
    let mut builder = Builder::new().ok_or_else(|| "Could not start the MP3 encoder".to_owned())?;
    builder
        .set_num_channels(channels as u8)
        .map_err(|e| lame_error(&e))?;
    builder
        .set_sample_rate(sample_rate)
        .map_err(|e| lame_error(&e))?;
    builder
        .set_brate(Bitrate::Kbps320)
        .map_err(|e| lame_error(&e))?;
    builder
        .set_quality(Quality::Best)
        .map_err(|e| lame_error(&e))?;
    let mut encoder = builder.build().map_err(|e| lame_error(&e))?;

    let mut file = BufWriter::new(File::create(out).map_err(|e| e.to_string())?);
    let mut bytes = Vec::new();
    src.for_each(|chunk| {
        let pcm: Vec<i16> = chunk.iter().map(|sample| to_i16(*sample)).collect();
        bytes.clear();
        bytes.reserve(max_required_buffer_size(pcm.len() / channels));
        if channels == 1 {
            encoder
                .encode_to_vec(MonoPcm(&pcm), &mut bytes)
                .map_err(|e| lame_error(&e))?;
        } else {
            let (left, right): (Vec<i16>, Vec<i16>) = pcm
                .chunks_exact(2)
                .map(|frame| (frame[0], frame[1]))
                .unzip();
            encoder
                .encode_to_vec(
                    DualPcm {
                        left: &left,
                        right: &right,
                    },
                    &mut bytes,
                )
                .map_err(|e| lame_error(&e))?;
        }
        file.write_all(&bytes).map_err(|e| e.to_string())
    })?;
    bytes.clear();
    bytes.reserve(FLUSH_RESERVE);
    encoder
        .flush_to_vec::<FlushNoGap>(&mut bytes)
        .map_err(|e| lame_error(&e))?;
    file.write_all(&bytes).map_err(|e| e.to_string())?;
    file.flush().map_err(|e| e.to_string())
}

fn encode_aac(source: &Path, out: &Path) -> Result<(), String> {
    let ffmpeg = ffmpeg_path().ok_or_else(|| "AAC needs ffmpeg installed".to_owned())?;
    let src = Source::open(source)?;
    let temp = tempfile::Builder::new()
        .suffix(".wav")
        .tempfile()
        .map_err(|e| e.to_string())?;
    let spec = hound::WavSpec {
        channels: src.channels as u16,
        sample_rate: src.sample_rate,
        bits_per_sample: 16,
        sample_format: hound::SampleFormat::Int,
    };
    let mut writer = hound::WavWriter::create(temp.path(), spec).map_err(|e| e.to_string())?;
    src.for_each(|chunk| {
        for sample in chunk {
            writer
                .write_sample(to_i16(*sample))
                .map_err(|e| e.to_string())?;
        }
        Ok(())
    })?;
    writer.finalize().map_err(|e| e.to_string())?;
    let status = Command::new(ffmpeg)
        .args(["-hide_banner", "-loglevel", "error", "-y", "-i"])
        .arg(temp.path())
        .args(["-c:a", "aac", "-b:a", AAC_BITRATE, "-f", "adts"])
        .arg(out)
        .status()
        .map_err(|e| e.to_string())?;
    if status.success() {
        Ok(())
    } else {
        Err("ffmpeg could not encode the AAC file".to_owned())
    }
}

fn copy_tags(source: &Path, out: &Path) -> Result<(), String> {
    use lofty::config::WriteOptions;
    use lofty::file::{AudioFile, TaggedFileExt};
    use lofty::tag::Tag;

    let input = lofty::read_from_path(source).map_err(|e| e.to_string())?;
    let Some(tag) = input.primary_tag().or_else(|| input.first_tag()) else {
        return Ok(());
    };
    let mut output = lofty::read_from_path(out).map_err(|e| e.to_string())?;
    let mut copy = Tag::new(output.primary_tag_type());
    for item in tag.items() {
        copy.insert(item.clone());
    }
    for picture in tag.pictures() {
        copy.push_picture(picture.clone());
    }
    output.insert_tag(copy);
    output
        .save_to_path(out, WriteOptions::default())
        .map_err(|e| e.to_string())
}

fn unique_output_path(source: &Path, extension: &str) -> PathBuf {
    let dir = source.parent().unwrap_or_else(|| Path::new("."));
    let stem = source
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("track");
    let first = dir.join(format!("{stem}.{extension}"));
    if !first.exists() {
        return first;
    }
    (2..)
        .map(|n| dir.join(format!("{stem} ({n}).{extension}")))
        .find(|candidate| !candidate.exists())
        .unwrap_or(first)
}

pub fn convert_file(source: &Path, target: ConvertTarget) -> Result<PathBuf, String> {
    let out = unique_output_path(source, target.extension());
    let encoded = match target {
        ConvertTarget::Flac => encode_flac(source, &out),
        ConvertTarget::Mp3 => encode_mp3(source, &out),
        ConvertTarget::Aac => encode_aac(source, &out),
    };
    if let Err(error) = encoded {
        let _ = std::fs::remove_file(&out);
        return Err(error);
    }
    if target != ConvertTarget::Aac {
        if let Err(error) = copy_tags(source, &out) {
            log::warn!("Converted file kept without tags: {error}");
        }
    }
    Ok(out)
}

#[tauri::command]
#[specta::specta]
pub fn library_convert_capabilities() -> ConvertCapabilities {
    ConvertCapabilities {
        aac: ffmpeg_path().is_some(),
    }
}

#[tauri::command]
#[specta::specta]
pub async fn library_convert_track(
    app: tauri::AppHandle,
    id: String,
    target: ConvertTarget,
) -> Result<ConvertResult, String> {
    let pool = pool(&app).await?;
    let format = sqlx::query_scalar::<_, String>("SELECT format FROM library_tracks WHERE id=?")
        .bind(&id)
        .fetch_optional(&pool)
        .await
        .map_err(|err| err.to_string())?
        .ok_or("Track is not in the library")?;
    if !targets_for(&format).contains(&target) {
        return Err(format!("A {format} track is not converted to {target:?}"));
    }
    let source = resolve_path(&pool, &id).await?;
    let output = tokio::task::spawn_blocking(move || convert_file(Path::new(&source), target))
        .await
        .map_err(|err| err.to_string())??;
    let imported = import::import_paths(&pool, vec![output.clone()])
        .await
        .imported;
    Ok(ConvertResult {
        path: output.to_string_lossy().into_owned(),
        imported,
    })
}
