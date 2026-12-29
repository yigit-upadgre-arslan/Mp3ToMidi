<div align="center">

# Stem-to-MIDI Studio (`Mp3ToMidi`)

**Offline Audio-to-MIDI Transcription, Multi-Synth Separation & FL Studio Production Guide**

Convert mixed or AI-generated audio stems (`.wav`, `.mp3`) into multi-channel `.mid` files for FL Studio, separate overlapping synth and drum layers, and inspect step-by-step sound-design recipes to recreate every sound from scratch.

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Basic Pitch](https://img.shields.io/badge/Basic_Pitch-ONNX_0.4.0-1DB954)](https://github.com/spotify/basic-pitch)
[![librosa](https://img.shields.io/badge/librosa-0.10+-FF6F00)](https://librosa.org)
[![scikit-learn](https://img.shields.io/badge/scikit--learn-1.5+-F7931E?logo=scikitlearn&logoColor=white)](https://scikit-learn.org)
[![Tone.js](https://img.shields.io/badge/Tone.js-Web_Audio-8A2BE2)](https://tonejs.github.io)

</div>

---

## Overview

**Stem-to-MIDI Studio** is a **100% local (offline)** desktop-style web studio tailored for music producers working with **FL Studio**. Drop in a `.wav` or `.mp3` stem and the studio will:

1. **Transcribe Notes Once** — Run Spotify's **Basic Pitch (ONNX)** neural model once per upload and cache raw posterior matrices so threshold and sensitivity tweaks update in ~100ms without re-running inference.
2. **Separate Layered Synths & Drums** — Cluster melodic notes into 2–4 distinct synth channels using acoustic feature extraction + K-Means, and detect/classify percussive hits into General MIDI Channel 10 drum lanes.
3. **Generate a Production Guide** — Analyze isolated solo notes (or any manually selected note) to estimate waveform type, filter cutoff movement, ADSR envelope, unison/detune, vibrato, and drum transients—paired with stock FL Studio plugin recommendations.

---

## Key Features

- **Single-Pass Transcription & Live Piano Roll** — View kept notes in color and filtered-out notes in faded gray with confidence shading over a MIDI-aligned Constant-Q Transform (CQT) spectrogram.
- **Instant Sensitivity Tuning** — Switch between `Clean`, `Balanced`, and `Sensitive` presets or fine-tune `onset_threshold`, `frame_threshold`, `minimum_note_length`, and frequency bounds with ~100ms debounced recomputation.
- **A/B Auditioning & Multi-Synth Filtering** — Toggle seamlessly between **A: Original Stem** (using Web Audio API frequency/time filtering) and **B: MIDI Playback (Tone.js)** while soloing or combining any subset of synth layers (`1–4`).
- **Multi-Synth Separation & Manual Reassignment** — Extracts spectral centroid, 13 MFCCs, note duration, pitch, and stereo pan per note for `scikit-learn` K-Means clustering. Reassign individual notes or multi-select with `Alt + Drag`.
- **Drum Onset Detection & Editable Drum Grid** — Detects transients via `librosa` and classifies the first ~100ms of each hit into `Kick`, `Snare`, `Clap`, `Closed Hat`, `Open Hat`, `Tom`, `Crash`, or `Ride` with a persistent General MIDI Channel 10 map (`drum_map.json`).
- **FL Studio Workflow & Exports** — Drag and drop MIDI directly into FL Studio, export a multi-channel `.mid` file, download separate `.mid` files in a `.zip` archive, or save straight to a local folder.
- **Beginner-Friendly Sound-Design Guide** — Estimates oscillator waveform (`Saw`/`Square`/`Triangle`/`Sine`), low-pass filter cutoff & sweep direction, ADSR envelope, unison/detune, vibrato, kick pitch sweep, and snare body/noise ratio, recommending built-in FL Studio plugins (`3x Osc`, `Sytrus`, `Harmless`, `BassDrum`, `FPC`).
- **Accuracy Benchmarking (`evaluate.py`)** — Evaluate `Precision`, `Recall`, and `F1` scores with `mir_eval` against reference FL Studio audio/MIDI pairs and grid-search optimal thresholds.

---

## Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│             Web Studio UI (static/ — HTML/CSS/JS)           │
│  Piano Roll + CQT Spectrogram │ Drum Grid │ Tone.js A/B     │
└──────────────────────────────┬──────────────────────────────┘
                               │ REST API (/api/*)
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 FastAPI Backend (app.py)                    │
│      Session Cache (ONNX Matrices) │ MIDI & ZIP Export      │
└──────────────┬───────────────────────────────┬──────────────┘
               │                               │
               ▼                               ▼
    ┌─────────────────────┐        ┌──────────────────────────┐
    │ Basic Pitch (ONNX)  │        │    analysis_engine.py    │
    │ Neural Note Matrix  │        │ librosa │ scikit-learn   │
    │ Inference (1-pass)  │        │ pretty_midi │ Sound Guide│
    └─────────────────────┘        └──────────────────────────┘
```

---

## Tech Stack

| Layer | Technology | Role |
| --- | --- | --- |
| **Backend** | Python 3.10+, FastAPI, Uvicorn | REST API, session caching, MIDI/ZIP generation, static UI hosting |
| **Transcription** | Spotify `basic-pitch` (`0.4.0`), `onnxruntime` | Neural polyphonic audio-to-MIDI inference |
| **Audio & ML** | `librosa`, `scikit-learn`, `scipy`, `numpy`, `soundfile` | CQT spectrograms, MFCC/spectral feature extraction, K-Means clustering, drum onset classification |
| **MIDI & Eval** | `pretty_midi`, `mido`, `mir_eval` | Multi-channel MIDI export, GM Channel 10 mapping, F1 evaluation |
| **Frontend** | Vanilla JS, HTML5 Canvas, Web Audio API, Tone.js | Interactive Piano Roll, Drum Grid, A/B audio/MIDI auditioning, drag-and-drop |

---

## Getting Started

### Prerequisites

- **Python** `3.10+`

### Installation & Running

1. **Clone the repository**
   ```bash
   git clone https://github.com/yigit-upadgre-arslan/Mp3ToMidi.git
   cd Mp3ToMidi
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Start the local server**
   ```bash
   python -m uvicorn app:app --host 127.0.0.1 --port 8000
   ```

4. Open **http://127.0.0.1:8000** in your browser.

---

## Evaluating Accuracy (`evaluate.py`)

Measure transcription accuracy (`Precision`, `Recall`, `F1`) and find optimal thresholds using a reference pair exported from FL Studio:

1. In FL Studio, write a melody or chord progression (e.g., using *3x Osc* or *FL Keys*, with reverb/delay disabled for clean measurement).
2. Export the MIDI via `File → Export as MIDI file...` as `reference.mid`.
3. Export the audio via `File → Export → Wave file...` as `reference.wav`.
4. Run the grid-search evaluation script:
   ```bash
   python evaluate.py --audio reference.wav --midi reference.mid
   ```

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/config` | Return default presets, thresholds, and saved drum map |
| `POST` | `/api/upload` | Upload stem, run single-pass Basic Pitch inference, and generate CQT spectrogram |
| `POST` | `/api/recompute/{session_id}` | Re-threshold cached Basic Pitch matrices without re-running the model |
| `POST` | `/api/recluster/{session_id}` | Re-run K-Means synth layer separation with updated cluster count |
| `POST` | `/api/drums-recompute/{session_id}` | Re-run drum onset detection and hit classification with custom parameters |
| `POST` | `/api/drum-map` | Save custom General MIDI Channel 10 note mappings to `drum_map.json` |
| `POST` | `/api/production-guide/{session_id}` | Compute per-synth and drum sound-design recipes from solo notes |
| `POST` | `/api/analyze-selection/{session_id}` | Run sound-design analysis on a user-selected note in the Piano Roll |
| `GET` | `/api/audio/{session_id}` | Stream original or band-filtered stem audio for A/B auditioning |
| `POST` | `/api/sync-notes/{session_id}` | Sync manual note edits and synth channel reassignments |
| `GET` | `/api/midi-drag/{session_id}/{filename}` | Serve generated `.mid` for direct drag-and-drop into FL Studio |
| `POST` | `/api/export-midi` | Download a multi-channel `.mid` file |
| `POST` | `/api/export-synths-zip` | Download separated synth tracks as individual `.mid` files inside a `.zip` |
| `POST` | `/api/save-to-folder` | Save exported MIDI files directly to a local directory |

---

## Project Structure

```text
Mp3ToMidi/
├── app.py                  # FastAPI server, Basic Pitch caching, MIDI/ZIP export routes
├── analysis_engine.py      # Feature extraction, K-Means synth separation, drum classifier & guide
├── evaluate.py             # mir_eval Precision/Recall/F1 benchmarking & threshold grid search
├── requirements.txt        # Python dependencies
├── SPEC.md                 # Design & implementation specification
├── README.md               # Project documentation
└── static/
    ├── index.html          # Studio UI layout
    ├── styles.css          # Dark studio theme & component styles
    ├── app.js              # Piano Roll, Drum Grid, A/B Web Audio/Tone.js player & API client
    └── vendor/tone.js      # Local Tone.js bundle for offline MIDI playback
```
