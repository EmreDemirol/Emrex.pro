(function () {
    "use strict";

    if (window.EmreXSound) {
        return;
    }

    /* =====================================================================
       1. SABİTLER, DİZİLER, 6 HAZIR PROFİL VE 40 SESLİK KATALOG (01-40, # YOK)
       ===================================================================== */
    const STORAGE_KEY = "emrex_ses_modu_v2";
    const NOTE_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

    function pad2(n) {
        return String(n).padStart(2, "0");
    }

    function logDiagnostic(scope, err) {
        if (typeof console !== "undefined" && typeof console.debug === "function") {
            console.debug("[SesModu:" + scope + "]", err && err.message ? err.message : err);
        }
    }

    const WING_LAYOUTS = {
        asc:        { label: "Soldan Sağa İncelen",   offsets: [0, 4, 7] },
        desc:       { label: "Soldan Sağa Kalınlaşan", offsets: [7, 4, 0] },
        centerLow:  { label: "Merkez Kalın",           offsets: [4, -3, 7] },
        centerHigh: { label: "Merkez İnce",            offsets: [0, 7, 4] },
        goldChord:  { label: "Altın Akor Üçlüsü",      offsets: [0, 7, 12] },
        fixed:      { label: "Sabit Tek Ton",          offsets: [0, 0, 0] }
    };

    const SCALE_MODES = {
        majorPenta: { label: "Majör Pentatonik", intervals: [0, 2, 4, 7, 9, 12, 14] },
        minorPenta: { label: "Minör Pentatonik", intervals: [0, 3, 5, 7, 10, 12, 15] },
        goldDoReMi: { label: "Altın Do-Re-Mi",   intervals: [0, 2, 4, 5, 7, 9, 11] },
        fixedMicro: { label: "Sabit Mikro-Ton",  intervals: [0, 0, 0, 0, 0, 0, 0] }
    };

    const DEFAULT_CONFIG = Object.freeze({
        enabled: true,
        soundId: 19,          // 19 Akustik Kuyruklu
        masterVolume: 65,     // 0..100 %
        duration: 1.00,       // 0.30..2.50x
        pitch: 0,             // -12..+12 st
        cutoff: 7200,         // 400..12000 Hz
        attack: 5,            // 1..80 ms
        decay: 1.00,          // 0.40..2.50x
        sweep: 0,             // -100..+100 %
        warmth: 35,           // 0..100 %
        wingLayout: "asc",
        scaleMode: "majorPenta",
        uiEnabled: true,
        uiVolume: 45,         // 15..100 %
        uiDuration: 65,       // 30..100 %
        throttleMs: 50,       // 30..140 ms
        maxPolyphony: 6       // 1..12
    });

    const PRESETS = [
        {
            id: "altin-saray",
            name: "Altın Saray",
            desc: "01 Altın Kristal Tık · Altın Akor",
            patch: {
                soundId: 1, masterVolume: 68, duration: 1.05, pitch: 0, cutoff: 8400,
                attack: 3, decay: 1.05, sweep: 5, warmth: 40,
                wingLayout: "goldChord", scaleMode: "majorPenta", uiEnabled: true,
                uiVolume: 46, uiDuration: 65, throttleMs: 50
            }
        },
        {
            id: "kuyruklu-piyano",
            name: "Kuyruklu Piyano",
            desc: "19 Akustik Kuyruklu · Majör Pentatonik",
            patch: {
                soundId: 19, masterVolume: 65, duration: 1.10, pitch: 0, cutoff: 7200,
                attack: 5, decay: 1.15, sweep: 0, warmth: 38,
                wingLayout: "asc", scaleMode: "majorPenta", uiEnabled: true,
                uiVolume: 45, uiDuration: 65, throttleMs: 50
            }
        },
        {
            id: "uzay-isini",
            name: "Uzay Işını",
            desc: "31 Lazer Işını · Minör Pentatonik",
            patch: {
                soundId: 31, masterVolume: 60, duration: 1.15, pitch: 0, cutoff: 9800,
                attack: 4, decay: 1.10, sweep: 25, warmth: 55,
                wingLayout: "goldChord", scaleMode: "minorPenta", uiEnabled: true,
                uiVolume: 40, uiDuration: 60, throttleMs: 55
            }
        },
        {
            id: "hassas-mekanik",
            name: "Hassas Mekanik",
            desc: "03 İsviçre Saat Tıkı · Sabit Mikro-Ton",
            patch: {
                soundId: 3, masterVolume: 72, duration: 0.75, pitch: 0, cutoff: 9200,
                attack: 1, decay: 0.70, sweep: 0, warmth: 20,
                wingLayout: "fixed", scaleMode: "fixedMicro", uiEnabled: true,
                uiVolume: 50, uiDuration: 70, throttleMs: 40
            }
        },
        {
            id: "minimal-sessiz",
            name: "Minimal Sessiz",
            desc: "20 Keçeli Felt Piyano · Yumuşak Filtre",
            patch: {
                soundId: 20, masterVolume: 45, duration: 1.10, pitch: -2, cutoff: 2600,
                attack: 14, decay: 1.20, sweep: 0, warmth: 30,
                wingLayout: "centerLow", scaleMode: "majorPenta", uiEnabled: true,
                uiVolume: 32, uiDuration: 55, throttleMs: 65
            }
        },
        {
            id: "kristal-pentatonik",
            name: "Kristal Pentatonik",
            desc: "25 Çelesta · Altın Do-Re-Mi",
            patch: {
                soundId: 25, masterVolume: 62, duration: 1.00, pitch: 2, cutoff: 11000,
                attack: 2, decay: 1.10, sweep: 0, warmth: 50,
                wingLayout: "asc", scaleMode: "goldDoReMi", uiEnabled: true,
                uiVolume: 44, uiDuration: 62, throttleMs: 45
            }
        }
    ];

    const SOUNDS = [
        // --- 01..18: UI & MEKANİK ---
        { id: 1,  cat: "ui", name: "Altın Kristal Tık",   eng: "ui", base: 1480, dur: 0.085, wave: "sine",     harm: 2.76,  sweep: 1.04, noise: 0.14, nFreq: 4200 },
        { id: 2,  cat: "ui", name: "Altın Dokunuş",       eng: "ui", base: 1120, dur: 0.120, wave: "triangle", harm: 2.00,  sweep: 1.00, noise: 0.06, nFreq: 3100 },
        { id: 3,  cat: "ui", name: "İsviçre Saat Tıkı",   eng: "ui", base: 2700, dur: 0.032, wave: "sine",     harm: 1.50,  sweep: 0.85, noise: 0.52, nFreq: 4400 },
        { id: 4,  cat: "ui", name: "Cam Çınlama",         eng: "ui", base: 1320, dur: 0.170, wave: "sine",     harm: 2.008, sweep: 1.00, noise: 0.00 },
        { id: 5,  cat: "ui", name: "Yumuşak Ahşap",       eng: "ui", base: 640,  dur: 0.055, wave: "triangle", harm: 2.20,  sweep: 0.72, noise: 0.28, nFreq: 1450 },
        { id: 6,  cat: "ui", name: "Manyetik Oturma",     eng: "ui", base: 860,  dur: 0.045, wave: "sine",     harm: 1.50,  sweep: 0.28, noise: 0.12, nFreq: 1800 },
        { id: 7,  cat: "ui", name: "Dokunsal Röle",       eng: "ui", base: 430,  dur: 0.038, wave: "triangle", harm: 3.10,  sweep: 0.50, noise: 0.44, nFreq: 2300 },
        { id: 8,  cat: "ui", name: "Karbon Anahtar",      eng: "ui", base: 310,  dur: 0.040, wave: "sine",     harm: 1.80,  sweep: 0.42, noise: 0.36, nFreq: 1150 },
        { id: 9,  cat: "ui", name: "İpek Süzülme",        eng: "ui", base: 520,  dur: 0.095, wave: "sine",     harm: 1.50,  sweep: 1.25, noise: 0.22, nFreq: 1850 },
        { id: 10, cat: "ui", name: "Hava Kabarcığı",      eng: "ui", base: 360,  dur: 0.065, wave: "sine",     harm: 2.00,  sweep: 1.95, noise: 0.00 },
        { id: 11, cat: "ui", name: "Kasa Kadranı",        eng: "ui", base: 680,  dur: 0.048, wave: "triangle", harm: 2.50,  sweep: 0.90, noise: 0.34, nFreq: 2750, dbl: 0.017 },
        { id: 12, cat: "ui", name: "Çelik Bilye",         eng: "ui", base: 2240, dur: 0.042, wave: "sine",     harm: 1.99,  sweep: 0.94, noise: 0.36, nFreq: 3500 },
        { id: 13, cat: "ui", name: "Mikro Nabız",         eng: "ui", base: 280,  dur: 0.065, wave: "sine",     harm: 2.00,  sweep: 0.70, noise: 0.00 },
        { id: 14, cat: "ui", name: "Kuvars Tını",         eng: "ui", base: 1880, dur: 0.135, wave: "sine",     harm: 1.502, harm2: 3.01, sweep: 1.01, noise: 0.06, nFreq: 3900 },
        { id: 15, cat: "ui", name: "Gümüş Zarf",          eng: "ui", base: 1560, dur: 0.080, wave: "triangle", harm: 2.45,  sweep: 1.12, noise: 0.16, nFreq: 3200 },
        { id: 16, cat: "ui", name: "Bronz Vuruş",         eng: "ui", base: 380,  dur: 0.140, wave: "triangle", harm: 2.71,  sweep: 0.94, noise: 0.08, nFreq: 1600 },
        { id: 17, cat: "ui", name: "Saf Sinüs Nokta",     eng: "ui", base: 780,  dur: 0.068, wave: "sine",     harm: 1.00,  pure: true, sweep: 1.00, noise: 0.00 },
        { id: 18, cat: "ui", name: "Elmas Kıvılcım",      eng: "ui", base: 2420, dur: 0.125, wave: "sine",     harm: 3.12,  sweep: 1.06, fm: 2.4, noise: 0.00 },

        // --- 19..30: PİYANO & AKUSTİK ---
        { id: 19, cat: "piano", name: "Akustik Kuyruklu",   eng: "grand",       base: 261.63, dur: 0.78 },
        { id: 20, cat: "piano", name: "Keçeli Felt Piyano", eng: "felt",        base: 220.00, dur: 0.88 },
        { id: 21, cat: "piano", name: "Kristal Rhodes",     eng: "rhodes",      base: 329.63, dur: 0.74 },
        { id: 22, cat: "piano", name: "Klavsen",            eng: "harpsichord", base: 293.66, dur: 0.54 },
        { id: 23, cat: "piano", name: "Altın Arp",          eng: "harp",        base: 392.00, dur: 0.80 },
        { id: 24, cat: "piano", name: "Marimba",            eng: "marimba",     base: 440.00, dur: 0.34 },
        { id: 25, cat: "piano", name: "Çelesta",            eng: "celesta",     base: 659.25, dur: 0.70 },
        { id: 26, cat: "piano", name: "Vibrafon",           eng: "vibraphone",  base: 440.00, dur: 0.88 },
        { id: 27, cat: "piano", name: "Kalimba",            eng: "kalimba",     base: 523.25, dur: 0.56 },
        { id: 28, cat: "piano", name: "Oda Piyanosu",       eng: "upright",     base: 261.63, dur: 0.68 },
        { id: 29, cat: "piano", name: "Metalik Çan",        eng: "bell",        base: 392.00, dur: 1.02 },
        { id: 30, cat: "piano", name: "Koyu Bas Piyano",    eng: "bassPiano",   base: 130.81, dur: 0.92 },

        // --- 31..40: TEKNOLOJİ & UZAY ---
        { id: 31, cat: "tech", name: "Lazer Işını",        eng: "laser",    base: 1920, dur: 0.14 },
        { id: 32, cat: "tech", name: "Kuantum Nabız",      eng: "quantum",  base: 720,  dur: 0.17 },
        { id: 33, cat: "tech", name: "Warp Geçişi",        eng: "warp",     base: 155,  dur: 0.30 },
        { id: 34, cat: "tech", name: "Hologram Tarama",    eng: "hologram", base: 820,  dur: 0.24 },
        { id: 35, cat: "tech", name: "Plazma Kısık",       eng: "plasma",   base: 460,  dur: 0.16 },
        { id: 36, cat: "tech", name: "Uzay Radarı",        eng: "radar",    base: 920,  dur: 0.38 },
        { id: 37, cat: "tech", name: "İyon Kalkanı",       eng: "shield",   base: 215,  dur: 0.27 },
        { id: 38, cat: "tech", name: "Foton Sıçraması",    eng: "photon",   base: 1180, dur: 0.18 },
        { id: 39, cat: "tech", name: "Siber Veri Akışı",   eng: "cyber",    base: 740,  dur: 0.13 },
        { id: 40, cat: "tech", name: "Derin Uzay Yankısı", eng: "cosmic",   base: 310,  dur: 0.46 }
    ];

    /* =====================================================================
       2. GÜVENLİ LOCALSTORAGE DOĞRULAMA & MERKEZİ DURUM (state)
       ===================================================================== */
    function sanitizeNumber(val, min, max, fallback, isInt) {
        const num = typeof val === "number" ? val : (typeof val === "string" && val.trim() !== "" ? Number(val) : NaN);
        if (!Number.isFinite(num)) {
            return { value: fallback, invalid: val !== undefined };
        }
        const clamped = Math.min(max, Math.max(min, isInt ? Math.round(num) : num));
        return { value: clamped, invalid: clamped !== num };
    }

    function sanitizeConfig(raw) {
        if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
            return { config: Object.assign({}, DEFAULT_CONFIG), repaired: true };
        }

        let repaired = false;
        const takeBool = function (k) {
            if (typeof raw[k] === "boolean") return raw[k];
            if (raw[k] !== undefined) repaired = true;
            return DEFAULT_CONFIG[k];
        };
        const takeNum = function (k, min, max, isInt) {
            const r = sanitizeNumber(raw[k], min, max, DEFAULT_CONFIG[k], isInt);
            if (r.invalid) repaired = true;
            return r.value;
        };

        const soundId = takeNum("soundId", 1, SOUNDS.length, true);
        const wingLayout = Object.prototype.hasOwnProperty.call(WING_LAYOUTS, raw.wingLayout)
            ? raw.wingLayout
            : (raw.wingLayout !== undefined && (repaired = true), DEFAULT_CONFIG.wingLayout);
        const scaleMode = Object.prototype.hasOwnProperty.call(SCALE_MODES, raw.scaleMode)
            ? raw.scaleMode
            : (raw.scaleMode !== undefined && (repaired = true), DEFAULT_CONFIG.scaleMode);

        return {
            repaired: repaired,
            config: {
                enabled: takeBool("enabled"),
                soundId: soundId,
                masterVolume: takeNum("masterVolume", 0, 100, true),
                duration: takeNum("duration", 0.30, 2.50, false),
                pitch: takeNum("pitch", -12, 12, false),
                cutoff: takeNum("cutoff", 400, 12000, true),
                attack: takeNum("attack", 1, 80, true),
                decay: takeNum("decay", 0.40, 2.50, false),
                sweep: takeNum("sweep", -100, 100, true),
                warmth: takeNum("warmth", 0, 100, true),
                wingLayout: wingLayout,
                scaleMode: scaleMode,
                uiEnabled: takeBool("uiEnabled"),
                uiVolume: takeNum("uiVolume", 15, 100, true),
                uiDuration: takeNum("uiDuration", 30, 100, true),
                throttleMs: takeNum("throttleMs", 30, 140, true),
                maxPolyphony: takeNum("maxPolyphony", 1, 12, true)
            }
        };
    }

    function safeWriteConfig(obj) {
        try {
            const storage = window.localStorage;
            if (storage) {
                storage.setItem(STORAGE_KEY, JSON.stringify(obj));
            }
        } catch (err) {
            logDiagnostic("storageWrite", err);
        }
    }

    function safeReadConfig() {
        try {
            const storage = window.localStorage;
            if (!storage) return Object.assign({}, DEFAULT_CONFIG);
            const raw = storage.getItem(STORAGE_KEY);
            if (!raw) return Object.assign({}, DEFAULT_CONFIG);

            const parsed = JSON.parse(raw);
            const res = sanitizeConfig(parsed);
            if (res.repaired) {
                safeWriteConfig(res.config);
            }
            return res.config;
        } catch (err) {
            logDiagnostic("storageRead", err);
            const fallback = Object.assign({}, DEFAULT_CONFIG);
            safeWriteConfig(fallback);
            return fallback;
        }
    }

    function detectMatchingPreset(cfg) {
        for (let i = 0; i < PRESETS.length; i++) {
            const p = PRESETS[i];
            const keys = Object.keys(p.patch);
            const matches = keys.every(function (k) {
                const a = cfg[k];
                const b = p.patch[k];
                return typeof a === "number" && typeof b === "number"
                    ? Math.abs(a - b) < 0.001
                    : a === b;
            });
            if (matches) return p.id;
        }
        return null;
    }

    let state = safeReadConfig();
    let activeCatalogCat = "all";
    let searchQuery = "";
    let activePresetId = detectMatchingPreset(state);

    let pentaStep = 0;
    let lastUiHoverTs = 0;
    let clickGuardUntil = 0;
    let lastHoveredEl = null;
    let audioEpoch = 0;
    let suspendTimerId = null;
    const playbackTimers = new Set();
    const voiceTimers = new Set();

    function trackVoiceTimer(fn, delayMs) {
        const id = setTimeout(function () {
            voiceTimers.delete(id);
            fn();
        }, delayMs);
        voiceTimers.add(id);
        return id;
    }

    function clearVoiceTimer(id) {
        if (id !== null && id !== undefined) {
            clearTimeout(id);
            voiceTimers.delete(id);
        }
    }

    function schedulePlaybackTimer(fn, delayMs) {
        const id = setTimeout(function () {
            playbackTimers.delete(id);
            fn();
        }, delayMs);
        playbackTimers.add(id);
        return id;
    }

    function clearAllPlaybackTimers() {
        playbackTimers.forEach(function (id) {
            clearTimeout(id);
        });
        playbackTimers.clear();
        document.querySelectorAll(".sm-penta-pad.is-flash").forEach(function (el) {
            el.classList.remove("is-flash");
        });
        document.querySelectorAll(".sm-mini-wing-pad.is-lit").forEach(function (el) {
            el.classList.remove("is-lit");
        });
        const miniWrap = document.getElementById("smMiniWingsWrap");
        if (miniWrap) miniWrap.classList.remove("has-hover");
    }

    function getSoundById(id) {
        for (let i = 0; i < SOUNDS.length; i++) {
            if (SOUNDS[i].id === id) return SOUNDS[i];
        }
        return SOUNDS[18];
    }

    function hzToNoteName(hz) {
        if (!hz || !Number.isFinite(hz) || hz <= 0) return "—";
        const midi = Math.round(69 + 12 * Math.log2(hz / 440));
        const name = NOTE_NAMES[((midi % 12) + 12) % 12];
        const octave = Math.floor(midi / 12) - 1;
        return name + octave;
    }

    /* =====================================================================
       3. TEKİL WEB AUDIO API MOTORU (Limiter + 4 Aşamalı Susturma)
       ===================================================================== */
    let audioCtx = null;
    let masterFilter = null;
    let compressor = null;
    let masterGain = null;
    let outputLimiter = null;
    let analyser = null;
    let noiseBuffer = null;
    let resumePromise = null;
    let scopeTimeData = null;
    const activeVoices = [];

    function syncHtmlAudioState() {
        const d = document.documentElement.dataset;
        d.audioState = audioCtx ? audioCtx.state : "uninitialized";
        d.soundEnabled = state.enabled ? "1" : "0";
        d.activeVoices = String(activeVoices.length);
        d.activeTimers = String(playbackTimers.size + voiceTimers.size + (suspendTimerId !== null ? 1 : 0));
        d.scopeRunning = scopeRafId !== null ? "1" : "0";
    }

    function getAudioCtxClass() {
        return window.AudioContext || window.webkitAudioContext || null;
    }

    function hasBrowserUserActivation() {
        if (navigator.userActivation && typeof navigator.userActivation.hasBeenActive === "boolean") {
            return navigator.userActivation.hasBeenActive;
        }
        return true;
    }

    function cancelAudioParamSafely(param, now, fallbackVal) {
        if (typeof param.cancelAndHoldAtTime === "function") {
            param.cancelAndHoldAtTime(now);
        } else {
            const cur = Number.isFinite(param.value) ? param.value : fallbackVal;
            param.cancelScheduledValues(now);
            param.setValueAtTime(cur, now);
        }
    }

    function initAudioSafe(fromUserGesture) {
        if (!state.enabled) {
            syncHtmlAudioState();
            return null;
        }
        try {
            const Ctx = getAudioCtxClass();
            if (!Ctx) return null;

            if (!audioCtx) {
                if (!fromUserGesture || !hasBrowserUserActivation()) {
                    return null;
                }

                audioCtx = new Ctx();
                audioCtx.addEventListener("statechange", syncHtmlAudioState);
                const now = audioCtx.currentTime;

                masterFilter = audioCtx.createBiquadFilter();
                masterFilter.type = "lowpass";
                masterFilter.Q.setValueAtTime(0.85, now);
                masterFilter.frequency.setValueAtTime(state.cutoff, now);

                compressor = audioCtx.createDynamicsCompressor();
                compressor.threshold.setValueAtTime(-14, now);
                compressor.knee.setValueAtTime(16, now);
                compressor.ratio.setValueAtTime(4, now);
                compressor.attack.setValueAtTime(0.003, now);
                compressor.release.setValueAtTime(0.12, now);

                masterGain = audioCtx.createGain();
                masterGain.gain.setValueAtTime(state.enabled ? (state.masterVolume / 100) : 0, now);

                outputLimiter = audioCtx.createDynamicsCompressor();
                outputLimiter.threshold.setValueAtTime(-2.0, now);
                outputLimiter.knee.setValueAtTime(3.0, now);
                outputLimiter.ratio.setValueAtTime(20.0, now);
                outputLimiter.attack.setValueAtTime(0.001, now);
                outputLimiter.release.setValueAtTime(0.080, now);

                analyser = audioCtx.createAnalyser();
                analyser.fftSize = 1024;
                analyser.smoothingTimeConstant = 0.8;
                scopeTimeData = new Uint8Array(analyser.fftSize);
                scopeTimeData.fill(128);

                masterFilter.connect(compressor);
                compressor.connect(masterGain);
                masterGain.connect(outputLimiter);
                outputLimiter.connect(analyser);
                analyser.connect(audioCtx.destination);
                syncHtmlAudioState();
            }

            if (fromUserGesture && (audioCtx.state === "suspended" || audioCtx.state === "interrupted")) {
                if (!resumePromise) {
                    const epochAtResume = audioEpoch;
                    const p = audioCtx.resume();
                    if (p && typeof p.then === "function") {
                        resumePromise = p
                            .then(function () {
                                resumePromise = null;
                                syncHtmlAudioState();
                                if (!state.enabled || epochAtResume !== audioEpoch) {
                                    if (audioCtx && audioCtx.state === "running") {
                                        audioCtx.suspend().then(syncHtmlAudioState).catch(function (e) {
                                            logDiagnostic("lateSuspend", e);
                                        });
                                    }
                                    return;
                                }
                                applyBusParams(true);
                            })
                            .catch(function (err) {
                                resumePromise = null;
                                logDiagnostic("audioResume", err);
                            });
                    }
                }
            }
            syncHtmlAudioState();
            return audioCtx;
        } catch (err) {
            logDiagnostic("audioInit", err);
            return null;
        }
    }

    function applyBusParams(smoothUnmute) {
        if (!audioCtx || !masterGain || !masterFilter) return;
        try {
            const now = audioCtx.currentTime;
            masterFilter.frequency.setTargetAtTime(state.cutoff, now, 0.015);

            if (!state.enabled) {
                cancelAudioParamSafely(masterGain.gain, now, 0);
                masterGain.gain.linearRampToValueAtTime(0, now + 0.010);
                return;
            }

            const targetVol = state.masterVolume / 100;
            cancelAudioParamSafely(masterGain.gain, now, smoothUnmute ? 0 : targetVol);
            if (smoothUnmute) {
                masterGain.gain.setValueAtTime(0, now);
                masterGain.gain.linearRampToValueAtTime(targetVol, now + 0.018);
            } else {
                masterGain.gain.linearRampToValueAtTime(targetVol, now + 0.012);
            }
        } catch (err) {
            logDiagnostic("busParams", err);
        }
    }

    /**
     * 4 aşamalı tam susturma (hardMuteAudio):
     * 1) Tüm oynatma ve ses temizlik zamanlayıcılarını iptal et.
     * 2) masterGain.gain -> 10ms içinde 0'a indir.
     * 3) Tüm aktif ses düğümlerini durdur, polifoniyi 0/6 yap.
     * 4) 15ms sonra if (!state.enabled) kontrolüyle tüm düğümleri disconnect et ve AudioContext.suspend() çağır.
     */
    function hardMuteAudio() {
        audioEpoch += 1;
        resumePromise = null;

        clearAllPlaybackTimers();
        if (suspendTimerId !== null) {
            clearTimeout(suspendTimerId);
            suspendTimerId = null;
        }

        if (scopeTimeData) {
            scopeTimeData.fill(128);
        }

        if (!audioCtx || !masterGain) {
            activeVoices.length = 0;
            voiceTimers.forEach(function (id) { clearTimeout(id); });
            voiceTimers.clear();
            updatePolyTelemetry();
            syncHtmlAudioState();
            return;
        }

        const now = audioCtx.currentTime;

        try {
            const curVal = Math.max(0, Number.isFinite(masterGain.gain.value) ? masterGain.gain.value : (state.masterVolume / 100));
            masterGain.gain.cancelScheduledValues(now);
            masterGain.gain.setValueAtTime(curVal, now);
            masterGain.gain.linearRampToValueAtTime(0, now + 0.010);
        } catch (err) {
            logDiagnostic("muteMasterGain", err);
        }

        const voicesToStop = activeVoices.splice(0, activeVoices.length);
        updatePolyTelemetry();
        for (let i = 0; i < voicesToStop.length; i++) {
            voicesToStop[i].kill(now, 0.008, false);
        }

        const muteEpoch = audioEpoch;
        suspendTimerId = setTimeout(function () {
            suspendTimerId = null;
            if (!state.enabled) {
                if (muteEpoch !== audioEpoch || !audioCtx) return;
                try {
                    for (let i = 0; i < voicesToStop.length; i++) {
                        voicesToStop[i].disconnectAll();
                    }
                    voiceTimers.forEach(function (id) { clearTimeout(id); });
                    voiceTimers.clear();
                    masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
                    masterGain.gain.setValueAtTime(0, audioCtx.currentTime);
                    if (audioCtx.state === "running") {
                        audioCtx.suspend().then(syncHtmlAudioState).catch(function (err) {
                            logDiagnostic("audioSuspend", err);
                        });
                    } else {
                        syncHtmlAudioState();
                    }
                } catch (err) {
                    logDiagnostic("hardMuteSuspend", err);
                }
            }
        }, 15);
    }

    function unmuteAudio() {
        audioEpoch += 1;
        if (suspendTimerId !== null) {
            clearTimeout(suspendTimerId);
            suspendTimerId = null;
        }
        const ctx = initAudioSafe(true);
        if (ctx && ctx.state === "running") {
            applyBusParams(true);
        }
        syncHtmlAudioState();
    }

    function getNoiseBuffer(ctx) {
        if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
            return noiseBuffer;
        }
        const len = Math.floor(ctx.sampleRate * 0.35);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
        }
        noiseBuffer = buf;
        return buf;
    }

    function fadeOutVoices(targetLayer, fadeSec) {
        if (!audioCtx || activeVoices.length === 0) return;
        const now = audioCtx.currentTime;
        const fSec = fadeSec || 0.012;
        for (let i = activeVoices.length - 1; i >= 0; i--) {
            const v = activeVoices[i];
            if (!targetLayer || v.layer === targetLayer) {
                activeVoices.splice(i, 1);
                v.kill(now, fSec, true);
            }
        }
        updatePolyTelemetry();
    }

    function enforcePolyphony(ctx) {
        const now = ctx.currentTime;
        const maxPoly = Math.max(1, state.maxPolyphony || 6);
        for (let i = activeVoices.length - 1; i >= 0; i--) {
            if (activeVoices[i].endTime <= now || activeVoices[i].stopped) {
                const doneVoice = activeVoices.splice(i, 1)[0];
                doneVoice.disconnectAll();
            }
        }
        while (activeVoices.length >= maxPoly) {
            const oldest = activeVoices.shift();
            if (!oldest) break;
            oldest.kill(now, 0.014, true);
        }
    }

    function registerVoice(ctx, voiceGain, sourceNodes, allNodes, endTime, layer) {
        let cleanupTimerId = null;
        let disconnectTimerId = null;
        const entry = {
            layer: layer,
            endTime: endTime,
            stopped: false,
            disconnected: false,
            disconnectAll: function () {
                if (this.disconnected) return;
                this.disconnected = true;
                clearVoiceTimer(cleanupTimerId);
                clearVoiceTimer(disconnectTimerId);
                cleanupTimerId = null;
                disconnectTimerId = null;
                for (let i = 0; i < allNodes.length; i++) {
                    try {
                        allNodes[i].disconnect();
                    } catch (err) {
                        logDiagnostic("nodeDisconnect", err);
                    }
                }
            },
            finalize: function () {
                this.stopped = true;
                const idx = activeVoices.indexOf(this);
                if (idx !== -1) {
                    activeVoices.splice(idx, 1);
                    updatePolyTelemetry();
                }
                this.disconnectAll();
            },
            kill: function (t, fadeSec, scheduleDisconnect) {
                if (this.stopped) return;
                this.stopped = true;
                clearVoiceTimer(cleanupTimerId);
                cleanupTimerId = null;
                const fSec = fadeSec || 0.014;
                try {
                    cancelAudioParamSafely(voiceGain.gain, t, 0.01);
                    const safeStart = Math.max(0.0001, Number.isFinite(voiceGain.gain.value) ? voiceGain.gain.value : 0.01);
                    voiceGain.gain.setValueAtTime(safeStart, t);
                    voiceGain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.004, fSec * 0.75));
                    voiceGain.gain.linearRampToValueAtTime(0, t + fSec);
                    const stopAt = t + fSec + 0.003;
                    for (let i = 0; i < sourceNodes.length; i++) {
                        try {
                            sourceNodes[i].stop(stopAt);
                        } catch (stopErr) {
                            logDiagnostic("nodeStop", stopErr);
                        }
                    }
                } catch (err) {
                    logDiagnostic("voiceKill", err);
                }
                if (scheduleDisconnect !== false) {
                    const self = this;
                    const disconnectDelayMs = Math.max(12, Math.ceil((fSec + 0.008) * 1000));
                    disconnectTimerId = trackVoiceTimer(function () {
                        disconnectTimerId = null;
                        self.disconnectAll();
                    }, disconnectDelayMs);
                }
            }
        };

        activeVoices.push(entry);
        updatePolyTelemetry();

        let remainingSources = sourceNodes.length;
        if (remainingSources > 0) {
            const onSourceEnded = function () {
                remainingSources -= 1;
                if (remainingSources <= 0) {
                    entry.finalize();
                }
            };
            for (let i = 0; i < sourceNodes.length; i++) {
                sourceNodes[i].addEventListener("ended", onSourceEnded, { once: true });
            }
        }

        const ms = Math.max(45, Math.ceil((endTime - ctx.currentTime) * 1000 + 40));
        cleanupTimerId = trackVoiceTimer(function () {
            cleanupTimerId = null;
            entry.finalize();
        }, ms);
    }

    /* =====================================================================
       4. 40 SESLİK PROSEDÜREL SENTEZLEYİCİ
       ===================================================================== */
    function computeVoiceSpan(snd, dur) {
        if (snd.dbl) return dur + snd.dbl * state.duration + 0.04;
        if (snd.eng === "radar") return dur * 0.75 + 0.11 * state.duration + 0.04;
        if (snd.eng === "cyber") return dur * 0.70 + 0.042 * state.duration + 0.04;
        return dur + 0.04;
    }

    function synthesizeNow(ctx, opts) {
        if (!state.enabled) return null;
        enforcePolyphony(ctx);

        const snd = getSoundById(opts.overrideSoundId !== null && opts.overrideSoundId !== undefined ? opts.overrideSoundId : state.soundId);
        const now = ctx.currentTime;
        const totalSemi = state.pitch + opts.semitoneOffset;
        const freq = Math.max(35, Math.min(13000, snd.base * Math.pow(2, totalSemi / 12)));
        const dur = Math.max(0.030, snd.dur * state.duration * state.decay * opts.durationScale);
        const atk = Math.max(0.004, Math.min(Math.max(0.004, state.attack / 1000), dur * 0.40));
        const sweepMult = Math.pow(2, (state.sweep / 100) * 0.85);
        const warmthNorm = state.warmth / 100;

        const sourceNodes = [];
        const allNodes = [];
        const trackNode = function (node) {
            allNodes.push(node);
            return node;
        };
        const trackSource = function (src) {
            sourceNodes.push(src);
            allNodes.push(src);
            return src;
        };

        const voiceGain = trackNode(ctx.createGain());
        voiceGain.gain.setValueAtTime(Math.max(0.0001, opts.volumeScale), now);
        voiceGain.connect(masterFilter);

        const endTime = now + computeVoiceSpan(snd, dur);

        try {
            synthVoice(ctx, voiceGain, trackNode, trackSource, snd, freq, dur, atk, sweepMult, warmthNorm, now);
            registerVoice(ctx, voiceGain, sourceNodes, allNodes, endTime, opts.voiceLayer);
        } catch (err) {
            voiceGain.disconnect();
            logDiagnostic("synthVoice", err);
            return null;
        }

        const sign = opts.semitoneOffset > 0 ? "+" : "";
        const freqTxt = hzToNoteName(freq) + " · " + freq.toFixed(0) + " Hz (" + sign + opts.semitoneOffset.toFixed(1) + " st)";
        updateTelemetry(pad2(snd.id), opts.layerLabel, freqTxt);
        return { freq: freq, freqTxt: freqTxt };
    }

    function playSound(options) {
        if (!state.enabled) return null;
        const opts = Object.assign({
            layerLabel: "Katman 1",
            voiceLayer: "L1",
            semitoneOffset: 0,
            volumeScale: 1.0,
            durationScale: 1.0,
            overrideSoundId: null,
            fromUserGesture: false
        }, options || {});

        const ctx = initAudioSafe(opts.fromUserGesture);
        if (!ctx || !masterFilter) return null;

        if (ctx.state === "running") {
            return synthesizeNow(ctx, opts);
        }

        if (opts.fromUserGesture && resumePromise) {
            const expectedEpoch = audioEpoch;
            const snd = getSoundById(opts.overrideSoundId !== null ? opts.overrideSoundId : state.soundId);
            const estFreq = Math.max(35, Math.min(13000, snd.base * Math.pow(2, (state.pitch + opts.semitoneOffset) / 12)));
            const sign = opts.semitoneOffset > 0 ? "+" : "";
            const freqTxt = hzToNoteName(estFreq) + " · " + estFreq.toFixed(0) + " Hz (" + sign + opts.semitoneOffset.toFixed(1) + " st)";
            resumePromise.then(function () {
                if (!state.enabled || expectedEpoch !== audioEpoch) return;
                if (audioCtx && audioCtx.state === "running") {
                    synthesizeNow(audioCtx, opts);
                }
            });
            return { freq: estFreq, freqTxt: freqTxt };
        }

        return null;
    }

    function synthVoice(ctx, out, trackNode, trackSource, snd, freq, dur, atk, sweepMult, warmth, now) {
        const clampF = function (f) { return Math.max(30, Math.min(16000, f)); };
        const REL = 0.008;

        // 1) UI & MEKANİK (01-18)
        if (snd.eng === "ui") {
            const hits = snd.dbl ? [0, snd.dbl * state.duration] : [0];
            hits.forEach(function (off, idx) {
                const t = now + off;
                const f0 = clampF(idx === 1 ? freq * 1.15 : freq);
                const f1 = clampF(f0 * (snd.sweep || 1) * sweepMult);
                const atkPeak = Math.max(0.0035, Math.min(atk, dur * 0.36));
                const stopAt = t + dur + REL + 0.004;

                const env = trackNode(ctx.createGain());
                env.gain.setValueAtTime(0.0001, t);
                env.gain.linearRampToValueAtTime(0.30, t + atkPeak);
                env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
                env.gain.linearRampToValueAtTime(0, t + dur + REL);
                env.connect(out);

                const o1 = trackSource(ctx.createOscillator());
                o1.type = snd.wave || "sine";
                o1.frequency.setValueAtTime(f0, t);
                o1.frequency.exponentialRampToValueAtTime(f1, t + dur);
                o1.connect(env);
                o1.start(t);
                o1.stop(stopAt);

                if (!snd.pure && ((snd.harm && snd.harm !== 1) || warmth > 0.05)) {
                    const o2 = trackSource(ctx.createOscillator());
                    const g2 = trackNode(ctx.createGain());
                    const ratio = snd.harm && snd.harm !== 1 ? snd.harm : 2.0;
                    o2.type = "sine";
                    o2.frequency.setValueAtTime(clampF(f0 * ratio), t);
                    o2.frequency.exponentialRampToValueAtTime(clampF(f1 * ratio), t + dur);
                    o2.detune.setValueAtTime(warmth * 16, t);
                    g2.gain.setValueAtTime(Math.max(0.0001, 0.14 + warmth * 0.28), t);
                    g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.75);
                    o2.connect(g2).connect(env);
                    o2.start(t);
                    o2.stop(stopAt);
                }

                if (snd.harm2) {
                    const o3 = trackSource(ctx.createOscillator());
                    const g3 = trackNode(ctx.createGain());
                    const h3Dur = Math.max(0.018, dur * 0.60);
                    o3.type = "sine";
                    o3.frequency.setValueAtTime(clampF(f0 * snd.harm2), t);
                    o3.frequency.exponentialRampToValueAtTime(clampF(f1 * snd.harm2), t + h3Dur);
                    g3.gain.setValueAtTime(Math.max(0.0001, 0.11 + warmth * 0.14), t);
                    g3.gain.exponentialRampToValueAtTime(0.0001, t + h3Dur);
                    g3.gain.linearRampToValueAtTime(0, t + h3Dur + 0.005);
                    o3.connect(g3).connect(env);
                    o3.start(t);
                    o3.stop(t + h3Dur + 0.008);
                }

                if (snd.fm) {
                    const mod = trackSource(ctx.createOscillator());
                    const mg = trackNode(ctx.createGain());
                    mod.type = "sine";
                    mod.frequency.setValueAtTime(clampF(f0 * snd.fm), t);
                    mg.gain.setValueAtTime(Math.max(0.0001, f0 * (0.25 + warmth * 0.4)), t);
                    mg.gain.exponentialRampToValueAtTime(2, t + dur * 0.6);
                    mod.connect(mg).connect(o1.frequency);
                    mod.start(t);
                    mod.stop(stopAt);
                }

                if (snd.noise && snd.noise > 0) {
                    const nSrc = trackSource(ctx.createBufferSource());
                    nSrc.buffer = getNoiseBuffer(ctx);
                    const bp = trackNode(ctx.createBiquadFilter());
                    bp.type = "bandpass";
                    bp.frequency.setValueAtTime(clampF((snd.nFreq || 2400) * (f0 / snd.base)), t);
                    bp.Q.setValueAtTime(3.6, t);
                    const ng = trackNode(ctx.createGain());
                    const nDur = Math.max(0.014, Math.min(dur, 0.042 * state.duration));
                    const nAtk = Math.max(0.003, Math.min(0.005, nDur * 0.35));
                    ng.gain.setValueAtTime(0.0001, t);
                    ng.gain.linearRampToValueAtTime(Math.max(0.0002, snd.noise * 0.42), t + nAtk);
                    ng.gain.exponentialRampToValueAtTime(0.0001, t + nDur);
                    ng.gain.linearRampToValueAtTime(0, t + nDur + 0.005);
                    nSrc.connect(bp).connect(ng).connect(out);
                    nSrc.start(t);
                    nSrc.stop(t + nDur + 0.008);
                }
            });
            return;
        }

        // 2) PİYANO & AKUSTİK (19-30)
        if (snd.cat === "piano") {
            const atkEnd = Math.max(0.004, Math.min(atk, dur * 0.38));
            const kneeTime = Math.min(dur * 0.82, Math.max(atkEnd + 0.006, dur * 0.28));
            const endDur = Math.max(kneeTime + 0.014, dur);

            const env = trackNode(ctx.createGain());
            env.gain.setValueAtTime(0.0001, now);
            env.gain.linearRampToValueAtTime(0.36, now + atkEnd);
            env.gain.exponentialRampToValueAtTime(0.14, now + kneeTime);
            env.gain.exponentialRampToValueAtTime(0.0001, now + endDur);
            env.gain.linearRampToValueAtTime(0, now + endDur + REL);

            const lp = trackNode(ctx.createBiquadFilter());
            lp.type = "lowpass";
            const startCut =
                snd.eng === "felt" || snd.eng === "bassPiano" ? Math.min(1450, freq * 3.4) :
                snd.eng === "harpsichord" ? Math.min(11000, freq * 13) :
                Math.min(8200, freq * 8.5);
            lp.frequency.setValueAtTime(clampF(startCut), now);
            lp.frequency.exponentialRampToValueAtTime(clampF(Math.max(260, freq * 1.9)), now + endDur * 0.68);

            if (snd.eng === "vibraphone") {
                const trem = trackNode(ctx.createGain());
                trem.gain.setValueAtTime(0.82, now);
                const lfo = trackSource(ctx.createOscillator());
                const lfoDepth = trackNode(ctx.createGain());
                lfo.type = "sine";
                lfo.frequency.setValueAtTime(6.2, now);
                lfoDepth.gain.setValueAtTime(0.18 + warmth * 0.12, now);
                lfo.connect(lfoDepth).connect(trem.gain);
                lp.connect(trem).connect(env).connect(out);
                lfo.start(now);
                lfo.stop(now + endDur + REL + 0.005);
            } else {
                lp.connect(env).connect(out);
            }

            let partials = [
                { m: 1, type: "triangle", g: 0.64, det: -1.8, tail: 1.0 },
                { m: 1, type: "sine",     g: 0.46, det:  1.8, tail: 1.0 },
                { m: 2, type: "sine",     g: 0.22 + warmth * 0.24, det: 2.5, tail: 0.72 },
                { m: 3, type: "sine",     g: 0.10 + warmth * 0.14, det: -2.2, tail: 0.48 }
            ];

            if (snd.eng === "felt") {
                partials = [
                    { m: 1, type: "sine",     g: 0.82, det: -2.2, tail: 1.0 },
                    { m: 1, type: "triangle", g: 0.24 + warmth * 0.18, det: 2.2, tail: 0.90 },
                    { m: 2, type: "sine",     g: 0.16 + warmth * 0.14, det: 1.5, tail: 0.58 }
                ];
            } else if (snd.eng === "rhodes") {
                partials = [
                    { m: 1, type: "sine", g: 0.85, det: 0, tail: 1.0 },
                    { m: 2, type: "sine", g: 0.22 + warmth * 0.22, det: 3.0, tail: 0.55 },
                    { m: 7, type: "sine", g: 0.09 + warmth * 0.08, det: 0, tail: 0.18 }
                ];
            } else if (snd.eng === "harpsichord") {
                partials = [
                    { m: 1, type: "sawtooth", g: 0.40, det: -2.5, tail: 0.88 },
                    { m: 2, type: "sawtooth", g: 0.22 + warmth * 0.18, det: 2.5, tail: 0.62 }
                ];
            } else if (snd.eng === "harp") {
                partials = [
                    { m: 1, type: "triangle", g: 0.74, det: -1.2, tail: 1.0 },
                    { m: 2, type: "sine",     g: 0.34 + warmth * 0.16, det: 1.2, tail: 0.75 },
                    { m: 3, type: "sine",     g: 0.14, det: 2.2, tail: 0.46 }
                ];
            } else if (snd.eng === "marimba") {
                partials = [
                    { m: 1,   type: "sine", g: 0.88, det: 0, tail: 1.0 },
                    { m: 4,   type: "sine", g: 0.20 + warmth * 0.18, det: 1.5, tail: 0.28 },
                    { m: 9.2, type: "sine", g: 0.06, det: 0, tail: 0.11 }
                ];
            } else if (snd.eng === "celesta") {
                partials = [
                    { m: 1,    type: "sine", g: 0.80, det: 0, tail: 1.0 },
                    { m: 2.76, type: "sine", g: 0.20 + warmth * 0.16, det: 2, tail: 0.55 },
                    { m: 5.40, type: "sine", g: 0.07, det: 0, tail: 0.24 }
                ];
            } else if (snd.eng === "vibraphone") {
                partials = [
                    { m: 1, type: "sine", g: 0.78, det: -1.5, tail: 1.0 },
                    { m: 1, type: "sine", g: 0.34, det:  4.0, tail: 1.0 },
                    { m: 4, type: "sine", g: 0.18 + warmth * 0.14, det: 0, tail: 0.40 }
                ];
            } else if (snd.eng === "kalimba") {
                partials = [
                    { m: 1,    type: "sine",     g: 0.84, det: 0, tail: 1.0 },
                    { m: 2.92, type: "triangle", g: 0.20 + warmth * 0.15, det: 3, tail: 0.38 }
                ];
            } else if (snd.eng === "upright") {
                partials = [
                    { m: 1, type: "triangle", g: 0.60, det: -4.2, tail: 1.0 },
                    { m: 1, type: "triangle", g: 0.42, det:  4.2, tail: 0.95 },
                    { m: 2, type: "sine",     g: 0.26 + warmth * 0.20, det: 4.5, tail: 0.65 }
                ];
            } else if (snd.eng === "bell") {
                partials = [
                    { m: 1,   type: "sine", g: 0.64, det: 0,    tail: 1.0 },
                    { m: 2.0, type: "sine", g: 0.30, det: 3.5,  tail: 0.80 },
                    { m: 2.4, type: "sine", g: 0.22 + warmth * 0.16, det: -4.0, tail: 0.65 },
                    { m: 3.0, type: "sine", g: 0.14, det: 5.0,  tail: 0.50 }
                ];
            } else if (snd.eng === "bassPiano") {
                partials = [
                    { m: 1, type: "sine",     g: 0.86, det: -1.5, tail: 1.0 },
                    { m: 1, type: "triangle", g: 0.38, det:  1.5, tail: 0.92 },
                    { m: 2, type: "sine",     g: 0.28 + warmth * 0.22, det: 2.0, tail: 0.72 },
                    { m: 3, type: "sine",     g: 0.12, det: -2.0, tail: 0.45 }
                ];
            }

            const detScale = 0.5 + warmth * 1.4;
            partials.forEach(function (p) {
                const osc = trackSource(ctx.createOscillator());
                const g = trackNode(ctx.createGain());
                osc.type = p.type;
                osc.frequency.setValueAtTime(clampF(freq * p.m), now);
                if (Math.abs(sweepMult - 1) > 0.01) {
                    osc.frequency.exponentialRampToValueAtTime(clampF(freq * p.m * sweepMult), now + endDur);
                }
                osc.detune.setValueAtTime(p.det * detScale, now);
                const pDur = Math.max(0.030, endDur * p.tail);
                g.gain.setValueAtTime(Math.max(0.0001, p.g), now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + pDur);
                g.gain.linearRampToValueAtTime(0, now + pDur + REL);
                osc.connect(g).connect(lp);
                osc.start(now);
                osc.stop(now + pDur + REL + 0.004);
            });

            if (snd.eng === "grand" || snd.eng === "felt" || snd.eng === "upright" || snd.eng === "bassPiano" || snd.eng === "marimba") {
                const nSrc = trackSource(ctx.createBufferSource());
                nSrc.buffer = getNoiseBuffer(ctx);
                const nf = trackNode(ctx.createBiquadFilter());
                nf.type = (snd.eng === "felt" || snd.eng === "marimba") ? "bandpass" : "highpass";
                nf.frequency.setValueAtTime(snd.eng === "felt" ? 450 : (snd.eng === "marimba" ? 1250 : 1850), now);
                const ng = trackNode(ctx.createGain());
                const peakN = snd.eng === "felt" ? 0.14 : (snd.eng === "marimba" ? 0.11 : 0.08);
                ng.gain.setValueAtTime(0.0001, now);
                ng.gain.linearRampToValueAtTime(peakN, now + 0.0035);
                ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
                ng.gain.linearRampToValueAtTime(0, now + 0.027);
                nSrc.connect(nf).connect(ng).connect(out);
                nSrc.start(now);
                nSrc.stop(now + 0.030);
            }
            return;
        }

        // 3) TEKNOLOJİ & UZAY (31-40)
        if (snd.eng === "radar") {
            [0, 0.11 * state.duration].forEach(function (off, idx) {
                const t = now + off;
                const pingDur = Math.max(0.028, dur * 0.72);
                const pingAtk = Math.max(0.004, Math.min(atk, pingDur * 0.35));
                const osc = trackSource(ctx.createOscillator());
                const g = trackNode(ctx.createGain());
                osc.type = "sine";
                osc.frequency.setValueAtTime(freq, t);
                osc.frequency.exponentialRampToValueAtTime(clampF(freq * 0.97 * sweepMult), t + pingDur);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.linearRampToValueAtTime(idx === 0 ? 0.30 : 0.12, t + pingAtk);
                g.gain.exponentialRampToValueAtTime(0.0001, t + pingDur);
                g.gain.linearRampToValueAtTime(0, t + pingDur + REL);
                osc.connect(g).connect(out);
                osc.start(t);
                osc.stop(t + pingDur + REL + 0.004);
            });
            return;
        }

        if (snd.eng === "cyber") {
            [0, 0.042 * state.duration].forEach(function (off, idx) {
                const t = now + off;
                const stepDur = Math.max(0.024, dur * 0.65);
                const stepAtk = Math.max(0.0035, Math.min(atk * 0.45, stepDur * 0.35));
                const osc = trackSource(ctx.createOscillator());
                const g = trackNode(ctx.createGain());
                osc.type = "triangle";
                osc.frequency.setValueAtTime(clampF(freq * (idx === 0 ? 1 : 1.5) * sweepMult), t);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.linearRampToValueAtTime(0.26, t + stepAtk);
                g.gain.exponentialRampToValueAtTime(0.0001, t + stepDur);
                g.gain.linearRampToValueAtTime(0, t + stepDur + REL);
                osc.connect(g).connect(out);
                osc.start(t);
                osc.stop(t + stepDur + REL + 0.004);
            });
            return;
        }

        const env = trackNode(ctx.createGain());
        const atkTech = Math.max(0.004, Math.min(atk, dur * 0.40));
        const techStopAt = now + dur + REL + 0.004;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.28, now + atkTech);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        env.gain.linearRampToValueAtTime(0, now + dur + REL);
        env.connect(out);

        if (snd.eng === "laser") {
            const o = trackSource(ctx.createOscillator());
            o.type = "sine";
            o.frequency.setValueAtTime(freq, now);
            o.frequency.exponentialRampToValueAtTime(clampF(freq * 0.36 * sweepMult), now + dur);
            o.connect(env);
            o.start(now); o.stop(techStopAt);
        } else if (snd.eng === "quantum") {
            const c = trackSource(ctx.createOscillator());
            const m = trackSource(ctx.createOscillator());
            const mg = trackNode(ctx.createGain());
            c.type = "sine"; m.type = "sine";
            c.frequency.setValueAtTime(freq, now);
            c.frequency.exponentialRampToValueAtTime(clampF(freq * 1.9 * sweepMult), now + dur);
            m.frequency.setValueAtTime(clampF(freq * 2.5), now);
            mg.gain.setValueAtTime(220 + warmth * 260, now);
            mg.gain.exponentialRampToValueAtTime(8, now + dur);
            m.connect(mg).connect(c.frequency);
            c.connect(env);
            m.start(now); c.start(now);
            m.stop(techStopAt); c.stop(techStopAt);
        } else if (snd.eng === "warp") {
            const o1 = trackSource(ctx.createOscillator());
            const o2 = trackSource(ctx.createOscillator());
            const f = trackNode(ctx.createBiquadFilter());
            o1.type = "sawtooth"; o2.type = "sine";
            o1.frequency.setValueAtTime(freq, now);
            o1.frequency.exponentialRampToValueAtTime(clampF(freq * 2.3 * sweepMult), now + dur);
            o2.frequency.setValueAtTime(clampF(freq * 0.5), now);
            o2.frequency.exponentialRampToValueAtTime(clampF(freq * 1.15 * sweepMult), now + dur);
            o1.detune.setValueAtTime(-10 - warmth * 12, now);
            o2.detune.setValueAtTime(10 + warmth * 12, now);
            f.type = "lowpass"; f.Q.setValueAtTime(3.8, now);
            f.frequency.setValueAtTime(380, now);
            f.frequency.exponentialRampToValueAtTime(2900, now + dur * 0.8);
            o1.connect(f); o2.connect(f); f.connect(env);
            o1.start(now); o2.start(now);
            o1.stop(techStopAt); o2.stop(techStopAt);
        } else if (snd.eng === "shield") {
            const o1 = trackSource(ctx.createOscillator());
            const o2 = trackSource(ctx.createOscillator());
            const lfo = trackSource(ctx.createOscillator());
            const lfoG = trackNode(ctx.createGain());
            const bp = trackNode(ctx.createBiquadFilter());
            o1.type = "triangle";
            o2.type = "square";
            o1.frequency.setValueAtTime(clampF(freq * 1.25), now);
            o1.frequency.exponentialRampToValueAtTime(clampF(freq * 0.92 * sweepMult), now + dur);
            o2.frequency.setValueAtTime(clampF(freq * 1.875), now);
            o2.frequency.exponentialRampToValueAtTime(clampF(freq * 1.38 * sweepMult), now + dur);
            const g2 = trackNode(ctx.createGain());
            g2.gain.setValueAtTime(Math.max(0.0001, 0.18 + warmth * 0.14), now);
            bp.type = "bandpass";
            bp.Q.setValueAtTime(2.8, now);
            bp.frequency.setValueAtTime(clampF(freq * 4.2), now);
            bp.frequency.exponentialRampToValueAtTime(clampF(freq * 1.8), now + dur);
            lfo.type = "sine";
            lfo.frequency.setValueAtTime(22, now);
            lfoG.gain.setValueAtTime(Math.max(0.0001, freq * 0.14), now);
            lfo.connect(lfoG).connect(o1.frequency);
            o1.connect(bp);
            o2.connect(g2).connect(bp);
            bp.connect(env);
            o1.start(now); o2.start(now); lfo.start(now);
            o1.stop(techStopAt); o2.stop(techStopAt); lfo.stop(techStopAt);
        } else if (snd.eng === "hologram") {
            [1, 1.5, 2.0].forEach(function (m, i) {
                const osc = trackSource(ctx.createOscillator());
                const g = trackNode(ctx.createGain());
                osc.type = i === 1 ? "triangle" : "sine";
                osc.frequency.setValueAtTime(clampF(freq * m), now);
                osc.frequency.exponentialRampToValueAtTime(clampF(freq * m * 1.1 * sweepMult), now + dur);
                osc.detune.setValueAtTime((i - 1) * (5 + warmth * 12), now);
                g.gain.setValueAtTime(0.45 / (i + 1), now);
                osc.connect(g).connect(env);
                osc.start(now); osc.stop(techStopAt);
            });
        } else if (snd.eng === "plasma") {
            const o = trackSource(ctx.createOscillator());
            const bp = trackNode(ctx.createBiquadFilter());
            o.type = "sawtooth";
            o.frequency.setValueAtTime(freq, now);
            o.frequency.exponentialRampToValueAtTime(clampF(freq * 0.34 * sweepMult), now + dur);
            bp.type = "bandpass"; bp.Q.setValueAtTime(4.2, now);
            bp.frequency.setValueAtTime(1350, now);
            bp.frequency.exponentialRampToValueAtTime(280, now + dur);
            o.connect(bp).connect(env);
            o.start(now); o.stop(techStopAt);
        } else if (snd.eng === "photon") {
            const o1 = trackSource(ctx.createOscillator());
            const o2 = trackSource(ctx.createOscillator());
            o1.type = "sine"; o2.type = "triangle";
            o1.frequency.setValueAtTime(freq, now);
            o1.frequency.exponentialRampToValueAtTime(clampF(freq * 0.58 * sweepMult), now + dur * 0.35);
            o1.frequency.exponentialRampToValueAtTime(clampF(freq * 1.42 * sweepMult), now + dur);
            o2.frequency.setValueAtTime(clampF(freq * 1.5), now);
            o2.frequency.exponentialRampToValueAtTime(clampF(freq * 2.0 * sweepMult), now + dur);
            const g2 = trackNode(ctx.createGain());
            g2.gain.setValueAtTime(Math.max(0.0001, 0.24 + warmth * 0.18), now);
            o1.connect(env); o2.connect(g2).connect(env);
            o1.start(now); o2.start(now);
            o1.stop(techStopAt); o2.stop(techStopAt);
        } else {
            [1, 1.5, 2.0, 2.5].forEach(function (m, i) {
                const osc = trackSource(ctx.createOscillator());
                const g = trackNode(ctx.createGain());
                osc.type = "sine";
                osc.frequency.setValueAtTime(clampF(freq * m), now);
                osc.frequency.exponentialRampToValueAtTime(clampF(freq * m * 1.05 * sweepMult), now + dur);
                osc.detune.setValueAtTime((i - 1.5) * (6 + warmth * 12), now);
                g.gain.setValueAtTime(0.42 / (i + 1), now);
                osc.connect(g).connect(env);
                osc.start(now); osc.stop(techStopAt);
            });
        }
    }

    /* =====================================================================
       5. KATMAN 1 VE KATMAN 2 TETİKLEYİCİLER
       ===================================================================== */
    function playLayer1Wing(wingIndex, fromUserGesture) {
        if (!state.enabled) return null;
        if (fromUserGesture) {
            fadeOutVoices("L2", 0.012);
            clickGuardUntil = performance.now() + 240;
        }
        const layout = WING_LAYOUTS[state.wingLayout] || WING_LAYOUTS.asc;
        const semi = layout.offsets[wingIndex] !== undefined ? layout.offsets[wingIndex] : 0;
        return playSound({
            layerLabel: "Katman 1",
            voiceLayer: "L1",
            semitoneOffset: semi,
            volumeScale: 1.0,
            durationScale: 1.0,
            fromUserGesture: Boolean(fromUserGesture)
        });
    }

    function playLayer2Hover(stepOverride, bypassThrottle, fromUserGesture) {
        if (!state.enabled || !state.uiEnabled) return null;

        const nowMs = performance.now();
        if (!bypassThrottle && nowMs < clickGuardUntil) {
            return null;
        }
        if (!bypassThrottle && (nowMs - lastUiHoverTs) < state.throttleMs) {
            flashThrottleTelemetry(true);
            return null;
        }
        lastUiHoverTs = nowMs;
        flashThrottleTelemetry(false);

        const scaleObj = SCALE_MODES[state.scaleMode] || SCALE_MODES.majorPenta;
        const intervals = scaleObj.intervals;
        const hasStep = stepOverride !== null && stepOverride !== undefined;
        const idx = hasStep ? stepOverride : pentaStep;
        const semi = intervals[((idx % intervals.length) + intervals.length) % intervals.length];

        if (!hasStep) {
            pentaStep = (pentaStep + 1) % intervals.length;
        }

        return playSound({
            layerLabel: "Katman 2",
            voiceLayer: "L2",
            semitoneOffset: semi,
            volumeScale: state.uiVolume / 100,
            durationScale: state.uiDuration / 100,
            fromUserGesture: Boolean(fromUserGesture)
        });
    }

    function playCleanLayer1Preview(overrideSoundId) {
        if (!state.enabled) return null;
        clearAllPlaybackTimers();
        fadeOutVoices(null, 0.012);
        clickGuardUntil = performance.now() + 260;
        return playSound({
            layerLabel: "Katman 1",
            voiceLayer: "L1",
            semitoneOffset: 0,
            volumeScale: 1.0,
            durationScale: 1.0,
            overrideSoundId: overrideSoundId !== undefined ? overrideSoundId : null,
            fromUserGesture: true
        });
    }

    /* =====================================================================
       6. CANLI OSİLOSKOP & SES MODU TAM SAYFA YAŞAM DÖNGÜSÜ (0 SIZINTI)
       ===================================================================== */
    let scopeRafId = null;
    let isSoundPageMounted = false;
    let soundPageAbort = null;
    let renderedCatalogIdsKey = "";
    let toastTimer = null;
    let throttleTimer = null;

    function resizeScope() {
        if (!isSoundPageMounted) return;
        const canvas = document.getElementById("smScopeCanvas");
        const box = document.getElementById("smScopeBox");
        if (!canvas || !box) return;
        const ctx2d = canvas.getContext("2d");
        if (!ctx2d) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = box.clientWidth || 320;
        const h = box.clientHeight || 100;
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawScopeFrame() {
        scopeRafId = null;
        if (!isSoundPageMounted || document.hidden) {
            stopOscilloscope();
            return;
        }
        const canvas = document.getElementById("smScopeCanvas");
        const box = document.getElementById("smScopeBox");
        if (!canvas || !box) {
            stopOscilloscope();
            return;
        }
        const ctx2d = canvas.getContext("2d");
        if (!ctx2d) {
            stopOscilloscope();
            return;
        }

        const w = box.clientWidth || 320;
        const h = box.clientHeight || 100;
        const mid = h / 2;

        ctx2d.clearRect(0, 0, w, h);

        ctx2d.strokeStyle = "rgba(212, 175, 55, 0.12)";
        ctx2d.lineWidth = 1;
        ctx2d.beginPath();
        ctx2d.moveTo(0, mid);
        ctx2d.lineTo(w, mid);
        for (let x = 48; x < w; x += 48) {
            ctx2d.moveTo(x, 0);
            ctx2d.lineTo(x, h);
        }
        ctx2d.stroke();

        ctx2d.strokeStyle = state.enabled ? "#f4d675" : "rgba(124, 132, 148, 0.55)";
        ctx2d.lineWidth = 1.8;
        ctx2d.shadowColor = state.enabled ? "rgba(244, 214, 117, 0.72)" : "transparent";
        ctx2d.shadowBlur = state.enabled ? 7 : 0;
        ctx2d.beginPath();

        if (state.enabled && analyser && audioCtx && audioCtx.state === "running") {
            if (!scopeTimeData || scopeTimeData.length !== analyser.fftSize) {
                scopeTimeData = new Uint8Array(analyser.fftSize);
            }
            analyser.getByteTimeDomainData(scopeTimeData);
            const step = w / scopeTimeData.length;
            for (let i = 0; i < scopeTimeData.length; i++) {
                const v = (scopeTimeData[i] - 128) / 128;
                const y = mid + v * (h * 0.44);
                const x = i * step;
                if (i === 0) ctx2d.moveTo(x, y);
                else ctx2d.lineTo(x, y);
            }
        } else {
            ctx2d.moveTo(0, mid);
            ctx2d.lineTo(w, mid);
        }

        ctx2d.stroke();
        ctx2d.shadowBlur = 0;
        scopeRafId = requestAnimationFrame(drawScopeFrame);
    }

    function startOscilloscope() {
        if (scopeRafId !== null || !isSoundPageMounted || document.hidden) return;
        resizeScope();
        scopeRafId = requestAnimationFrame(drawScopeFrame);
        syncHtmlAudioState();
    }

    function stopOscilloscope() {
        if (scopeRafId !== null) {
            cancelAnimationFrame(scopeRafId);
            scopeRafId = null;
        }
        syncHtmlAudioState();
    }

    function showToast(msg) {
        const box = document.getElementById("smToastBox");
        if (!box) return;
        box.textContent = msg;
        box.classList.add("is-visible");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            toastTimer = null;
            box.classList.remove("is-visible");
        }, 2200);
    }

    function updateTelemetry(soundNum, layerLabel, freqTxt) {
        if (!isSoundPageMounted) return;
        const elS = document.getElementById("smTeleSound");
        const elL = document.getElementById("smTeleLayer");
        const elF = document.getElementById("smTeleFreq");
        if (elS) elS.textContent = "SES: " + soundNum;
        if (elL) elL.textContent = "KATMAN: " + layerLabel;
        if (elF) elF.textContent = "FREKANS: " + freqTxt;
    }

    function updatePolyTelemetry() {
        syncHtmlAudioState();
        if (!isSoundPageMounted) return;
        const elP = document.getElementById("smTelePoly");
        if (elP) elP.textContent = "POLİFONİ: " + activeVoices.length + "/" + state.maxPolyphony;
    }

    function flashThrottleTelemetry(blocked) {
        if (!isSoundPageMounted) return;
        const elT = document.getElementById("smTeleThrottle");
        if (!elT) return;
        elT.textContent = blocked
            ? "THROTTLE: " + state.throttleMs + " ms (KORUMA)"
            : "THROTTLE: " + state.throttleMs + " ms";
        elT.classList.toggle("is-warn", Boolean(blocked));
        clearTimeout(throttleTimer);
        throttleTimer = null;
        if (blocked) {
            throttleTimer = setTimeout(function () {
                throttleTimer = null;
                if (!elT) return;
                elT.textContent = "THROTTLE: " + state.throttleMs + " ms";
                elT.classList.remove("is-warn");
            }, 260);
        }
    }

    /* =====================================================================
       7. SES MODU SAYFASI RENDER & KONTROL BAĞLANTILARI
       ===================================================================== */
    function renderPresets(sigOpt) {
        const grid = document.getElementById("smPresetsGrid");
        if (!grid) return;

        const existing = grid.querySelectorAll("button.sm-preset-card");
        if (existing.length === PRESETS.length) {
            PRESETS.forEach(function (p, i) {
                existing[i].classList.toggle("is-active", activePresetId === p.id);
            });
            return;
        }

        grid.innerHTML = "";
        PRESETS.forEach(function (p) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "sm-preset-card" + (activePresetId === p.id ? " is-active" : "");
            btn.dataset.presetId = p.id;
            btn.innerHTML =
                '<span class="sm-preset-title">' + p.name + '</span>' +
                '<span class="sm-preset-desc">' + p.desc + '</span>';

            btn.addEventListener("pointerdown", function () {
                clickGuardUntil = performance.now() + 320;
            }, sigOpt);
            btn.addEventListener("click", function () {
                activePresetId = p.id;
                Object.assign(state, p.patch);
                safeWriteConfig(state);
                syncSoundPageUI(sigOpt);
                showToast("Profil Uygulandı: " + p.name);
                if (!state.enabled) return;
                initAudioSafe(true);
                playCleanLayer1Preview(state.soundId);
            }, sigOpt);
            grid.appendChild(btn);
        });
    }

    function renderPentaPads(sigOpt) {
        const row = document.getElementById("smPentaPadRow");
        if (!row) return;
        const snd = getSoundById(state.soundId);
        const scaleObj = SCALE_MODES[state.scaleMode] || SCALE_MODES.majorPenta;

        const existing = row.querySelectorAll("button.sm-penta-pad");
        if (existing.length === 7) {
            for (let i = 0; i < 7; i++) {
                const semi = scaleObj.intervals[i % scaleObj.intervals.length];
                const hz = snd.base * Math.pow(2, (state.pitch + semi) / 12);
                const noteEl = existing[i].querySelector("[data-penta-note]");
                if (noteEl) noteEl.textContent = hzToNoteName(hz);
            }
            return;
        }

        row.innerHTML = "";
        for (let i = 0; i < 7; i++) {
            const semi = scaleObj.intervals[i % scaleObj.intervals.length];
            const hz = snd.base * Math.pow(2, (state.pitch + semi) / 12);
            const btn = document.createElement("button");
            btn.type = "button";
            btn.dataset.pentaStep = String(i);
            btn.className = "sm-penta-pad";
            btn.innerHTML =
                '<span class="sm-penta-step">Adım ' + pad2(i + 1) + '</span>' +
                '<span data-penta-note class="sm-penta-note">' + hzToNoteName(hz) + '</span>';

            btn.addEventListener("pointerdown", function () {
                clickGuardUntil = performance.now() + 260;
            }, sigOpt);
            btn.addEventListener("click", function () {
                if (!state.enabled) return;
                initAudioSafe(true);
                playLayer2Hover(i, true, true);
                btn.classList.add("is-flash");
                schedulePlaybackTimer(function () {
                    btn.classList.remove("is-flash");
                }, 200);
            }, sigOpt);
            row.appendChild(btn);
        }
    }

    function renderCatalog(sigOpt) {
        const grid = document.getElementById("smCatalogGrid");
        if (!grid) return;
        const q = searchQuery.trim().toLowerCase();
        const catLabels = { ui: "UI & Mekanik", piano: "Piyano & Akustik", tech: "Teknoloji & Uzay" };

        const filtered = SOUNDS.filter(function (s) {
            const okCat = activeCatalogCat === "all" || s.cat === activeCatalogCat;
            const numStr = pad2(s.id);
            const okQ = !q || s.name.toLowerCase().includes(q) || numStr.includes(q);
            return okCat && okQ;
        });

        const nextKey = filtered.map(function (s) { return s.id; }).join(",");
        const existingCards = grid.querySelectorAll("button.sm-sound-card");

        if (nextKey === renderedCatalogIdsKey && existingCards.length === filtered.length) {
            filtered.forEach(function (snd, idx) {
                existingCards[idx].classList.toggle("is-selected", snd.id === state.soundId);
            });
        } else {
            renderedCatalogIdsKey = nextKey;
            grid.innerHTML = "";
            filtered.forEach(function (snd) {
                const numStr = pad2(snd.id);
                const card = document.createElement("button");
                card.type = "button";
                card.dataset.soundId = String(snd.id);
                card.className = "sm-sound-card" + (snd.id === state.soundId ? " is-selected" : "");
                card.innerHTML =
                    '<div class="sm-sound-card-top">' +
                        '<span class="sm-sound-num">' + numStr + '</span>' +
                        '<span class="sm-sound-cat">' + catLabels[snd.cat] + '</span>' +
                    '</div>' +
                    '<div class="sm-sound-name">' + snd.name + '</div>';

                card.addEventListener("pointerdown", function () {
                    clickGuardUntil = performance.now() + 320;
                }, sigOpt);
                card.addEventListener("click", function () {
                    state.soundId = snd.id;
                    activePresetId = detectMatchingPreset(state);
                    safeWriteConfig(state);
                    syncSoundPageUI(sigOpt);
                    if (!state.enabled) return;
                    initAudioSafe(true);
                    playCleanLayer1Preview(snd.id);
                }, sigOpt);
                grid.appendChild(card);
            });
        }

        document.querySelectorAll(".sm-cat-tab").forEach(function (tab) {
            tab.classList.toggle("is-active", tab.dataset.cat === activeCatalogCat);
        });
    }

    function syncSoundPageUI(sigOpt) {
        if (!isSoundPageMounted) return;
        const snd = getSoundById(state.soundId);
        const numStr = pad2(snd.id);
        const summaryLabel = numStr + " · " + snd.name;
        const layout = WING_LAYOUTS[state.wingLayout] || WING_LAYOUTS.asc;

        const setTxt = function (id, val) {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };
        const setVal = function (id, val) {
            const el = document.getElementById(id);
            if (el) el.value = val;
        };

        setTxt("smActiveBadge", summaryLabel);
        setTxt("smBottomSummary", summaryLabel);
        setTxt("smTeleSound", "SES: " + numStr);

        const muteBtn = document.getElementById("smMuteToggleBtn");
        if (muteBtn) {
            muteBtn.textContent = state.enabled ? "SES: AÇIK" : "SES: KAPALI";
            muteBtn.setAttribute("aria-pressed", state.enabled ? "true" : "false");
            muteBtn.classList.toggle("is-on", state.enabled);
            muteBtn.classList.toggle("is-off", !state.enabled);
        }
        if (!state.enabled) {
            setTxt("smTeleLayer", "KATMAN: KAPALI");
        }

        layout.offsets.forEach(function (st, idx) {
            const sign = st > 0 ? "+" : "";
            const hz = snd.base * Math.pow(2, (state.pitch + st) / 12);
            setTxt("smMiniWingNote" + idx, sign + st + " st · " + hzToNoteName(hz));
        });

        setVal("smSlMasterVol", state.masterVolume);
        setTxt("smValMasterVol", state.masterVolume + "%");

        setVal("smSlDuration", state.duration);
        setTxt("smValDuration", Number(state.duration).toFixed(2) + "x");

        setVal("smSlPitch", state.pitch);
        setTxt("smValPitch", (state.pitch > 0 ? "+" : "") + Number(state.pitch).toFixed(1) + " st");

        setVal("smSlCutoff", state.cutoff);
        setTxt("smValCutoff", state.cutoff + " Hz");

        setVal("smSlAttack", state.attack);
        setTxt("smValAttack", state.attack + " ms");

        setVal("smSlDecay", state.decay);
        setTxt("smValDecay", Number(state.decay).toFixed(2) + "x");

        setVal("smSlSweep", state.sweep);
        setTxt("smValSweep", (state.sweep > 0 ? "+" : "") + state.sweep + "%");

        setVal("smSlWarmth", state.warmth);
        setTxt("smValWarmth", state.warmth + "%");

        setVal("smSelWingLayout", state.wingLayout);
        setVal("smSelScaleMode", state.scaleMode);

        const l2Btn = document.getElementById("smLayer2ToggleBtn");
        if (l2Btn) {
            l2Btn.classList.remove("is-on", "is-off", "is-disabled");
            if (!state.enabled) {
                l2Btn.textContent = "Katman 2: KAPALI";
                l2Btn.setAttribute("aria-disabled", "true");
                l2Btn.classList.add("is-disabled");
            } else if (state.uiEnabled) {
                l2Btn.textContent = "Katman 2: AKTİF";
                l2Btn.removeAttribute("aria-disabled");
                l2Btn.classList.add("is-on");
            } else {
                l2Btn.textContent = "Katman 2: PASİF";
                l2Btn.removeAttribute("aria-disabled");
                l2Btn.classList.add("is-off");
            }
        }

        setVal("smSlUiVol", state.uiVolume);
        setTxt("smValUiVol", state.uiVolume + "%");

        setVal("smSlUiDur", state.uiDuration);
        setTxt("smValUiDur", state.uiDuration + "%");

        setVal("smSlThrottle", state.throttleMs);
        setTxt("smValThrottle", state.throttleMs + " ms");
        setTxt("smTeleThrottle", "THROTTLE: " + state.throttleMs + " ms");

        if (state.enabled) {
            applyBusParams(false);
        }
        updatePolyTelemetry();
        renderPresets(sigOpt);
        renderPentaPads(sigOpt);
        renderCatalog(sigOpt);
    }

    function buildExportCode() {
        const snd = getSoundById(state.soundId);
        const layout = WING_LAYOUTS[state.wingLayout] || WING_LAYOUTS.asc;
        const scale = SCALE_MODES[state.scaleMode] || SCALE_MODES.majorPenta;
        const payload = {
            sesModu: {
                aktif: state.enabled,
                sesNo: pad2(snd.id),
                sesAdi: snd.name,
                kategori: snd.cat,
                anaSesSeviyesi: state.masterVolume / 100,
                sureCarpani: state.duration,
                perdeYarimTon: state.pitch,
                filtreHz: state.cutoff,
                atakMs: state.attack,
                sonumCarpani: state.decay,
                frekansKaymasiPct: state.sweep,
                harmonikZenginlikPct: state.warmth
            },
            katman1_AnaMenu: {
                dizilim: state.wingLayout,
                etiket: layout.label,
                kanatOfsetleri: layout.offsets
            },
            katman2_GlobalUI: {
                aktif: state.uiEnabled,
                diziModu: state.scaleMode,
                diziEtiketi: scale.label,
                araliklar: scale.intervals,
                sesOrani: state.uiVolume / 100,
                sureOrani: state.uiDuration / 100,
                throttleMs: state.throttleMs,
                maxPolyphony: state.maxPolyphony
            }
        };
        return "// EmreX.pro — Katmanlı SES MODU Yapılandırması\nexport const EMREX_SES_MODU = " + JSON.stringify(payload, null, 2) + ";\n";
    }

    function mountSoundModePage() {
        const root = document.getElementById("smPageRoot");
        if (!root) {
            unmountSoundModePage();
            return;
        }
        if (isSoundPageMounted && root.dataset.mounted === "1") {
            return;
        }

        unmountSoundModePage();
        isSoundPageMounted = true;
        renderedCatalogIdsKey = "";
        root.dataset.mounted = "1";
        soundPageAbort = new AbortController();
        const sigOpt = { signal: soundPageAbort.signal };

        // Tekil SES: AÇIK / KAPALI Anahtarı
        const muteBtn = document.getElementById("smMuteToggleBtn");
        if (muteBtn) {
            muteBtn.addEventListener("pointerdown", function () {
                clickGuardUntil = performance.now() + 360;
                lastHoveredEl = muteBtn;
            }, sigOpt);
            muteBtn.addEventListener("click", function () {
                clickGuardUntil = performance.now() + 360;
                lastHoveredEl = muteBtn;
                state.enabled = !state.enabled;
                safeWriteConfig(state);
                if (!state.enabled) {
                    hardMuteAudio();
                } else {
                    unmuteAudio();
                }
                syncSoundPageUI(sigOpt);
                showToast(state.enabled ? "Ses Modu Açıldı" : "Ses Modu Kapatıldı");
            }, sigOpt);
        }

        // Katman 1 Mini 3 Kanat Test Pedi
        const miniWrap = document.getElementById("smMiniWingsWrap");
        if (miniWrap) {
            const miniPads = Array.from(miniWrap.querySelectorAll(".sm-mini-wing-pad"));
            miniPads.forEach(function (pad) {
                const idx = Number(pad.dataset.miniWing);
                const fire = function (fromGesture) {
                    miniWrap.classList.add("has-hover");
                    miniPads.forEach(function (p) { p.classList.toggle("is-lit", p === pad); });
                    if (!state.enabled) return;
                    if (fromGesture) initAudioSafe(true);
                    playLayer1Wing(idx, fromGesture);
                };
                pad.addEventListener("pointerenter", function (e) {
                    if (e.pointerType === "touch") return;
                    fire(false);
                }, sigOpt);
                pad.addEventListener("click", function () { fire(true); }, sigOpt);
            });
            miniWrap.addEventListener("pointerleave", function () {
                miniWrap.classList.remove("has-hover");
                miniPads.forEach(function (p) { p.classList.remove("is-lit"); });
            }, sigOpt);

            const playTripleBtn = document.getElementById("smPlayTripleBtn");
            if (playTripleBtn) {
                playTripleBtn.addEventListener("pointerdown", function () {
                    clickGuardUntil = performance.now() + 260;
                }, sigOpt);
                playTripleBtn.addEventListener("click", function () {
                    if (!state.enabled) return;
                    initAudioSafe(true);
                    clearAllPlaybackTimers();
                    fadeOutVoices("L2", 0.012);
                    clickGuardUntil = performance.now() + 720;
                    const runEpoch = audioEpoch;
                    [0, 1, 2].forEach(function (idx, step) {
                        schedulePlaybackTimer(function () {
                            if (!state.enabled || runEpoch !== audioEpoch) return;
                            playLayer1Wing(idx, step === 0);
                            miniPads.forEach(function (p) { p.classList.toggle("is-lit", p === miniPads[idx]); });
                            schedulePlaybackTimer(function () {
                                if (miniPads[idx]) miniPads[idx].classList.remove("is-lit");
                            }, 200);
                        }, step * 210);
                    });
                }, sigOpt);
            }
        }

        // 7 Adım Pentatonik Diziyi Çal
        const playScaleBtn = document.getElementById("smPlayScaleBtn");
        if (playScaleBtn) {
            playScaleBtn.addEventListener("pointerdown", function () {
                clickGuardUntil = performance.now() + 260;
            }, sigOpt);
            playScaleBtn.addEventListener("click", function () {
                if (!state.enabled) return;
                initAudioSafe(true);
                clearAllPlaybackTimers();
                fadeOutVoices("L2", 0.012);
                clickGuardUntil = performance.now() + 1100;
                const runEpoch = audioEpoch;
                const pads = Array.from(document.querySelectorAll("#smPentaPadRow .sm-penta-pad"));
                pads.forEach(function (pad, idx) {
                    schedulePlaybackTimer(function () {
                        if (!state.enabled || runEpoch !== audioEpoch) return;
                        playLayer2Hover(idx, true, idx === 0);
                        pad.classList.add("is-flash");
                        schedulePlaybackTimer(function () { pad.classList.remove("is-flash"); }, 190);
                    }, idx * 145);
                });
            }, sigOpt);
        }

        // Sürgüler
        const bindRange = function (id, key, isFloat) {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener("input", function (e) {
                const parsed = isFloat ? parseFloat(e.target.value) : parseInt(e.target.value, 10);
                if (!Number.isFinite(parsed)) return;
                state[key] = parsed;
                activePresetId = detectMatchingPreset(state);
                safeWriteConfig(state);
                syncSoundPageUI(sigOpt);
            }, sigOpt);
        };

        bindRange("smSlMasterVol", "masterVolume", false);
        bindRange("smSlDuration",  "duration",     true);
        bindRange("smSlPitch",     "pitch",        true);
        bindRange("smSlCutoff",    "cutoff",       false);
        bindRange("smSlAttack",    "attack",       false);
        bindRange("smSlDecay",     "decay",        true);
        bindRange("smSlSweep",     "sweep",        false);
        bindRange("smSlWarmth",    "warmth",       false);
        bindRange("smSlUiVol",     "uiVolume",     false);
        bindRange("smSlUiDur",     "uiDuration",   false);
        bindRange("smSlThrottle",  "throttleMs",   false);

        const selWing = document.getElementById("smSelWingLayout");
        if (selWing) {
            selWing.addEventListener("change", function (e) {
                if (!Object.prototype.hasOwnProperty.call(WING_LAYOUTS, e.target.value)) return;
                state.wingLayout = e.target.value;
                activePresetId = detectMatchingPreset(state);
                safeWriteConfig(state);
                syncSoundPageUI(sigOpt);
            }, sigOpt);
        }

        const selScale = document.getElementById("smSelScaleMode");
        if (selScale) {
            selScale.addEventListener("change", function (e) {
                if (!Object.prototype.hasOwnProperty.call(SCALE_MODES, e.target.value)) return;
                state.scaleMode = e.target.value;
                activePresetId = detectMatchingPreset(state);
                safeWriteConfig(state);
                syncSoundPageUI(sigOpt);
            }, sigOpt);
        }

        const l2Btn = document.getElementById("smLayer2ToggleBtn");
        if (l2Btn) {
            l2Btn.addEventListener("click", function () {
                if (!state.enabled) {
                    showToast("Ana Ses Kapalı — Önce Sesi Açın");
                    return;
                }
                state.uiEnabled = !state.uiEnabled;
                if (!state.uiEnabled) {
                    fadeOutVoices("L2", 0.012);
                }
                activePresetId = detectMatchingPreset(state);
                safeWriteConfig(state);
                syncSoundPageUI(sigOpt);
                showToast(state.uiEnabled ? "Katman 2 Pentatonik UI Açıldı" : "Katman 2 Pentatonik UI Kapatıldı");
            }, sigOpt);
        }

        // Katalog filtre ve arama
        document.querySelectorAll(".sm-cat-tab").forEach(function (btn) {
            btn.addEventListener("click", function () {
                activeCatalogCat = btn.dataset.cat || "all";
                renderCatalog(sigOpt);
            }, sigOpt);
        });

        const searchInput = document.getElementById("smCatalogSearch");
        if (searchInput) {
            searchInput.value = searchQuery;
            searchInput.addEventListener("input", function (e) {
                searchQuery = e.target.value || "";
                renderCatalog(sigOpt);
            }, sigOpt);
        }

        // Sıfırla & Kopyala
        const resetBtn = document.getElementById("smResetDefaultsBtn");
        if (resetBtn) {
            resetBtn.addEventListener("pointerdown", function () {
                clickGuardUntil = performance.now() + 320;
            }, sigOpt);
            resetBtn.addEventListener("click", function () {
                const keepEnabled = state.enabled;
                state = Object.assign({}, DEFAULT_CONFIG, { enabled: keepEnabled });
                activePresetId = detectMatchingPreset(state);
                pentaStep = 0;
                safeWriteConfig(state);
                syncSoundPageUI(sigOpt);
                showToast("Varsayılan Ses Parametrelerine Sıfırlandı");
                if (!state.enabled) return;
                initAudioSafe(true);
                playCleanLayer1Preview(state.soundId);
            }, sigOpt);
        }

        const copyBtn = document.getElementById("smCopyConfigBtn");
        if (copyBtn) {
            copyBtn.addEventListener("click", function () {
                const text = buildExportCode();
                const fallbackCopy = function () {
                    try {
                        const ta = document.createElement("textarea");
                        ta.value = text;
                        ta.setAttribute("readonly", "");
                        ta.style.position = "fixed";
                        ta.style.left = "-9999px";
                        ta.style.top = "0";
                        document.body.appendChild(ta);
                        ta.focus();
                        ta.select();
                        document.execCommand("copy");
                        document.body.removeChild(ta);
                    } catch (err) {
                        logDiagnostic("clipboardFallback", err);
                    }
                };
                if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
                    navigator.clipboard.writeText(text).catch(function (err) {
                        logDiagnostic("clipboardApi", err);
                        fallbackCopy();
                    });
                } else {
                    fallbackCopy();
                }
                showToast("Aktif Ses Ayarı JSON/JS Olarak Kopyalandı");
            }, sigOpt);
        }

        window.addEventListener("resize", resizeScope, sigOpt);
        document.addEventListener("visibilitychange", function () {
            if (document.hidden) stopOscilloscope();
            else if (isSoundPageMounted) startOscilloscope();
        }, sigOpt);

        syncSoundPageUI(sigOpt);
        startOscilloscope();
    }

    function unmountSoundModePage() {
        isSoundPageMounted = false;
        stopOscilloscope();
        clearAllPlaybackTimers();
        clearTimeout(toastTimer);
        clearTimeout(throttleTimer);
        toastTimer = null;
        throttleTimer = null;
        if (soundPageAbort) {
            soundPageAbort.abort();
            soundPageAbort = null;
        }
        renderedCatalogIdsKey = "";
    }

    /* =====================================================================
       8. GLOBAL KULLANICI ETKİLEŞİMİ KİLİDİ VE EVRENSEL KATMAN 2 DELEGASYONU
       ===================================================================== */
    function unlockFromGesture(e) {
        if (!state.enabled) return;
        if (audioCtx && audioCtx.state === "running") return;
        if (e && e.type === "keydown" && (e.key === "Shift" || e.key === "Control" || e.key === "Alt" || e.key === "Meta")) {
            return;
        }
        initAudioSafe(true);
    }

    const HOVER_SELECTOR = [
        "[data-ui-sound]",
        ".header-settings-btn",
        ".brand-icon-link",
        ".settings-card",
        ".sm-back-btn",
        "button",
        "select",
        ".sm-sound-card",
        ".sm-preset-card",
        ".sm-slider-box",
        ".sm-cat-tab"
    ].join(", ");

    function setupGlobalDelegationOnce() {
        window.addEventListener("pointerdown", unlockFromGesture, { passive: true });
        window.addEventListener("touchstart", unlockFromGesture, { passive: true });
        window.addEventListener("touchend", unlockFromGesture, { passive: true });
        window.addEventListener("click", unlockFromGesture, { passive: true });
        window.addEventListener("keydown", unlockFromGesture, { passive: true });

        document.addEventListener("pointerover", function (e) {
            if (!state.enabled || e.pointerType === "touch") return;
            if (!window.matchMedia("(hover: hover)").matches) return;

            const target = e.target && e.target.closest ? e.target.closest(HOVER_SELECTOR) : null;
            if (!target) {
                lastHoveredEl = null;
                return;
            }
            if (target === lastHoveredEl) return;
            lastHoveredEl = target;

            if (
                target.disabled ||
                target.id === "smMuteToggleBtn" ||
                target.hasAttribute("data-no-hover-sound") ||
                target.classList.contains("wing-link") ||
                target.classList.contains("mobile-wing-card") ||
                target.classList.contains("sm-mini-wing-pad")
            ) {
                return;
            }

            if (target.classList.contains("sm-penta-pad")) {
                const step = Number(target.dataset.pentaStep);
                playLayer2Hover(Number.isNaN(step) ? null : step, false, false);
                target.classList.add("is-flash");
                schedulePlaybackTimer(function () { target.classList.remove("is-flash"); }, 200);
            } else {
                playLayer2Hover(null, false, false);
            }
        });

        document.addEventListener("pointerout", function (e) {
            if (lastHoveredEl && (!e.relatedTarget || !lastHoveredEl.contains(e.relatedTarget))) {
                lastHoveredEl = null;
            }
        });

        syncHtmlAudioState();
    }

    setupGlobalDelegationOnce();

    window.EmreXSound = {
        unlockFromGesture: unlockFromGesture,
        playLayer1Wing: playLayer1Wing,
        playLayer2Hover: playLayer2Hover,
        hardMuteAudio: hardMuteAudio,
        unmuteAudio: unmuteAudio,
        mountSoundModePage: mountSoundModePage,
        unmountSoundModePage: unmountSoundModePage,
        getState: function () {
            return Object.assign({}, state);
        },
        getAudioState: function () {
            return audioCtx ? audioCtx.state : "uninitialized";
        },
        getDiagnostics: function () {
            return {
                enabled: state.enabled,
                audioContextState: audioCtx ? audioCtx.state : "uninitialized",
                activeVoicesCount: activeVoices.length,
                activePlaybackTimersCount: playbackTimers.size,
                activeVoiceTimersCount: voiceTimers.size,
                suspendTimerPending: suspendTimerId !== null,
                oscilloscopeRunning: scopeRafId !== null,
                soundPageMounted: isSoundPageMounted
            };
        }
    };
})();
