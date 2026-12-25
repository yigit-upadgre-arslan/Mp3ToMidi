import json
import pathlib
from typing import Any, Dict, List, Optional, Tuple

import librosa
import numpy as np
import scipy.signal
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler

from basic_pitch.constants import AUDIO_SAMPLE_RATE

DRUM_MAP_FILE = pathlib.Path(__file__).parent.resolve() / "drum_map.json"

DEFAULT_DRUM_MAP: Dict[str, int] = {
    "kick": 36,
    "snare": 38,
    "clap": 39,
    "closed_hat": 42,
    "open_hat": 46,
    "tom_low": 45,
    "tom_mid": 47,
    "tom_high": 50,
    "crash": 49,
    "ride": 51,
}

DRUM_LABELS_TR: Dict[str, str] = {
    "kick": "Kick (Bas Davul)",
    "snare": "Snare (Trampet)",
    "clap": "Clap (Alkış)",
    "closed_hat": "Closed Hat (Kapalı Hi-Hat)",
    "open_hat": "Open Hat (Açık Hi-Hat)",
    "tom_low": "Low Tom (Pes Tom)",
    "tom_mid": "Mid Tom (Orta Tom)",
    "tom_high": "High Tom (Tiz Tom)",
    "crash": "Crash Zil",
    "ride": "Ride Zil",
}


def load_saved_drum_map() -> Dict[str, int]:
    if DRUM_MAP_FILE.exists():
        try:
            with open(DRUM_MAP_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
            merged = dict(DEFAULT_DRUM_MAP)
            for k, v in data.items():
                if k in merged:
                    merged[k] = int(np.clip(int(v), 0, 127))
            return merged
        except Exception:
            pass
    return dict(DEFAULT_DRUM_MAP)


def save_drum_map(new_map: Dict[str, int]) -> Dict[str, int]:
    merged = load_saved_drum_map()
    for k, v in new_map.items():
        if k in merged:
            merged[k] = int(np.clip(int(v), 0, 127))
    try:
        with open(DRUM_MAP_FILE, "w", encoding="utf-8") as f:
            json.dump(merged, f, indent=2)
    except Exception:
        pass
    return merged


# ==============================================================================
# PHASE 3: Per-Note Feature Extraction & K-Means Synth Splitting
# ==============================================================================

def extract_note_features(
    y_mono: np.ndarray,
    y_stereo: Optional[np.ndarray],
    sr: int,
    notes: List[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """
    For each note, extract from the audio segment where it plays:
    - spectral_centroid (Hz)
    - mfcc_means (13 floats)
    - duration (s)
    - pitch (MIDI)
    - stereo_pan (-1.0 Left .. +1.0 Right, or 0.0 if mono)
    """
    n_samples = len(y_mono)
    has_stereo = y_stereo is not None and y_stereo.ndim == 2 and y_stereo.shape[0] >= 2

    # Precompute full-stem frame-level features for speed and accuracy
    hop = 256
    centroid_frames = librosa.feature.spectral_centroid(y=y_mono, sr=sr, hop_length=hop)[0]
    mfcc_frames = librosa.feature.mfcc(y=y_mono, sr=sr, n_mfcc=13, hop_length=hop)
    n_feat_frames = centroid_frames.shape[0]

    for n in notes:
        t0 = float(n["start"])
        t1 = float(n["end"])
        f0 = int(np.clip(np.floor(t0 * sr / hop), 0, max(0, n_feat_frames - 1)))
        f1 = int(np.clip(np.ceil(t1 * sr / hop), f0 + 1, n_feat_frames))

        c_slice = centroid_frames[f0:f1]
        c_mean = float(np.mean(c_slice)) if c_slice.size > 0 else float(n.get("freq_hz", 440.0))

        m_slice = mfcc_frames[:, f0:f1]
        if m_slice.shape[1] > 0:
            mfcc_mean = [round(float(x), 3) for x in np.mean(m_slice, axis=1)]
        else:
            mfcc_mean = [0.0] * 13

        pan = 0.0
        if has_stereo:
            s0 = int(np.clip(int(t0 * sr), 0, max(0, n_samples - 1)))
            s1 = int(np.clip(int(t1 * sr), s0 + 1, n_samples))
            left_rms = float(np.sqrt(np.mean(np.square(y_stereo[0, s0:s1])) + 1e-10))
            right_rms = float(np.sqrt(np.mean(np.square(y_stereo[1, s0:s1])) + 1e-10))
            pan = float(np.clip((right_rms - left_rms) / (right_rms + left_rms + 1e-9), -1.0, 1.0))

        n["features"] = {
            "centroid": round(c_mean, 2),
            "mfcc": mfcc_mean,
            "duration": round(max(0.01, t1 - t0), 4),
            "pitch": float(n["pitch"]),
            "pan": round(pan, 4),
        }

    return notes


def cluster_synth_notes(
    notes: List[Dict[str, Any]],
    n_clusters: int = 2,
    weights: Optional[Dict[str, float]] = None,
) -> List[int]:
    """
    Clusters notes into `n_clusters` (1..4) using normalized features and K-Means.
    Orders cluster IDs (0..k-1) from lowest median pitch to highest median pitch
    so cluster numbering (Synth 1, Synth 2, ...) is stable and intuitive.
    """
    if not notes:
        return []
    k = int(np.clip(n_clusters, 1, 4))
    if k == 1 or len(notes) < k:
        return [0] * len(notes)

    w_pitch = float((weights or {}).get("pitch", 1.5))
    w_timbre = float((weights or {}).get("timbre", 1.0))
    w_duration = float((weights or {}).get("duration", 0.7))
    w_pan = float((weights or {}).get("pan", 0.8))

    feat_matrix = []
    for n in notes:
        ft = n.get("features") or {}
        centroid = float(ft.get("centroid", n.get("freq_hz", 440.0)))
        mfcc = ft.get("mfcc") or [0.0] * 13
        dur = float(ft.get("duration", max(0.02, n["end"] - n["start"])))
        pitch = float(ft.get("pitch", n["pitch"]))
        pan = float(ft.get("pan", 0.0))
        row = [pitch, dur, pan, centroid] + list(mfcc[:13])
        feat_matrix.append(row)

    X = np.array(feat_matrix, dtype=np.float64)
    scaler = StandardScaler()
    X_norm = scaler.fit_transform(X)

    # Apply feature weights:
    # col 0 = pitch, col 1 = duration, col 2 = pan, col 3..16 = centroid + 13 MFCCs (scaled by 1/sqrt(14) so timbre doesn't overwhelm)
    X_norm[:, 0] *= w_pitch
    X_norm[:, 1] *= w_duration
    X_norm[:, 2] *= w_pan
    X_norm[:, 3:] *= w_timbre / np.sqrt(14.0)

    kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
    raw_labels = kmeans.fit_predict(X_norm)

    # Sort cluster indices by median pitch (ascending) so Synth 1 = lowest register, Synth k = highest
    cluster_pitches = []
    for c_id in range(k):
        member_pitches = [notes[i]["pitch"] for i in range(len(notes)) if raw_labels[i] == c_id]
        med_p = float(np.median(member_pitches)) if member_pitches else float(c_id * 12)
        cluster_pitches.append((med_p, c_id))

    cluster_pitches.sort(key=lambda item: item[0])
    remap = {old_id: new_id for new_id, (_, old_id) in enumerate(cluster_pitches)}
    return [int(remap[int(lbl)]) for lbl in raw_labels]


def filter_audio_into_bands(y: np.ndarray, sr: int) -> List[Tuple[str, np.ndarray, float, float]]:
    """
    Phase 3 Optional Experiment: Split the stem into Low / Mid / High frequency bands
    before transcription to reduce polyphonic overlap.
    """
    nyq = 0.5 * sr
    # Low: < 260 Hz
    b_low, a_low = scipy.signal.butter(4, min(0.95, 260.0 / nyq), btype="low")
    y_low = scipy.signal.filtfilt(b_low, a_low, y).astype(np.float32)

    # Mid: 260 - 1800 Hz
    b_mid, a_mid = scipy.signal.butter(4, [max(0.01, 260.0 / nyq), min(0.95, 1800.0 / nyq)], btype="band")
    y_mid = scipy.signal.filtfilt(b_mid, a_mid, y).astype(np.float32)

    # High: > 1800 Hz
    b_high, a_high = scipy.signal.butter(4, max(0.01, 1800.0 / nyq), btype="high")
    y_high = scipy.signal.filtfilt(b_high, a_high, y).astype(np.float32)

    return [
        ("low", y_low, 25.0, 280.0),
        ("mid", y_mid, 240.0, 1900.0),
        ("high", y_high, 1700.0, 4200.0),
    ]


# ==============================================================================
# PHASE 4: Drum Hit Detection & Classification (Rules + K-Means Fallback)
# ==============================================================================

def detect_and_classify_drums(
    y: np.ndarray,
    sr: int,
    delta: float = 0.07,
    wait: int = 3,
    pre_max: int = 3,
    post_max: int = 3,
    drum_map: Optional[Dict[str, int]] = None,
) -> Dict[str, Any]:
    """
    Detects drum onsets with librosa and analyzes the first ~100 ms of each hit:
    - low / mid / high band energies
    - spectral centroid
    - zero-crossing rate
    - decay time
    Classifies as kick, snare, clap, closed_hat, open_hat, tom_low/mid/high, crash, ride
    using rules first, and K-Means when rules are unsure.
    """
    active_map = drum_map or load_saved_drum_map()
    hop_length = 256

    onset_env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop_length)
    onset_frames = librosa.onset.onset_detect(
        onset_envelope=onset_env,
        sr=sr,
        hop_length=hop_length,
        delta=float(delta),
        wait=max(1, int(wait)),
        pre_max=max(1, int(pre_max)),
        post_max=max(1, int(post_max)),
        backtrack=False,
    )
    onset_times = librosa.frames_to_time(onset_frames, sr=sr, hop_length=hop_length)

    n_samples = len(y)
    win_100ms = int(0.100 * sr)
    win_250ms = int(0.250 * sr)

    hits: List[Dict[str, Any]] = []
    unsure_indices: List[int] = []
    feature_rows: List[List[float]] = []

    # Global peak for velocity scaling
    global_peak = float(np.max(np.abs(y))) if n_samples > 0 else 1.0
    if global_peak < 1e-6:
        global_peak = 1.0

    for idx, t0 in enumerate(onset_times):
        s0 = int(np.clip(int(t0 * sr), 0, max(0, n_samples - 1)))
        s_100 = min(n_samples, s0 + win_100ms)
        s_250 = min(n_samples, s0 + win_250ms)
        # Don't bleed past next onset
        if idx + 1 < len(onset_times):
            next_s = int(onset_times[idx + 1] * sr)
            s_100 = min(s_100, max(s0 + int(0.025 * sr), next_s))
            s_250 = min(s_250, max(s0 + int(0.035 * sr), next_s))

        seg_100 = y[s0:s_100]
        seg_250 = y[s0:s_250]
        if len(seg_100) < 64:
            continue

        peak_amp = float(np.max(np.abs(seg_100)))
        rel_amp = np.clip(peak_amp / global_peak, 0.02, 1.0)
        velocity = int(np.clip(np.round(18 + 109 * np.power(rel_amp, 0.65)), 1, 127))

        # Band energies via Hann-windowed FFT on the 100ms window
        n_fft = 1024
        spec = np.abs(np.fft.rfft(seg_100 * np.hanning(len(seg_100)), n=n_fft)) ** 2
        freqs = np.fft.rfftfreq(n_fft, d=1.0 / sr)
        total_energy = float(np.sum(spec)) + 1e-12

        low_e = float(np.sum(spec[(freqs >= 20) & (freqs < 180)])) / total_energy
        mid_e = float(np.sum(spec[(freqs >= 180) & (freqs < 2500)])) / total_energy
        high_e = float(np.sum(spec[freqs >= 2500])) / total_energy

        # Peak frequency in low/mid body
        body_mask = (freqs >= 35) & (freqs <= 500)
        body_freqs = freqs[body_mask]
        body_spec = spec[body_mask]
        peak_body_hz = float(body_freqs[np.argmax(body_spec)]) if body_spec.size > 0 else 100.0

        # Spectral centroid & ZCR
        centroid = float(np.sum(freqs * spec) / total_energy)
        zcr = float(np.mean(librosa.feature.zero_crossing_rate(y=seg_100, frame_length=256, hop_length=128)))

        # Decay time (ms) from amplitude envelope
        env_hop = 128
        rms_env = librosa.feature.rms(y=seg_250, frame_length=256, hop_length=env_hop)[0]
        if rms_env.size > 1:
            pk_idx = int(np.argmax(rms_env[: min(5, len(rms_env))]))
            pk_val = float(rms_env[pk_idx]) + 1e-9
            below = np.where(rms_env[pk_idx:] < pk_val * 0.18)[0]
            if below.size > 0:
                decay_frames = int(below[0])
            else:
                decay_frames = len(rms_env) - pk_idx
            decay_ms = float(decay_frames * env_hop / sr * 1000.0)
        else:
            decay_ms = 60.0

        # Rule-based classification first
        drum_type = "snare"
        rule_conf = 0.50

        if low_e >= 0.55 and centroid < 750:
            if peak_body_hz < 105:
                drum_type = "kick"
                rule_conf = min(0.98, 0.65 + 0.35 * low_e)
            else:
                if peak_body_hz < 145:
                    drum_type = "tom_low"
                elif peak_body_hz < 195:
                    drum_type = "tom_mid"
                else:
                    drum_type = "tom_high"
                rule_conf = 0.72
        elif high_e >= 0.52 and low_e < 0.20 and centroid > 2800:
            if decay_ms < 85:
                drum_type = "closed_hat"
                rule_conf = min(0.95, 0.68 + 0.3 * high_e)
            elif decay_ms < 195:
                drum_type = "open_hat"
                rule_conf = 0.78
            else:
                drum_type = "crash" if high_e > 0.68 else "ride"
                rule_conf = 0.74
        elif mid_e + high_e >= 0.65 and low_e < 0.42:
            # Distinguish clap vs snare
            if low_e < 0.12 and centroid > 1400 and zcr > 0.12:
                drum_type = "clap"
                rule_conf = 0.72
            else:
                drum_type = "snare"
                rule_conf = 0.76
        else:
            # Ambiguous hit -> mark for K-Means refinement
            rule_conf = 0.45

        hit_idx = len(hits)
        if rule_conf < 0.60:
            unsure_indices.append(hit_idx)

        feature_rows.append([low_e, mid_e, high_e, centroid / 5000.0, zcr * 5.0, decay_ms / 250.0])

        dur_s = round(max(0.05, min(0.25, decay_ms / 1000.0)), 4)
        midi_pitch = int(active_map.get(drum_type, 38))

        hits.append(
            {
                "id": hit_idx,
                "start": round(float(t0), 4),
                "end": round(float(t0) + dur_s, 4),
                "duration_ms": round(dur_s * 1000.0, 1),
                "drum_type": drum_type,
                "drum_label": DRUM_LABELS_TR.get(drum_type, drum_type),
                "pitch": midi_pitch,
                "note_name": DRUM_LABELS_TR.get(drum_type, drum_type),
                "freq_hz": round(peak_body_hz if low_e > 0.4 else centroid, 1),
                "velocity": velocity,
                "confidence": round(float(rule_conf), 3),
                "onset_confidence": round(float(rel_amp), 3),
                "in_balanced": bool(rel_amp >= 0.12),
                "in_clean": bool(rel_amp >= 0.22),
                "metrics": {
                    "low_ratio": round(low_e, 3),
                    "mid_ratio": round(mid_e, 3),
                    "high_ratio": round(high_e, 3),
                    "centroid_hz": round(centroid, 1),
                    "zcr": round(zcr, 4),
                    "decay_ms": round(decay_ms, 1),
                    "peak_body_hz": round(peak_body_hz, 1),
                },
            }
        )

    # K-Means fallback for unsure hits when enough hits exist
    if unsure_indices and len(hits) >= 4:
        X = np.array(feature_rows, dtype=np.float64)
        n_k = min(4, len(hits))
        km = KMeans(n_clusters=n_k, random_state=42, n_init=10)
        labels = km.fit_predict(X)
        centers = km.cluster_centers_

        # Assign each cluster center to nearest drum archetype
        cluster_archetype: Dict[int, str] = {}
        for c_idx, c_vec in enumerate(centers):
            c_low, c_mid, c_high, c_cent, c_zcr, c_dec = c_vec
            if c_low >= c_mid and c_low >= c_high:
                cluster_archetype[c_idx] = "kick" if c_cent < 0.16 else "tom_mid"
            elif c_high >= c_mid:
                cluster_archetype[c_idx] = "closed_hat" if c_dec < 0.38 else "open_hat"
            else:
                cluster_archetype[c_idx] = "snare" if c_low > 0.12 else "clap"

        for u_idx in unsure_indices:
            c_label = int(labels[u_idx])
            assigned = cluster_archetype.get(c_label, "snare")
            hits[u_idx]["drum_type"] = assigned
            hits[u_idx]["drum_label"] = DRUM_LABELS_TR.get(assigned, assigned)
            hits[u_idx]["note_name"] = DRUM_LABELS_TR.get(assigned, assigned)
            hits[u_idx]["pitch"] = int(active_map.get(assigned, 38))
            hits[u_idx]["confidence"] = 0.65

    return {
        "hits": hits,
        "drum_map": active_map,
        "separation_model_status": (
            "Pretrained drum-separation modeli (Demucs/Spleeter) Python 3.13 ortamında kurulu olmadığı için "
            "librosa onset + 100ms spektral bant/zarf kuralları + scikit-learn K-Means hibrit sınıflandırıcısı (fallback) kullanıldı."
        ),
    }


# ==============================================================================
# PHASE 5: Production Guide (Signal Analysis & Beginner Recreation Cards)
# ==============================================================================

def _analyze_pitched_segment(
    y_seg: np.ndarray,
    stereo_seg: Optional[np.ndarray],
    sr: int,
    pitch_midi: int,
) -> Dict[str, Any]:
    """
    Measures signal properties of a single synth or bass note segment:
    - Waveform guess (Sine / Saw / Square / Triangle) from harmonic ratios H1..H6
    - Low-pass cutoff estimate (Hz) and filter movement over the note
    - ADSR envelope (Attack, Decay, Sustain, Release)
    - Vibrato / LFO (rate Hz, depth cents)
    - Unison / Detune (beating / spectral peak width)
    - Sub-bass vs Harmonic-rich
    - Mono / Stereo width
    """
    f0 = float(librosa.midi_to_hz(pitch_midi))
    n_len = len(y_seg)
    dur_s = max(0.02, n_len / sr)

    # 1. Harmonic Ratios -> Waveform Guess
    n_fft = max(2048, min(8192, 2 ** int(np.ceil(np.log2(max(512, n_len))))))
    win = np.hanning(n_len)
    mag = np.abs(np.fft.rfft(y_seg * win, n=n_fft))
    freqs = np.fft.rfftfreq(n_fft, d=1.0 / sr)

    harmonics = []
    peak_widths = []
    for h_idx in range(1, 7):
        target_hz = f0 * h_idx
        if target_hz >= sr * 0.48:
            harmonics.append(0.0)
            continue
        band_mask = (freqs >= target_hz * 0.94) & (freqs <= target_hz * 1.06)
        band_mag = mag[band_mask]
        if band_mag.size > 0:
            pk = float(np.max(band_mag))
            harmonics.append(pk)
            if h_idx <= 3 and pk > 1e-6:
                above_half = int(np.sum(band_mag >= pk * 0.5))
                peak_widths.append(above_half * (sr / n_fft))
        else:
            harmonics.append(0.0)

    h1 = max(harmonics[0] if harmonics else 1.0, 1e-8)
    h_ratios = [h / h1 for h in harmonics]
    even_energy = sum(h_ratios[i] for i in [1, 3, 5] if i < len(h_ratios))
    odd_energy = sum(h_ratios[i] for i in [2, 4] if i < len(h_ratios))
    upper_total = even_energy + odd_energy

    if upper_total < 0.22:
        waveform = "Sine"
    elif odd_energy > even_energy * 1.65:
        # Odd harmonics dominate -> Square or Triangle
        if len(h_ratios) >= 3 and h_ratios[2] < 0.22:
            waveform = "Triangle"
        else:
            waveform = "Square"
    else:
        waveform = "Saw"

    sub_vs_harmonic = (
        "Sub-Bass Ağırlıklı (Temel Frekans Baskın)"
        if upper_total < 0.45
        else "Zengin Harmonikli (Üst Harmonikler Güçlü)"
    )

    # 2. Low-pass Cutoff & Filter Movement
    rolloff_frames = librosa.feature.spectral_rolloff(y=y_seg, sr=sr, roll_percent=0.85, hop_length=256)[0]
    if rolloff_frames.size > 0:
        cutoff_hz = float(np.median(rolloff_frames))
        if rolloff_frames.size >= 4:
            half = rolloff_frames.size // 2
            first_half = float(np.mean(rolloff_frames[:half]))
            second_half = float(np.mean(rolloff_frames[half:]))
            ratio = second_half / (first_half + 1e-6)
            if ratio < 0.78:
                filter_movement = "Kapanan Zarf (Pluck / Closing Filter)"
            elif ratio > 1.22:
                filter_movement = "Açılan Zarf (Swell / Opening Filter)"
            else:
                filter_movement = "Sabit (Static Cutoff)"
        else:
            filter_movement = "Sabit (Static Cutoff)"
    else:
        cutoff_hz = min(sr * 0.45, f0 * 4.0)
        filter_movement = "Sabit (Static Cutoff)"

    cutoff_hz = float(np.clip(cutoff_hz, max(80.0, f0 * 1.1), 16000.0))

    # 3. ADSR Envelope from RMS
    env_hop = 128
    rms = librosa.feature.rms(y=y_seg, frame_length=256, hop_length=env_hop)[0]
    if rms.size >= 3:
        pk_idx = int(np.argmax(rms))
        pk_val = float(rms[pk_idx]) + 1e-9
        attack_ms = max(5.0, float(pk_idx * env_hop / sr * 1000.0))

        # Sustain level = median of middle-to-late frames
        mid_start = min(len(rms) - 1, pk_idx + max(1, (len(rms) - pk_idx) // 3))
        mid_end = max(mid_start + 1, int(len(rms) * 0.85))
        sustain_val = float(np.median(rms[mid_start:mid_end])) if mid_end > mid_start else pk_val * 0.5
        sustain_pct = float(np.clip((sustain_val / pk_val) * 100.0, 5.0, 100.0))

        # Decay time from peak to sustain level
        post_pk = rms[pk_idx:]
        dec_Indices = np.where(post_pk <= sustain_val * 1.1)[0]
        decay_frames = int(dec_Indices[0]) if dec_Indices.size > 0 else max(1, (len(rms) - pk_idx) // 2)
        decay_ms = max(15.0, float(decay_frames * env_hop / sr * 1000.0))

        # Release estimate from tail slope
        tail_frames = max(1, len(rms) - mid_end)
        release_ms = max(25.0, float(tail_frames * env_hop / sr * 1000.0 * 1.5))
    else:
        attack_ms, decay_ms, sustain_pct, release_ms = 12.0, 120.0, 65.0, 90.0

    # 4. Unison / Detune Estimate (from amplitude beating & spectral peak width)
    mean_bw = float(np.mean(peak_widths)) if peak_widths else 10.0
    if rms.size >= 8:
        norm_rms = rms / (np.max(rms) + 1e-9)
        env_mod = float(np.std(scipy.signal.detrend(norm_rms)))
    else:
        env_mod = 0.05

    if mean_bw > 28.0 or env_mod > 0.16:
        unison_detune = "Geniş Unison / SuperSaw (4–7 Ses, Yüksek Detune)"
    elif mean_bw > 16.0 or env_mod > 0.09:
        unison_detune = "Hafif Unison / Detune (2–3 Ses, Orta Detune)"
    else:
        unison_detune = "Tek Osilatör / Temiz (Unison Kapalı veya Çok Düşük)"

    # 5. Vibrato / LFO Detection
    has_vibrato = False
    vibrato_rate_hz = 0.0
    if dur_s >= 0.25 and rms.size >= 10:
        # Check modulation in 4..8 Hz band on centroid/envelope
        cent_f = librosa.feature.spectral_centroid(y=y_seg, sr=sr, hop_length=env_hop)[0]
        if cent_f.size >= 12:
            c_detrend = scipy.signal.detrend(cent_f)
            c_std = float(np.std(c_detrend)) / (float(np.mean(cent_f)) + 1e-6)
            if c_std > 0.035:
                has_vibrato = True
                mod_fft = np.abs(np.fft.rfft(c_detrend))
                mod_freqs = np.fft.rfftfreq(len(c_detrend), d=env_hop / sr)
                v_mask = (mod_freqs >= 3.5) & (mod_freqs <= 9.0)
                if np.any(v_mask):
                    vibrato_rate_hz = float(mod_freqs[v_mask][np.argmax(mod_fft[v_mask])])

    # 6. Mono / Stereo Width
    stereo_label = "Mono (%0 Genişlik)"
    stereo_width_pct = 0.0
    if stereo_seg is not None and stereo_seg.ndim == 2 and stereo_seg.shape[0] >= 2 and stereo_seg.shape[1] > 16:
        mid_sig = 0.5 * (stereo_seg[0] + stereo_seg[1])
        side_sig = 0.5 * (stereo_seg[0] - stereo_seg[1])
        mid_e = float(np.sum(mid_sig ** 2)) + 1e-12
        side_e = float(np.sum(side_sig ** 2))
        stereo_width_pct = float(np.clip(np.sqrt(side_e / mid_e) * 100.0, 0.0, 100.0))
        if stereo_width_pct >= 25.0:
            stereo_label = f"Geniş Stereo (~%{int(round(stereo_width_pct))} Side Enerjisi)"
        elif stereo_width_pct >= 8.0:
            stereo_label = f"Hafif Stereo (~%{int(round(stereo_width_pct))} Genişlik)"
        else:
            stereo_label = "Mono / Merkez Odaklı"

    return {
        "waveform": waveform,
        "cutoff_hz": round(cutoff_hz, 0),
        "filter_movement": filter_movement,
        "attack_ms": round(attack_ms, 0),
        "decay_ms": round(decay_ms, 0),
        "sustain_pct": round(sustain_pct, 0),
        "release_ms": round(release_ms, 0),
        "unison_detune": unison_detune,
        "has_vibrato": has_vibrato,
        "vibrato_rate_hz": round(vibrato_rate_hz, 1),
        "sub_vs_harmonic": sub_vs_harmonic,
        "stereo_label": stereo_label,
        "stereo_width_pct": round(stereo_width_pct, 1),
    }


def _build_synth_or_bass_card(
    title: str,
    color: str,
    is_bass: bool,
    measurements_list: List[Dict[str, Any]],
    solo_note_count: int,
    total_note_count: int,
    low_confidence_warning: bool,
    analyzed_notes_summary: str,
) -> Dict[str, Any]:
    if not measurements_list:
        measurements_list = [
            {
                "waveform": "Saw",
                "cutoff_hz": 350.0 if is_bass else 2400.0,
                "filter_movement": "Sabit (Static Cutoff)",
                "attack_ms": 10.0,
                "decay_ms": 140.0,
                "sustain_pct": 60.0,
                "release_ms": 80.0,
                "unison_detune": "Tek Osilatör / Temiz",
                "has_vibrato": False,
                "vibrato_rate_hz": 0.0,
                "sub_vs_harmonic": "Sub-Bass Ağırlıklı" if is_bass else "Zengin Harmonikli",
                "stereo_label": "Mono / Merkez Odaklı",
                "stereo_width_pct": 0.0,
            }
        ]

    # Compute medians across top solo notes
    waveforms = [m["waveform"] for m in measurements_list]
    waveform = max(set(waveforms), key=waveforms.count)
    cutoff_hz = int(np.median([m["cutoff_hz"] for m in measurements_list]))
    movements = [m["filter_movement"] for m in measurements_list]
    filter_movement = max(set(movements), key=movements.count)

    attack_ms = int(np.median([m["attack_ms"] for m in measurements_list]))
    decay_ms = int(np.median([m["decay_ms"] for m in measurements_list]))
    sustain_pct = int(np.median([m["sustain_pct"] for m in measurements_list]))
    release_ms = int(np.median([m["release_ms"] for m in measurements_list]))

    unisons = [m["unison_detune"] for m in measurements_list]
    unison_detune = max(set(unisons), key=unisons.count)
    has_vibrato = sum(1 for m in measurements_list if m["has_vibrato"]) > len(measurements_list) / 2
    vibrato_rate = float(np.median([m["vibrato_rate_hz"] for m in measurements_list if m["has_vibrato"]] or [5.5]))

    sub_harms = [m["sub_vs_harmonic"] for m in measurements_list]
    sub_vs_harmonic = max(set(sub_harms), key=sub_harms.count)
    stereos = [m["stereo_label"] for m in measurements_list]
    stereo_label = max(set(stereos), key=stereos.count)

    waveform_explanations = {
        "Saw": "Saw (Testere Dişi) — Parlak, dolgun ve zengin harmonikli ses. Osilatör (Oscillator 1) şeklini 'Saw' yapın.",
        "Square": "Square (Kare / Pulse) — Oyuk, odunsu ve retro karakterli ses. Osilatör şeklini 'Square / Pulse' yapın.",
        "Triangle": "Triangle (Üçgen) — Yumuşak, flüt/sub benzeri sıcak ses. Osilatör şeklini 'Triangle' yapın.",
        "Sine": "Sine (Sinüs) — Saf, harmoniksiz temel frekans (Sub-bass veya saf ıslık). Osilatör şeklini 'Sine' yapın.",
    }

    if is_bass:
        plugin_suggestion = "3x Osc (veya Harmless / Sytrus — Sub & Bass)"
        plugin_tip = (
            "FL Studio'da Channel Rack -> '+' -> '3x Osc' açın. Osc 2 ve Osc 3'ün sesini (Mix Level) sıfırlayın, "
            "Osc 1'i önerilen dalga şekline alıp Coarse Pitch'i -12 veya -24 yarım ses (alt oktav) yapın."
        )
    else:
        if "Geniş Unison" in unison_detune:
            plugin_suggestion = "Sytrus veya Harmless (Unison Lead / Pad)"
            plugin_tip = (
                "FL Studio'da 'Harmless' veya 'Sytrus' açın. Osilatörü seçip 'Unison Order' değerini 4-6 arasına getirin."
            )
        else:
            plugin_suggestion = "3x Osc veya Sytrus"
            plugin_tip = (
                "FL Studio'da '3x Osc' (temel sentez için en kolayı) veya 'Sytrus' açın. İlk osilatörü aşağıdaki dalga şekline ayarlayın."
            )

    parameters = [
        {
            "label": "Dalga Şekli (Waveform)",
            "value": f"{waveform} (Tahmini / Estimated)",
            "explanation": waveform_explanations.get(waveform, ""),
        },
        {
            "label": "Low-Pass Filter Cutoff & Hareket",
            "value": f"~{cutoff_hz} Hz · {filter_movement} (Tahmini)",
            "explanation": (
                f"Filtre kesim noktası (Cutoff / Freq). Düğmeyi {cutoff_hz} Hz civarına getirin. "
                + (
                    "Ses nota başında parlak başlayıp hızla kapanıyor: Filter Envelope (AMT) düğmesini sağa açıp kısa Decay verin (Pluck etkisi)."
                    if "Kapanan" in filter_movement
                    else "Ses giderek açılıyor: Filter Attack süresini biraz yükseltin."
                    if "Açılan" in filter_movement
                    else "Filtre nota boyunca sabit kalıyor; Filter Envelope miktarını (AMT) kapalı/düşük tutun."
                )
            ),
        },
        {
            "label": "ADSR Ses Zarfı (Volume Envelope)",
            "value": f"A: {attack_ms}ms · D: {decay_ms}ms · S: %{sustain_pct} · R: {release_ms}ms (Tahmini)",
            "explanation": (
                f"Enstrümanın ses yüksekliği şekli (3x Osc'ta üstteki dişli -> Envelope / Instrument Settings sekmesi): "
                f"Attack (ATT) = {attack_ms}ms ({'Hızlı/Keskin başlangıç' if attack_ms < 25 else 'Yumuşak/Yavaş giriş'}), "
                f"Decay (DEC) = {decay_ms}ms, Sustain (SUS) = %{sustain_pct}, Release (REL) = {release_ms}ms."
            ),
        },
        {
            "label": "Unison / Detune (Kalınlık)",
            "value": f"{unison_detune} (Tahmini)",
            "explanation": (
                "Birden fazla osilatörün birbirine göre hafif akortsuz (detune) çalması sesi genişletir. "
                "3x Osc'ta 'Fine' veya 'Detune' düğmesini hafifçe açabilir ya da Harmless/Sytrus'ta 'Unison' ses sayısını artırabilirsiniz."
            ),
        },
        {
            "label": "Vibrato / LFO",
            "value": (f"Var (~{vibrato_rate} Hz) (Tahmini)" if has_vibrato else "Yok / Çok Düşük (Tahmini)"),
            "explanation": (
                f"Nota uzarken perdede saniyede ~{vibrato_rate} kez hafif dalgalanma var. Pitch LFO Amount'u hafifçe açıp Speed'i bu hıza getirin."
                if has_vibrato
                else "Perde sabit duruyor; Pitch LFO / Vibrato düğmesini kapalı bırakın."
            ),
        },
        {
            "label": "Harmonik Yapı & Stereo Genişlik",
            "value": f"{sub_vs_harmonic} · {stereo_label} (Tahmini)",
            "explanation": (
                "Sub-bass sesleri Mixer'de tamamen Mono tutun. Geniş stereo synth'ler için Chorus veya Stereo Separation düğmesini kullanabilirsiniz."
            ),
        },
    ]

    return {
        "title": title,
        "color": color,
        "element_type": "bass" if is_bass else "synth",
        "plugin_suggestion": plugin_suggestion,
        "plugin_tip": plugin_tip,
        "solo_note_count": solo_note_count,
        "total_note_count": total_note_count,
        "low_confidence_warning": low_confidence_warning,
        "analyzed_notes_summary": analyzed_notes_summary,
        "parameters": parameters,
    }


def compute_production_guide(
    y_mono: np.ndarray,
    y_stereo: Optional[np.ndarray],
    sr: int,
    stem_type: str,
    notes: List[Dict[str, Any]],
    synth_count: int = 2,
) -> Dict[str, Any]:
    """
    Phase 5: Computes Recreation Cards for every detected element from signal analysis only.
    All values are labeled Estimated (Tahmini) with static beginner explanations and FL Studio plugin recommendations.
    """
    cards: List[Dict[str, Any]] = []
    n_samples = len(y_mono)
    synth_palette = ["#3b82f6", "#10b981", "#f59e0b", "#ec4899"]

    if stem_type == "synth":
        k = max(1, min(4, int(synth_count)))
        for c_idx in range(k):
            cluster_notes = [n for n in notes if int(n.get("synthCluster", 0)) == c_idx]
            other_notes = [n for n in notes if int(n.get("synthCluster", 0)) != c_idx]

            # 1. Find solo notes (notes that do NOT overlap in time with any note from another cluster)
            solo_notes = []
            for cn in cluster_notes:
                overlaps = False
                for on in other_notes:
                    if min(cn["end"], on["end"]) - max(cn["start"], on["start"]) > 0.01:
                        overlaps = True
                        break
                if not overlaps:
                    solo_notes.append(cn)

            # 2. Rank solo notes by length * confidence, take top 3-5
            low_conf_warning = False
            if solo_notes:
                ranked = sorted(
                    solo_notes,
                    key=lambda x: (x["end"] - x["start"]) * float(x.get("confidence", 0.5)),
                    reverse=True,
                )
                selected_for_analysis = ranked[:5]
            else:
                low_conf_warning = True
                ranked = sorted(
                    cluster_notes,
                    key=lambda x: (x["end"] - x["start"]) * float(x.get("confidence", 0.5)),
                    reverse=True,
                )
                selected_for_analysis = ranked[:4]

            measurements = []
            note_labels = []
            for sn in selected_for_analysis:
                s0 = int(np.clip(int(sn["start"] * sr), 0, max(0, n_samples - 1)))
                s1 = int(np.clip(int(sn["end"] * sr), s0 + 64, n_samples))
                if s1 - s0 >= 128:
                    st_seg = y_stereo[:, s0:s1] if (y_stereo is not None and y_stereo.ndim == 2) else None
                    m = _analyze_pitched_segment(y_mono[s0:s1], st_seg, sr, int(sn["pitch"]))
                    measurements.append(m)
                    note_labels.append(f"{sn.get('note_name', '')} ({sn['start']:.2f}s)")

            summary_str = (
                f"En iyi {len(measurements)} solo nota analiz edildi: {', '.join(note_labels)}"
                if solo_notes and measurements
                else f"Solo nota bulunamadı; en net {len(measurements)} nota analiz edildi: {', '.join(note_labels)}"
                if measurements
                else "Bu kanalda analiz edilecek nota yok."
            )

            cards.append(
                _build_synth_or_bass_card(
                    title=f"Synth {c_idx + 1}",
                    color=synth_palette[c_idx % len(synth_palette)],
                    is_bass=False,
                    measurements_list=measurements,
                    solo_note_count=len(solo_notes),
                    total_note_count=len(cluster_notes),
                    low_confidence_warning=low_conf_warning,
                    analyzed_notes_summary=summary_str,
                )
            )

    elif stem_type == "bass":
        ranked = sorted(
            notes,
            key=lambda x: (x["end"] - x["start"]) * float(x.get("confidence", 0.5)),
            reverse=True,
        )[:5]
        measurements = []
        note_labels = []
        for sn in ranked:
            s0 = int(np.clip(int(sn["start"] * sr), 0, max(0, n_samples - 1)))
            s1 = int(np.clip(int(sn["end"] * sr), s0 + 64, n_samples))
            if s1 - s0 >= 128:
                st_seg = y_stereo[:, s0:s1] if (y_stereo is not None and y_stereo.ndim == 2) else None
                measurements.append(_analyze_pitched_segment(y_mono[s0:s1], st_seg, sr, int(sn["pitch"])))
                note_labels.append(f"{sn.get('note_name', '')} ({sn['start']:.2f}s)")

        cards.append(
            _build_synth_or_bass_card(
                title="Bass (Bas Kanalı)",
                color="#10b981",
                is_bass=True,
                measurements_list=measurements,
                solo_note_count=len(notes),
                total_note_count=len(notes),
                low_confidence_warning=len(measurements) == 0,
                analyzed_notes_summary=f"En net {len(measurements)} bas notası analiz edildi: {', '.join(note_labels)}",
            )
        )

    elif stem_type == "drums":
        # Group hits by drum category
        drum_groups: Dict[str, List[Dict[str, Any]]] = {}
        for h in notes:
            dt = h.get("drum_type", "snare")
            drum_groups.setdefault(dt, []).append(h)

        for dt, group_hits in drum_groups.items():
            if not group_hits:
                continue
            label_tr = DRUM_LABELS_TR.get(dt, dt)
            top_hits = sorted(group_hits, key=lambda x: x.get("velocity", 80), reverse=True)[:5]

            if dt == "kick":
                # Measure start/end frequency of pitch sweep, decay time, click
                start_freqs, end_freqs, decays, clicks = [], [], [], []
                for h in top_hits:
                    s0 = int(np.clip(int(h["start"] * sr), 0, max(0, n_samples - 1)))
                    seg_early = y_mono[s0 : min(n_samples, s0 + int(0.022 * sr))]
                    seg_late = y_mono[min(n_samples - 1, s0 + int(0.025 * sr)) : min(n_samples, s0 + int(0.095 * sr))]
                    if len(seg_early) >= 64:
                        sp_e = np.abs(np.fft.rfft(seg_early * np.hanning(len(seg_early)), n=1024))
                        fr_e = np.fft.rfftfreq(1024, d=1.0 / sr)
                        mask_e = (fr_e >= 45) & (fr_e <= 320)
                        if np.any(mask_e):
                            start_freqs.append(float(fr_e[mask_e][np.argmax(sp_e[mask_e])]))
                        click_ratio = float(np.sum(sp_e[fr_e >= 2000]) / (np.sum(sp_e) + 1e-9))
                        clicks.append(click_ratio)
                    if len(seg_late) >= 64:
                        sp_l = np.abs(np.fft.rfft(seg_late * np.hanning(len(seg_late)), n=1024))
                        fr_l = np.fft.rfftfreq(1024, d=1.0 / sr)
                        mask_l = (fr_l >= 35) & (fr_l <= 140)
                        if np.any(mask_l):
                            end_freqs.append(float(fr_l[mask_l][np.argmax(sp_l[mask_l])]))
                    decays.append(float((h.get("metrics") or {}).get("decay_ms", 110.0)))

                f_start = int(np.median(start_freqs)) if start_freqs else 135
                f_end = int(np.median(end_freqs)) if end_freqs else 52
                if f_start < f_end:
                    f_start = f_end + 65
                decay_med = int(np.median(decays)) if decays else 115
                click_med = float(np.median(clicks)) if clicks else 0.15
                click_desc = "Keskin / Parlak Click" if click_med > 0.22 else "Orta Click" if click_med > 0.10 else "Yumuşak / Derin (Sub Kick)"

                cards.append(
                    {
                        "title": label_tr,
                        "color": "#ef4444",
                        "element_type": "drum_kick",
                        "plugin_suggestion": "FL Studio BassDrum (veya FPC)",
                        "plugin_tip": "Channel Rack -> '+' -> 'BassDrum' eklentisini açın. Kick sentezlemek için doğrudan Base, Peak, Slide ve Duration düğmeleri içerir.",
                        "solo_note_count": len(group_hits),
                        "total_note_count": len(group_hits),
                        "low_confidence_warning": False,
                        "analyzed_notes_summary": f"{len(group_hits)} vuruş tespit edildi (En güçlü {len(top_hits)} vuruşun medyanı).",
                        "parameters": [
                            {
                                "label": "Pitch Sweep (Başlangıç -> Bitiş Frekansı)",
                                "value": f"~{f_start} Hz -> ~{f_end} Hz (Tahmini)",
                                "explanation": f"Kick vuruşu tiz başlayıp hızla pese düşer. BassDrum eklentisinde 'Peak' frekansını ~{f_start} Hz'e, 'Base' frekansını ~{f_end} Hz'e ayarlayın.",
                            },
                            {
                                "label": "Decay / Süre (Uzunluk)",
                                "value": f"~{decay_ms if 'decay_ms' in locals() else decay_med} ms (Tahmini)",
                                "explanation": f"BassDrum üzerindeki 'Duration' düğmesini ~{decay_med} ms değerine getirin.",
                            },
                            {
                                "label": "Click (Vuruş Atak Karakteri)",
                                "value": f"{click_desc} (Tahmini)",
                                "explanation": "BassDrum içindeki 'Click' bölümünden Level düğmesini açarak vuruşun başındaki tokmağı netleştirebilirsiniz.",
                            },
                        ],
                    }
                )

            elif dt in ("snare", "clap", "tom_low", "tom_mid", "tom_high"):
                body_hz = int(np.median([float((h.get("metrics") or {}).get("peak_body_hz", 190.0)) for h in top_hits]))
                noise_pct = int(np.median([float((h.get("metrics") or {}).get("high_ratio", 0.35)) * 100.0 for h in top_hits]))
                decay_med = int(np.median([float((h.get("metrics") or {}).get("decay_ms", 95.0)) for h in top_hits]))

                cards.append(
                    {
                        "title": label_tr,
                        "color": "#f59e0b",
                        "element_type": "drum_snare",
                        "plugin_suggestion": "FL Studio FPC (veya DrumSynth Live)",
                        "plugin_tip": "FL Studio'da 'FPC' açıp MIDI kanalını eşleştirin veya 'DrumSynth Live' içinde Tone + Noise dengesini ayarlayın.",
                        "solo_note_count": len(group_hits),
                        "total_note_count": len(group_hits),
                        "low_confidence_warning": False,
                        "analyzed_notes_summary": f"{len(group_hits)} vuruş tespit edildi.",
                        "parameters": [
                            {
                                "label": "Gövde Frekansı (Body Frequency)",
                                "value": f"~{body_hz} Hz (Tahmini)",
                                "explanation": f"Trampet/Clap gövdesinin temel tonu. DrumSynth'te 'Tone Frequency' düğmesini ~{body_hz} Hz yapın.",
                            },
                            {
                                "label": "Gürültü Oranı (Noise Ratio)",
                                "value": f"~%{noise_pct} (Tahmini)",
                                "explanation": "Tonal gövdeye kıyasla tel/hışırtı (white noise) miktarı. Yüksekse 'Noise Mix' düğmesini açın.",
                            },
                            {
                                "label": "Decay (Sönümlenme Süresi)",
                                "value": f"~{decay_med} ms (Tahmini)",
                                "explanation": f"Vuruşun sönümlenme hızı (~{decay_med} ms). Envelope Decay düğmesiyle uzunluğunu eşitleyin.",
                            },
                        ],
                    }
                )

            else:
                # Hats / Cymbals
                cent_med = int(np.median([float((h.get("metrics") or {}).get("centroid_hz", 5500.0)) for h in top_hits]))
                hp_hz = max(2200, int(cent_med * 0.65))
                decay_med = int(np.median([float((h.get("metrics") or {}).get("decay_ms", 65.0)) for h in top_hits]))
                hat_char = "Kapalı / Kısa (Closed)" if decay_med < 95 else "Açık / Uzun (Open / Cymbal)"

                cards.append(
                    {
                        "title": label_tr,
                        "color": "#38bdf8",
                        "element_type": "drum_hat",
                        "plugin_suggestion": "FL Studio FPC (veya DrumSynth Live)",
                        "plugin_tip": "FPC içinde Hi-Hat/Cymbal pad'ini kullanın; kendi sesinizi yapıyorsanız 3x Osc 'Noise' osilatörünü High-Pass filtreden geçirin.",
                        "solo_note_count": len(group_hits),
                        "total_note_count": len(group_hits),
                        "low_confidence_warning": False,
                        "analyzed_notes_summary": f"{len(group_hits)} vuruş tespit edildi.",
                        "parameters": [
                            {
                                "label": "Noise High-Pass Kesim Noktası",
                                "value": f"~{hp_hz} Hz (Tahmini)",
                                "explanation": f"Alt frekansları temizlemek için High-Pass Filter (HPF) Cutoff düğmesini ~{hp_hz} Hz civarına getirin.",
                            },
                            {
                                "label": "Decay & Karakter (Closed vs Open)",
                                "value": f"~{decay_med} ms · {hat_char} (Tahmini)",
                                "explanation": f"Zarfın (Volume Decay) kapanma süresi ~{decay_med} ms. Kısa Decay kapalı hi-hat, uzun Decay açık hi-hat verir.",
                            },
                        ],
                    }
                )

    return {
        "cards": cards,
        "effects_warning": (
            "⚠️ Efekt Uyarısı: Orijinal stem içinde basılı olan Reverb (Yankı), Delay veya Chorus efektleri "
            "nota sönümlenme (Decay/Release) sürelerini olduğundan uzun ve Unison/Stereo genişliğini olduğundan fazla gösterebilir."
        ),
    }


def analyze_custom_selection(
    y_mono: np.ndarray,
    y_stereo: Optional[np.ndarray],
    sr: int,
    start_s: float,
    end_s: float,
    pitch_midi: int = 60,
    label: str = "Seçili Nota / Aralık",
) -> Dict[str, Any]:
    """
    Phase 5 item 4: Override automatic solo note choice by analyzing a user-clicked note or time range.
    """
    n_samples = len(y_mono)
    s0 = int(np.clip(int(start_s * sr), 0, max(0, n_samples - 1)))
    s1 = int(np.clip(int(end_s * sr), s0 + 128, n_samples))
    st_seg = y_stereo[:, s0:s1] if (y_stereo is not None and y_stereo.ndim == 2) else None
    m = _analyze_pitched_segment(y_mono[s0:s1], st_seg, sr, int(pitch_midi))

    return _build_synth_or_bass_card(
        title=f"🎯 Özel Analiz: {label}",
        color="#a855f7",
        is_bass=pitch_midi < 48,
        measurements_list=[m],
        solo_note_count=1,
        total_note_count=1,
        low_confidence_warning=False,
        analyzed_notes_summary=f"Kullanıcı seçimi analiz edildi: {start_s:.2f}s – {end_s:.2f}s (MIDI {pitch_midi})",
    )
