#!/usr/bin/env python3
"""
Stem-to-MIDI Studio — Offline Evaluation & Parameter Grid-Search Script (Phase 2)

Given an audio file (.wav/.mp3) and its ground-truth MIDI file (.mid), this script:
1. Runs Basic Pitch inference ONCE on the audio file.
2. Evaluates standard profiles (Clean, Balanced, Sensitive) using mir_eval
   (Precision, Recall, F1 with onset + pitch + offset overlap, and onset-only F1).
3. Performs a grid search over onset_threshold, frame_threshold, and minimum_note_length
   to find the parameter combination that maximizes F1 score for your stem.

Usage:
    python evaluate.py --audio my_stem.wav --midi my_ground_truth.mid
    python evaluate.py --audio my_stem.wav --midi my_ground_truth.mid --no-offset
"""

import argparse
import pathlib
import sys
from typing import Dict, List, Tuple

import basic_pitch
import basic_pitch.note_creation as bp_infer
import librosa
import mir_eval
import numpy as np
import pretty_midi
from basic_pitch import ICASSP_2022_MODEL_PATH
from basic_pitch.constants import AUDIO_SAMPLE_RATE, FFT_HOP
from basic_pitch.inference import Model, run_inference


def load_ground_truth_midi(midi_path: pathlib.Path) -> Tuple[np.ndarray, np.ndarray]:
    """Extract reference (start, end) intervals and frequencies in Hz from a MIDI file."""
    pm = pretty_midi.PrettyMIDI(str(midi_path))
    intervals: List[List[float]] = []
    pitches_midi: List[int] = []

    for inst in pm.instruments:
        if inst.is_drum:
            continue
        for note in inst.notes:
            if note.end > note.start:
                intervals.append([float(note.start), float(note.end)])
                pitches_midi.append(int(note.pitch))

    if not intervals:
        return np.empty((0, 2)), np.empty((0,))

    order = np.argsort([iv[0] for iv in intervals])
    ref_intervals = np.array(intervals, dtype=float)[order]
    ref_pitches_hz = librosa.midi_to_hz(np.array(pitches_midi, dtype=float)[order])
    return ref_intervals, ref_pitches_hz


def decode_notes_for_params(
    model_output: Dict[str, np.ndarray],
    onset_threshold: float,
    frame_threshold: float,
    min_note_length_ms: float,
    min_freq: float = None,
    max_freq: float = None,
) -> Tuple[np.ndarray, np.ndarray]:
    """Decode cached Basic Pitch model_output into (est_intervals, est_pitches_hz)."""
    min_note_frames = max(1, int(np.round(min_note_length_ms / 1000.0 * (AUDIO_SAMPLE_RATE / FFT_HOP))))
    copied_output = {
        "note": model_output["note"].copy(),
        "onset": model_output["onset"].copy(),
        "contour": model_output["contour"].copy(),
    }
    _, note_events = bp_infer.model_output_to_notes(
        copied_output,
        onset_thresh=onset_threshold,
        frame_thresh=frame_threshold,
        min_note_len=min_note_frames,
        min_freq=min_freq,
        max_freq=max_freq,
        include_pitch_bends=False,
        multiple_pitch_bends=False,
        melodia_trick=True,
    )

    if not note_events:
        return np.empty((0, 2)), np.empty((0,))

    intervals = []
    pitches = []
    for start_s, end_s, pitch_midi, _, _ in note_events:
        if end_s > start_s:
            intervals.append([float(start_s), float(end_s)])
            pitches.append(int(pitch_midi))

    if not intervals:
        return np.empty((0, 2)), np.empty((0,))

    order = np.argsort([iv[0] for iv in intervals])
    est_intervals = np.array(intervals, dtype=float)[order]
    est_pitches_hz = librosa.midi_to_hz(np.array(pitches, dtype=float)[order])
    return est_intervals, est_pitches_hz


def compute_metrics(
    ref_intervals: np.ndarray,
    ref_pitches_hz: np.ndarray,
    est_intervals: np.ndarray,
    est_pitches_hz: np.ndarray,
    use_offset: bool = True,
) -> Tuple[float, float, float]:
    """Compute (Precision, Recall, F1) using mir_eval.transcription."""
    if len(ref_intervals) == 0 or len(est_intervals) == 0:
        return 0.0, 0.0, 0.0

    offset_ratio = 0.2 if use_offset else None
    p, r, f1, _ = mir_eval.transcription.precision_recall_f1_overlap(
        ref_intervals,
        ref_pitches_hz,
        est_intervals,
        est_pitches_hz,
        onset_tolerance=0.05,
        pitch_tolerance=50.0,
        offset_ratio=offset_ratio,
    )
    return float(p), float(r), float(f1)


def main() -> int:
    parser = argparse.ArgumentParser(description="Evaluate Basic Pitch transcription & grid-search best parameters.")
    parser.add_argument("--audio", required=True, type=pathlib.Path, help="Path to input audio file (.wav or .mp3)")
    parser.add_argument("--midi", required=True, type=pathlib.Path, help="Path to ground-truth MIDI file (.mid)")
    parser.add_argument(
        "--no-offset",
        action="store_true",
        help="Evaluate note onset + pitch only (ignore note offset/release duration)",
    )
    args = parser.parse_args()

    if not args.audio.exists():
        print(f"[HATA] Ses dosyası bulunamadı: {args.audio}", file=sys.stderr)
        return 1
    if not args.midi.exists():
        print(f"[HATA] Ground-truth MIDI dosyası bulunamadı: {args.midi}", file=sys.stderr)
        return 1

    print(f"1) Ground-truth MIDI okunuyor: {args.midi}")
    ref_intervals, ref_pitches_hz = load_ground_truth_midi(args.midi)
    print(f"   Referans nota sayısı: {len(ref_intervals)}")
    if len(ref_intervals) == 0:
        print("[HATA] Ground-truth MIDI içinde enstrüman notası bulunamadı.", file=sys.stderr)
        return 1

    print(f"2) Basic Pitch modeli çalıştırılıyor (tek seferlik): {args.audio}")
    model = Model(ICASSP_2022_MODEL_PATH)
    model_output = run_inference(args.audio, model)

    use_offset = not args.no_offset
    mode_label = "Onset + Pitch + Offset" if use_offset else "Onset + Pitch (No Offset)"
    print(f"\n--- Hazır Profiller ({mode_label}) ---")
    profiles = {
        "Clean": (0.65, 0.45, 130.0),
        "Balanced (Default)": (0.50, 0.30, 127.7),
        "Sensitive": (0.25, 0.15, 35.0),
    }

    for name, (on_t, fr_t, min_ms) in profiles.items():
        est_iv, est_hz = decode_notes_for_params(model_output, on_t, fr_t, min_ms)
        p, r, f1 = compute_metrics(ref_intervals, ref_pitches_hz, est_iv, est_hz, use_offset=use_offset)
        print(
            f"  {name:20s} | onset={on_t:.2f}, frame={fr_t:.2f}, min_len={min_ms:5.1f}ms "
            f"-> Precision={p:.3f} | Recall={r:.3f} | F1={f1:.3f} (Notalar: {len(est_iv)})"
        )

    print(f"\n3) En iyi F1 skoru için Grid Search başlatılıyor...")
    onset_grid = [0.25, 0.35, 0.45, 0.50, 0.60, 0.70]
    frame_grid = [0.15, 0.25, 0.30, 0.40, 0.50]
    min_len_grid = [35.0, 60.0, 90.0, 127.7, 160.0]

    best_f1 = -1.0
    best_params = None
    best_metrics = (0.0, 0.0, 0.0)

    for on_t in onset_grid:
        for fr_t in frame_grid:
            if fr_t > on_t:
                continue
            for min_ms in min_len_grid:
                est_iv, est_hz = decode_notes_for_params(model_output, on_t, fr_t, min_ms)
                p, r, f1 = compute_metrics(ref_intervals, ref_pitches_hz, est_iv, est_hz, use_offset=use_offset)
                if f1 > best_f1:
                    best_f1 = f1
                    best_params = (on_t, fr_t, min_ms, len(est_iv))
                    best_metrics = (p, r, f1)

    if best_params:
        on_t, fr_t, min_ms, n_cnt = best_params
        p, r, f1 = best_metrics
        print("\n=== EN İYİ PARAMETRELER (BEST F1) ===")
        print(f"  onset_threshold     : {on_t:.2f}")
        print(f"  frame_threshold     : {fr_t:.2f}")
        print(f"  minimum_note_length : {min_ms:.1f} ms")
        print(f"  Tahmin edilen nota  : {n_cnt}")
        print(f"  Precision           : {p:.4f}")
        print(f"  Recall              : {r:.4f}")
        print(f"  F1 Score            : {f1:.4f}")
        print("\nBu değerleri uygulamadaki 'Advanced (Gelişmiş)' paneline girerek kullanabilirsiniz.")

    return 0


if __name__ == "__main__":
    sys.exit(main())
