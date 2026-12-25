(() => {
  "use strict";

  const KEY_WIDTH = 92; // Wide enough for both Piano Keys and Drum Row Labels
  const RULER_HEIGHT = 28;
  const MIN_MIDI = 21;
  const MAX_MIDI = 108;
  const TOTAL_KEYS = MAX_MIDI - MIN_MIDI + 1;
  const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const NOTE_NAMES_TR = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];

  const CHORD_DEFS = {
    major: {
      name: "Majör",
      shortSuffix: "",
      intervals: [0, 4, 7],
      intervalLabels: ["Kök (0)", "+4 Y.Ses (Maj 3)", "+7 Y.Ses (Tam 5)"],
      emotion: "☀️ Mutlu, Parlak, Enerjik",
      recipe: (rName, nNames) =>
        `<strong>Piano Roll'da Nasıl Yazılır?</strong> Kök notaya (<strong>${nNames[0]}</strong>) bir nota koyun, <strong>+4 kutu (yarım ses)</strong> yukarı çıkıp <strong>${nNames[1]}</strong> koyun, ardından <strong>+3 kutu</strong> daha çıkıp (toplam +7) <strong>${nNames[2]}</strong> koyun (Formül: <code>0 – 4 – 7</code>).`,
    },
    minor: {
      name: "Minör",
      shortSuffix: "m",
      intervals: [0, 3, 7],
      intervalLabels: ["Kök (0)", "+3 Y.Ses (Min 3)", "+7 Y.Ses (Tam 5)"],
      emotion: "🌧️ Duygusal, Hüzünlü, Derin",
      recipe: (rName, nNames) =>
        `<strong>Piano Roll'da Nasıl Yazılır?</strong> Kök notaya (<strong>${nNames[0]}</strong>) bir nota koyun, <strong>+3 kutu (yarım ses)</strong> yukarı çıkıp <strong>${nNames[1]}</strong> koyun, ardından <strong>+4 kutu</strong> daha çıkıp (toplam +7) <strong>${nNames[2]}</strong> koyun (Formül: <code>0 – 3 – 7</code>).`,
    },
    maj7: {
      name: "Majör 7 (Maj7)",
      shortSuffix: "maj7",
      intervals: [0, 4, 7, 11],
      intervalLabels: ["Kök (0)", "+4 (Maj 3)", "+7 (Tam 5)", "+11 (Maj 7)"],
      emotion: "✨ Rüya Gibi, Nostaljik, Jazzy",
      recipe: (rName, nNames) =>
        `<strong>Piano Roll'da Nasıl Yazılır?</strong> Majör akoru (<strong>${nNames[0]} – ${nNames[1]} – ${nNames[2]}</strong>) kurduktan sonra en üste <strong>+4 kutu</strong> daha ekleyerek (kökten +11) <strong>${nNames[3]}</strong> notasını koyun (Formül: <code>0 – 4 – 7 – 11</code>).`,
    },
    min7: {
      name: "Minör 7 (m7)",
      shortSuffix: "m7",
      intervals: [0, 3, 7, 10],
      intervalLabels: ["Kök (0)", "+3 (Min 3)", "+7 (Tam 5)", "+10 (Min 7)"],
      emotion: "🌙 Lo-Fi, Yumuşak, Chill, Gece",
      recipe: (rName, nNames) =>
        `<strong>Piano Roll'da Nasıl Yazılır?</strong> Minör akoru (<strong>${nNames[0]} – ${nNames[1]} – ${nNames[2]}</strong>) kurduktan sonra en üste <strong>+3 kutu</strong> daha ekleyerek (kökten +10) <strong>${nNames[3]}</strong> notasını koyun (Formül: <code>0 – 3 – 7 – 10</code>).`,
    },
    dom7: {
      name: "Dominant 7 (7)",
      shortSuffix: "7",
      intervals: [0, 4, 7, 10],
      intervalLabels: ["Kök (0)", "+4 (Maj 3)", "+7 (Tam 5)", "+10 (Min 7)"],
      emotion: "⚡ Gerilimli, Blues/Funk, Çözülmek İsteyen",
      recipe: (rName, nNames) =>
        `<strong>Piano Roll'da Nasıl Yazılır?</strong> Majör akorun üstüne <strong>+3 kutu</strong> (kökten +10) ekleyerek <strong>${nNames.join(" – ")}</strong> dizilimini oluşturun (Formül: <code>0 – 4 – 7 – 10</code>).`,
    },
    sus4: {
      name: "Sus4 (Asılı 4'lü)",
      shortSuffix: "sus4",
      intervals: [0, 5, 7],
      intervalLabels: ["Kök (0)", "+5 (Tam 4)", "+7 (Tam 5)"],
      emotion: "🌊 Asılı Kalan, Merak Uyandıran, Elektronik",
      recipe: (rName, nNames) =>
        `<strong>Piano Roll'da Nasıl Yazılır?</strong> Ortadaki 3'lü notayı kaldırıp yerine kökten <strong>+5 kutu</strong> yukarıya <strong>${nNames[1]}</strong> ve <strong>+7 kutu</strong> yukarıya <strong>${nNames[2]}</strong> koyun (Formül: <code>0 – 5 – 7</code>).`,
    },
    sus2: {
      name: "Sus2 (Açık 2'li)",
      shortSuffix: "sus2",
      intervals: [0, 2, 7],
      intervalLabels: ["Kök (0)", "+2 (Büyük 2)", "+7 (Tam 5)"],
      emotion: "🍃 Ferah, Uzay/Ambient, Modern Pop",
      recipe: (rName, nNames) =>
        `<strong>Piano Roll'da Nasıl Yazılır?</strong> Kök notadan (<strong>${nNames[0]}</strong>) <strong>+2 kutu</strong> yukarıya <strong>${nNames[1]}</strong> ve <strong>+7 kutu</strong> yukarıya <strong>${nNames[2]}</strong> koyun (Formül: <code>0 – 2 – 7</code>).`,
    },
    power: {
      name: "Power Chord (5'li)",
      shortSuffix: "5",
      intervals: [0, 7, 12],
      intervalLabels: ["Kök (0)", "+7 (Tam 5)", "+12 (Oktav)"],
      emotion: "🔥 Güçlü, Net, Synth Lead / Bass Katmanı",
      recipe: (rName, nNames) =>
        `<strong>Piano Roll'da Nasıl Yazılır?</strong> Kök nota (<strong>${nNames[0]}</strong>), <strong>+7 kutu</strong> üstü (<strong>${nNames[1]}</strong>) ve <strong>+12 kutu</strong> tam oktav üstünü (<strong>${nNames[2]}</strong>) birlikte yazın (Formül: <code>0 – 7 – 12</code>).`,
    },
  };

  const DRUM_ROWS = [
    { key: "ride", label: "Ride", color: "#38bdf8" },
    { key: "crash", label: "Crash", color: "#0ea5e9" },
    { key: "tom_high", label: "High Tom", color: "#a855f7" },
    { key: "tom_mid", label: "Mid Tom", color: "#8b5cf6" },
    { key: "tom_low", label: "Low Tom", color: "#6366f1" },
    { key: "open_hat", label: "Open Hat", color: "#eab308" },
    { key: "closed_hat", label: "Closed Hat", color: "#facc15" },
    { key: "clap", label: "Clap", color: "#ec4899" },
    { key: "snare", label: "Snare", color: "#f97316" },
    { key: "kick", label: "Kick", color: "#ef4444" },
  ];

  const SYNTH_COLORS = [
    { fill: "#00f0ff", stroke: "#bae6fd", name: "Synth 1 (Elektrik Camgöbeği)" },
    { fill: "#00f5a0", stroke: "#a7f3d0", name: "Synth 2 (Biyolüminesan Mint)" },
    { fill: "#c084fc", stroke: "#f3e8ff", name: "Synth 3 (Prizmatik Mor)" },
    { fill: "#ff2a85", stroke: "#fbcfe8", name: "Synth 4 (Holografik Mercan)" },
  ];

  const state = {
    sessionId: null,
    filename: null,
    baseName: "stem",
    duration: 10.0,
    localAudioObjectUrl: null,

    // Cached backend outputs
    rawNotes: [],
    drumHits: [],
    drumMap: {
      kick: 36,
      snare: 38,
      clap: 39,
      closed_hat: 42,
      open_hat: 46,
      tom_low: 45,
      tom_mid: 47,
      tom_high: 50,
      crash: 49,
      ride: 51,
    },
    detectedRange: { min_freq_hz: 27, max_freq_hz: 4186, min_pitch: 36, max_pitch: 84 },
    productionGuide: { cards: [], effects_warning: "" },
    customAnalyzedCard: null,

    // Processed notes for current view
    processedNotes: [],
    keptNotes: [],
    removedNotes: [],
    spectrogramImg: null,
    showSpectrogram: true,

    // 6 Core Settings
    stemType: "synth", // 'synth' | 'bass' | 'drums'
    sensitivityProfile: "balanced", // 'clean' | 'balanced' | 'sensitive'
    synthCount: 2, // 1..4
    activeSynths: new Set([0, 1, 2, 3]), // Multi-select synth indices enabled for listening
    minLengthMs: 60,
    minVelocity: 20,
    quantize: "off",
    bpm: 120,

    // Cleanup & Phase 2/3/4 Advanced Settings
    minFreqHz: 27,
    maxFreqHz: 4186,
    mergeDuplicates: true,
    confidenceShading: true,
    onsetThreshold: 0.50,
    frameThreshold: 0.30,
    weightPitch: 1.5,
    weightTimbre: 1.0,
    bandSplit: false,
    manualClusterOverrides: {}, // noteId -> clusterIdx

    // Drum Advanced Settings
    drumDelta: 0.07,
    drumWait: 3,
    drumPreMax: 3,
    drumPostMax: 3,

    // Transport & A/B
    isPlaying: false,
    playheadTime: 0.0,
    abMode: "A", // 'A' = Original Stem, 'B' = Tone.js MIDI
    loopEnabled: false,
    loopStart: 0.0,
    loopEnd: 4.0,

    // Viewport
    viewStartSec: 0.0,
    viewEndSec: 10.0,
    viewMinMidi: 36,
    viewMaxMidi: 84,

    // Interaction & Selection
    isDraggingCanvas: false,
    isBoxSelecting: false,
    boxSelectStart: null,
    boxSelectEnd: null,
    selectedNoteIds: new Set(),
    isDraggingRuler: false,
    draggingLoopHandle: null,
    dragStartX: 0,
    dragStartY: 0,
    dragViewStartSec: 0,
    dragViewEndSec: 0,
    dragViewMinMidi: 36,
    dragViewMaxMidi: 84,
    rulerSelectionAnchor: 0,
    hoveredNote: null,

    // Chord & Note Trainer (Ear + Piano Roll Learning)
    trainerRoot: 0, // 0 = C .. 11 = B
    trainerChordType: "major",
    trainerBaseOctave: 4, // C4 = MIDI 60
    trainerHighlight: null, // { title, pitches: [60,64,67], labels: {}, startSec, endSec }
    detectedKeyText: "Henüz ses yüklenmedi",
    detectedStemChords: [],
    activeStemChordIdx: -1,

    // Ear Training Quiz State
    quizMode: "chord", // 'chord' | 'note'
    quizCurrentQuestion: null, // { answerKey, answerLabel, pitches, root, ctype }
    quizScore: 0,
    quizTotal: 0,
    quizStreak: 0,
    quizAnswered: false,
  };

  // --- DOM Elements ---
  const audioUploadInput = document.getElementById("audioUploadInput");
  const uploadDropzone = document.getElementById("uploadDropzone");
  const uploadFileName = document.getElementById("uploadFileName");
  const statusBadge = document.getElementById("statusBadge");
  const updatingIndicator = document.getElementById("updatingIndicator");
  const alertBanner = document.getElementById("alertBanner");
  const alertText = document.getElementById("alertText");
  const alertCloseBtn = document.getElementById("alertCloseBtn");

  const tabSplitBtn = document.getElementById("tabSplitBtn");
  const tabPianoBtn = document.getElementById("tabPianoBtn");
  const tabTrainerBtn = document.getElementById("tabTrainerBtn");
  const tabGuideBtn = document.getElementById("tabGuideBtn");
  const guideCardCount = document.getElementById("guideCardCount");
  const splitContent = document.getElementById("splitContent");
  const canvasWrapper = document.getElementById("canvasWrapper");
  const trainerPanel = document.getElementById("trainerPanel");
  const productionGuidePanel = document.getElementById("productionGuidePanel");
  const openTrainerFromEmptyBtn = document.getElementById("openTrainerFromEmptyBtn");

  // Hub & Sub-Screen Navigation DOM Elements
  const subscreenLayout = document.getElementById("subscreenLayout");
  const subscreenSidebar = document.getElementById("subscreenSidebar");
  const studioCanvasSlot = document.getElementById("studioCanvasSlot");
  const trainerCanvasSlot = document.getElementById("trainerCanvasSlot");
  const studioAdvancedSlot = document.getElementById("studioAdvancedSlot");
  const settingsAdvancedSlot = document.getElementById("settingsAdvancedSlot");
  const advancedPanel = document.getElementById("advancedPanel");

  const hubFlowBadge = document.getElementById("hubFlowBadge");
  const hubFlowText = document.getElementById("hubFlowText");
  const hubPrimaryCtaBtn = document.getElementById("hubPrimaryCtaBtn");

  const uploadGuidanceText = document.getElementById("uploadGuidanceText");
  const uploadResultBanner = document.getElementById("uploadResultBanner");
  const uploadResultTitle = document.getElementById("uploadResultTitle");
  const uploadResultSub = document.getElementById("uploadResultSub");
  const goToStudioFromUploadBtn = document.getElementById("goToStudioFromUploadBtn");
  const goToExportFromStudioBtn = document.getElementById("goToExportFromStudioBtn");
  const exportGuidanceText = document.getElementById("exportGuidanceText");

  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const settingsThemeToggleBtn = document.getElementById("settingsThemeToggleBtn");
  const sidebarThemeToggleBtn = document.getElementById("sidebarThemeToggleBtn");
  const sidebarThemeText = document.getElementById("sidebarThemeText");
  const aboutModalBtn = document.getElementById("aboutModalBtn");
  const aboutModal = document.getElementById("aboutModal");
  const closeAboutModalBtn = document.getElementById("closeAboutModalBtn");

  // Trainer DOM Elements
  const pianoRollTrainerBanner = document.getElementById("pianoRollTrainerBanner");
  const prTrainerBannerText = document.getElementById("prTrainerBannerText");
  const clearPrTrainerBtn = document.getElementById("clearPrTrainerBtn");
  const detectedKeyBadge = document.getElementById("detectedKeyBadge");
  const trainerRootButtons = document.getElementById("trainerRootButtons");
  const trainerTypeButtons = document.getElementById("trainerTypeButtons");
  const chordTitleText = document.getElementById("chordTitleText");
  const chordNotesBadges = document.getElementById("chordNotesBadges");
  const chordRecipeText = document.getElementById("chordRecipeText");
  const trainerMiniKeyboard = document.getElementById("trainerMiniKeyboard");
  const playChordBlockBtn = document.getElementById("playChordBlockBtn");
  const playChordArpBtn = document.getElementById("playChordArpBtn");
  const showChordOnPrBtn = document.getElementById("showChordOnPrBtn");
  const stemChordsTimeline = document.getElementById("stemChordsTimeline");

  // Ear Quiz DOM Elements
  const quizScoreBadge = document.getElementById("quizScoreBadge");
  const quizModeGroup = document.getElementById("quizModeGroup");
  const quizNewQuestionBtn = document.getElementById("quizNewQuestionBtn");
  const quizReplayBtn = document.getElementById("quizReplayBtn");
  const quizHintPrBtn = document.getElementById("quizHintPrBtn");
  const quizQuestionPrompt = document.getElementById("quizQuestionPrompt");
  const quizOptionsGrid = document.getElementById("quizOptionsGrid");
  const quizFeedbackBox = document.getElementById("quizFeedbackBox");

  const stemTypeGroup = document.getElementById("stemTypeGroup");
  const sensitivityGroup = document.getElementById("sensitivityGroup");
  const synthCountGroup = document.getElementById("synthCountGroup");
  const synthCountButtons = document.getElementById("synthCountButtons");
  const synthSoloBox = document.getElementById("synthSoloBox");
  const synthSoloButtons = document.getElementById("synthSoloButtons");
  const minLengthSlider = document.getElementById("minLengthSlider");
  const minLengthValue = document.getElementById("minLengthValue");
  const minVelocitySlider = document.getElementById("minVelocitySlider");
  const minVelocityValue = document.getElementById("minVelocityValue");
  const quantizeGroup = document.getElementById("quantizeGroup");
  const bpmInput = document.getElementById("bpmInput");

  const mergeDuplicatesCheck = document.getElementById("mergeDuplicatesCheck");
  const confidenceShadeCheck = document.getElementById("confidenceShadeCheck");

  // Advanced DOM
  const advPitchedSection = document.getElementById("advPitchedSection");
  const advDrumsSection = document.getElementById("advDrumsSection");
  const onsetThreshSlider = document.getElementById("onsetThreshSlider");
  const onsetThreshVal = document.getElementById("onsetThreshVal");
  const frameThreshSlider = document.getElementById("frameThreshSlider");
  const frameThreshVal = document.getElementById("frameThreshVal");
  const minFreqInput = document.getElementById("minFreqInput");
  const maxFreqInput = document.getElementById("maxFreqInput");
  const weightPitchSlider = document.getElementById("weightPitchSlider");
  const weightPitchVal = document.getElementById("weightPitchVal");
  const weightTimbreSlider = document.getElementById("weightTimbreSlider");
  const weightTimbreVal = document.getElementById("weightTimbreVal");
  const bandSplitCheck = document.getElementById("bandSplitCheck");

  const drumDeltaSlider = document.getElementById("drumDeltaSlider");
  const drumDeltaVal = document.getElementById("drumDeltaVal");
  const drumWaitSlider = document.getElementById("drumWaitSlider");
  const drumWaitVal = document.getElementById("drumWaitVal");
  const drumPreMaxInput = document.getElementById("drumPreMaxInput");
  const drumPostMaxInput = document.getElementById("drumPostMaxInput");
  const reassignFromSelect = document.getElementById("reassignFromSelect");
  const reassignToSelect = document.getElementById("reassignToSelect");
  const reassignRowBtn = document.getElementById("reassignRowBtn");
  const drumMapEditorGrid = document.getElementById("drumMapEditorGrid");
  const saveDrumMapBtn = document.getElementById("saveDrumMapBtn");

  // Export DOM
  const exportMidiBtn = document.getElementById("exportMidiBtn");
  const exportZipBtn = document.getElementById("exportZipBtn");
  const dragMidiChip = document.getElementById("dragMidiChip");
  const dragChipFilename = document.getElementById("dragChipFilename");
  const outputFolderInput = document.getElementById("outputFolderInput");
  const browseFolderBtn = document.getElementById("browseFolderBtn");
  const saveToFolderBtn = document.getElementById("saveToFolderBtn");
  const saveFolderStatus = document.getElementById("saveFolderStatus");

  // Transport DOM
  const playPauseBtn = document.getElementById("playPauseBtn");
  const playPauseIcon = document.getElementById("playPauseIcon");
  const playPauseText = document.getElementById("playPauseText");
  const stopBtn = document.getElementById("stopBtn");
  const loopToggleBtn = document.getElementById("loopToggleBtn");
  const loopStatusText = document.getElementById("loopStatusText");
  const currentTimeText = document.getElementById("currentTimeText");
  const totalTimeText = document.getElementById("totalTimeText");

  const abToggleBtn = document.getElementById("abToggleBtn");
  const abPillA = document.getElementById("abPillA");
  const abPillB = document.getElementById("abPillB");
  const keptCountText = document.getElementById("keptCountText");
  const removedCountText = document.getElementById("removedCountText");
  const specToggleBtn = document.getElementById("specToggleBtn");
  const zoomOutBtn = document.getElementById("zoomOutBtn");
  const zoomInBtn = document.getElementById("zoomInBtn");
  const zoomFitBtn = document.getElementById("zoomFitBtn");

  // Selection Action Bar DOM
  const selectionActionBar = document.getElementById("selectionActionBar");
  const selectionInfoText = document.getElementById("selectionInfoText");
  const selClusterMoveGroup = document.getElementById("selClusterMoveGroup");
  const analyzeSelectedNoteBtn = document.getElementById("analyzeSelectedNoteBtn");
  const clearSelectionBtn = document.getElementById("clearSelectionBtn");

  // Production Guide DOM
  const drumModelStatusBadge = document.getElementById("drumModelStatusBadge");
  const effectsWarningBanner = document.getElementById("effectsWarningBanner");
  const recreationCardsContainer = document.getElementById("recreationCardsContainer");
  const flChecklist = document.getElementById("flChecklist");

  const canvas = document.getElementById("pianoRollCanvas");
  const ctx = canvas.getContext("2d");
  const emptyStateOverlay = document.getElementById("emptyStateOverlay");
  const loadingOverlay = document.getElementById("loadingOverlay");
  const stemAudio = document.getElementById("stemAudio");

  // ============================================================================
  // Web Audio API Original Stem Multi-Synth Filter Bank (For Mode A: Original Stem!)
  // ============================================================================
  let stemAudioCtx = null;
  let stemSourceNode = null;
  let stemBypassGain = null;
  let stemMasterGain = null;
  let synthBands = []; // Array of { hp, lp, gain, minHz, maxHz }

  function ensureStemWebAudioGraph() {
    if (stemAudioCtx) {
      if (stemAudioCtx.state === "suspended") {
        stemAudioCtx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      stemAudioCtx = new AudioCtx();
      stemSourceNode = stemAudioCtx.createMediaElementSource(stemAudio);
      stemMasterGain = stemAudioCtx.createGain();
      stemBypassGain = stemAudioCtx.createGain();

      stemSourceNode.connect(stemBypassGain);
      stemBypassGain.connect(stemMasterGain);
      stemMasterGain.connect(stemAudioCtx.destination);

      synthBands = [];
      for (let i = 0; i < 4; i++) {
        const hp = stemAudioCtx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 60;
        hp.Q.value = 0.707;

        const lp = stemAudioCtx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 3000;
        lp.Q.value = 0.707;

        const g = stemAudioCtx.createGain();
        g.gain.value = 0.0;

        stemSourceNode.connect(hp);
        hp.connect(lp);
        lp.connect(g);
        g.connect(stemMasterGain);

        synthBands.push({ hp, lp, gain: g, minHz: 60, maxHz: 3000 });
      }
    } catch (e) {
      console.warn("Web Audio filter graph warning:", e);
    }
  }

  function updateStemFilterBankFrequencies() {
    if (!stemAudioCtx || synthBands.length === 0) return;
    for (let c = 0; c < 4; c++) {
      const cNotes = state.keptNotes.filter((n) => (n.synthCluster || 0) === c);
      if (cNotes.length > 0) {
        const freqs = cNotes.map((n) => n.freq_hz || 440);
        const minF = Math.max(25, Math.min(...freqs) * 0.78);
        const maxF = Math.min(12000, Math.max(...freqs) * 2.2);
        synthBands[c].minHz = minF;
        synthBands[c].maxHz = Math.max(minF + 80, maxF);
      } else {
        synthBands[c].minHz = 80 * (c + 1);
        synthBands[c].maxHz = 800 * (c + 1);
      }
      synthBands[c].hp.frequency.setTargetAtTime(synthBands[c].minHz, stemAudioCtx.currentTime, 0.015);
      synthBands[c].lp.frequency.setTargetAtTime(synthBands[c].maxHz, stemAudioCtx.currentTime, 0.015);
    }
    updateStemAudioRoutingAtTime(state.playheadTime);
  }

  function isAllSynthsSelected() {
    if (state.stemType !== "synth" || state.synthCount <= 1) return true;
    for (let c = 0; c < state.synthCount; c++) {
      if (!state.activeSynths.has(c)) return false;
    }
    return true;
  }

  function updateStemAudioRoutingAtTime(tNow) {
    if (!stemAudioCtx) return;
    const now = stemAudioCtx.currentTime;

    if (state.abMode === "B") {
      stemMasterGain.gain.setTargetAtTime(0.0, now, 0.01);
      return;
    }
    stemMasterGain.gain.setTargetAtTime(1.0, now, 0.01);

    if (isAllSynthsSelected()) {
      stemBypassGain.gain.setTargetAtTime(1.0, now, 0.015);
      for (let c = 0; c < 4; c++) {
        synthBands[c].gain.gain.setTargetAtTime(0.0, now, 0.015);
      }
      return;
    }

    // Subset of synths selected in Original Stem mode!
    stemBypassGain.gain.setTargetAtTime(0.0, now, 0.015);
    for (let c = 0; c < 4; c++) {
      if (c < state.synthCount && state.activeSynths.has(c)) {
        // Check if this synth cluster has a note active near tNow
        const hasActiveNote = state.keptNotes.some(
          (n) => (n.synthCluster || 0) === c && tNow >= n.displayStart - 0.03 && tNow <= n.displayEnd + 0.06
        );
        const targetGain = hasActiveNote ? 1.15 : 0.18;
        synthBands[c].gain.gain.setTargetAtTime(targetGain, now, 0.02);
      } else {
        synthBands[c].gain.gain.setTargetAtTime(0.0, now, 0.015);
      }
    }
  }

  // ============================================================================
  // Tone.js Synthesizer & Drum Synth for Mode B (MIDI Playback)
  // ============================================================================
  let polySynth = null;
  let drumKickSynth = null;
  let drumNoiseSynth = null;
  let trainerPianoSampler = null;
  let trainerPianoLoaded = false;
  let trainerFallbackPiano = null;
  let trainerPianoReverb = null;
  let trainerPianoFilter = null;
  let activeTriggeredNotes = new Map();
  let lastFrameTime = 0;
  let syncDebounceTimer = null;
  let recomputeDebounceTimer = null;
  let guideDebounceTimer = null;

  function ensureTrainerPiano() {
    if (typeof Tone === "undefined") return;

    if (!trainerPianoFilter) {
      trainerPianoFilter = new Tone.Filter({
        type: "lowpass",
        frequency: 3800,
        rolloff: -12,
        Q: 0.7,
      }).toDestination();
    }

    if (!trainerPianoReverb) {
      trainerPianoReverb = new Tone.Reverb({
        decay: 2.2,
        preDelay: 0.018,
        wet: 0.24,
      });
      trainerPianoReverb.connect(trainerPianoFilter);
    }

    // 1. Real Acoustic Grand Piano Sampler (Yamaha C5 Salamander Grand Piano)
    if (!trainerPianoSampler) {
      try {
        trainerPianoSampler = new Tone.Sampler({
          urls: {
            A1: "A1.mp3",
            C2: "C2.mp3",
            "D#2": "Ds2.mp3",
            "F#2": "Fs2.mp3",
            A2: "A2.mp3",
            C3: "C3.mp3",
            "D#3": "Ds3.mp3",
            "F#3": "Fs3.mp3",
            A3: "A3.mp3",
            C4: "C4.mp3",
            "D#4": "Ds4.mp3",
            "F#4": "Fs4.mp3",
            A4: "A4.mp3",
            C5: "C5.mp3",
            "D#5": "Ds5.mp3",
            "F#5": "Fs5.mp3",
            A5: "A5.mp3",
            C6: "C6.mp3",
          },
          release: 1.6,
          baseUrl: "https://tonejs.github.io/audio/salamander/",
          onload: () => {
            trainerPianoLoaded = true;
          },
        }).connect(trainerPianoReverb);
        trainerPianoSampler.volume.value = -1;
      } catch (e) {
        console.warn("Salamander piano sampler fallback:", e);
      }
    }

    // 2. Instant Warm Acoustic Felt Piano Physical/Harmonic Model (Zero latency & offline fallback)
    if (!trainerFallbackPiano) {
      trainerFallbackPiano = new Tone.PolySynth(Tone.FMSynth, {
        maxPolyphony: 24,
        harmonicity: 2,
        modulationIndex: 1.6,
        oscillator: {
          type: "custom",
          partials: [1, 0.55, 0.28, 0.14, 0.06, 0.025],
        },
        envelope: {
          attack: 0.005,
          decay: 1.75,
          sustain: 0.08,
          release: 1.35,
        },
        modulation: {
          type: "sine",
        },
        modulationEnvelope: {
          attack: 0.002,
          decay: 0.22,
          sustain: 0.0,
          release: 0.15,
        },
      }).connect(trainerPianoReverb);
      trainerFallbackPiano.volume.value = -5;
    }
  }

  function triggerTrainerPianoNote(midiPitch, duration, time, velocity = 0.8) {
    ensureTrainerPiano();
    const noteName = midiToNoteName(midiPitch);
    try {
      if (trainerPianoSampler && trainerPianoLoaded) {
        trainerPianoSampler.triggerAttackRelease(noteName, duration, time, velocity);
      } else if (trainerFallbackPiano) {
        const freq = Tone.Frequency(midiPitch, "midi").toFrequency();
        trainerFallbackPiano.triggerAttackRelease(freq, duration, time, velocity);
      }
    } catch (_) {}
  }

  function ensureToneSynth() {
    if (typeof Tone === "undefined") return;
    if (!polySynth) {
      polySynth = new Tone.PolySynth(Tone.Synth, {
        maxPolyphony: 28,
        oscillator: { type: "triangle8" },
        envelope: { attack: 0.012, decay: 0.12, sustain: 0.45, release: 0.15 },
      }).toDestination();
      polySynth.volume.value = -4;
    }
    if (!drumKickSynth) {
      drumKickSynth = new Tone.MembraneSynth({
        pitchDecay: 0.04,
        octaves: 5,
        oscillator: { type: "sine" },
        envelope: { attack: 0.002, decay: 0.22, sustain: 0.0, release: 0.08 },
      }).toDestination();
      drumKickSynth.volume.value = -2;
    }
    if (!drumNoiseSynth) {
      drumNoiseSynth = new Tone.NoiseSynth({
        noise: { type: "white" },
        envelope: { attack: 0.002, decay: 0.09, sustain: 0.0, release: 0.04 },
      }).toDestination();
      drumNoiseSynth.volume.value = -8;
    }
  }

  function updateSynthTimbreForStemType() {
    if (!polySynth) return;
    if (state.stemType === "bass") {
      polySynth.set({
        oscillator: { type: "sawtooth4" },
        envelope: { attack: 0.008, decay: 0.15, sustain: 0.6, release: 0.1 },
      });
    } else {
      polySynth.set({
        oscillator: { type: "triangle8" },
        envelope: { attack: 0.012, decay: 0.12, sustain: 0.45, release: 0.15 },
      });
    }
  }

  function silenceMidiSynth() {
    if (polySynth) {
      try { polySynth.releaseAll(); } catch (_) {}
    }
    activeTriggeredNotes.clear();
  }

  function triggerDrumHitSound(note, nowAudio) {
    ensureToneSynth();
    const dt = note.drum_type || "snare";
    const vel = Math.max(0.1, Math.min(1.0, note.velocity / 127.0));
    try {
      if (dt === "kick") {
        drumKickSynth.triggerAttackRelease("C1", "8n", nowAudio, vel);
      } else if (dt.startsWith("tom")) {
        const pitch = dt === "tom_low" ? "G1" : dt === "tom_mid" ? "C2" : "F2";
        drumKickSynth.triggerAttackRelease(pitch, "8n", nowAudio, vel * 0.85);
      } else if (dt === "snare" || dt === "clap") {
        drumNoiseSynth.envelope.decay = dt === "clap" ? 0.12 : 0.09;
        drumNoiseSynth.triggerAttackRelease("16n", nowAudio, vel * 0.8);
        if (dt === "snare") {
          drumKickSynth.triggerAttackRelease("E2", "16n", nowAudio, vel * 0.45);
        }
      } else {
        // Hats & Cymbals
        drumNoiseSynth.envelope.decay = dt === "closed_hat" ? 0.04 : 0.22;
        drumNoiseSynth.triggerAttackRelease("16n", nowAudio, vel * 0.6);
      }
    } catch (_) {}
  }

  // --- Helper Functions ---
  function midiToNoteName(midi) {
    const m = Math.round(midi);
    const name = NOTE_NAMES[((m % 12) + 12) % 12];
    const oct = Math.floor(m / 12) - 1;
    return `${name}${oct}`;
  }

  function isBlackKey(midi) {
    const mod = ((midi % 12) + 12) % 12;
    return mod === 1 || mod === 3 || mod === 6 || mod === 8 || mod === 10;
  }

  function formatTime(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(mins).padStart(2, "0")}:${rem.toFixed(1).padStart(4, "0")}`;
  }

  function showAlert(msg) {
    alertText.textContent = msg;
    alertBanner.classList.remove("hidden");
  }

  function hideAlert() {
    alertBanner.classList.add("hidden");
  }

  alertCloseBtn.addEventListener("click", hideAlert);

  // --- Hub & Sub-Screen Navigation with Frutiger Liquid Glass Morph Transitions ---
  function triggerLiquidMorph(el) {
    if (!el || el.classList.contains("hidden")) return;
    el.classList.remove("liquid-view-enter");
    void el.offsetWidth; // Force reflow for fresh spring morph
    el.classList.add("liquid-view-enter");
  }

  function navigateToScreen(screenName) {
    const targetId = `screen-${screenName}`;
    const allScreens = document.querySelectorAll(".app-screen");

    // Show sidebar layout ONLY inside sub-screens; NEVER on Hub (#screen-hub)
    if (subscreenLayout) {
      subscreenLayout.classList.toggle("hidden", screenName === "hub");
    }

    // Highlight active section in the left sidebar
    document.querySelectorAll("[data-nav-item]").forEach((navBtn) => {
      navBtn.classList.toggle("active", navBtn.getAttribute("data-nav-item") === screenName);
    });

    allScreens.forEach((sec) => {
      if (sec.id === targetId) {
        sec.classList.remove("hidden");
        sec.classList.add("active-screen");
        triggerLiquidMorph(sec);
      } else {
        sec.classList.add("hidden");
        sec.classList.remove("active-screen");
      }
    });

    if (screenName === "studio") {
      if (studioCanvasSlot && canvasWrapper && canvasWrapper.parentElement !== studioCanvasSlot) {
        studioCanvasSlot.appendChild(canvasWrapper);
      }
      if (studioAdvancedSlot && advancedPanel && advancedPanel.parentElement !== studioAdvancedSlot) {
        studioAdvancedSlot.appendChild(advancedPanel);
        advancedPanel.open = false;
      }
      canvasWrapper.classList.remove("hidden");
      requestAnimationFrame(() => requestDraw());
    } else if (screenName === "trainer") {
      if (trainerCanvasSlot && canvasWrapper && canvasWrapper.parentElement !== trainerCanvasSlot) {
        trainerCanvasSlot.appendChild(canvasWrapper);
      }
      canvasWrapper.classList.remove("hidden");
      if (trainerPanel) trainerPanel.classList.remove("hidden");
      ensureTrainerPiano();
      showCurrentChordOnPianoRoll(false);
      requestAnimationFrame(() => requestDraw());
    } else if (screenName === "guide") {
      if (productionGuidePanel) productionGuidePanel.classList.remove("hidden");
      renderProductionGuide();
    } else if (screenName === "settings") {
      if (settingsAdvancedSlot && advancedPanel && advancedPanel.parentElement !== settingsAdvancedSlot) {
        settingsAdvancedSlot.appendChild(advancedPanel);
      }
      if (advancedPanel) advancedPanel.open = true;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setViewMode(mode) {
    if (mode === "trainer") {
      navigateToScreen("trainer");
    } else if (mode === "guide") {
      navigateToScreen("guide");
    } else {
      navigateToScreen("studio");
    }
  }

  document.querySelectorAll("[data-go-screen]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-go-screen");
      if (target) navigateToScreen(target);
    });
  });

  if (openTrainerFromEmptyBtn) {
    openTrainerFromEmptyBtn.addEventListener("click", () => {
      navigateToScreen("trainer");
      showCurrentChordOnPianoRoll(true);
    });
  }

  // --- Theme Toggle (Daylight Frutiger Paradise <-> Night Aqua Dark) ---
  function applySavedTheme() {
    const saved = localStorage.getItem("stemToMidiTheme");
    const isDark = saved === "dark";
    document.body.classList.toggle("dark-theme", isDark);
    updateThemeButtonsText(isDark);
  }

  function updateThemeButtonsText(isDark) {
    if (themeToggleBtn) {
      themeToggleBtn.textContent = isDark
        ? "☀️ Tema: Gece Aqua (Gündüz'e Geç)"
        : "🌓 Tema Değiştir (Açık / Koyu)";
    }
    if (settingsThemeToggleBtn) {
      settingsThemeToggleBtn.textContent = isDark
        ? "☀️ Gündüz Frutiger Paradise Temasına Geç"
        : "🌙 Gece Aqua (Koyu) Temaya Geç";
    }
    if (sidebarThemeText) {
      sidebarThemeText.textContent = isDark
        ? "Tema: Gece (Gündüz'e Geç)"
        : "Tema: Gündüz (Gece'ye Geç)";
    }
  }

  function toggleTheme() {
    const isDark = document.body.classList.toggle("dark-theme");
    localStorage.setItem("stemToMidiTheme", isDark ? "dark" : "light");
    updateThemeButtonsText(isDark);
    requestDraw();
  }

  if (themeToggleBtn) themeToggleBtn.addEventListener("click", toggleTheme);
  if (settingsThemeToggleBtn) settingsThemeToggleBtn.addEventListener("click", toggleTheme);
  if (sidebarThemeToggleBtn) sidebarThemeToggleBtn.addEventListener("click", toggleTheme);
  applySavedTheme();

  // --- Initial Config & Drum Map Editor ---
  async function loadConfig() {
    try {
      const res = await fetch("/api/config");
      if (res.ok) {
        const data = await res.json();
        if (data.default_output_folder) {
          outputFolderInput.value = data.default_output_folder;
        }
        if (data.drum_map) {
          state.drumMap = { ...state.drumMap, ...data.drum_map };
        }
      }
    } catch (err) {
      console.warn("Could not load config:", err);
    }
    renderDrumMapEditor();
    initChecklistPersistence();
  }

  function renderDrumMapEditor() {
    if (!drumMapEditorGrid) return;
    drumMapEditorGrid.innerHTML = "";
    for (const row of DRUM_ROWS) {
      const midiVal = state.drumMap[row.key] ?? 36;
      const div = document.createElement("div");
      div.className = "drum-map-item";
      div.innerHTML = `
        <span>${row.label}</span>
        <input type="number" min="0" max="127" data-drum-key="${row.key}" value="${midiVal}" title="${row.label} MIDI Nota Numarası (GM Kanal 10)" />
      `;
      div.querySelector("input").addEventListener("change", (e) => {
        const v = Math.max(0, Math.min(127, Number(e.target.value) || 36));
        state.drumMap[row.key] = v;
        for (const h of state.drumHits) {
          if (h.drum_type === row.key) h.pitch = v;
        }
        applyPipelineAndRedraw();
      });
      drumMapEditorGrid.appendChild(div);
    }
  }

  saveDrumMapBtn.addEventListener("click", async () => {
    try {
      const res = await fetch("/api/drum-map", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state.drumMap),
      });
      if (res.ok) {
        saveDrumMapBtn.textContent = "✓ Harita Kaydedildi!";
        setTimeout(() => {
          saveDrumMapBtn.textContent = "💾 Davul MIDI Haritasını Kaydet";
        }, 2000);
      }
    } catch (_) {}
  });

  // Reassign entire drum row (Phase 4 item 6)
  reassignRowBtn.addEventListener("click", () => {
    const fromType = reassignFromSelect.value;
    const toType = reassignToSelect.value;
    if (!fromType || !toType || fromType === toType) return;
    const targetObj = DRUM_ROWS.find((r) => r.key === toType);
    const targetPitch = state.drumMap[toType] ?? 38;
    for (const h of state.drumHits) {
      if (h.drum_type === fromType) {
        h.drum_type = toType;
        h.drum_label = targetObj ? targetObj.label : toType;
        h.note_name = h.drum_label;
        h.pitch = targetPitch;
      }
    }
    applyPipelineAndRedraw();
    scheduleProductionGuideRefresh();
  });

  // --- Multi-Select Synth Audibility Check ---
  function isNoteAudible(n) {
    if (state.stemType !== "synth" || state.synthCount <= 1) return true;
    return state.activeSynths.has(n.synthCluster || 0);
  }

  function updateSynthSoloUI() {
    if (!synthSoloBox || !synthSoloButtons) return;
    if (state.stemType !== "synth" || state.synthCount <= 1) {
      synthSoloBox.classList.add("hidden");
      exportZipBtn.disabled = true;
      return;
    }
    synthSoloBox.classList.remove("hidden");
    exportZipBtn.disabled = !state.sessionId;

    const allSelected = isAllSynthsSelected();
    synthSoloButtons.querySelectorAll(".solo-btn").forEach((btn) => {
      const val = btn.dataset.solo;
      if (val === "all") {
        btn.classList.toggle("active", allSelected);
      } else {
        const idx = Number(val);
        btn.classList.toggle("hidden", idx >= state.synthCount);
        btn.classList.toggle("active", state.activeSynths.has(idx));
      }
    });

    // Also update move cluster buttons in Selection Action Bar
    selClusterMoveGroup.querySelectorAll(".btn-sel-move").forEach((btn) => {
      const idx = Number(btn.dataset.moveCluster);
      btn.classList.toggle("hidden", idx >= state.synthCount);
    });
  }

  // Multi-select click handler for Synth 1..4
  if (synthSoloButtons) {
    synthSoloButtons.querySelectorAll(".solo-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        ensureStemWebAudioGraph();
        const val = btn.dataset.solo;
        if (val === "all") {
          state.activeSynths = new Set([0, 1, 2, 3]);
        } else {
          const idx = Number(val);
          // If all were selected and user clicks one button, solo that one first;
          // subsequent clicks toggle individual buttons on/off so multiple can be active together!
          if (isAllSynthsSelected()) {
            state.activeSynths = new Set([idx]);
          } else {
            if (state.activeSynths.has(idx)) {
              if (state.activeSynths.size > 1) {
                state.activeSynths.delete(idx);
              } else {
                // If unchecking the last active one, restore all
                state.activeSynths = new Set([0, 1, 2, 3]);
              }
            } else {
              state.activeSynths.add(idx);
            }
          }
        }
        updateSynthSoloUI();
        updateStemAudioRoutingAtTime(state.playheadTime);
        silenceMidiSynth();
        if (state.isPlaying && state.abMode === "B") {
          triggerOngoingNotesAt(state.playheadTime);
        }
        requestDraw();
      });
    });
  }

  // --- Instant Browser Cleanup Pipeline ---
  function applyPipelineAndRedraw() {
    const sourceList = state.stemType === "drums" ? state.drumHits : state.rawNotes;

    if (!sourceList || sourceList.length === 0) {
      state.processedNotes = [];
      state.keptNotes = [];
      state.removedNotes = [];
      keptCountText.textContent = "0 kept";
      removedCountText.textContent = "0 removed";
      requestDraw();
      return;
    }

    const working = sourceList.map((n, idx) => {
      const overrideCluster = state.manualClusterOverrides[String(n.id)];
      return {
        ...n,
        _uid: idx,
        kept: true,
        removeReason: null,
        displayStart: n.start,
        displayEnd: n.end,
        synthCluster:
          overrideCluster !== undefined
            ? overrideCluster
            : typeof n.synthCluster === "number"
            ? n.synthCluster % Math.max(1, state.synthCount)
            : 0,
      };
    });

    // Step 1: Sensitivity / Threshold Filter
    for (const n of working) {
      if (n.pass_threshold === false) {
        n.kept = false;
        n.removeReason = "Threshold";
        continue;
      }
      if (state.sensitivityProfile === "clean" && !n.in_clean) {
        n.kept = false;
        n.removeReason = "Sensitivity (Clean)";
      } else if (state.sensitivityProfile === "balanced" && !n.in_balanced) {
        n.kept = false;
        n.removeReason = "Sensitivity (Balanced)";
      }
    }

    // Step 2: Frequency Range Filter (for Synth & Bass)
    if (state.stemType !== "drums") {
      for (const n of working) {
        if (!n.kept) continue;
        if (n.freq_hz < state.minFreqHz || n.freq_hz > state.maxFreqHz) {
          n.kept = false;
          n.removeReason = "Frequency range";
        }
      }
    }

    // Step 3: Min Note Length & Min Velocity
    for (const n of working) {
      if (!n.kept) continue;
      const durMs = (n.end - n.start) * 1000.0;
      if (state.stemType !== "drums" && durMs < state.minLengthMs) {
        n.kept = false;
        n.removeReason = "Min note length";
        continue;
      }
      if (n.velocity < state.minVelocity) {
        n.kept = false;
        n.removeReason = "Min velocity";
      }
    }

    // Step 4: Merge Overlapping Duplicate Notes
    if (state.mergeDuplicates && state.stemType !== "drums") {
      const keptByPitch = new Map();
      for (const n of working) {
        if (!n.kept) continue;
        if (!keptByPitch.has(n.pitch)) keptByPitch.set(n.pitch, []);
        keptByPitch.get(n.pitch).push(n);
      }
      for (const [, list] of keptByPitch.entries()) {
        list.sort((a, b) => a.start - b.start);
        let prev = null;
        for (const curr of list) {
          if (prev && curr.start <= prev.displayEnd + 0.025) {
            prev.displayEnd = Math.max(prev.displayEnd, curr.end);
            prev.velocity = Math.max(prev.velocity, curr.velocity);
            prev.confidence = Math.max(prev.confidence, curr.confidence);
            curr.kept = false;
            curr.removeReason = "Merged duplicate";
          } else {
            prev = curr;
          }
        }
      }
    }

    // Step 4b: Bass Monophonic Cleanup
    if (state.stemType === "bass") {
      const activeBass = working
        .filter((n) => n.kept)
        .sort((a, b) => a.displayStart - b.displayStart || b.confidence - a.confidence);
      let prev = null;
      for (const curr of activeBass) {
        if (!prev) {
          prev = curr;
          continue;
        }
        if (curr.displayStart < prev.displayEnd - 0.01) {
          if (curr.confidence > prev.confidence * 1.15) {
            prev.displayEnd = curr.displayStart;
            if ((prev.displayEnd - prev.displayStart) * 1000.0 < state.minLengthMs) {
              prev.kept = false;
              prev.removeReason = "Bass monophonic";
            }
            prev = curr;
          } else {
            curr.kept = false;
            curr.removeReason = "Bass monophonic";
          }
        } else {
          prev = curr;
        }
      }
    }

    // Step 5: Quantize (Off, 1/16, 1/32 with manual BPM)
    const safeBpm = Math.max(30, Math.min(300, Number(state.bpm) || 120));
    if (state.quantize === "1/16" || state.quantize === "1/32") {
      const subDiv = state.quantize === "1/16" ? 4.0 : 8.0;
      const gridSec = 60.0 / safeBpm / subDiv;
      for (const n of working) {
        if (!n.kept) continue;
        const origDur = n.displayEnd - n.displayStart;
        const qStart = Math.round(n.displayStart / gridSec) * gridSec;
        const qDur = Math.max(gridSec, Math.round(origDur / gridSec) * gridSec);
        n.displayStart = Math.max(0, Number(qStart.toFixed(4)));
        n.displayEnd = Number((n.displayStart + qDur).toFixed(4));
      }
    }

    const kept = working.filter((n) => n.kept);
    const removed = working.filter((n) => !n.kept);

    state.processedNotes = working;
    state.keptNotes = kept;
    state.removedNotes = removed;

    keptCountText.textContent = `${kept.length} kept`;
    removedCountText.textContent = `${removed.length} removed`;

    detectStemKeyAndChords();
    updateStemFilterBankFrequencies();
    updateDragChipState();
    scheduleBackendNoteSync();
    requestDraw();
  }

  // --- Backend Recompute & Recluster Calls (Phase 2, 3, 4, 5) ---
  function setUpdating(busy) {
    updatingIndicator.classList.toggle("hidden", !busy);
  }

  function scheduleThresholdRecompute() {
    if (!state.sessionId) return;
    if (recomputeDebounceTimer) clearTimeout(recomputeDebounceTimer);
    setUpdating(true);
    recomputeDebounceTimer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/recompute/${state.sessionId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            onset_threshold: state.onsetThreshold,
            frame_threshold: state.frameThreshold,
            minimum_note_length_ms: state.minLengthMs,
            min_frequency: state.minFreqHz,
            max_frequency: state.maxFreqHz,
            band_split: state.bandSplit,
            synth_count: state.synthCount,
            weights: {
              pitch: state.weightPitch,
              timbre: state.weightTimbre,
              duration: 0.7,
              pan: 0.8,
            },
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.notes)) {
            state.rawNotes = data.notes;
            applyPipelineAndRedraw();
            scheduleProductionGuideRefresh();
          }
        }
      } catch (e) {
        console.warn("Recompute warning:", e);
      } finally {
        setUpdating(false);
      }
    }, 100);
  }

  async function requestRecluster() {
    if (!state.sessionId || state.stemType !== "synth") {
      applyPipelineAndRedraw();
      return;
    }
    setUpdating(true);
    try {
      const res = await fetch(`/api/recluster/${state.sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          synth_count: state.synthCount,
          weights: {
            pitch: state.weightPitch,
            timbre: state.weightTimbre,
            duration: 0.7,
            pan: 0.8,
          },
          manual_overrides: state.manualClusterOverrides,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.clusters) {
          for (const n of state.rawNotes) {
            const cid = data.clusters[String(n.id)];
            if (cid !== undefined) n.synthCluster = cid;
          }
        }
      }
    } catch (e) {
      console.warn("Recluster warning:", e);
    } finally {
      setUpdating(false);
      applyPipelineAndRedraw();
      scheduleProductionGuideRefresh();
    }
  }

  function scheduleDrumsRecompute() {
    if (!state.sessionId) return;
    if (recomputeDebounceTimer) clearTimeout(recomputeDebounceTimer);
    setUpdating(true);
    recomputeDebounceTimer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/drums-recompute/${state.sessionId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            delta: state.drumDelta,
            wait: state.drumWait,
            pre_max: state.drumPreMax,
            post_max: state.drumPostMax,
            drum_map: state.drumMap,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.hits)) {
            state.drumHits = data.hits;
            applyPipelineAndRedraw();
            scheduleProductionGuideRefresh();
          }
        }
      } catch (e) {
        console.warn("Drums recompute warning:", e);
      } finally {
        setUpdating(false);
      }
    }, 100);
  }

  function scheduleProductionGuideRefresh() {
    if (!state.sessionId) return;
    if (guideDebounceTimer) clearTimeout(guideDebounceTimer);
    guideDebounceTimer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/production-guide/${state.sessionId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bpm: state.bpm,
            stem_type: state.stemType,
            synth_count: state.synthCount,
            notes: state.keptNotes.map((n) => ({
              start: n.displayStart,
              end: n.displayEnd,
              pitch: n.pitch,
              velocity: n.velocity,
              confidence: n.confidence,
              synthCluster: n.synthCluster || 0,
              drum_type: n.drum_type || "snare",
              note_name: n.note_name,
              metrics: n.metrics || {},
            })),
          }),
        });
        if (res.ok) {
          const guide = await res.json();
          state.productionGuide = guide;
          renderProductionGuide();
        }
      } catch (e) {
        console.warn("Guide refresh warning:", e);
      }
    }, 140);
  }

  // --- Render Production Guide (Phase 5) ---
  function renderProductionGuide() {
    const cards = [...(state.productionGuide.cards || [])];
    if (state.customAnalyzedCard) {
      cards.unshift(state.customAnalyzedCard);
    }
    guideCardCount.textContent = String(cards.length);

    if (state.productionGuide.effects_warning) {
      effectsWarningBanner.textContent = state.productionGuide.effects_warning;
    }

    if (cards.length === 0) {
      recreationCardsContainer.innerHTML = `<div class="guide-empty">Analiz edilecek aktif nota bulunamadı. Hassasiyet ayarlarını yükseltmeyi deneyin.</div>`;
      return;
    }

    recreationCardsContainer.innerHTML = cards
      .map((card) => {
        const lowConfHtml = card.low_confidence_warning
          ? `<div class="rec-low-conf">⚠️ <strong>Düşük Güven Uyarısı:</strong> Bu katmanda tek başına çalan (solo) nota bulunamadı; diğer seslerle üst üste bindiği için tahminler yaklaşık olabilir.</div>`
          : "";
        const paramsHtml = (card.parameters || [])
          .map(
            (p) => `
          <div class="rec-param-item">
            <div class="rec-param-top">
              <span class="rec-param-name">${p.label}</span>
              <span class="rec-param-val">${p.value}</span>
            </div>
            <div class="rec-param-exp">${p.explanation}</div>
          </div>
        `
          )
          .join("");

        return `
        <div class="rec-card" style="border-top-color: ${card.color || "#3b82f6"}">
          <div class="rec-card-header">
            <div class="rec-card-title">
              <span class="synth-color-dot" style="background:${card.color || "#3b82f6"}"></span>
              <span>${card.title}</span>
            </div>
            <span class="rec-plugin-badge">🔌 FL Plugin: ${card.plugin_suggestion}</span>
          </div>
          <div class="rec-plugin-tip">${card.plugin_tip || ""}</div>
          ${lowConfHtml}
          <div class="rec-summary-note">📊 ${card.analyzed_notes_summary || ""} (${card.solo_note_count || 0} solo / ${card.total_note_count || 0} toplam nota)</div>
          <div class="rec-param-list">${paramsHtml}</div>
        </div>
      `;
      })
      .join("");
  }

  function initChecklistPersistence() {
    if (!flChecklist) return;
    const saved = JSON.parse(localStorage.getItem("stemToMidiChecklist") || "{}");
    flChecklist.querySelectorAll("input[type='checkbox']").forEach((cb) => {
      const step = cb.dataset.step;
      if (saved[step]) cb.checked = true;
      cb.addEventListener("change", () => {
        const curr = JSON.parse(localStorage.getItem("stemToMidiChecklist") || "{}");
        curr[step] = cb.checked;
        localStorage.setItem("stemToMidiChecklist", JSON.stringify(curr));
      });
    });
  }

  // --- Selection Action Bar (Phase 3 Manual Cluster Move + Phase 5 Custom Note Analysis) ---
  function updateSelectionActionBar() {
    const count = state.selectedNoteIds.size;
    if (count === 0) {
      selectionActionBar.classList.add("hidden");
      return;
    }
    selectionActionBar.classList.remove("hidden");
    selectionInfoText.textContent = `${count} nota seçildi`;
    selClusterMoveGroup.classList.toggle("hidden", state.stemType !== "synth" || state.synthCount <= 1);
  }

  selClusterMoveGroup.querySelectorAll(".btn-sel-move").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetCluster = Number(btn.dataset.moveCluster) || 0;
      for (const nid of state.selectedNoteIds) {
        state.manualClusterOverrides[String(nid)] = targetCluster;
      }
      applyPipelineAndRedraw();
      scheduleProductionGuideRefresh();
    });
  });

  analyzeSelectedNoteBtn.addEventListener("click", async () => {
    if (!state.sessionId || state.selectedNoteIds.size === 0) return;
    const selectedNotes = state.processedNotes.filter((n) => state.selectedNoteIds.has(n.id));
    if (selectedNotes.length === 0) return;
    const minStart = Math.min(...selectedNotes.map((n) => n.displayStart));
    const maxEnd = Math.max(...selectedNotes.map((n) => n.displayEnd));
    const repNote = selectedNotes[0];

    setUpdating(true);
    try {
      const res = await fetch(`/api/analyze-selection/${state.sessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          start_s: minStart,
          end_s: maxEnd,
          pitch_midi: repNote.pitch,
          label:
            selectedNotes.length === 1
              ? `${repNote.note_name} (${minStart.toFixed(2)}s)`
              : `${selectedNotes.length} Nota Aralığı (${minStart.toFixed(2)}s–${maxEnd.toFixed(2)}s)`,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.card) {
          state.customAnalyzedCard = data.card;
          renderProductionGuide();
          navigateToScreen("guide");
        }
      }
    } catch (e) {
      console.warn("Analyze selection warning:", e);
    } finally {
      setUpdating(false);
    }
  });

  clearSelectionBtn.addEventListener("click", () => {
    state.selectedNoteIds.clear();
    updateSelectionActionBar();
    requestDraw();
  });

  // --- Sync Filtered Notes & Configure DownloadURL ---
  function getExportFilename() {
    const cleanBase = state.baseName || "stem";
    return `${cleanBase}_${state.stemType}_${state.sensitivityProfile}.mid`;
  }

  function buildDragDownloadUrl() {
    if (!state.sessionId) return "";
    const fname = encodeURIComponent(getExportFilename());
    const params = new URLSearchParams({
      stem_type: state.stemType,
      bpm: String(state.bpm),
      synth_count: String(state.synthCount),
    });
    return `${window.location.origin}/api/midi-drag/${state.sessionId}/${fname}?${params.toString()}`;
  }

  function getExportableNotes() {
    // If user selected a subset of synths in Synth Listen, export only the active synths or all kept notes
    return state.keptNotes.filter((n) => isNoteAudible(n));
  }

  function updateDragChipState() {
    const exportable = getExportableNotes();
    if (!state.sessionId || exportable.length === 0) {
      dragMidiChip.classList.add("disabled");
      dragMidiChip.setAttribute("draggable", "false");
      dragChipFilename.textContent = state.sessionId ? "Korunan nota yok" : "Önce bir ses dosyası yükleyin";
      return;
    }
    const fname = getExportFilename();
    dragMidiChip.classList.remove("disabled");
    dragMidiChip.setAttribute("draggable", "true");
    dragChipFilename.textContent = `${fname} (${exportable.length} nota)`;
  }

  function scheduleBackendNoteSync() {
    if (!state.sessionId) return;
    if (syncDebounceTimer) clearTimeout(syncDebounceTimer);
    syncDebounceTimer = setTimeout(async () => {
      try {
        const exportable = getExportableNotes();
        await fetch(`/api/sync-notes/${state.sessionId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bpm: Number(state.bpm) || 120,
            stem_type: state.stemType,
            synth_count: state.synthCount,
            notes: exportable.map((n) => ({
              start: n.displayStart,
              end: n.displayEnd,
              pitch: n.pitch,
              velocity: n.velocity,
              synthCluster: n.synthCluster || 0,
            })),
          }),
        });
      } catch (_) {}
    }, 60);
  }

  dragMidiChip.addEventListener("dragstart", (e) => {
    const exportable = getExportableNotes();
    if (!state.sessionId || exportable.length === 0) {
      e.preventDefault();
      return;
    }
    const fname = getExportFilename();
    const url = buildDragDownloadUrl();
    e.dataTransfer.effectAllowed = "copy";
    e.dataTransfer.setData("DownloadURL", `audio/midi:${fname}:${url}`);
    e.dataTransfer.setData("text/uri-list", url);
    e.dataTransfer.setData("text/plain", url);
  });

  // --- Upload Handler ---
  async function handleFileUpload(file) {
    if (!file) return;
    hideAlert();
    stopPlayback();

    uploadFileName.textContent = file.name;
    statusBadge.textContent = "Analiz ediliyor (Basic Pitch)...";
    statusBadge.className = "status-badge busy";
    loadingOverlay.classList.remove("hidden");
    emptyStateOverlay.classList.add("hidden");

    if (uploadResultBanner) uploadResultBanner.classList.add("hidden");
    if (goToStudioFromUploadBtn) goToStudioFromUploadBtn.disabled = true;
    if (uploadGuidanceText) {
      uploadGuidanceText.innerHTML =
        "⏳ <strong>Analiz Sürüyor:</strong> Ses dosyanız yapay zeka (Basic Pitch) ile notalara dönüştürülüyor, lütfen bekleyin...";
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("stem_type", state.stemType);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) {
        let errDetail = "Dosya yüklenemedi.";
        try {
          const errJson = await res.json();
          if (errJson.detail) errDetail = errJson.detail;
        } catch (_) {}
        throw new Error(errDetail);
      }

      const data = await res.json();
      state.sessionId = data.session_id;
      state.filename = data.filename;
      state.baseName = data.base_name || "stem";
      state.duration = Math.max(0.5, Number(data.duration) || 10.0);
      state.rawNotes = Array.isArray(data.raw_notes) ? data.raw_notes : [];
      state.drumHits = Array.isArray(data.drum_hits) ? data.drum_hits : [];
      if (data.drum_map) state.drumMap = { ...state.drumMap, ...data.drum_map };
      state.manualClusterOverrides = {};
      state.selectedNoteIds.clear();
      state.customAnalyzedCard = null;
      updateSelectionActionBar();

      if (data.drum_separation_status) {
        drumModelStatusBadge.textContent = data.drum_separation_status;
        drumModelStatusBadge.classList.toggle("hidden", state.stemType !== "drums");
      }

      // Pre-fill detected frequency range in Advanced panel (Phase 2 item 2)
      if (data.detected_range) {
        state.detectedRange = data.detected_range;
        if (state.stemType !== "bass") {
          state.minFreqHz = Math.max(20, Math.floor(data.detected_range.min_freq_hz * 0.9));
          state.maxFreqHz = Math.min(8000, Math.ceil(data.detected_range.max_freq_hz * 1.1));
          minFreqInput.value = state.minFreqHz;
          maxFreqInput.value = state.maxFreqHz;
        }
      }

      if (data.production_guide) {
        state.productionGuide = data.production_guide;
        renderProductionGuide();
      }

      state.loopStart = 0.0;
      state.loopEnd = Math.min(state.duration, Math.max(2.0, (60.0 / state.bpm) * 8));
      state.playheadTime = 0.0;

      if (state.localAudioObjectUrl) {
        try { URL.revokeObjectURL(state.localAudioObjectUrl); } catch (_) {}
      }
      state.localAudioObjectUrl = URL.createObjectURL(file);
      stemAudio.src = state.localAudioObjectUrl;
      stemAudio.load();
      totalTimeText.textContent = formatTime(state.duration);
      currentTimeText.textContent = formatTime(0);

      if (data.spectrogram && data.spectrogram.image_data_url) {
        const img = new Image();
        img.onload = () => {
          state.spectrogramImg = img;
          requestDraw();
        };
        img.src = data.spectrogram.image_data_url;
      } else {
        state.spectrogramImg = null;
      }

      playPauseBtn.disabled = false;
      stopBtn.disabled = false;
      loopToggleBtn.disabled = false;
      abToggleBtn.disabled = false;
      exportMidiBtn.disabled = false;
      saveToFolderBtn.disabled = false;
      if (goToStudioFromUploadBtn) goToStudioFromUploadBtn.disabled = false;
      if (goToExportFromStudioBtn) goToExportFromStudioBtn.disabled = false;
      updateSynthSoloUI();

      statusBadge.textContent = `Hazır — ${state.rawNotes.length} nota / ${state.drumHits.length} davul vuruşu`;
      statusBadge.className = "status-badge ready";

      // Update Upload Screen Success Banner & Step-by-Step Guidance
      if (uploadResultBanner) {
        if (uploadResultTitle) {
          uploadResultTitle.textContent = `Analiz Başarıyla Tamamlandı! (${file.name})`;
        }
        if (uploadResultSub) {
          uploadResultSub.textContent = `${state.rawNotes.length} melodik nota ve ${state.drumHits.length} davul vuruşu tespit edildi (${state.duration.toFixed(1)} sn).`;
        }
        uploadResultBanner.classList.remove("hidden");
      }
      if (uploadGuidanceText) {
        uploadGuidanceText.innerHTML =
          "✅ <strong>Sonraki Adım:</strong> Ses dosyanız hazır! Aşağıdaki yeşil <strong>Sonuca Git: MIDI Stüdyoyu Aç →</strong> butonuna tıklayarak notaları dinleyip düzenleyebilirsiniz.";
      }
      if (exportGuidanceText) {
        exportGuidanceText.innerHTML = `✅ <strong>Dışa Aktarmaya Hazır:</strong> <code>${file.name}</code> dosyasından elde edilen MIDI notalarını tek tıkla indirebilir veya doğrudan FL Studio'ya sürükleyebilirsiniz.`;
      }

      // Update Hub Flow Banner to guide user to Step 2 (MIDI Studio)
      if (hubFlowBadge) hubFlowBadge.textContent = "Adım 2 / 3";
      if (hubFlowText) {
        hubFlowText.innerHTML = `✅ <strong>${file.name}</strong> analiz edildi (${state.rawNotes.length} nota). Şimdi <strong>MIDI Stüdyo</strong> ekranına geçip düzenleyebilir veya <strong>Dışa Aktar</strong> ile kaydedebilirsiniz.`;
      }
      if (hubPrimaryCtaBtn) {
        hubPrimaryCtaBtn.setAttribute("data-go-screen", "studio");
        hubPrimaryCtaBtn.textContent = "🎹 Adım 2: MIDI Stüdyo'ya Geç →";
      }

      applyPipelineAndRedraw();
      fitZoom();
      scheduleProductionGuideRefresh();
    } catch (err) {
      showAlert(err.message || "Ses dosyası işlenirken hata oluştu.");
      statusBadge.textContent = "Hata oluştu";
      statusBadge.className = "status-badge idle";
      if (uploadGuidanceText) {
        uploadGuidanceText.innerHTML = `⚠️ <strong>Hata:</strong> ${err.message || "Dosya işlenemedi."} Lütfen geçerli bir WAV, MP3 veya FLAC dosyası seçip tekrar deneyin.`;
      }
      if (!state.sessionId) emptyStateOverlay.classList.remove("hidden");
    } finally {
      loadingOverlay.classList.add("hidden");
    }
  }

  audioUploadInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleFileUpload(file);
  });

  uploadDropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    uploadDropzone.classList.add("dragover");
  });
  uploadDropzone.addEventListener("dragleave", () => uploadDropzone.classList.remove("dragover"));
  uploadDropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    uploadDropzone.classList.remove("dragover");
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  });

  // --- Controls Event Listeners ---

  // 1. Stem Type
  stemTypeGroup.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      stemTypeGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.stemType = btn.dataset.stem;

      synthCountGroup.classList.toggle("hidden", state.stemType !== "synth");
      advPitchedSection.classList.toggle("hidden", state.stemType === "drums");
      advDrumsSection.classList.toggle("hidden", state.stemType !== "drums");
      drumModelStatusBadge.classList.toggle("hidden", state.stemType !== "drums");

      if (state.stemType === "bass") {
        state.minFreqHz = 25;
        state.maxFreqHz = 400;
      } else {
        state.minFreqHz = Math.max(20, Math.floor((state.detectedRange.min_freq_hz || 27) * 0.9));
        state.maxFreqHz = Math.min(8000, Math.ceil((state.detectedRange.max_freq_hz || 4186) * 1.1));
      }
      minFreqInput.value = state.minFreqHz;
      maxFreqInput.value = state.maxFreqHz;

      state.selectedNoteIds.clear();
      updateSelectionActionBar();
      updateSynthSoloUI();
      updateSynthTimbreForStemType();
      applyPipelineAndRedraw();
      fitZoom();
      scheduleProductionGuideRefresh();
    });
  });

  // 2. Sensitivity Profile (fills Advanced sliders per Phase 2 item 1 & 2)
  const PROFILE_PRESETS = {
    clean: { onset: 0.65, frame: 0.45, minLen: 110 },
    balanced: { onset: 0.50, frame: 0.30, minLen: 60 },
    sensitive: { onset: 0.25, frame: 0.15, minLen: 30 },
  };

  sensitivityGroup.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sensitivityGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.sensitivityProfile = btn.dataset.profile;

      const preset = PROFILE_PRESETS[state.sensitivityProfile] || PROFILE_PRESETS.balanced;
      state.onsetThreshold = preset.onset;
      state.frameThreshold = preset.frame;
      state.minLengthMs = preset.minLen;

      onsetThreshSlider.value = state.onsetThreshold;
      onsetThreshVal.textContent = state.onsetThreshold.toFixed(2);
      frameThreshSlider.value = state.frameThreshold;
      frameThreshVal.textContent = state.frameThreshold.toFixed(2);
      minLengthSlider.value = state.minLengthMs;
      minLengthValue.textContent = `${state.minLengthMs} ms`;

      applyPipelineAndRedraw();
      scheduleProductionGuideRefresh();
    });
  });

  // 3. Synth Count (1..4)
  synthCountButtons.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      synthCountButtons.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.synthCount = Number(btn.dataset.count) || 2;
      state.activeSynths = new Set([0, 1, 2, 3]);
      updateSynthSoloUI();
      silenceMidiSynth();
      requestRecluster();
    });
  });

  // 4. Min Note Length
  minLengthSlider.addEventListener("input", () => {
    state.minLengthMs = Number(minLengthSlider.value);
    minLengthValue.textContent = `${state.minLengthMs} ms`;
    applyPipelineAndRedraw();
  });

  // 5. Min Velocity
  minVelocitySlider.addEventListener("input", () => {
    state.minVelocity = Number(minVelocitySlider.value);
    minVelocityValue.textContent = `${state.minVelocity}`;
    applyPipelineAndRedraw();
  });

  // 6. Quantize & BPM
  quantizeGroup.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      quantizeGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.quantize = btn.dataset.quantize;
      applyPipelineAndRedraw();
    });
  });

  bpmInput.addEventListener("input", () => {
    const val = Number(bpmInput.value);
    if (val >= 30 && val <= 300) {
      state.bpm = val;
      applyPipelineAndRedraw();
    }
  });

  mergeDuplicatesCheck.addEventListener("change", () => {
    state.mergeDuplicates = mergeDuplicatesCheck.checked;
    applyPipelineAndRedraw();
  });

  confidenceShadeCheck.addEventListener("change", () => {
    state.confidenceShading = confidenceShadeCheck.checked;
    requestDraw();
  });

  // Phase 2 & 3 Advanced Sliders
  onsetThreshSlider.addEventListener("input", () => {
    state.onsetThreshold = Number(onsetThreshSlider.value);
    onsetThreshVal.textContent = state.onsetThreshold.toFixed(2);
    scheduleThresholdRecompute();
  });
  onsetThreshSlider.addEventListener("change", scheduleThresholdRecompute);

  frameThreshSlider.addEventListener("input", () => {
    state.frameThreshold = Number(frameThreshSlider.value);
    frameThreshVal.textContent = state.frameThreshold.toFixed(2);
    scheduleThresholdRecompute();
  });
  frameThreshSlider.addEventListener("change", scheduleThresholdRecompute);

  minFreqInput.addEventListener("input", () => {
    state.minFreqHz = Math.max(15, Number(minFreqInput.value) || 20);
    applyPipelineAndRedraw();
  });

  maxFreqInput.addEventListener("input", () => {
    state.maxFreqHz = Math.max(state.minFreqHz + 20, Number(maxFreqInput.value) || 4186);
    applyPipelineAndRedraw();
  });

  weightPitchSlider.addEventListener("input", () => {
    state.weightPitch = Number(weightPitchSlider.value);
    weightPitchVal.textContent = state.weightPitch.toFixed(1);
    requestRecluster();
  });

  weightTimbreSlider.addEventListener("input", () => {
    state.weightTimbre = Number(weightTimbreSlider.value);
    weightTimbreVal.textContent = state.weightTimbre.toFixed(1);
    requestRecluster();
  });

  bandSplitCheck.addEventListener("change", () => {
    state.bandSplit = bandSplitCheck.checked;
    scheduleThresholdRecompute();
  });

  // Phase 4 Drum Onset Sliders
  drumDeltaSlider.addEventListener("input", () => {
    state.drumDelta = Number(drumDeltaSlider.value);
    drumDeltaVal.textContent = state.drumDelta.toFixed(2);
    scheduleDrumsRecompute();
  });
  drumWaitSlider.addEventListener("input", () => {
    state.drumWait = Number(drumWaitSlider.value);
    drumWaitVal.textContent = String(state.drumWait);
    scheduleDrumsRecompute();
  });
  drumPreMaxInput.addEventListener("change", () => {
    state.drumPreMax = Math.max(1, Number(drumPreMaxInput.value) || 3);
    scheduleDrumsRecompute();
  });
  drumPostMaxInput.addEventListener("change", () => {
    state.drumPostMax = Math.max(1, Number(drumPostMaxInput.value) || 3);
    scheduleDrumsRecompute();
  });

  // --- Individual Setting Reset-to-Default Buttons (↺) ---
  function resetSettingToDefault(key) {
    switch (key) {
      case "stemType": {
        const defaultBtn = stemTypeGroup.querySelector('[data-stem="synth"]');
        if (defaultBtn) defaultBtn.click();
        break;
      }
      case "sensitivity": {
        const defaultBtn = sensitivityGroup.querySelector('[data-profile="balanced"]');
        if (defaultBtn) defaultBtn.click();
        break;
      }
      case "synthCount": {
        const defaultBtn = synthCountButtons.querySelector('[data-count="2"]');
        if (defaultBtn) defaultBtn.click();
        break;
      }
      case "synthListen": {
        state.activeSynths = new Set([0, 1, 2, 3]);
        state.manualClusterOverrides = {};
        updateSynthSoloUI();
        silenceMidiSynth();
        updateStemAudioRoutingAtTime(state.playheadTime);
        applyPipelineAndRedraw();
        break;
      }
      case "minLength": {
        state.minLengthMs = 60;
        minLengthSlider.value = 60;
        minLengthValue.textContent = "60 ms";
        applyPipelineAndRedraw();
        break;
      }
      case "minVelocity": {
        state.minVelocity = 20;
        minVelocitySlider.value = 20;
        minVelocityValue.textContent = "20";
        applyPipelineAndRedraw();
        break;
      }
      case "quantizeBpm": {
        state.quantize = "off";
        state.bpm = 120;
        quantizeGroup.querySelectorAll(".seg-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.quantize === "off");
        });
        bpmInput.value = 120;
        applyPipelineAndRedraw();
        break;
      }
      case "mergeDuplicates": {
        state.mergeDuplicates = true;
        mergeDuplicatesCheck.checked = true;
        applyPipelineAndRedraw();
        break;
      }
      case "confidenceShade": {
        state.confidenceShading = true;
        confidenceShadeCheck.checked = true;
        requestDraw();
        break;
      }
      case "onsetThresh": {
        state.onsetThreshold = 0.50;
        onsetThreshSlider.value = 0.50;
        onsetThreshVal.textContent = "0.50";
        scheduleThresholdRecompute();
        break;
      }
      case "frameThresh": {
        state.frameThreshold = 0.30;
        frameThreshSlider.value = 0.30;
        frameThreshVal.textContent = "0.30";
        scheduleThresholdRecompute();
        break;
      }
      case "freqRange": {
        if (state.stemType === "bass") {
          state.minFreqHz = 25;
          state.maxFreqHz = 400;
        } else {
          state.minFreqHz = Math.max(20, Math.floor((state.detectedRange.min_freq_hz || 27) * 0.9));
          state.maxFreqHz = Math.min(8000, Math.ceil((state.detectedRange.max_freq_hz || 4186) * 1.1));
        }
        minFreqInput.value = state.minFreqHz;
        maxFreqInput.value = state.maxFreqHz;
        applyPipelineAndRedraw();
        break;
      }
      case "weightPitch": {
        state.weightPitch = 1.5;
        weightPitchSlider.value = 1.5;
        weightPitchVal.textContent = "1.5";
        requestRecluster();
        break;
      }
      case "weightTimbre": {
        state.weightTimbre = 1.0;
        weightTimbreSlider.value = 1.0;
        weightTimbreVal.textContent = "1.0";
        requestRecluster();
        break;
      }
      case "bandSplit": {
        state.bandSplit = false;
        bandSplitCheck.checked = false;
        scheduleThresholdRecompute();
        break;
      }
      case "drumDelta": {
        state.drumDelta = 0.07;
        drumDeltaSlider.value = 0.07;
        drumDeltaVal.textContent = "0.07";
        scheduleDrumsRecompute();
        break;
      }
      case "drumWait": {
        state.drumWait = 3;
        drumWaitSlider.value = 3;
        drumWaitVal.textContent = "3";
        scheduleDrumsRecompute();
        break;
      }
      case "drumPrePost": {
        state.drumPreMax = 3;
        state.drumPostMax = 3;
        drumPreMaxInput.value = 3;
        drumPostMaxInput.value = 3;
        scheduleDrumsRecompute();
        break;
      }
    }
  }

  document.querySelectorAll(".btn-reset-setting[data-reset]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const key = btn.getAttribute("data-reset");
      if (key) resetSettingToDefault(key);
    });
  });

  specToggleBtn.addEventListener("click", () => {
    state.showSpectrogram = !state.showSpectrogram;
    specToggleBtn.classList.toggle("active", state.showSpectrogram);
    requestDraw();
  });

  // --- Export MIDI, Export ZIP, Save to Folder ---
  exportMidiBtn.addEventListener("click", async () => {
    const exportable = getExportableNotes();
    if (!state.sessionId || exportable.length === 0) return;
    try {
      const fname = getExportFilename();
      const res = await fetch("/api/export-midi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: state.sessionId,
          filename: fname,
          bpm: Number(state.bpm) || 120,
          stem_type: state.stemType,
          synth_count: state.synthCount,
          notes: exportable.map((n) => ({
            start: n.displayStart,
            end: n.displayEnd,
            pitch: n.pitch,
            velocity: n.velocity,
            synthCluster: n.synthCluster || 0,
          })),
        }),
      });
      if (!res.ok) throw new Error("MIDI dışa aktarılamadı.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      showAlert(err.message);
    }
  });

  exportZipBtn.addEventListener("click", async () => {
    if (!state.sessionId || state.keptNotes.length === 0) return;
    try {
      const fname = getExportFilename();
      const res = await fetch("/api/export-synths-zip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: state.sessionId,
          filename: fname,
          bpm: Number(state.bpm) || 120,
          stem_type: "synth",
          synth_count: state.synthCount,
          notes: state.keptNotes.map((n) => ({
            start: n.displayStart,
            end: n.displayEnd,
            pitch: n.pitch,
            velocity: n.velocity,
            synthCluster: n.synthCluster || 0,
          })),
        }),
      });
      if (!res.ok) throw new Error("ZIP paketi oluşturulamadı.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${state.baseName}_synths_split.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      showAlert(err.message);
    }
  });

  browseFolderBtn.addEventListener("click", async () => {
    try {
      const res = await fetch("/api/browse-folder", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        if (data.status === "ok" && data.folder) outputFolderInput.value = data.folder;
      }
    } catch (_) {}
  });

  saveToFolderBtn.addEventListener("click", async () => {
    const exportable = getExportableNotes();
    if (!state.sessionId || exportable.length === 0) return;
    saveFolderStatus.textContent = "Kaydediliyor...";
    saveFolderStatus.className = "save-folder-status";
    try {
      const res = await fetch("/api/save-to-folder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: state.sessionId,
          output_folder: outputFolderInput.value,
          filename: getExportFilename(),
          bpm: Number(state.bpm) || 120,
          stem_type: state.stemType,
          synth_count: state.synthCount,
          notes: exportable.map((n) => ({
            start: n.displayStart,
            end: n.displayEnd,
            pitch: n.pitch,
            velocity: n.velocity,
            synthCluster: n.synthCluster || 0,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Klasöre kaydedilemedi.");
      saveFolderStatus.textContent = `✓ Kaydedildi: ${data.saved_path}`;
    } catch (err) {
      saveFolderStatus.textContent = `✕ Hata: ${err.message}`;
      saveFolderStatus.className = "save-folder-status error";
    }
  });

  // --- Transport, Playback, Loop & A/B Sync ---
  async function togglePlayPause() {
    if (!state.sessionId) return;
    if (typeof Tone !== "undefined" && Tone.context.state !== "running") {
      try { await Tone.start(); } catch (_) {}
    }
    ensureToneSynth();
    ensureStemWebAudioGraph();
    updateSynthTimbreForStemType();

    if (state.isPlaying) pausePlayback();
    else startPlayback();
  }

  function startPlayback() {
    if (!state.sessionId) return;
    if (state.playheadTime >= state.duration - 0.05) {
      seekTo(state.loopEnabled ? state.loopStart : 0.0);
    }
    stemAudio.muted = false; // Routing handled via stemMasterGain in Web Audio API
    updateStemAudioRoutingAtTime(state.playheadTime);
    stemAudio.currentTime = state.playheadTime;
    lastFrameTime = state.playheadTime;
    activeTriggeredNotes.clear();

    stemAudio.play().then(() => {
      state.isPlaying = true;
      updateTransportButtons();
      if (state.abMode === "B") {
        triggerOngoingNotesAt(state.playheadTime);
      }
      requestAnimationFrame(playbackTick);
    }).catch((err) => {
      showAlert(`Oynatma başlatılamadı: ${err.message}`);
    });
  }

  function pausePlayback() {
    stemAudio.pause();
    state.isPlaying = false;
    silenceMidiSynth();
    updateTransportButtons();
    requestDraw();
  }

  function stopPlayback() {
    stemAudio.pause();
    state.isPlaying = false;
    silenceMidiSynth();
    seekTo(state.loopEnabled ? state.loopStart : 0.0);
    updateTransportButtons();
  }

  function seekTo(timeSec) {
    const clamped = Math.max(0.0, Math.min(state.duration, Number(timeSec) || 0.0));
    state.playheadTime = clamped;
    lastFrameTime = clamped;
    if (state.sessionId) {
      try { stemAudio.currentTime = clamped; } catch (_) {}
    }
    updateStemAudioRoutingAtTime(clamped);
    silenceMidiSynth();
    if (state.isPlaying && state.abMode === "B") {
      triggerOngoingNotesAt(clamped);
    }
    currentTimeText.textContent = formatTime(clamped);
    requestDraw();
  }

  function toggleLoop() {
    if (!state.sessionId) return;
    state.loopEnabled = !state.loopEnabled;
    loopToggleBtn.classList.toggle("loop-active", state.loopEnabled);
    loopStatusText.textContent = state.loopEnabled ? "On" : "Off";
    requestDraw();
  }

  async function toggleABMode() {
    if (!state.sessionId) return;
    if (typeof Tone !== "undefined" && Tone.context.state !== "running") {
      try { await Tone.start(); } catch (_) {}
    }
    ensureToneSynth();
    ensureStemWebAudioGraph();
    updateSynthTimbreForStemType();

    state.abMode = state.abMode === "A" ? "B" : "A";
    abPillA.classList.toggle("active", state.abMode === "A");
    abPillB.classList.toggle("active", state.abMode === "B");

    updateStemAudioRoutingAtTime(state.playheadTime);
    if (state.abMode === "A") {
      silenceMidiSynth();
    } else if (state.isPlaying) {
      triggerOngoingNotesAt(state.playheadTime);
    }
  }

  function triggerOngoingNotesAt(tNow) {
    if (state.abMode !== "B") return;
    ensureToneSynth();
    const nowAudio = Tone.now();
    for (const n of state.keptNotes) {
      if (!isNoteAudible(n)) continue;
      if (n.displayStart <= tNow && n.displayEnd > tNow + 0.015) {
        const key = `${n._uid}`;
        if (!activeTriggeredNotes.has(key)) {
          if (state.stemType === "drums") {
            triggerDrumHitSound(n, nowAudio);
            activeTriggeredNotes.set(key, n.displayEnd);
          } else {
            const remDur = Math.max(0.02, n.displayEnd - tNow);
            const vel = Math.max(0.08, Math.min(1.0, n.velocity / 127.0));
            const freq = Tone.Frequency(n.pitch, "midi").toFrequency();
            try {
              polySynth.triggerAttackRelease(freq, remDur, nowAudio, vel);
              activeTriggeredNotes.set(key, n.displayEnd);
            } catch (_) {}
          }
        }
      }
    }
  }

  function stepMidiSynth(prevTime, currTime) {
    if (state.abMode !== "B") return;
    ensureToneSynth();
    const nowAudio = Tone.now();

    for (const [key, endT] of activeTriggeredNotes.entries()) {
      if (currTime >= endT) activeTriggeredNotes.delete(key);
    }

    const winStart = Math.min(prevTime, currTime);
    const winEnd = Math.max(prevTime, currTime) + 0.012;
    for (const n of state.keptNotes) {
      if (!isNoteAudible(n)) continue;
      if (n.displayStart >= winStart && n.displayStart <= winEnd && n.displayEnd > currTime) {
        const key = `${n._uid}`;
        if (!activeTriggeredNotes.has(key)) {
          if (state.stemType === "drums") {
            triggerDrumHitSound(n, nowAudio);
            activeTriggeredNotes.set(key, n.displayEnd);
          } else {
            const dur = Math.max(0.025, n.displayEnd - n.displayStart);
            const vel = Math.max(0.08, Math.min(1.0, n.velocity / 127.0));
            const freq = Tone.Frequency(n.pitch, "midi").toFrequency();
            try {
              polySynth.triggerAttackRelease(freq, dur, nowAudio, vel);
              activeTriggeredNotes.set(key, n.displayEnd);
            } catch (_) {}
          }
        }
      }
    }
  }

  function playbackTick() {
    if (!state.isPlaying) return;
    if (stemAudio.seeking) {
      requestDraw();
      requestAnimationFrame(playbackTick);
      return;
    }

    const prevTime = lastFrameTime;
    let currTime = stemAudio.currentTime;

    if (state.loopEnabled && state.loopEnd > state.loopStart + 0.1) {
      if (currTime >= state.loopEnd) {
        seekTo(state.loopStart);
        currTime = state.loopStart;
      }
    }

    state.playheadTime = currTime;
    currentTimeText.textContent = formatTime(currTime);

    updateStemAudioRoutingAtTime(currTime);
    if (state.abMode === "B") {
      stepMidiSynth(prevTime, currTime);
    }

    lastFrameTime = currTime;
    requestDraw();

    if (!stemAudio.paused && !stemAudio.ended) {
      requestAnimationFrame(playbackTick);
    } else if (stemAudio.ended) {
      if (state.loopEnabled) {
        seekTo(state.loopStart);
        stemAudio.play();
        requestAnimationFrame(playbackTick);
      } else {
        pausePlayback();
      }
    }
  }

  function updateTransportButtons() {
    playPauseBtn.classList.toggle("playing", state.isPlaying);
    playPauseIcon.textContent = state.isPlaying ? "⏸" : "▶";
    playPauseText.textContent = state.isPlaying ? "Pause" : "Play";
  }

  playPauseBtn.addEventListener("click", togglePlayPause);
  stopBtn.addEventListener("click", stopPlayback);
  loopToggleBtn.addEventListener("click", toggleLoop);
  abToggleBtn.addEventListener("click", toggleABMode);

  // --- Zoom & Fit Controls ---
  function fitZoom() {
    state.viewStartSec = 0.0;
    state.viewEndSec = Math.max(2.0, state.duration);

    if (state.stemType === "drums") {
      state.viewMinMidi = 0;
      state.viewMaxMidi = DRUM_ROWS.length - 1;
      requestDraw();
      return;
    }

    const refNotes = state.keptNotes.length > 0 ? state.keptNotes : state.rawNotes;
    if (refNotes.length > 0) {
      let minP = 108;
      let maxP = 21;
      for (const n of refNotes) {
        if (n.pitch < minP) minP = n.pitch;
        if (n.pitch > maxP) maxP = n.pitch;
      }
      const pad = Math.max(4, Math.round((maxP - minP) * 0.2));
      state.viewMinMidi = Math.max(MIN_MIDI, minP - pad);
      state.viewMaxMidi = Math.min(MAX_MIDI, maxP + pad);
      if (state.viewMaxMidi - state.viewMinMidi < 16) {
        const mid = Math.round((state.viewMinMidi + state.viewMaxMidi) / 2);
        state.viewMinMidi = Math.max(MIN_MIDI, mid - 8);
        state.viewMaxMidi = Math.min(MAX_MIDI, mid + 8);
      }
    } else {
      state.viewMinMidi = 36;
      state.viewMaxMidi = 84;
    }
    requestDraw();
  }

  function zoomHorizontal(factor, anchorRatio = 0.5) {
    const span = state.viewEndSec - state.viewStartSec;
    const newSpan = Math.max(0.8, Math.min(state.duration * 1.2, span * factor));
    const anchorTime = state.viewStartSec + span * anchorRatio;
    let newStart = anchorTime - newSpan * anchorRatio;
    let newEnd = newStart + newSpan;
    if (newStart < 0) {
      newStart = 0;
      newEnd = Math.min(state.duration * 1.2, newSpan);
    }
    if (newEnd > state.duration) {
      newEnd = state.duration;
      newStart = Math.max(0, newEnd - newSpan);
    }
    state.viewStartSec = newStart;
    state.viewEndSec = Math.max(newStart + 0.5, newEnd);
    requestDraw();
  }

  function zoomVertical(factor, anchorRatio = 0.5) {
    if (state.stemType === "drums") return;
    const span = state.viewMaxMidi - state.viewMinMidi;
    const newSpan = Math.max(10, Math.min(TOTAL_KEYS, span * factor));
    const anchorMidi = state.viewMaxMidi - span * anchorRatio;
    let newMax = anchorMidi + newSpan * anchorRatio;
    let newMin = newMax - newSpan;
    if (newMin < MIN_MIDI) {
      newMin = MIN_MIDI;
      newMax = Math.min(MAX_MIDI, newMin + newSpan);
    }
    if (newMax > MAX_MIDI) {
      newMax = MAX_MIDI;
      newMin = Math.max(MIN_MIDI, newMax - newSpan);
    }
    state.viewMinMidi = newMin;
    state.viewMaxMidi = newMax;
    requestDraw();
  }

  zoomInBtn.addEventListener("click", () => {
    zoomHorizontal(0.75, 0.5);
    zoomVertical(0.85, 0.5);
  });
  zoomOutBtn.addEventListener("click", () => {
    zoomHorizontal(1.33, 0.5);
    zoomVertical(1.18, 0.5);
  });
  zoomFitBtn.addEventListener("click", fitZoom);

  // --- Coordinate Conversions ---
  function timeToX(sec, width) {
    const gridW = Math.max(1, width - KEY_WIDTH);
    const span = Math.max(0.001, state.viewEndSec - state.viewStartSec);
    return KEY_WIDTH + ((sec - state.viewStartSec) / span) * gridW;
  }

  function xToTime(x, width) {
    const gridW = Math.max(1, width - KEY_WIDTH);
    const ratio = (x - KEY_WIDTH) / gridW;
    return state.viewStartSec + ratio * (state.viewEndSec - state.viewStartSec);
  }

  function midiToY(midi, height) {
    const gridH = Math.max(1, height - RULER_HEIGHT);
    const span = Math.max(1, state.viewMaxMidi - state.viewMinMidi + 1);
    return RULER_HEIGHT + ((state.viewMaxMidi + 1 - (midi + 1)) / span) * gridH;
  }

  function rowHeight(height) {
    const gridH = Math.max(1, height - RULER_HEIGHT);
    if (state.stemType === "drums") {
      return gridH / DRUM_ROWS.length;
    }
    const span = Math.max(1, state.viewMaxMidi - state.viewMinMidi + 1);
    return gridH / span;
  }

  function drumTypeToRowIndex(dt) {
    const idx = DRUM_ROWS.findIndex((r) => r.key === dt);
    return idx >= 0 ? idx : DRUM_ROWS.length - 2;
  }

  function noteToY(note, height) {
    if (state.stemType === "drums") {
      const rIdx = drumTypeToRowIndex(note.drum_type);
      return RULER_HEIGHT + rIdx * rowHeight(height);
    }
    return midiToY(note.pitch, height);
  }

  // --- Canvas Drawing (Piano Roll & Drum Grid Preview) ---
  let drawPending = false;
  function requestDraw() {
    if (!drawPending) {
      drawPending = true;
      requestAnimationFrame(() => {
        drawPending = false;
        drawPianoRoll();
      });
    }
  }

  function drawPianoRoll() {
    const rect = canvasWrapper.getBoundingClientRect();
    if (rect.width <= 10 || rect.height <= 10) return;
    const dpr = window.devicePixelRatio || 1;
    const width = Math.floor(rect.width);
    const height = Math.floor(rect.height);

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = "#090d14";
    ctx.fillRect(0, 0, width, height);

    const gridW = Math.max(1, width - KEY_WIDTH);
    const gridH = Math.max(1, height - RULER_HEIGHT);
    const rH = rowHeight(height);

    ctx.save();
    ctx.beginPath();
    ctx.rect(KEY_WIDTH, RULER_HEIGHT, gridW, gridH);
    ctx.clip();

    const minM = Math.max(MIN_MIDI, Math.floor(state.viewMinMidi));
    const maxM = Math.min(MAX_MIDI, Math.ceil(state.viewMaxMidi));

    // Horizontal Rows (Drum Grid vs Piano Roll)
    if (state.stemType === "drums") {
      for (let i = 0; i < DRUM_ROWS.length; i++) {
        const y = RULER_HEIGHT + i * rH;
        ctx.fillStyle = i % 2 === 0 ? "#0d131d" : "#111824";
        ctx.fillRect(KEY_WIDTH, y, gridW, rH + 0.5);
        ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(KEY_WIDTH, y + rH);
        ctx.lineTo(width, y + rH);
        ctx.stroke();
      }
    } else {
      for (let m = minM; m <= maxM; m++) {
        const y = midiToY(m, height);
        const black = isBlackKey(m);
        ctx.fillStyle = black ? "#0c111a" : "#111723";
        ctx.fillRect(KEY_WIDTH, y, gridW, rH + 0.5);

        ctx.strokeStyle = m % 12 === 0 ? "rgba(148, 163, 184, 0.22)" : "rgba(148, 163, 184, 0.06)";
        ctx.lineWidth = m % 12 === 0 ? 1.2 : 0.6;
        ctx.beginPath();
        ctx.moveTo(KEY_WIDTH, y + rH);
        ctx.lineTo(width, y + rH);
        ctx.stroke();
      }
    }

    // Spectrogram Background
    if (state.showSpectrogram && state.spectrogramImg) {
      const x0 = timeToX(0, width);
      const x1 = timeToX(state.duration, width);
      const yTop = state.stemType === "drums" ? RULER_HEIGHT : midiToY(MAX_MIDI, height);
      const yBottom = state.stemType === "drums" ? height : midiToY(MIN_MIDI, height) + rH;
      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.drawImage(state.spectrogramImg, x0, yTop, Math.max(1, x1 - x0), Math.max(1, yBottom - yTop));
      ctx.restore();
    }

    // Vertical Beat & Time Grid Lines
    const safeBpm = Math.max(30, Math.min(300, Number(state.bpm) || 120));
    const beatSec = 60.0 / safeBpm;
    const barSec = beatSec * 4.0;
    const visibleSec = state.viewEndSec - state.viewStartSec;

    let stepSec = beatSec;
    if (visibleSec > 45) stepSec = barSec;
    else if (visibleSec < 6) stepSec = beatSec / 4.0;
    else if (visibleSec < 14) stepSec = beatSec / 2.0;

    const firstGrid = Math.floor(state.viewStartSec / stepSec) * stepSec;
    for (let t = firstGrid; t <= state.viewEndSec; t += stepSec) {
      if (t < state.viewStartSec) continue;
      const x = timeToX(t, width);
      const isBar = Math.abs(t / barSec - Math.round(t / barSec)) < 0.01;
      const isBeat = Math.abs(t / beatSec - Math.round(t / beatSec)) < 0.01;

      ctx.strokeStyle = isBar
        ? "rgba(148, 163, 184, 0.24)"
        : isBeat
        ? "rgba(148, 163, 184, 0.11)"
        : "rgba(148, 163, 184, 0.05)";
      ctx.lineWidth = isBar ? 1.1 : 0.7;
      ctx.beginPath();
      ctx.moveTo(x, RULER_HEIGHT);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    // Loop Region Overlay
    if (state.loopEnabled && state.loopEnd > state.loopStart) {
      const lx0 = timeToX(state.loopStart, width);
      const lx1 = timeToX(state.loopEnd, width);
      ctx.fillStyle = "rgba(245, 158, 11, 0.06)";
      ctx.fillRect(lx0, RULER_HEIGHT, lx1 - lx0, gridH);

      ctx.strokeStyle = "rgba(245, 158, 11, 0.65)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(lx0, RULER_HEIGHT);
      ctx.lineTo(lx0, height);
      ctx.moveTo(lx1, RULER_HEIGHT);
      ctx.lineTo(lx1, height);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Removed Notes (Faded Gray)
    for (const n of state.removedNotes) {
      if (n.displayEnd < state.viewStartSec || n.displayStart > state.viewEndSec) continue;
      if (state.stemType !== "drums" && (n.pitch < minM - 1 || n.pitch > maxM + 1)) continue;

      const x = timeToX(n.displayStart, width);
      const w = Math.max(4, timeToX(n.displayEnd, width) - x);
      const y = noteToY(n, height) + 1;
      const h = Math.max(3, rH - 2);

      ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 2);
      ctx.fill();
      ctx.stroke();
    }

    // Kept Notes
    const activeRowsAtPlayhead = new Set();
    for (const n of state.keptNotes) {
      const audible = isNoteAudible(n);
      if (audible && state.playheadTime >= n.displayStart && state.playheadTime <= n.displayEnd) {
        activeRowsAtPlayhead.add(state.stemType === "drums" ? n.drum_type : n.pitch);
      }
      if (n.displayEnd < state.viewStartSec || n.displayStart > state.viewEndSec) continue;
      if (state.stemType !== "drums" && (n.pitch < minM - 1 || n.pitch > maxM + 1)) continue;

      const x = timeToX(n.displayStart, width);
      const w = Math.max(5, timeToX(n.displayEnd, width) - x);
      const y = noteToY(n, height) + 1;
      const h = Math.max(4, rH - 2);

      const isPlayingNow = audible && state.isPlaying && state.playheadTime >= n.displayStart && state.playheadTime <= n.displayEnd;
      const isSelected = state.selectedNoteIds.has(n.id);

      let fillColor = "#3b82f6";
      let strokeColor = "#93c5fd";
      if (state.stemType === "drums") {
        const dRow = DRUM_ROWS[drumTypeToRowIndex(n.drum_type)];
        fillColor = dRow ? dRow.color : "#f97316";
        strokeColor = "#ffffff";
      } else {
        const colorPair = SYNTH_COLORS[(n.synthCluster || 0) % SYNTH_COLORS.length];
        fillColor = colorPair.fill;
        strokeColor = colorPair.stroke;
      }

      // Per-note confidence display (Phase 2 item 4: darker/deeper = more confident)
      const conf = Number(n.confidence) || 0.7;
      const baseAlpha = state.confidenceShading ? 0.38 + 0.62 * Math.pow(conf, 0.75) : 0.85;

      ctx.save();
      ctx.globalAlpha = !audible ? 0.14 : isPlayingNow ? 1.0 : baseAlpha;
      ctx.fillStyle = fillColor;
      ctx.strokeStyle = isSelected ? "#fde047" : isPlayingNow ? "#ffffff" : strokeColor;
      ctx.lineWidth = isSelected ? 2.2 : isPlayingNow ? 1.8 : 1.1;

      const rad = Math.min(5, h / 2);
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, rad);
      ctx.fill();
      ctx.stroke();

      // Liquid Glass top specular highlight inside each MIDI note capsule
      if (h >= 6 && w >= 6) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
        ctx.beginPath();
        ctx.roundRect(x + 1.5, y + 1, Math.max(2, w - 3), Math.max(1.5, h * 0.32), rad);
        ctx.fill();
      }

      // Deeper inner core for high-confidence notes
      if (state.confidenceShading && conf > 0.65 && h >= 9 && w >= 8) {
        ctx.fillStyle = "rgba(2, 8, 22, 0.24)";
        ctx.fillRect(x + 2, y + h * 0.45, Math.max(2, (w - 4) * conf), Math.max(2, h * 0.42));
      }

      if (rH >= 13 && w >= 28) {
        ctx.fillStyle = "#ffffff";
        ctx.font = "600 10px Inter, Segoe UI, sans-serif";
        ctx.fillText(n.note_name || midiToNoteName(n.pitch), x + 4, y + h - 4);
      }
      ctx.restore();
    }

    // 🎓 Chord & Note Trainer Visual Overlay on Piano Roll
    const trainerPitchesSet = new Set();
    if (state.trainerHighlight && Array.isArray(state.trainerHighlight.pitches) && state.stemType !== "drums") {
      const th = state.trainerHighlight;
      const startSec = typeof th.startSec === "number" ? th.startSec : state.viewStartSec + (state.viewEndSec - state.viewStartSec) * 0.08;
      const endSec = typeof th.endSec === "number" ? th.endSec : Math.min(state.viewEndSec - 0.1, startSec + Math.max(1.8, (state.viewEndSec - state.viewStartSec) * 0.45));
      const tx = Math.max(KEY_WIDTH + 6, timeToX(startSec, width));
      const tw = Math.max(130, timeToX(endSec, width) - tx);

      for (let i = 0; i < th.pitches.length; i++) {
        const pitch = th.pitches[i];
        trainerPitchesSet.add(pitch);
        activeRowsAtPlayhead.add(pitch);
        if (pitch < minM - 1 || pitch > maxM + 1) continue;

        const ty = midiToY(pitch, height) + 1;
        const thH = Math.max(6, rH - 2);
        const isRoot = i === 0;

        // Horizontal guide beam from piano key to note
        ctx.save();
        ctx.fillStyle = isRoot ? "rgba(251, 191, 36, 0.14)" : "rgba(56, 189, 248, 0.12)";
        ctx.fillRect(KEY_WIDTH, ty, gridW, thH);

        // Glossy educational note bar
        const grad = ctx.createLinearGradient(tx, ty, tx, ty + thH);
        if (isRoot) {
          grad.addColorStop(0, "#fef08a");
          grad.addColorStop(0.5, "#f59e0b");
          grad.addColorStop(1, "#b45309");
        } else {
          grad.addColorStop(0, "#a7f3d0");
          grad.addColorStop(0.5, "#10b981");
          grad.addColorStop(1, "#047857");
        }
        ctx.fillStyle = grad;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.roundRect(tx, ty, tw, thH, 5);
        ctx.fill();
        ctx.stroke();

        // Note + Turkish Solfege + Interval Label inside the Piano Roll bar
        const pMod = ((pitch % 12) + 12) % 12;
        const noteEng = midiToNoteName(pitch);
        const noteTr = NOTE_NAMES_TR[pMod];
        const roleLabel = (th.labels && th.labels[pitch]) || (isRoot ? "Kök Nota" : `${i + 1}. Ses`);
        const fullText = `🎓 ${noteEng} (${noteTr}) — ${roleLabel}`;

        ctx.fillStyle = "#ffffff";
        ctx.font = "800 11px Segoe UI, sans-serif";
        ctx.fillText(fullText, tx + 8, ty + Math.min(thH - 3, Math.max(11, thH / 2 + 4)));
        ctx.restore();
      }
    }

    // Box selection rectangle (Alt + Drag)
    if (state.isBoxSelecting && state.boxSelectStart && state.boxSelectEnd) {
      const bx = Math.min(state.boxSelectStart.x, state.boxSelectEnd.x);
      const by = Math.min(state.boxSelectStart.y, state.boxSelectEnd.y);
      const bw = Math.abs(state.boxSelectEnd.x - state.boxSelectStart.x);
      const bh = Math.abs(state.boxSelectEnd.y - state.boxSelectStart.y);
      ctx.fillStyle = "rgba(59, 130, 246, 0.18)";
      ctx.strokeStyle = "#60a5fa";
      ctx.lineWidth = 1;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
    }

    // Hovered Note Info Tooltip
    if (state.hoveredNote) {
      const hn = state.hoveredNote;
      const synthTag = state.stemType === "synth" && state.synthCount > 1 && hn.kept ? ` · Synth ${(hn.synthCluster || 0) + 1}` : "";
      const label = `${hn.note_name} (MIDI ${hn.pitch})${synthTag} · Vel: ${hn.velocity} · ${Math.round((hn.displayEnd - hn.displayStart) * 1000)}ms · Güven: %${Math.round((hn.confidence || 0.7) * 100)} · ${
        hn.kept ? "KEPT" : `REMOVED (${hn.removeReason})`
      }`;
      ctx.font = "600 11px Inter, Segoe UI, sans-serif";
      const tw = ctx.measureText(label).width + 16;
      const bx = Math.min(width - tw - 10, Math.max(KEY_WIDTH + 8, timeToX(hn.displayStart, width)));
      const by = Math.max(RULER_HEIGHT + 8, noteToY(hn, height) - 24);

      ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
      ctx.strokeStyle = hn.kept ? "#3b82f6" : "#64748b";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 20, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.fillText(label, bx + 8, by + 14);
    }

    ctx.restore(); // End grid clip

    // Left Strip: Drum Rows vs Piano Keys
    ctx.fillStyle = "#111827";
    ctx.fillRect(0, RULER_HEIGHT, KEY_WIDTH, gridH);

    if (state.stemType === "drums") {
      for (let i = 0; i < DRUM_ROWS.length; i++) {
        const row = DRUM_ROWS[i];
        const y = RULER_HEIGHT + i * rH;
        const isLit = activeRowsAtPlayhead.has(row.key);
        ctx.fillStyle = isLit ? row.color : i % 2 === 0 ? "#161f30" : "#1e293b";
        ctx.fillRect(0, y + 0.5, KEY_WIDTH - 1, Math.max(1, rH - 1));

        ctx.fillStyle = row.color;
        ctx.fillRect(0, y + 0.5, 4, Math.max(1, rH - 1));

        ctx.fillStyle = isLit ? "#090d14" : "#f1f5f9";
        ctx.font = "700 10.5px Inter, sans-serif";
        const midiNum = state.drumMap[row.key] ?? 36;
        ctx.fillText(`${row.label} (${midiNum})`, 8, y + rH / 2 + 4);
      }
    } else {
      for (let m = minM; m <= maxM; m++) {
        const y = midiToY(m, height);
        const black = isBlackKey(m);
        const isLit = activeRowsAtPlayhead.has(m);
        const isTrainerKey = trainerPitchesSet.has(m);
        const isTrainerRoot =
          state.trainerHighlight &&
          Array.isArray(state.trainerHighlight.pitches) &&
          state.trainerHighlight.pitches[0] === m;

        const keyFill = isTrainerRoot
          ? "#f59e0b"
          : isTrainerKey
          ? "#10b981"
          : isLit
          ? "#0284c7"
          : black
          ? "#1e293b"
          : "#f1f5f9";

        ctx.fillStyle = keyFill;
        ctx.fillRect(0, y + 0.5, black ? KEY_WIDTH * 0.65 : KEY_WIDTH - 1, Math.max(1, rH - 0.8));

        if (!black) {
          ctx.fillStyle = isTrainerRoot
            ? "#d97706"
            : isTrainerKey
            ? "#059669"
            : isLit
            ? "#0284c7"
            : "#cbd5e1";
          ctx.fillRect(KEY_WIDTH * 0.65, y + 0.5, KEY_WIDTH * 0.35 - 1, Math.max(1, rH - 0.8));
        }

        if (m % 12 === 0 || isTrainerKey || (rH >= 13 && !black)) {
          const pMod = ((m % 12) + 12) % 12;
          ctx.fillStyle = isLit || isTrainerKey ? "#ffffff" : black ? "#94a3b8" : "#0f172a";
          ctx.font = m % 12 === 0 || isTrainerKey ? "800 10px Segoe UI, sans-serif" : "600 9px Segoe UI, sans-serif";
          ctx.fillText(`${midiToNoteName(m)} (${NOTE_NAMES_TR[pMod]})`, 5, y + rH - 3);
        }
      }
    }

    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(KEY_WIDTH, 0);
    ctx.lineTo(KEY_WIDTH, height);
    ctx.stroke();

    // Top Timeline Ruler
    ctx.fillStyle = "#161b22";
    ctx.fillRect(0, 0, width, RULER_HEIGHT);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, KEY_WIDTH, RULER_HEIGHT);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "700 10px Inter, sans-serif";
    ctx.fillText(state.stemType === "drums" ? "DRUM GM 10" : "PITCH", 10, 18);

    if (state.loopEnabled && state.loopEnd > state.loopStart) {
      const lx0 = Math.max(KEY_WIDTH, timeToX(state.loopStart, width));
      const lx1 = Math.min(width, timeToX(state.loopEnd, width));
      ctx.fillStyle = "rgba(245, 158, 11, 0.28)";
      ctx.fillRect(lx0, 0, Math.max(2, lx1 - lx0), RULER_HEIGHT);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(lx0 - 2, 0, 5, RULER_HEIGHT);
      ctx.fillRect(lx1 - 3, 0, 5, RULER_HEIGHT);
    }

    let labelEverySec = 1.0;
    if (visibleSec > 60) labelEverySec = 10.0;
    else if (visibleSec > 25) labelEverySec = 5.0;
    else if (visibleSec > 12) labelEverySec = 2.0;
    else if (visibleSec < 4) labelEverySec = 0.5;

    const firstTick = Math.floor(state.viewStartSec / labelEverySec) * labelEverySec;
    ctx.fillStyle = "#94a3b8";
    ctx.strokeStyle = "#475569";
    ctx.font = "600 10px Consolas, monospace";

    for (let t = firstTick; t <= state.viewEndSec; t += labelEverySec) {
      if (t < state.viewStartSec) continue;
      const x = timeToX(t, width);
      if (x < KEY_WIDTH + 4) continue;
      ctx.beginPath();
      ctx.moveTo(x, RULER_HEIGHT - 7);
      ctx.lineTo(x, RULER_HEIGHT);
      ctx.stroke();
      ctx.fillText(`${t.toFixed(labelEverySec < 1 ? 1 : 0)}s`, x + 4, 17);
    }

    ctx.strokeStyle = "#2d3646";
    ctx.beginPath();
    ctx.moveTo(0, RULER_HEIGHT);
    ctx.lineTo(width, RULER_HEIGHT);
    ctx.stroke();

    // Playhead
    const playX = timeToX(state.playheadTime, width);
    if (playX >= KEY_WIDTH && playX <= width) {
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(playX, RULER_HEIGHT);
      ctx.lineTo(playX, height);
      ctx.stroke();

      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.moveTo(playX - 6, 2);
      ctx.lineTo(playX + 6, 2);
      ctx.lineTo(playX, RULER_HEIGHT - 2);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  // --- Mouse Interactions on Canvas ---
  function findNoteAtPos(x, y, rect) {
    const t = xToTime(x, rect.width);
    const rH = rowHeight(rect.height);
    for (const n of state.processedNotes) {
      if (t >= n.displayStart && t <= n.displayEnd) {
        const ny = noteToY(n, rect.height);
        if (y >= ny && y <= ny + rH) {
          if (n.kept) return n;
        }
      }
    }
    return null;
  }

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const xRatio = Math.max(0, Math.min(1, (mouseX - KEY_WIDTH) / Math.max(1, rect.width - KEY_WIDTH)));
      const yRatio = Math.max(0, Math.min(1, (mouseY - RULER_HEIGHT) / Math.max(1, rect.height - RULER_HEIGHT)));
      const factor = e.deltaY < 0 ? 0.82 : 1.22;

      if (e.shiftKey) zoomVertical(factor, yRatio);
      else zoomHorizontal(factor, xRatio);
    },
    { passive: false }
  );

  canvas.addEventListener("mousedown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    state.dragStartX = x;
    state.dragStartY = y;

    if (y <= RULER_HEIGHT && x >= KEY_WIDTH) {
      const clickedTime = Math.max(0, Math.min(state.duration, xToTime(x, rect.width)));
      const lx0 = timeToX(state.loopStart, rect.width);
      const lx1 = timeToX(state.loopEnd, rect.width);

      if (e.shiftKey) {
        state.loopEnabled = true;
        loopToggleBtn.classList.add("loop-active");
        loopStatusText.textContent = "On";
        state.draggingLoopHandle = "range";
        state.rulerSelectionAnchor = clickedTime;
        state.loopStart = clickedTime;
        state.loopEnd = Math.min(state.duration, clickedTime + 0.2);
        requestDraw();
        return;
      }

      if (state.loopEnabled && Math.abs(x - lx0) <= 7) {
        state.draggingLoopHandle = "start";
        return;
      }
      if (state.loopEnabled && Math.abs(x - lx1) <= 7) {
        state.draggingLoopHandle = "end";
        return;
      }

      state.isDraggingRuler = true;
      seekTo(clickedTime);
      return;
    }

    if (x > KEY_WIDTH && y > RULER_HEIGHT) {
      if (e.altKey) {
        state.isBoxSelecting = true;
        state.boxSelectStart = { x, y };
        state.boxSelectEnd = { x, y };
        return;
      }
      state.isDraggingCanvas = true;
      state.dragViewStartSec = state.viewStartSec;
      state.dragViewEndSec = state.viewEndSec;
      state.dragViewMinMidi = state.viewMinMidi;
      state.dragViewMaxMidi = state.viewMaxMidi;
    }
  });

  window.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (state.draggingLoopHandle) {
      const t = Math.max(0, Math.min(state.duration, xToTime(x, rect.width)));
      if (state.draggingLoopHandle === "start") {
        state.loopStart = Math.min(t, state.loopEnd - 0.1);
      } else if (state.draggingLoopHandle === "end") {
        state.loopEnd = Math.max(t, state.loopStart + 0.1);
      } else if (state.draggingLoopHandle === "range") {
        state.loopStart = Math.min(state.rulerSelectionAnchor, t);
        state.loopEnd = Math.max(state.rulerSelectionAnchor + 0.1, t);
      }
      requestDraw();
      return;
    }

    if (state.isDraggingRuler) {
      const t = Math.max(0, Math.min(state.duration, xToTime(x, rect.width)));
      seekTo(t);
      return;
    }

    if (state.isBoxSelecting) {
      state.boxSelectEnd = { x, y };
      const x0 = Math.min(state.boxSelectStart.x, x);
      const x1 = Math.max(state.boxSelectStart.x, x);
      const y0 = Math.min(state.boxSelectStart.y, y);
      const y1 = Math.max(state.boxSelectStart.y, y);
      const t0 = xToTime(x0, rect.width);
      const t1 = xToTime(x1, rect.width);
      const rH = rowHeight(rect.height);

      state.selectedNoteIds.clear();
      for (const n of state.keptNotes) {
        if (n.displayEnd >= t0 && n.displayStart <= t1) {
          const ny = noteToY(n, rect.height);
          if (ny + rH >= y0 && ny <= y1) {
            state.selectedNoteIds.add(n.id);
          }
        }
      }
      updateSelectionActionBar();
      requestDraw();
      return;
    }

    if (state.isDraggingCanvas) {
      const dx = x - state.dragStartX;
      const dy = y - state.dragStartY;
      const gridW = Math.max(1, rect.width - KEY_WIDTH);
      const gridH = Math.max(1, rect.height - RULER_HEIGHT);

      const timeSpan = state.dragViewEndSec - state.dragViewStartSec;
      const dt = -(dx / gridW) * timeSpan;
      let newStart = state.dragViewStartSec + dt;
      let newEnd = state.dragViewEndSec + dt;
      if (newStart < 0) {
        newStart = 0;
        newEnd = timeSpan;
      }
      if (newEnd > state.duration) {
        newEnd = state.duration;
        newStart = Math.max(0, newEnd - timeSpan);
      }
      state.viewStartSec = newStart;
      state.viewEndSec = newEnd;

      if (state.stemType !== "drums") {
        const midiSpan = state.dragViewMaxMidi - state.dragViewMinMidi;
        const dMidi = (dy / gridH) * midiSpan;
        let newMinM = state.dragViewMinMidi + dMidi;
        let newMaxM = state.dragViewMaxMidi + dMidi;
        if (newMinM < MIN_MIDI) {
          newMinM = MIN_MIDI;
          newMaxM = MIN_MIDI + midiSpan;
        }
        if (newMaxM > MAX_MIDI) {
          newMaxM = MAX_MIDI;
          newMinM = MAX_MIDI - midiSpan;
        }
        state.viewMinMidi = newMinM;
        state.viewMaxMidi = newMaxM;
      }

      requestDraw();
      return;
    }

    if (e.target === canvas && x > KEY_WIDTH && y > RULER_HEIGHT) {
      const found = findNoteAtPos(x, y, rect);
      if (state.hoveredNote !== found) {
        state.hoveredNote = found;
        requestDraw();
      }
    } else if (state.hoveredNote) {
      state.hoveredNote = null;
      requestDraw();
    }
  });

  window.addEventListener("mouseup", (e) => {
    if (state.isDraggingCanvas) {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const dist = Math.hypot(x - state.dragStartX, y - state.dragStartY);
      if (dist < 4 && x > KEY_WIDTH && y > RULER_HEIGHT) {
        const clickedNote = findNoteAtPos(x, y, rect);
        if (clickedNote) {
          if (e.ctrlKey || e.shiftKey) {
            if (state.selectedNoteIds.has(clickedNote.id)) state.selectedNoteIds.delete(clickedNote.id);
            else state.selectedNoteIds.add(clickedNote.id);
          } else {
            state.selectedNoteIds.clear();
            state.selectedNoteIds.add(clickedNote.id);
          }
          updateSelectionActionBar();
        } else {
          state.selectedNoteIds.clear();
          updateSelectionActionBar();
        }
        const clickedTime = Math.max(0, Math.min(state.duration, xToTime(x, rect.width)));
        seekTo(clickedTime);
      }
    }
    state.isDraggingCanvas = false;
    state.isBoxSelecting = false;
    state.boxSelectStart = null;
    state.boxSelectEnd = null;
    state.isDraggingRuler = false;
    state.draggingLoopHandle = null;
    requestDraw();
  });

  // --- Keyboard Shortcuts ---
  window.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (e.code === "Space") {
      e.preventDefault();
      togglePlayPause();
    } else if (e.key === "l" || e.key === "L") {
      e.preventDefault();
      toggleLoop();
    } else if (e.key === "z" || e.key === "Z") {
      e.preventDefault();
      fitZoom();
    }
  });

  // ============================================================================
  // 🎓 CHORD & NOTE TRAINER (Interactive Ear Training + Piano Roll Visualizer)
  // ============================================================================
  const MINI_KEY_MIN_MIDI = 60; // C4
  const MINI_KEY_MAX_MIDI = 83; // B5

  function getSelectedChordPitches() {
    const def = CHORD_DEFS[state.trainerChordType] || CHORD_DEFS.major;
    const rootMidi = (state.trainerBaseOctave + 1) * 12 + state.trainerRoot; // C4 = 60
    return def.intervals.map((iv) => rootMidi + iv);
  }

  function renderMiniKeyboard() {
    if (!trainerMiniKeyboard) return;
    trainerMiniKeyboard.innerHTML = "";

    const chordPitches = getSelectedChordPitches();
    const chordSet = new Set(chordPitches);
    const rootMidi = chordPitches[0];

    // Count white keys between 60 and 83 (14 white keys: C4..B5)
    const whiteMidis = [];
    for (let m = MINI_KEY_MIN_MIDI; m <= MINI_KEY_MAX_MIDI; m++) {
      if (!isBlackKey(m)) whiteMidis.push(m);
    }

    // 1. Render White Keys
    whiteMidis.forEach((m) => {
      const pMod = ((m % 12) + 12) % 12;
      const keyEl = document.createElement("div");
      keyEl.className = "mini-key-white";
      if (m === rootMidi) keyEl.classList.add("active-root-note");
      else if (chordSet.has(m)) keyEl.classList.add("active-chord-note");

      keyEl.title = `${midiToNoteName(m)} (${NOTE_NAMES_TR[pMod]}) — Dinlemek ve Piano Roll'da görmek için tıkla`;
      keyEl.innerHTML = `<span class="mini-key-label">${NOTE_NAMES[pMod]}<br/>${NOTE_NAMES_TR[pMod]}</span>`;
      keyEl.addEventListener("click", () => {
        playSingleTrainerNote(m, true);
      });
      trainerMiniKeyboard.appendChild(keyEl);
    });

    // 2. Render Black Keys positioned accurately between white keys
    let whiteIdx = 0;
    for (let m = MINI_KEY_MIN_MIDI; m <= MINI_KEY_MAX_MIDI; m++) {
      if (!isBlackKey(m)) {
        whiteIdx++;
      } else {
        const pMod = ((m % 12) + 12) % 12;
        const leftPct = (whiteIdx / whiteMidis.length) * 100;
        const keyEl = document.createElement("div");
        keyEl.className = "mini-key-black";
        if (m === rootMidi) keyEl.classList.add("active-root-note");
        else if (chordSet.has(m)) keyEl.classList.add("active-chord-note");
        keyEl.style.left = `${leftPct}%`;
        keyEl.title = `${midiToNoteName(m)} (${NOTE_NAMES_TR[pMod]}) — Dinlemek ve Piano Roll'da görmek için tıkla`;
        keyEl.innerHTML = `<span class="mini-key-label">${NOTE_NAMES[pMod]}</span>`;
        keyEl.addEventListener("click", (e) => {
          e.stopPropagation();
          playSingleTrainerNote(m, true);
        });
        trainerMiniKeyboard.appendChild(keyEl);
      }
    }
  }

  function updateTrainerExplorerUI() {
    const def = CHORD_DEFS[state.trainerChordType] || CHORD_DEFS.major;
    const rEng = NOTE_NAMES[state.trainerRoot];
    const rTr = NOTE_NAMES_TR[state.trainerRoot];
    const pitches = getSelectedChordPitches();

    const noteBadgesList = pitches.map((m) => {
      const pMod = ((m % 12) + 12) % 12;
      return `${midiToNoteName(m)} (${NOTE_NAMES_TR[pMod]})`;
    });

    if (chordTitleText) {
      chordTitleText.textContent = `${rEng}${def.shortSuffix} — ${rEng} ${def.name} (${rTr} ${def.name}) · ${def.emotion}`;
    }
    if (chordNotesBadges) {
      chordNotesBadges.textContent = noteBadgesList.join(" · ");
    }
    if (chordRecipeText) {
      chordRecipeText.innerHTML = def.recipe(rEng, noteBadgesList);
    }

    if (trainerRootButtons) {
      trainerRootButtons.querySelectorAll(".root-btn").forEach((b) => {
        b.classList.toggle("active", Number(b.dataset.root) === state.trainerRoot);
      });
    }
    if (trainerTypeButtons) {
      trainerTypeButtons.querySelectorAll(".ctype-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.ctype === state.trainerChordType);
      });
    }

    renderMiniKeyboard();
  }

  async function playSingleTrainerNote(midiPitch, showOnPr = true) {
    if (typeof Tone !== "undefined" && Tone.context.state !== "running") {
      try { await Tone.start(); } catch (_) {}
    }
    ensureTrainerPiano();
    triggerTrainerPianoNote(midiPitch, 1.4, Tone.now(), 0.85);

    if (showOnPr) {
      const pMod = ((midiPitch % 12) + 12) % 12;
      const title = `Tek Nota: ${midiToNoteName(midiPitch)} (${NOTE_NAMES_TR[pMod]})`;
      setTrainerPianoRollHighlight(title, [midiPitch], { [midiPitch]: "Seçilen Nota (Tek Ses)" });
    }
  }

  async function playTrainerChord(arpeggio = false, customPitches = null) {
    if (typeof Tone !== "undefined" && Tone.context.state !== "running") {
      try { await Tone.start(); } catch (_) {}
    }
    ensureTrainerPiano();
    const pitches = customPitches || getSelectedChordPitches();
    const now = Tone.now();

    try {
      // Subtle left-hand root bass note one octave below for warm grand piano body
      const bassRoot = pitches.length > 0 ? Math.max(36, pitches[0] - 12) : null;

      if (arpeggio) {
        if (bassRoot !== null) {
          triggerTrainerPianoNote(bassRoot, 2.2, now, 0.45);
        }
        pitches.forEach((m, i) => {
          triggerTrainerPianoNote(m, 1.1, now + i * 0.26, 0.78);
        });
        // Follow up with a natural rolled block chord so the ear hears them together too
        const blockTime = now + pitches.length * 0.26 + 0.22;
        if (bassRoot !== null) {
          triggerTrainerPianoNote(bassRoot, 1.8, blockTime, 0.48);
        }
        pitches.forEach((m, i) => {
          triggerTrainerPianoNote(m, 1.6, blockTime + i * 0.014, 0.75 - i * 0.04);
        });
      } else {
        if (bassRoot !== null) {
          triggerTrainerPianoNote(bassRoot, 2.0, now, 0.48);
        }
        pitches.forEach((m, i) => {
          // 14ms pianist finger micro-roll for natural acoustic feel
          triggerTrainerPianoNote(m, 1.8, now + i * 0.014, 0.80 - i * 0.04);
        });
      }
    } catch (_) {}
  }

  function setTrainerPianoRollHighlight(title, pitches, labelsMap = {}, startSec = null, endSec = null) {
    if (state.stemType === "drums") {
      // Switch to synth view on Piano Roll so keys are visible
      state.stemType = "synth";
      stemTypeGroup.querySelectorAll(".seg-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.stem === "synth");
      });
    }

    // Hide empty overlay so user can immediately see the Piano Roll even before uploading a file!
    if (emptyStateOverlay) {
      emptyStateOverlay.classList.add("hidden");
    }

    state.trainerHighlight = {
      title,
      pitches,
      labels: labelsMap,
      startSec,
      endSec,
    };

    // Frame vertical zoom nicely around the highlighted chord/note
    if (pitches.length > 0) {
      const minP = Math.min(...pitches);
      const maxP = Math.max(...pitches);
      if (minP < state.viewMinMidi + 2 || maxP > state.viewMaxMidi - 2) {
        state.viewMinMidi = Math.max(MIN_MIDI, minP - 6);
        state.viewMaxMidi = Math.min(MAX_MIDI, Math.max(maxP + 6, state.viewMinMidi + 18));
      }
    }

    if (pianoRollTrainerBanner && prTrainerBannerText) {
      prTrainerBannerText.textContent = `🎓 Piano Roll'da Gösteriliyor: ${title}`;
      pianoRollTrainerBanner.classList.remove("hidden");
    }

    requestDraw();
  }

  function showCurrentChordOnPianoRoll(alsoPlay = true) {
    const def = CHORD_DEFS[state.trainerChordType] || CHORD_DEFS.major;
    const pitches = getSelectedChordPitches();
    const rEng = NOTE_NAMES[state.trainerRoot];
    const rTr = NOTE_NAMES_TR[state.trainerRoot];
    const labels = {};
    pitches.forEach((p, idx) => {
      labels[p] = def.intervalLabels[idx] || `${idx + 1}. Ses`;
    });
    const title = `${rEng}${def.shortSuffix} (${rTr} ${def.name})`;
    setTrainerPianoRollHighlight(title, pitches, labels);
    if (alsoPlay) {
      playTrainerChord(false, pitches);
    }
  }

  if (clearPrTrainerBtn) {
    clearPrTrainerBtn.addEventListener("click", () => {
      state.trainerHighlight = null;
      if (pianoRollTrainerBanner) pianoRollTrainerBanner.classList.add("hidden");
      if (!state.sessionId && emptyStateOverlay) {
        emptyStateOverlay.classList.remove("hidden");
      }
      requestDraw();
    });
  }

  if (trainerRootButtons) {
    trainerRootButtons.querySelectorAll(".root-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.trainerRoot = Number(btn.dataset.root) || 0;
        updateTrainerExplorerUI();
        showCurrentChordOnPianoRoll(true);
      });
    });
  }

  if (trainerTypeButtons) {
    trainerTypeButtons.querySelectorAll(".ctype-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.trainerChordType = btn.dataset.ctype || "major";
        updateTrainerExplorerUI();
        showCurrentChordOnPianoRoll(true);
      });
    });
  }

  if (playChordBlockBtn) {
    playChordBlockBtn.addEventListener("click", () => {
      showCurrentChordOnPianoRoll(true);
    });
  }

  if (playChordArpBtn) {
    playChordArpBtn.addEventListener("click", () => {
      showCurrentChordOnPianoRoll(false);
      playTrainerChord(true);
    });
  }

  if (showChordOnPrBtn) {
    showChordOnPrBtn.addEventListener("click", () => {
      showCurrentChordOnPianoRoll(true);
      canvasWrapper.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  // --- Automatic Musical Key / Scale & Chord Progression Detection from Stem Notes ---
  const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

  function detectStemKeyAndChords() {
    if (!detectedKeyBadge || !stemChordsTimeline) return;
    if (!state.sessionId || state.keptNotes.length === 0 || state.stemType === "drums") {
      detectedKeyBadge.innerHTML =
        state.stemType === "drums"
          ? `🥁 Davul Modu: <strong>Ritim Izgarası Aktif</strong>`
          : `🎼 Algılanan Gam / Ton: <strong>Henüz ses yüklenmedi</strong>`;
      stemChordsTimeline.innerHTML = `<span class="muted-hint">Bir ses dosyası yüklediğinizde şarkıdaki akor yürüyüşü (Chord Progression) zaman sırasıyla burada listelenir. Üzerine tıkladığınız akor hem çalar hem de Piano Roll'da parlar!</span>`;
      return;
    }

    // 1. Pitch-class histogram weighted by note duration & velocity
    const pcWeights = new Array(12).fill(0);
    for (const n of state.keptNotes) {
      const pc = ((n.pitch % 12) + 12) % 12;
      const dur = Math.max(0.05, n.displayEnd - n.displayStart);
      pcWeights[pc] += dur * (n.velocity / 100.0);
    }

    let bestRoot = 0;
    let bestScale = "Majör";
    let bestScore = -Infinity;

    for (let r = 0; r < 12; r++) {
      let majScore = 0;
      let minScore = 0;
      for (let i = 0; i < 12; i++) {
        const w = pcWeights[(r + i) % 12];
        majScore += w * MAJOR_PROFILE[i];
        minScore += w * MINOR_PROFILE[i];
      }
      if (majScore > bestScore) {
        bestScore = majScore;
        bestRoot = r;
        bestScale = "Majör";
      }
      if (minScore > bestScore) {
        bestScore = minScore;
        bestRoot = r;
        bestScale = "Minör";
      }
    }

    const keyLabel = `${NOTE_NAMES[bestRoot]} ${bestScale} (${NOTE_NAMES_TR[bestRoot]} ${bestScale})`;
    detectedKeyBadge.innerHTML = `🎼 Algılanan Gam / Ton: <strong>${keyLabel}</strong>`;

    // 2. Slice timeline into musical windows (2 beats per window) and detect chords
    const safeBpm = Math.max(40, Math.min(260, Number(state.bpm) || 120));
    const winSec = Math.max(0.8, (60.0 / safeBpm) * 2.0);
    const chords = [];

    for (let t0 = 0; t0 < state.duration - 0.15; t0 += winSec) {
      const t1 = Math.min(state.duration, t0 + winSec);
      const winNotes = state.keptNotes.filter((n) => n.displayEnd > t0 + 0.04 && n.displayStart < t1 - 0.04);
      if (winNotes.length === 0) continue;

      const winPc = new Array(12).fill(0);
      for (const n of winNotes) {
        const pc = ((n.pitch % 12) + 12) % 12;
        const overlap = Math.max(0.02, Math.min(t1, n.displayEnd) - Math.max(t0, n.displayStart));
        winPc[pc] += overlap * (n.velocity / 100.0);
      }

      // Match against CHORD_DEFS templates
      let cBestRoot = 0;
      let cBestType = "major";
      let cBestScore = -Infinity;

      const candidateTypes = ["major", "minor", "maj7", "min7", "sus4", "sus2", "power"];
      for (let r = 0; r < 12; r++) {
        for (const ctype of candidateTypes) {
          const def = CHORD_DEFS[ctype];
          const templatePcs = new Set(def.intervals.map((iv) => (r + iv) % 12));
          let score = 0;
          for (let pc = 0; pc < 12; pc++) {
            if (templatePcs.has(pc)) {
              score += winPc[pc] * (pc === r ? 1.35 : 1.0);
            } else {
              score -= winPc[pc] * 0.55;
            }
          }
          // Slight preference for basic triads unless 7th is clearly present
          if (ctype === "maj7" || ctype === "min7") score -= 0.08;
          if (score > cBestScore) {
            cBestScore = score;
            cBestRoot = r;
            cBestType = ctype;
          }
        }
      }

      const def = CHORD_DEFS[cBestType];
      const name = `${NOTE_NAMES[cBestRoot]}${def.shortSuffix}`;
      const trName = `${NOTE_NAMES_TR[cBestRoot]} ${def.name}`;
      const prev = chords[chords.length - 1];
      if (prev && prev.root === cBestRoot && prev.ctype === cBestType && t0 - prev.endSec < 0.25) {
        prev.endSec = t1;
      } else {
        chords.push({
          root: cBestRoot,
          ctype: cBestType,
          name,
          trName,
          startSec: t0,
          endSec: t1,
        });
      }
    }

    state.detectedStemChords = chords.slice(0, 24);
    if (state.detectedStemChords.length === 0) {
      stemChordsTimeline.innerHTML = `<span class="muted-hint">Bu aralıkta belirgin bir akor tespit edilemedi.</span>`;
      return;
    }

    stemChordsTimeline.innerHTML = "";
    state.detectedStemChords.forEach((ch, idx) => {
      const def = CHORD_DEFS[ch.ctype] || CHORD_DEFS.major;
      const notesStr = def.intervals.map((iv) => NOTE_NAMES[(ch.root + iv) % 12]).join("-");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "stem-chord-pill";
      btn.innerHTML = `
        <span class="sc-name">${ch.name}</span>
        <span class="sc-notes">${notesStr}</span>
        <span class="sc-time">${ch.startSec.toFixed(1)}s–${ch.endSec.toFixed(1)}s</span>
      `;
      btn.title = `${ch.trName} (${notesStr}) — Tıkla: Dinle ve Piano Roll'da Göster`;
      btn.addEventListener("click", () => {
        stemChordsTimeline.querySelectorAll(".stem-chord-pill").forEach((el) => el.classList.remove("active"));
        btn.classList.add("active");
        state.trainerRoot = ch.root;
        state.trainerChordType = ch.ctype;
        updateTrainerExplorerUI();

        const pitches = getSelectedChordPitches();
        const labels = {};
        pitches.forEach((p, i) => {
          labels[p] = def.intervalLabels[i] || `${i + 1}. Ses`;
        });
        seekTo(ch.startSec);
        setTrainerPianoRollHighlight(
          `${ch.name} (${ch.trName}) @ ${ch.startSec.toFixed(1)}s`,
          pitches,
          labels,
          ch.startSec,
          ch.endSec
        );
        playTrainerChord(false, pitches);
      });
      stemChordsTimeline.appendChild(btn);
    });
  }

  // --- Interactive Ear Training Quiz (Kulak Eğitimi Testi) ---
  function updateQuizScoreUI() {
    if (!quizScoreBadge) return;
    quizScoreBadge.textContent = `Skor: ${state.quizScore} / ${state.quizTotal} (Seri: ${state.quizStreak} 🔥)`;
  }

  function startNewQuizQuestion() {
    state.quizAnswered = false;
    if (quizFeedbackBox) {
      quizFeedbackBox.classList.add("hidden");
    }
    if (quizReplayBtn) quizReplayBtn.disabled = false;
    if (quizHintPrBtn) quizHintPrBtn.disabled = false;

    if (state.quizMode === "chord") {
      const quizChordTypes = ["major", "minor", "maj7", "min7", "dom7", "sus4", "sus2", "power"];
      const randomRoot = Math.floor(Math.random() * 12);
      const randomType = quizChordTypes[Math.floor(Math.random() * quizChordTypes.length)];
      const def = CHORD_DEFS[randomType];
      const baseMidi = 60 + randomRoot;
      const pitches = def.intervals.map((iv) => baseMidi + iv);

      state.quizCurrentQuestion = {
        mode: "chord",
        answerKey: randomType,
        answerLabel: `${NOTE_NAMES[randomRoot]}${def.shortSuffix} (${NOTE_NAMES_TR[randomRoot]} ${def.name})`,
        root: randomRoot,
        ctype: randomType,
        pitches,
      };

      if (quizQuestionPrompt) {
        quizQuestionPrompt.innerHTML = `🎧 <strong>Kök Nota: ${NOTE_NAMES[randomRoot]} (${NOTE_NAMES_TR[randomRoot]})</strong> — Çalan akorun türü/duygusu hangisi?`;
      }

      if (quizOptionsGrid) {
        quizOptionsGrid.innerHTML = "";
        quizChordTypes.forEach((ct) => {
          const d = CHORD_DEFS[ct];
          const b = document.createElement("button");
          b.type = "button";
          b.className = "quiz-opt-btn";
          b.dataset.opt = ct;
          b.textContent = d.name;
          b.addEventListener("click", () => handleQuizGuess(ct, b));
          quizOptionsGrid.appendChild(b);
        });
      }

      playTrainerChord(true, pitches);
    } else {
      // Single Note Ear Training (C4..B4)
      const randomNote = Math.floor(Math.random() * 12);
      const pitch = 60 + randomNote;
      state.quizCurrentQuestion = {
        mode: "note",
        answerKey: String(randomNote),
        answerLabel: `${NOTE_NAMES[randomNote]}4 (${NOTE_NAMES_TR[randomNote]})`,
        root: randomNote,
        ctype: "major",
        pitches: [pitch],
      };

      if (quizQuestionPrompt) {
        quizQuestionPrompt.innerHTML = `🎧 <strong>Tek Nota Kulak Testi:</strong> Duyduğunuz nota hangisi?`;
      }

      if (quizOptionsGrid) {
        quizOptionsGrid.innerHTML = "";
        for (let r = 0; r < 12; r++) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "quiz-opt-btn";
          b.dataset.opt = String(r);
          b.textContent = `${NOTE_NAMES[r]} (${NOTE_NAMES_TR[r]})`;
          b.addEventListener("click", () => handleQuizGuess(String(r), b));
          quizOptionsGrid.appendChild(b);
        }
      }

      playSingleTrainerNote(pitch, false);
    }
  }

  function handleQuizGuess(guessedKey, btnEl) {
    const q = state.quizCurrentQuestion;
    if (!q || state.quizAnswered) return;

    state.quizTotal += 1;
    const isCorrect = guessedKey === q.answerKey;
    state.quizAnswered = true;

    if (isCorrect) {
      state.quizScore += 1;
      state.quizStreak += 1;
      btnEl.classList.add("correct");
      if (quizFeedbackBox) {
        quizFeedbackBox.className = "quiz-feedback ok";
        quizFeedbackBox.innerHTML = `✅ <strong>Harika! Doğru Cevap:</strong> ${q.answerLabel}. Yukarıdaki Piano Roll'da notaların dizilimini görebilirsiniz!`;
        quizFeedbackBox.classList.remove("hidden");
      }
    } else {
      state.quizStreak = 0;
      btnEl.classList.add("wrong");
      if (quizOptionsGrid) {
        quizOptionsGrid.querySelectorAll(".quiz-opt-btn").forEach((b) => {
          if (b.dataset.opt === q.answerKey) b.classList.add("correct");
        });
      }
      if (quizFeedbackBox) {
        quizFeedbackBox.className = "quiz-feedback err";
        quizFeedbackBox.innerHTML = `💡 <strong>Doğru Cevap: ${q.answerLabel}</strong> idi. Şimdi yukarıdaki Piano Roll ve klavyede nasıl dizildiğine bakın!`;
        quizFeedbackBox.classList.remove("hidden");
      }
    }

    updateQuizScoreUI();
    revealQuizAnswerOnPianoRoll();
  }

  function revealQuizAnswerOnPianoRoll() {
    const q = state.quizCurrentQuestion;
    if (!q) return;
    if (q.mode === "chord") {
      state.trainerRoot = q.root;
      state.trainerChordType = q.ctype;
      updateTrainerExplorerUI();
      showCurrentChordOnPianoRoll(false);
    } else {
      playSingleTrainerNote(q.pitches[0], true);
    }
  }

  if (quizModeGroup) {
    quizModeGroup.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        quizModeGroup.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.quizMode = btn.dataset.qmode || "chord";
        startNewQuizQuestion();
      });
    });
  }

  if (quizNewQuestionBtn) {
    quizNewQuestionBtn.addEventListener("click", startNewQuizQuestion);
  }

  if (quizReplayBtn) {
    quizReplayBtn.addEventListener("click", () => {
      const q = state.quizCurrentQuestion;
      if (!q) return;
      if (q.mode === "chord") playTrainerChord(true, q.pitches);
      else playSingleTrainerNote(q.pitches[0], false);
    });
  }

  if (quizHintPrBtn) {
    quizHintPrBtn.addEventListener("click", () => {
      revealQuizAnswerOnPianoRoll();
      if (state.quizCurrentQuestion) {
        playTrainerChord(false, state.quizCurrentQuestion.pitches);
      }
    });
  }

  // Also allow clicking on the left-hand Piano Roll keys to audition any note & see its name!
  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x <= KEY_WIDTH && y > RULER_HEIGHT && state.stemType !== "drums") {
      const minM = Math.max(MIN_MIDI, Math.floor(state.viewMinMidi));
      const maxM = Math.min(MAX_MIDI, Math.ceil(state.viewMaxMidi));
      const rH = rowHeight(rect.height);
      for (let m = minM; m <= maxM; m++) {
        const ky = midiToY(m, rect.height);
        if (y >= ky && y <= ky + rH) {
          playSingleTrainerNote(m, true);
          break;
        }
      }
    }
  });

  // --- Interactive Apple Liquid Glass Cursor Specular Lens Tracking ---
  window.addEventListener(
    "pointermove",
    (e) => {
      const glassEls = document.querySelectorAll(".aero-glass, .aero-card");
      for (let i = 0; i < glassEls.length; i++) {
        const el = glassEls[i];
        const r = el.getBoundingClientRect();
        if (
          e.clientX >= r.left - 80 &&
          e.clientX <= r.right + 80 &&
          e.clientY >= r.top - 80 &&
          e.clientY <= r.bottom + 80
        ) {
          el.style.setProperty("--mx", `${Math.round(e.clientX - r.left)}px`);
          el.style.setProperty("--my", `${Math.round(e.clientY - r.top)}px`);
        }
      }
    },
    { passive: true }
  );

  const resizeObserver = new ResizeObserver(() => requestDraw());
  resizeObserver.observe(canvasWrapper);

  updateSynthSoloUI();
  updateTrainerExplorerUI();
  loadConfig();
  requestDraw();
})();
