import base64
import io
import logging
import os
import pathlib
import shutil
import tempfile
import uuid
import zipfile
from typing import Any, Dict, List, Optional

import basic_pitch
import basic_pitch.note_creation as bp_infer
import librosa
import numpy as np
import pretty_midi
import soundfile as sf
from basic_pitch import ICASSP_2022_MODEL_PATH
from basic_pitch.constants import AUDIO_SAMPLE_RATE, FFT_HOP
from basic_pitch.inference import Model, run_inference
from fastapi import FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from PIL import Image
from pydantic import BaseModel

from analysis_engine import (
    DEFAULT_DRUM_MAP,
    DRUM_LABELS_TR,
    analyze_custom_selection,
    cluster_synth_notes,
    compute_production_guide,
    detect_and_classify_drums,
    extract_note_features,
    filter_audio_into_bands,
    load_saved_drum_map,
    save_drum_map,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("stem-to-midi")

BASE_DIR = pathlib.Path(__file__).parent.resolve()
STATIC_DIR = BASE_DIR / "static"
UPLOAD_DIR = BASE_DIR / "uploads"
DEFAULT_OUTPUT_DIR = BASE_DIR / "output"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
DEFAULT_OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="Stem-to-MIDI Studio", version="2.0.0-all-phases")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_BP_MODEL: Optional[Model] = None
SESSIONS: Dict[str, Dict[str, Any]] = {}
MAX_SESSIONS = 8


def get_bp_model() -> Model:
    global _BP_MODEL
    if _BP_MODEL is None:
        logger.info("Loading Basic Pitch model from %s ...", ICASSP_2022_MODEL_PATH)
        _BP_MODEL = Model(ICASSP_2022_MODEL_PATH)
        logger.info("Basic Pitch model loaded successfully.")
    return _BP_MODEL


def cleanup_old_sessions() -> None:
    while len(SESSIONS) > MAX_SESSIONS:
        oldest_key = next(iter(SESSIONS))
        old_session = SESSIONS.pop(oldest_key, None)
        if old_session and "audio_path" in old_session:
            try:
                p = pathlib.Path(old_session["audio_path"])
                if p.exists():
                    p.unlink()
            except Exception:
                pass


def generate_midi_aligned_spectrogram_png(y: np.ndarray, sr: int) -> str:
    """
    Compute a Constant-Q Transform (CQT) spectrogram aligned 1-to-1 with MIDI pitches 21..108.
    """
    hop_length = 512
    try:
        cqt = np.abs(
            librosa.cqt(
                y,
                sr=sr,
                hop_length=hop_length,
                fmin=float(librosa.midi_to_hz(21)),
                n_bins=88,
                bins_per_octave=12,
            )
        )
    except Exception:
        stft = np.abs(librosa.stft(y, n_fft=1024, hop_length=hop_length))
        freqs = librosa.fft_frequencies(sr=sr, n_fft=1024)
        midi_freqs = librosa.midi_to_hz(np.arange(21, 109))
        idx = np.clip(np.searchsorted(freqs, midi_freqs), 0, stft.shape[0] - 1)
        cqt = stft[idx, :]

    max_cols = 1400
    if cqt.shape[1] > max_cols:
        step = int(np.ceil(cqt.shape[1] / max_cols))
        cqt = cqt[:, ::step]

    ref_max = float(np.max(cqt)) if cqt.size > 0 else 1.0
    if ref_max <= 1e-9:
        ref_max = 1.0
    cqt_db = librosa.amplitude_to_db(cqt, ref=ref_max)

    norm = np.clip((cqt_db + 65.0) / 65.0, 0.0, 1.0)
    norm = norm[::-1, :]

    h, w = norm.shape
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    val = norm
    rgba[..., 0] = np.clip(val * val * 240.0 + val * 30.0, 0, 255).astype(np.uint8)
    rgba[..., 1] = np.clip(np.power(val, 0.85) * 210.0, 0, 255).astype(np.uint8)
    rgba[..., 2] = np.clip(np.power(val, 0.55) * 255.0, 0, 255).astype(np.uint8)
    rgba[..., 3] = np.clip(np.power(val, 0.9) * 235.0, 0, 255).astype(np.uint8)

    img = Image.fromarray(rgba, mode="RGBA")
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def decode_notes_from_model_output(
    model_output: Dict[str, np.ndarray],
    onset_thresh: float = 0.25,
    frame_thresh: float = 0.15,
    min_note_len_ms: float = 25.0,
    min_freq: Optional[float] = None,
    max_freq: Optional[float] = None,
) -> List[Dict[str, Any]]:
    frames = model_output["note"]
    onsets = model_output["onset"]
    n_frames = frames.shape[0]
    times_s = bp_infer.model_frames_to_time(n_frames)
    inferred_onsets = bp_infer.get_infered_onsets(onsets.copy(), frames.copy())

    min_frames = max(2, int(np.round(min_note_len_ms / 1000.0 * (AUDIO_SAMPLE_RATE / FFT_HOP))))

    raw_poly = bp_infer.output_to_notes_polyphonic(
        frames.copy(),
        onsets.copy(),
        onset_thresh=float(onset_thresh),
        frame_thresh=float(frame_thresh),
        min_note_len=min_frames,
        infer_onsets=True,
        max_freq=max_freq,
        min_freq=min_freq,
        melodia_trick=True,
    )

    balanced_raw = bp_infer.output_to_notes_polyphonic(
        frames.copy(),
        onsets.copy(),
        onset_thresh=0.50,
        frame_thresh=0.30,
        min_note_len=5,
        infer_onsets=True,
        max_freq=None,
        min_freq=None,
        melodia_trick=True,
    )

    clean_raw = bp_infer.output_to_notes_polyphonic(
        frames.copy(),
        onsets.copy(),
        onset_thresh=0.65,
        frame_thresh=0.45,
        min_note_len=6,
        infer_onsets=True,
        max_freq=None,
        min_freq=None,
        melodia_trick=True,
    )

    def _matches(s_i: int, e_i: int, p_i: int, ref_list: List[Any]) -> bool:
        for rs, re, rp, _ in ref_list:
            if rp == p_i and (min(e_i, re) - max(s_i, rs)) > 0:
                return True
        return False

    sorted_raw = sorted(raw_poly, key=lambda x: (x[0], x[2]))
    notes_out: List[Dict[str, Any]] = []

    for idx, (start_idx, end_idx, pitch_midi, amplitude) in enumerate(sorted_raw):
        t_start = float(max(0.0, times_s[min(start_idx, len(times_s) - 1)]))
        t_end = float(max(t_start + 0.015, times_s[min(end_idx, len(times_s) - 1)]))
        pitch_int = int(pitch_midi)
        freq_idx = int(np.clip(pitch_int - bp_infer.MIDI_OFFSET, 0, frames.shape[1] - 1))

        frame_slice = frames[start_idx : max(start_idx + 1, end_idx), freq_idx]
        mean_conf = float(np.clip(amplitude, 0.0, 1.0))
        peak_conf = float(np.clip(np.max(frame_slice) if frame_slice.size > 0 else amplitude, 0.0, 1.0))

        onset_win = inferred_onsets[max(0, start_idx - 2) : min(n_frames, start_idx + 3), freq_idx]
        onset_conf = float(np.clip(np.max(onset_win) if onset_win.size > 0 else mean_conf, 0.0, 1.0))

        confidence = float(np.clip(0.65 * mean_conf + 0.35 * peak_conf, 0.01, 1.0))
        velocity = int(np.clip(np.round(127.0 * mean_conf), 1, 127))

        in_balanced = _matches(start_idx, end_idx, pitch_int, balanced_raw) or (
            onset_conf >= 0.48 and mean_conf >= 0.28
        )
        in_clean = _matches(start_idx, end_idx, pitch_int, clean_raw) or (
            onset_conf >= 0.62 and mean_conf >= 0.42
        )

        notes_out.append(
            {
                "id": idx,
                "start": round(t_start, 4),
                "end": round(t_end, 4),
                "duration_ms": round((t_end - t_start) * 1000.0, 1),
                "pitch": pitch_int,
                "note_name": pretty_midi.note_number_to_name(pitch_int),
                "freq_hz": round(float(librosa.midi_to_hz(pitch_int)), 2),
                "velocity": velocity,
                "confidence": round(confidence, 4),
                "onset_confidence": round(onset_conf, 4),
                "in_balanced": bool(in_balanced),
                "in_clean": bool(in_clean),
                "pass_threshold": True,
            }
        )

    return notes_out


def build_midi_bytes(
    notes: List[Dict[str, Any]],
    bpm: float = 120.0,
    stem_type: str = "synth",
    synth_count: int = 1,
) -> bytes:
    """
    Creates a standard MIDI file (.mid):
    - Synth (when synth_count > 1): One track per synth ("Synth 1", "Synth 2", ...).
    - Bass: Single track ("Bass").
    - Drums: Channel 10 General MIDI drum track (is_drum=True).
    """
    safe_bpm = float(np.clip(bpm if bpm and bpm > 0 else 120.0, 20.0, 300.0))
    pm = pretty_midi.PrettyMIDI(initial_tempo=safe_bpm)

    st = stem_type.lower()
    if st == "drums":
        inst = pretty_midi.Instrument(program=0, is_drum=True, name="Drums (GM Ch 10)")
        for n in notes:
            start = float(n.get("start", 0.0))
            end = max(start + 0.04, float(n.get("end", start + 0.08)))
            pitch = int(np.clip(int(n.get("pitch", 36)), 0, 127))
            velocity = int(np.clip(int(n.get("velocity", 90)), 1, 127))
            inst.notes.append(pretty_midi.Note(velocity=velocity, pitch=pitch, start=start, end=end))
        pm.instruments.append(inst)
    elif st == "bass":
        prog = pretty_midi.instrument_name_to_program("Electric Bass (finger)")
        inst = pretty_midi.Instrument(program=prog, is_drum=False, name="Bass")
        for n in notes:
            start = float(n.get("start", 0.0))
            end = max(start + 0.02, float(n.get("end", start + 0.05)))
            pitch = int(np.clip(int(n.get("pitch", 48)), 0, 127))
            velocity = int(np.clip(int(n.get("velocity", 85)), 1, 127))
            inst.notes.append(pretty_midi.Note(velocity=velocity, pitch=pitch, start=start, end=end))
        pm.instruments.append(inst)
    else:
        k = max(1, min(4, int(synth_count)))
        programs = [
            pretty_midi.instrument_name_to_program("Lead 2 (sawtooth)"),
            pretty_midi.instrument_name_to_program("Pad 2 (warm)"),
            pretty_midi.instrument_name_to_program("Lead 1 (square)"),
            pretty_midi.instrument_name_to_program("Electric Piano 1"),
        ]
        if k == 1:
            inst = pretty_midi.Instrument(program=programs[0], is_drum=False, name="Synth 1")
            for n in notes:
                start = float(n.get("start", 0.0))
                end = max(start + 0.02, float(n.get("end", start + 0.05)))
                pitch = int(np.clip(int(n.get("pitch", 60)), 0, 127))
                velocity = int(np.clip(int(n.get("velocity", 80)), 1, 127))
                inst.notes.append(pretty_midi.Note(velocity=velocity, pitch=pitch, start=start, end=end))
            pm.instruments.append(inst)
        else:
            for c_idx in range(k):
                cluster_notes = [n for n in notes if int(n.get("synthCluster", 0)) == c_idx]
                inst = pretty_midi.Instrument(
                    program=programs[c_idx % len(programs)],
                    is_drum=False,
                    name=f"Synth {c_idx + 1}",
                )
                for n in cluster_notes:
                    start = float(n.get("start", 0.0))
                    end = max(start + 0.02, float(n.get("end", start + 0.05)))
                    pitch = int(np.clip(int(n.get("pitch", 60)), 0, 127))
                    velocity = int(np.clip(int(n.get("velocity", 80)), 1, 127))
                    inst.notes.append(pretty_midi.Note(velocity=velocity, pitch=pitch, start=start, end=end))
                pm.instruments.append(inst)

    buf = io.BytesIO()
    pm.write(buf)
    return buf.getvalue()


# --- Pydantic Models ---
class SyncNotesPayload(BaseModel):
    notes: List[Dict[str, Any]]
    bpm: float = 120.0
    stem_type: str = "synth"
    synth_count: int = 2


class ExportMidiPayload(BaseModel):
    session_id: Optional[str] = None
    filename: str = "stem_transcription.mid"
    notes: List[Dict[str, Any]]
    bpm: float = 120.0
    stem_type: str = "synth"
    synth_count: int = 2


class SaveToFolderPayload(BaseModel):
    session_id: Optional[str] = None
    output_folder: str
    filename: str = "stem_transcription.mid"
    notes: List[Dict[str, Any]]
    bpm: float = 120.0
    stem_type: str = "synth"
    synth_count: int = 2


class RecomputePayload(BaseModel):
    onset_threshold: float = 0.50
    frame_threshold: float = 0.30
    minimum_note_length_ms: float = 60.0
    min_frequency: Optional[float] = None
    max_frequency: Optional[float] = None
    band_split: bool = False
    synth_count: int = 2
    weights: Optional[Dict[str, float]] = None


class ReclusterPayload(BaseModel):
    synth_count: int = 2
    weights: Optional[Dict[str, float]] = None
    manual_overrides: Optional[Dict[str, int]] = None


class DrumsRecomputePayload(BaseModel):
    delta: float = 0.07
    wait: int = 3
    pre_max: int = 3
    post_max: int = 3
    drum_map: Optional[Dict[str, int]] = None


class AnalyzeSelectionPayload(BaseModel):
    start_s: float
    end_s: float
    pitch_midi: int = 60
    label: str = "Seçili Nota"


@app.get("/api/config")
def get_config() -> Dict[str, Any]:
    return {
        "default_output_folder": str(DEFAULT_OUTPUT_DIR),
        "supported_extensions": [".wav", ".mp3"],
        "drum_map": load_saved_drum_map(),
        "drum_labels": DRUM_LABELS_TR,
    }


@app.post("/api/drum-map")
def update_drum_map_endpoint(new_map: Dict[str, int]) -> Dict[str, Any]:
    saved = save_drum_map(new_map)
    return {"status": "ok", "drum_map": saved}


@app.post("/api/upload")
async def upload_audio(
    file: UploadFile = File(...),
    stem_type: str = Form("synth"),
) -> Dict[str, Any]:
    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Dosya adı bulunamadı. Lütfen geçerli bir WAV veya MP3 dosyası seçin.",
        )

    ext = pathlib.Path(file.filename).suffix.lower()
    if ext not in (".wav", ".mp3", ".flac", ".ogg"):
        raise HTTPException(
            status_code=400,
            detail=f"Desteklenmeyen dosya türü ({ext}). Lütfen bir .wav veya .mp3 ses dosyası yükleyin.",
        )

    session_id = uuid.uuid4().hex[:12]
    safe_stem = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in pathlib.Path(file.filename).stem)
    if not safe_stem:
        safe_stem = "audio_stem"

    saved_audio_path = UPLOAD_DIR / f"{session_id}_{safe_stem}{ext}"
    try:
        with open(saved_audio_path, "wb") as f_out:
            shutil.copyfileobj(file.file, f_out)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Dosya kaydedilirken hata oluştu: {exc}")

    try:
        y_stereo_raw, _ = librosa.load(str(saved_audio_path), sr=AUDIO_SAMPLE_RATE, mono=False)
        if y_stereo_raw.ndim == 2:
            y_mono = librosa.to_mono(y_stereo_raw)
            y_stereo = y_stereo_raw
        else:
            y_mono = y_stereo_raw
            y_stereo = None
        sr = AUDIO_SAMPLE_RATE
    except Exception as exc:
        saved_audio_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=400,
            detail=f"Ses dosyası okunamadı veya bozuk olabilir. Lütfen standart bir WAV veya MP3 dosyası deneyin. ({exc})",
        )

    if y_mono.size == 0 or len(y_mono) < int(sr * 0.1):
        saved_audio_path.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="Yüklenen ses dosyası çok kısa veya tamamen boş.")

    duration_s = float(len(y_mono) / sr)

    try:
        model = get_bp_model()
        model_output = run_inference(saved_audio_path, model)
        raw_notes = decode_notes_from_model_output(model_output, onset_thresh=0.25, frame_thresh=0.15, min_note_len_ms=23.0)
        raw_notes = extract_note_features(y_mono, y_stereo, sr, raw_notes)

        # Initial 2-cluster assignment on raw_notes
        clusters_2 = cluster_synth_notes(raw_notes, n_clusters=2)
        for n, c_id in zip(raw_notes, clusters_2):
            n["synthCluster"] = int(c_id)

        spectrogram_data_url = generate_midi_aligned_spectrogram_png(y_mono, sr)
        drum_result = detect_and_classify_drums(y_mono, sr)
        prod_guide = compute_production_guide(
            y_mono,
            y_stereo,
            sr,
            stem_type=stem_type,
            notes=drum_result["hits"] if stem_type == "drums" else raw_notes,
            synth_count=2,
        )
    except Exception as exc:
        logger.exception("Transcription error:")
        saved_audio_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail=f"Ses transkripsiyonu sırasında hata oluştu: {exc}")

    cleanup_old_sessions()

    if raw_notes:
        pitches = [n["pitch"] for n in raw_notes]
        freqs = [n["freq_hz"] for n in raw_notes]
        min_pitch, max_pitch = int(min(pitches)), int(max(pitches))
        detected_min_freq, detected_max_freq = float(min(freqs)), float(max(freqs))
    else:
        min_pitch, max_pitch = 36, 84
        detected_min_freq, detected_max_freq = 65.41, 1046.50

    SESSIONS[session_id] = {
        "session_id": session_id,
        "filename": file.filename,
        "base_name": safe_stem,
        "audio_path": str(saved_audio_path),
        "duration": round(duration_s, 4),
        "y_mono": y_mono,
        "y_stereo": y_stereo,
        "sr": sr,
        "model_output": model_output,
        "raw_notes": raw_notes,
        "band_split_notes": None,
        "drum_hits": drum_result["hits"],
        "synced_notes": raw_notes,
        "synced_bpm": 120.0,
        "synced_stem_type": stem_type,
        "synced_synth_count": 2,
    }

    return {
        "session_id": session_id,
        "filename": file.filename,
        "base_name": safe_stem,
        "audio_url": f"/api/audio/{session_id}",
        "duration": round(duration_s, 4),
        "raw_notes": raw_notes,
        "drum_hits": drum_result["hits"],
        "drum_map": drum_result["drum_map"],
        "drum_separation_status": drum_result["separation_model_status"],
        "production_guide": prod_guide,
        "spectrogram": {
            "image_data_url": spectrogram_data_url,
            "min_midi": 21,
            "max_midi": 108,
            "duration": round(duration_s, 4),
        },
        "detected_range": {
            "min_pitch": min_pitch,
            "max_pitch": max_pitch,
            "min_freq_hz": round(detected_min_freq, 1),
            "max_freq_hz": round(detected_max_freq, 1),
        },
    }


@app.post("/api/recompute/{session_id}")
def recompute_thresholds_endpoint(session_id: str, payload: RecomputePayload) -> Dict[str, Any]:
    """
    Phase 2 & 3: Recomputes active notes from cached Basic Pitch model_output (never re-runs neural net
    unless the optional band_split experiment is turned on for the first time).
    Marks which notes in the sensitive baseline survive the custom onset/frame thresholds so
    filtered-out notes remain visible as faded gray!
    """
    session = SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")

    y_mono = session["y_mono"]
    y_stereo = session["y_stereo"]
    sr = session["sr"]

    if payload.band_split:
        if session.get("band_split_notes") is None:
            model = get_bp_model()
            bands = filter_audio_into_bands(y_mono, sr)
            combined_notes: List[Dict[str, Any]] = []
            for band_name, y_band, f_lo, f_hi in bands:
                with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf_band:
                    tmp_path = tf_band.name
                try:
                    sf.write(tmp_path, y_band, sr)
                    b_out = run_inference(tmp_path, model)
                    b_notes = decode_notes_from_model_output(
                        b_out,
                        onset_thresh=0.28,
                        frame_thresh=0.18,
                        min_note_len_ms=25.0,
                        min_freq=f_lo,
                        max_freq=f_hi,
                    )
                    combined_notes.extend(b_notes)
                finally:
                    pathlib.Path(tmp_path).unlink(missing_ok=True)

            combined_notes.sort(key=lambda x: (x["start"], x["pitch"]))
            for idx, n in enumerate(combined_notes):
                n["id"] = idx
            combined_notes = extract_note_features(y_mono, y_stereo, sr, combined_notes)
            session["band_split_notes"] = combined_notes

        base_notes = [dict(n) for n in session["band_split_notes"]]
        for n in base_notes:
            n["pass_threshold"] = bool(
                n["onset_confidence"] >= payload.onset_threshold * 0.85
                and n["confidence"] >= payload.frame_threshold * 0.85
            )
    else:
        model_output = session["model_output"]
        frames = model_output["note"]
        onsets = model_output["onset"]
        min_frames = max(2, int(np.round(payload.minimum_note_length_ms / 1000.0 * (AUDIO_SAMPLE_RATE / FFT_HOP))))
        active_poly = bp_infer.output_to_notes_polyphonic(
            frames.copy(),
            onsets.copy(),
            onset_thresh=float(payload.onset_threshold),
            frame_thresh=float(payload.frame_threshold),
            min_note_len=min_frames,
            infer_onsets=True,
            max_freq=payload.max_frequency,
            min_freq=payload.min_frequency,
            melodia_trick=True,
        )
        times_s = bp_infer.model_frames_to_time(frames.shape[0])
        active_intervals = [
            (
                float(times_s[min(s_i, len(times_s) - 1)]),
                float(times_s[min(e_i, len(times_s) - 1)]),
                int(p_i),
            )
            for s_i, e_i, p_i, _ in active_poly
        ]

        base_notes = [dict(n) for n in session["raw_notes"]]
        for n in base_notes:
            matched = False
            for a_s, a_e, a_p in active_intervals:
                if a_p == n["pitch"] and (min(n["end"], a_e) - max(n["start"], a_s)) > 0.005:
                    matched = True
                    break
            n["pass_threshold"] = matched

    # Re-cluster surviving notes
    surviving_indices = [i for i, n in enumerate(base_notes) if n.get("pass_threshold", True)]
    surviving_notes = [base_notes[i] for i in surviving_indices]
    cluster_ids = cluster_synth_notes(surviving_notes, n_clusters=payload.synth_count, weights=payload.weights)
    for idx_in_base, c_id in zip(surviving_indices, cluster_ids):
        base_notes[idx_in_base]["synthCluster"] = int(c_id)

    return {"status": "ok", "notes": base_notes}


@app.post("/api/recluster/{session_id}")
def recluster_endpoint(session_id: str, payload: ReclusterPayload) -> Dict[str, Any]:
    """
    Phase 3: Instantly re-clusters cached notes when synth_count (2-4) or feature weights change.
    """
    session = SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")

    notes = session["raw_notes"]
    cluster_ids = cluster_synth_notes(notes, n_clusters=payload.synth_count, weights=payload.weights)
    overrides = payload.manual_overrides or {}

    for n, c_id in zip(notes, cluster_ids):
        nid_str = str(n["id"])
        if nid_str in overrides:
            n["synthCluster"] = int(overrides[nid_str])
        else:
            n["synthCluster"] = int(c_id)

    return {
        "status": "ok",
        "clusters": {str(n["id"]): int(n["synthCluster"]) for n in notes},
    }


@app.post("/api/drums-recompute/{session_id}")
def recompute_drums_endpoint(session_id: str, payload: DrumsRecomputePayload) -> Dict[str, Any]:
    """
    Phase 4: Re-runs librosa onset detection + 100ms hit classification with custom Advanced parameters.
    """
    session = SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")

    if payload.drum_map:
        save_drum_map(payload.drum_map)

    res = detect_and_classify_drums(
        session["y_mono"],
        session["sr"],
        delta=payload.delta,
        wait=payload.wait,
        pre_max=payload.pre_max,
        post_max=payload.post_max,
        drum_map=payload.drum_map,
    )
    session["drum_hits"] = res["hits"]
    return res


@app.post("/api/production-guide/{session_id}")
def get_production_guide_endpoint(session_id: str, payload: SyncNotesPayload) -> Dict[str, Any]:
    """
    Phase 5: Recomputes Recreation Cards based on the currently kept notes & cluster assignments.
    """
    session = SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")

    guide = compute_production_guide(
        session["y_mono"],
        session["y_stereo"],
        session["sr"],
        stem_type=payload.stem_type,
        notes=payload.notes,
        synth_count=payload.synth_count,
    )
    return guide


@app.post("/api/analyze-selection/{session_id}")
def analyze_selection_endpoint(session_id: str, payload: AnalyzeSelectionPayload) -> Dict[str, Any]:
    """
    Phase 5 item 4: Override automatic solo note choice by analyzing a user-selected note or time range.
    """
    session = SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")

    card = analyze_custom_selection(
        session["y_mono"],
        session["y_stereo"],
        session["sr"],
        start_s=payload.start_s,
        end_s=payload.end_s,
        pitch_midi=payload.pitch_midi,
        label=payload.label,
    )
    return {"status": "ok", "card": card}


@app.get("/api/audio/{session_id}")
def get_session_audio(session_id: str, request: Request) -> Response:
    session = SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")
    audio_path = pathlib.Path(session["audio_path"])
    if not audio_path.exists():
        raise HTTPException(status_code=404, detail="Ses dosyası bulunamadı.")

    ext = audio_path.suffix.lower()
    media_type = "audio/mpeg" if ext == ".mp3" else "audio/ogg" if ext == ".ogg" else "audio/flac" if ext == ".flac" else "audio/wav"

    file_size = audio_path.stat().st_size
    range_header = request.headers.get("range") or request.headers.get("Range")

    if range_header and range_header.strip().lower().startswith("bytes="):
        try:
            range_spec = range_header.strip().split("=", 1)[1]
            start_str, end_str = range_spec.split("-", 1)
            start = int(start_str) if start_str else 0
            end = int(end_str) if end_str else file_size - 1
            start = max(0, min(start, file_size - 1))
            end = max(start, min(end, file_size - 1))
            chunk_len = end - start + 1

            with open(audio_path, "rb") as f:
                f.seek(start)
                data = f.read(chunk_len)

            return Response(
                content=data,
                status_code=206,
                media_type=media_type,
                headers={
                    "Content-Range": f"bytes {start}-{end}/{file_size}",
                    "Accept-Ranges": "bytes",
                    "Content-Length": str(chunk_len),
                    "Cache-Control": "no-cache",
                },
            )
        except Exception:
            pass

    with open(audio_path, "rb") as f:
        data = f.read()

    return Response(
        content=data,
        status_code=200,
        media_type=media_type,
        headers={
            "Accept-Ranges": "bytes",
            "Content-Length": str(file_size),
            "Cache-Control": "no-cache",
        },
    )


@app.post("/api/sync-notes/{session_id}")
def sync_session_notes(session_id: str, payload: SyncNotesPayload) -> Dict[str, Any]:
    session = SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")
    session["synced_notes"] = payload.notes
    session["synced_bpm"] = payload.bpm
    session["synced_stem_type"] = payload.stem_type
    session["synced_synth_count"] = payload.synth_count
    return {"status": "ok", "count": len(payload.notes)}


@app.get("/api/midi-drag/{session_id}/{filename}")
def get_midi_for_drag(
    session_id: str,
    filename: str,
    stem_type: str = Query("synth"),
    bpm: float = Query(120.0),
    synth_count: int = Query(2),
) -> Response:
    session = SESSIONS.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Oturum bulunamadı.")

    notes = session.get("synced_notes", session["raw_notes"])
    use_bpm = session.get("synced_bpm", bpm)
    use_stem = session.get("synced_stem_type", stem_type)
    use_sc = session.get("synced_synth_count", synth_count)

    midi_bytes = build_midi_bytes(notes, bpm=use_bpm, stem_type=use_stem, synth_count=use_sc)
    safe_name = filename if filename.endswith(".mid") else f"{filename}.mid"
    return Response(
        content=midi_bytes,
        media_type="audio/midi",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_name}"',
            "Cache-Control": "no-store",
        },
    )


@app.post("/api/export-midi")
def export_midi_endpoint(payload: ExportMidiPayload) -> Response:
    midi_bytes = build_midi_bytes(
        payload.notes,
        bpm=payload.bpm,
        stem_type=payload.stem_type,
        synth_count=payload.synth_count,
    )
    safe_name = payload.filename if payload.filename.endswith(".mid") else f"{payload.filename}.mid"
    return Response(
        content=midi_bytes,
        media_type="audio/midi",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_name}"',
            "Cache-Control": "no-store",
        },
    )


@app.post("/api/export-synths-zip")
def export_synths_zip_endpoint(payload: ExportMidiPayload) -> Response:
    """
    Phase 3 item 5: Output one MIDI file with one track per synth ("Synth 1", "Synth 2"...)
    AND separate .mid files zipped.
    """
    k = max(1, min(4, int(payload.synth_count)))
    base = pathlib.Path(payload.filename).stem or "synth_stem"

    zip_buf = io.BytesIO()
    with zipfile.ZipFile(zip_buf, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        # 1. Combined multi-track MIDI
        combined_bytes = build_midi_bytes(
            payload.notes,
            bpm=payload.bpm,
            stem_type="synth",
            synth_count=k,
        )
        zf.writestr(f"{base}_All_Synths_MultiTrack.mid", combined_bytes)

        # 2. Separate .mid file per synth cluster
        for c_idx in range(k):
            c_notes = [n for n in payload.notes if int(n.get("synthCluster", 0)) == c_idx]
            single_bytes = build_midi_bytes(
                c_notes,
                bpm=payload.bpm,
                stem_type="synth",
                synth_count=1,
            )
            zf.writestr(f"{base}_Synth_{c_idx + 1}.mid", single_bytes)

    zip_name = f"{base}_synths_split.zip"
    return Response(
        content=zip_buf.getvalue(),
        media_type="application/zip",
        headers={
            "Content-Disposition": f'attachment; filename="{zip_name}"',
            "Cache-Control": "no-store",
        },
    )


@app.post("/api/save-to-folder")
def save_midi_to_folder(payload: SaveToFolderPayload) -> Dict[str, Any]:
    folder_str = (payload.output_folder or "").strip()
    folder_path = pathlib.Path(folder_str).expanduser() if folder_str else DEFAULT_OUTPUT_DIR

    try:
        folder_path.mkdir(parents=True, exist_ok=True)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Çıktı klasörü oluşturulamadı ({folder_path}): {exc}")

    safe_name = payload.filename.strip() or "stem_transcription.mid"
    if not safe_name.lower().endswith(".mid"):
        safe_name += ".mid"
    for bad_ch in '<>:"/\\|?*':
        safe_name = safe_name.replace(bad_ch, "_")

    target_path = folder_path / safe_name
    try:
        midi_bytes = build_midi_bytes(
            payload.notes,
            bpm=payload.bpm,
            stem_type=payload.stem_type,
            synth_count=payload.synth_count,
        )
        with open(target_path, "wb") as f_out:
            f_out.write(midi_bytes)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"MIDI dosyası kaydedilemedi ({target_path}): {exc}")

    return {
        "status": "ok",
        "saved_path": str(target_path.resolve()),
        "folder": str(folder_path.resolve()),
        "filename": safe_name,
        "note_count": len(payload.notes),
    }


@app.post("/api/browse-folder")
def browse_output_folder() -> Dict[str, Any]:
    try:
        import tkinter as tk
        from tkinter import filedialog

        root = tk.Tk()
        root.withdraw()
        root.attributes("-topmost", True)
        selected = filedialog.askdirectory(
            initialdir=str(DEFAULT_OUTPUT_DIR),
            title="Select MIDI Output Folder / MIDI Çıktı Klasörünü Seçin",
        )
        root.destroy()
        if selected:
            return {"status": "ok", "folder": str(pathlib.Path(selected).resolve())}
        return {"status": "cancelled", "folder": None}
    except Exception as exc:
        return {"status": "error", "message": str(exc), "folder": str(DEFAULT_OUTPUT_DIR)}


app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/")
def serve_index() -> FileResponse:
    return FileResponse(str(STATIC_DIR / "index.html"))
