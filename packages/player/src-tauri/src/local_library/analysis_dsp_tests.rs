use super::*;

const RATE: u32 = 44_100;

fn run(analyzer: &mut Analyzer, samples: &[f32]) {
    for chunk in samples.chunks(4096 * analyzer.channels) {
        analyzer.push(chunk);
    }
}

fn stereo(mono: &[f32]) -> Vec<f32> {
    mono.iter().flat_map(|&s| [s, s]).collect()
}

fn sine(freq: f64, amp: f32, seconds: f64) -> Vec<f32> {
    (0..(seconds * f64::from(RATE)) as usize)
        .map(|i| amp * (2.0 * PI * freq * i as f64 / f64::from(RATE)).sin() as f32)
        .collect()
}

#[test]
fn loudness_matches_the_bs1770_sine_calibration() {
    // BS.1770 calibration: a 997 Hz sine at 0 dBFS in ONE channel reads -3.01
    // LUFS, so the same sine in both channels reads 0 LUFS; at 0.1 (-20 dB): -20.
    let mut a = Analyzer::new(RATE, 2, 0);
    run(&mut a, &stereo(&sine(997.0, 0.1, 10.0)));
    let result = a.finish();
    let lufs = result.loudness_lufs.unwrap();
    assert!((lufs - -20.0).abs() < 0.1, "got {lufs}");
    let peak = result.true_peak_dbtp.unwrap();
    assert!((peak - -20.0).abs() < 0.5, "got {peak}");
}

#[test]
fn silence_has_no_loudness_and_flat_peaks() {
    let mut a = Analyzer::new(RATE, 2, 0);
    run(&mut a, &vec![0.0; 44_100 * 2 * 3]);
    let result = a.finish();
    assert_eq!(result.loudness_lufs, None);
    assert_eq!(result.true_peak_dbtp, None);
    assert_eq!(result.peaks.len(), PEAK_BUCKETS);
    assert!(result.peaks.iter().all(|&p| p == 0));
    assert!(result.bpm.is_none() && result.key.is_none());
}

#[test]
fn quiet_material_below_the_absolute_gate_is_not_reported() {
    let mut a = Analyzer::new(RATE, 1, 0);
    run(&mut a, &sine(997.0, 0.00001, 5.0));
    assert_eq!(a.finish().loudness_lufs, None);
}

#[test]
fn waveform_peaks_follow_the_amplitude_over_time() {
    let mut samples = sine(440.0, 0.25, 5.0);
    samples.extend(sine(440.0, 1.0, 5.0));
    let mut a = Analyzer::new(RATE, 1, 0);
    run(&mut a, &samples);
    let peaks = a.finish().peaks;
    assert!(peaks[10] > 55 && peaks[10] < 72, "{}", peaks[10]);
    assert!(peaks[390] > 245, "{}", peaks[390]);
}

#[test]
fn true_peak_sees_inter_sample_overshoot() {
    // A sine at a quarter of the sample rate, phase-shifted so no sample
    // lands on the crest: sample peak ~0.707, true peak 1.0 (~0 dBTP).
    let samples: Vec<f32> = (0..RATE as usize * 2)
        .map(|i| {
            (2.0 * PI * f64::from(RATE) / 4.0 * i as f64 / f64::from(RATE) + PI / 4.0).sin() as f32
        })
        .collect();
    let mut a = Analyzer::new(RATE, 1, 0);
    run(&mut a, &samples);
    let peak = a.finish().true_peak_dbtp.unwrap();
    assert!(
        peak > -1.2,
        "true peak {peak} dBTP should exceed the -3 dB sample peak"
    );
}

fn click_track(bpm: f64, seconds: f64) -> Vec<f32> {
    let total = (seconds * f64::from(RATE)) as usize;
    let mut out = vec![0f32; total];
    let beat = 60.0 / bpm * f64::from(RATE);
    let mut n = 0.0;
    while (n as usize) < total {
        let start = n as usize;
        for i in 0..4000.min(total - start) {
            let t = i as f64 / f64::from(RATE);
            let kick = (2.0 * PI * 55.0 * t).sin() * (-t * 35.0).exp();
            out[start + i] += (0.8 * kick) as f32;
        }
        n += beat;
    }
    out
}

#[test]
fn tempo_of_a_steady_kick_is_found_within_a_bpm_or_two() {
    for bpm in [100.0, 120.0, 128.0, 140.0] {
        let mut a = Analyzer::new(RATE, 1, 0);
        run(&mut a, &click_track(bpm, 40.0));
        let estimate = a
            .finish()
            .bpm
            .unwrap_or_else(|| panic!("no estimate for {bpm}"));
        assert!(
            (estimate.value - bpm).abs() < 2.0,
            "{bpm}: got {}",
            estimate.value
        );
        assert!(
            estimate.confidence > 0.3,
            "{bpm}: confidence {}",
            estimate.confidence
        );
    }
}

#[test]
fn the_first_beat_lands_on_the_first_kick_after_a_lead_in() {
    for (bpm, lead) in [(120.0, 0.25), (128.0, 1.37), (100.0, 0.0)] {
        let mut samples = vec![0f32; (lead * f64::from(RATE)) as usize];
        samples.extend(click_track(bpm, 40.0));
        let mut a = Analyzer::new(RATE, 1, 0);
        run(&mut a, &samples);
        let first = a
            .finish()
            .first_beat
            .unwrap_or_else(|| panic!("no first beat for {bpm}"));
        assert!(
            (first - lead).abs() <= 0.02,
            "{bpm} BPM, lead {lead}: got {first}"
        );
    }
}

#[test]
fn energy_rises_with_level_and_density_and_silence_has_none() {
    let energy = |samples: &[f32]| {
        let mut a = Analyzer::new(RATE, 1, 0);
        run(&mut a, samples);
        a.finish().energy
    };
    assert_eq!(energy(&vec![0f32; RATE as usize * 10]), None);
    let calm = energy(&sine(220.0, 0.05, 30.0)).unwrap();
    // A kick on every beat and a noisy hat on every eighth over a sustained chord.
    let pad: Vec<f32> = sine(220.0, 0.25, 30.0)
        .iter()
        .zip(sine(330.0, 0.25, 30.0))
        .map(|(a, b)| a + b)
        .collect();
    let mut busy: Vec<f32> = click_track(128.0, 30.0)
        .iter()
        .zip(&pad)
        .map(|(a, b)| a + b)
        .collect();
    let eighth = (60.0 / 128.0 / 2.0 * f64::from(RATE)) as usize;
    let mut seed = 1u32;
    for start in (0..busy.len()).step_by(eighth) {
        for i in 0..1500.min(busy.len() - start) {
            seed = seed.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
            let noise = (seed >> 9) as f32 / (1u32 << 23) as f32 - 1.0;
            busy[start + i] += 0.4 * noise * (-(i as f32) / 300.0).exp();
        }
    }
    let busy = energy(&busy).unwrap();
    assert!((1..=10).contains(&calm) && (1..=10).contains(&busy));
    assert!(calm <= 3, "calm sine got {calm}");
    assert!(busy >= 6, "busy beat got {busy}");
}

#[test]
fn too_short_or_beatless_audio_gets_no_tempo() {
    let mut a = Analyzer::new(RATE, 1, 0);
    run(&mut a, &click_track(120.0, 3.0));
    assert!(a.finish().bpm.is_none());
}

fn chord(notes: &[(f64, f32)], seconds: f64) -> Vec<f32> {
    (0..(seconds * f64::from(RATE)) as usize)
        .map(|i| {
            let t = i as f64 / f64::from(RATE);
            notes
                .iter()
                .map(|&(f, a)| {
                    let harmonics: f64 = (1..=3)
                        .map(|h| (2.0 * PI * f * f64::from(h) * t).sin() / f64::from(h))
                        .sum();
                    a * harmonics as f32
                })
                .sum::<f32>()
                * 0.2
        })
        .collect()
}

#[test]
fn key_of_simple_chords_is_found() {
    let a_minor = [(110.0, 1.5), (220.0, 1.0), (261.63, 0.8), (329.63, 0.8)];
    let g_major = [(98.0, 1.5), (196.0, 1.0), (246.94, 0.8), (293.66, 0.8)];
    for (notes, expected) in [(&a_minor[..], "Am"), (&g_major[..], "G")] {
        let mut a = Analyzer::new(RATE, 1, 0);
        run(&mut a, &chord(notes, 30.0));
        let key = a.finish().key.expect("key");
        assert_eq!(key.value, expected);
    }
}

#[test]
fn normalizes_the_key_spellings_taggers_use() {
    for (raw, want) in [
        ("Am", "Am"),
        ("A minor", "Am"),
        ("a min", "Am"),
        ("C", "C"),
        ("C major", "C"),
        ("Bbm", "A#m"),
        ("Db", "C#"),
        ("F#", "F#"),
        ("8A", "Am"),
        ("8B", "C"),
        ("1A", "G#m"),
        ("12B", "E"),
    ] {
        assert_eq!(normalize_key(raw).as_deref(), Some(want), "{raw}");
    }
    for raw in ["", "H", "nonsense", "13A", "0B"] {
        assert_eq!(normalize_key(raw), None, "{raw}");
    }
}
