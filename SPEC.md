# Stem-to-MIDI Studio — SPEC

## Durum
Her aşama bittiğinde ve ben test edip onayladığımda ilgili kutuyu işaretle.

- [x] Aşama 1: Çekirdek transkripsiyon + canlı piano roll
- [x] Aşama 2: Hassasiyet sistemi
- [x] Aşama 3: Tek synth stem'i içindeki synth'leri ayırma
- [x] Aşama 4: Davullar
- [x] Aşama 5: Prodüksiyon Rehberi

## Nasıl çalışılacak
- Bu dosyayı baştan sona oku.
- Aynı anda SADECE tek bir aşamayı yap.
- Aşama bitince nasıl test edeceğimi adım adım anlat ve onayımı bekle.
- Onay gelince Durum listesindeki kutuyu işaretle ve bir sonraki aşamaya geçmeden bekle.

---

## PROJECT: Stem-to-MIDI Studio (local app)

You are building a local app that takes audio stems (often AI-generated,
where several instruments are mixed into one stem file) and converts them
to MIDI for use in FL Studio. It also helps me understand how to recreate
each sound in my DAW. I am a beginner at sound design, so explanations
must be simple and step by step.

## GENERAL RULES
- Python + FastAPI backend, simple HTML/JS frontend (no heavy framework).
- Runs fully locally. No cloud calls. NO AI/LLM integration inside the app.
- Do NOT export audio samples. Output is MIDI and on-screen guidance only.
- Write a beginner-friendly README (setup, run, how to use) and
  requirements.txt. Error messages must be easy to understand.
- Work in the phases below. Finish ONE phase, tell me how to test it,
  and wait for my confirmation before starting the next.
- Look up current library APIs/defaults in official docs instead of
  guessing (Basic Pitch, librosa, mir_eval, scikit-learn, any drum
  separation model). If something cannot be installed or does not work,
  tell me clearly and use the fallback.

## STEM TYPES
The user picks a stem type after upload: Synth, Drums, Bass.
- Synth: polyphonic transcription + splitting into separate synths.
- Bass: Basic Pitch, monophonic-style settings, one track, no clustering.
- Drums: hit detection + classification (kick, snare, etc.).

---

## PHASE 1: Core transcription + live piano roll
1. Upload audio (WAV/MP3) and choose stem type.
2. On upload, run the heavy work ONCE on the backend: Basic Pitch with
   very sensitive settings, per-note data (start, end, pitch, velocity,
   confidence), and the spectrogram. Send the raw note list and the
   spectrogram to the browser and cache them. Never re-run the model
   when a setting changes.
3. Piano roll preview (canvas) next to the controls:
   - Zoom: ctrl+wheel horizontal, shift+wheel vertical, +/- buttons, a
     "fit" button, drag to pan.
   - Playhead synced to audio playback, click to seek, loop region.
   - A/B player: original stem vs. MIDI synthesized in the browser
     (Tone.js), one-click toggle, kept in sync.
   - Spectrogram of the original audio as a faint toggleable background.
   - Notes removed by the current settings stay visible as faded gray,
     with a live counter ("142 kept / 38 removed").
   - Keyboard shortcuts: space = play/pause, L = loop, Z = fit zoom.
4. Core settings (first version only these 6):
   stem type, sensitivity profile (Clean / Balanced default / Sensitive),
   synth count (Synth only), min note length, min velocity, quantize
   (off, 1/16, 1/32) with a manual BPM field.
5. Instant settings (min length, min velocity, quantize, frequency
   range, merge overlapping duplicate notes) are applied in the browser
   on the cached note list with immediate redraw.
6. Pipeline order: transcribe sensitively first, then apply a separate
   cleanup step (min length, min velocity, merge duplicates). Missed
   notes cannot be recovered later, extra notes can be removed.
7. Each control has a short tooltip: what raising/lowering it does.
8. Export the MIDI file. Also add drag-and-drop of the .mid out of the
   app (Chrome DownloadURL technique) plus a fallback button
   "Save to output folder" (configurable folder).

## PHASE 2: Sensitivity system
1. Profiles map to Basic Pitch onset_threshold, frame_threshold,
   minimum_note_length and min/max frequency. Base them on the
   library's current documented defaults.
2. An "Advanced" panel (collapsed by default) with sliders for those
   parameters; min/max frequency pre-filled from the stem's detected
   range. Selecting a profile fills the sliders.
3. Settings that need recomputation (thresholds) call a fast backend
   endpoint that reuses cached model outputs. Debounce ~100 ms and also
   update on slider release; show a small "updating..." indicator.
4. Add a per-note confidence display (darker = more confident).
5. Separate evaluation script (not in the UI): given audio + ground
   truth MIDI, compute precision, recall, F1 with mir_eval and
   grid-search parameters for best F1. Explain in the README how I make
   a test pair (export a MIDI I wrote as audio from FL Studio).

## PHASE 3: Splitting multiple synths inside one synth stem
1. User enters how many synths are in the stem (2-4). Changing it
   re-clusters instantly (reuse cached features).
2. For each note, extract from the audio segment where it plays:
   spectral centroid, MFCC means (13), duration, pitch, stereo pan
   (if stereo). Normalize and cluster with k-means (scikit-learn).
3. Optional experiment (off by default): split the stem into low/mid/
   high frequency bands before transcription to reduce overlap.
4. Optional feature weights in Advanced (e.g. raise pitch weight).
5. Output: one MIDI file with one track per synth ("Synth 1",
   "Synth 2"...) and also separate .mid files zipped.
6. Piano roll shows each cluster in a different color; let me manually
   move a note or a selection of notes to another cluster to fix
   mistakes.
7. Be honest in the UI: splitting is approximate and works best when
   the synths differ in register and timbre.

## PHASE 4: Drums
1. Try a pretrained drum-separation model first (kick / snare /
   hi-hat / toms / cymbals). If it cannot be installed or runs too
   slow, use the fallback and tell me.
2. Detect onsets with librosa (delta, wait, pre/post max exposed in
   Advanced).
3. For each hit analyze the first ~100 ms: band energies (low/mid/
   high), spectral centroid, zero-crossing rate, decay time. Classify
   as kick, snare, clap, closed hat, open hat, tom, cymbal with rules
   first, k-means if rules are unsure.
4. Write MIDI on channel 10 with the General MIDI drum map: kick 36,
   snare 38, clap 39, closed hat 42, open hat 46, toms 45/47/50,
   crash 49, ride 51. Let me edit this mapping and save it so my own
   drum kit mapping is remembered.
5. Velocity from each hit's peak amplitude, scaled to 1-127.
6. Drum grid preview: one row per drum type, same zoom/playhead/A-B as
   the piano roll. Let me reassign a whole row if it is misclassified.

## PHASE 5: Production Guide (main feature)
Goal: remove my indecision about how to recreate each sound. For every
detected element (each synth cluster, bass, each drum type) show a
"recreation card" computed from signal analysis only. Everything is
labeled "Estimated".

Synth clusters:
1. Find "solo notes" for each cluster: notes that do not overlap in
   time with any note from another cluster.
2. Rank solo notes by length and transcription confidence, take the top
   3-5, analyze each, and report the median.
3. If a cluster has no solo notes, still show the card with a clear
   low-confidence warning.
4. Let me click any note or select a time range in the piano roll and
   press "Analyze this note" to override the automatic choice.

Measurements:
- Synth/bass: waveform guess (sine/saw/square/triangle from harmonic
  ratios), low-pass cutoff estimate and whether it moves over the note,
  ADSR from the amplitude envelope, vibrato/LFO, unison/detune
  (beating, widened peaks), sub-bass vs harmonic-rich, mono/stereo.
- Kick: start/end frequency of the pitch sweep, decay time, click.
- Snare/clap: body frequency, noise ratio, decay.
- Hats/cymbals: noise high-pass point, decay (closed vs open).

Every measured value gets a short built-in plain-language explanation
(static text, no AI) of what it means and which knob to turn, written
for a beginner. Example: "Waveform: Saw (estimated) -> bright, rich
sound. Set your oscillator to saw."
Add a warning that reverb/delay/chorus in the stem can distort the
estimates.

Also suggest, per element, which FL Studio built-in plugin to open
(verify plugin names), and finish with a step-by-step checklist page
with checkboxes: import MIDI per track, set up sounds, A/B check
against the original stem, fine-tune by ear.

## NON-GOALS (do not build)
- In-app Gemini/LLM features, audio sample export, tempo/key
  detection, chord detection (maybe later).
