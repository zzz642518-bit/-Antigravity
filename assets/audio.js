/* ==========================================================================
   Original Web Audio API Chiptune Synthesizer (Zero external audio files)
   Generates all SFX and 5 original theme BGM loops offline.
   ========================================================================== */
(function (global) {
  "use strict";

  var KEY_BGM = "starlight_pixel_bgm_v1";
  var KEY_SFX = "starlight_pixel_sfx_v1";

  function readFlag(key, fallback) {
    try {
      var val = global.localStorage.getItem(key);
      if (val === "0") return false;
      if (val === "1") return true;
    } catch (e) {}
    return fallback;
  }

  function saveFlag(key, val) {
    try {
      global.localStorage.setItem(key, val ? "1" : "0");
    } catch (e) {}
  }

  // Note frequency helper (MIDI note number -> Hz)
  function midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // 5 original musical themes (16-step / 32-step patterns with lead + bass)
  var BGM_TRACKS = {
    meadow: {
      tempo: 138,
      leadWave: "square",
      bassWave: "triangle",
      lead: [72, 76, 79, 0, 76, 79, 84, 0, 81, 79, 76, 72, 74, 76, 74, 0,
             72, 76, 79, 84, 83, 81, 79, 0, 77, 76, 74, 72, 74, 79, 72, 0],
      bass: [48, 0, 55, 0, 48, 0, 55, 0, 53, 0, 48, 0, 55, 0, 50, 0,
             48, 0, 55, 0, 52, 0, 48, 0, 53, 0, 55, 0, 48, 55, 48, 0]
    },
    cavern: {
      tempo: 120,
      leadWave: "triangle",
      bassWave: "sawtooth",
      lead: [64, 0, 67, 71, 69, 67, 64, 0, 62, 64, 67, 0, 66, 64, 62, 0,
             64, 71, 72, 71, 69, 67, 64, 0, 60, 62, 64, 67, 66, 63, 64, 0],
      bass: [40, 40, 47, 0, 40, 40, 45, 0, 38, 38, 43, 0, 42, 42, 47, 0,
             40, 40, 48, 0, 45, 43, 40, 0, 36, 38, 40, 43, 42, 39, 40, 0]
    },
    sky: {
      tempo: 146,
      leadWave: "square",
      bassWave: "triangle",
      lead: [76, 79, 83, 84, 83, 79, 76, 0, 74, 77, 81, 0, 79, 76, 74, 0,
             76, 81, 84, 88, 86, 84, 83, 0, 81, 79, 77, 74, 76, 79, 84, 0],
      bass: [52, 0, 59, 0, 55, 0, 59, 0, 50, 0, 57, 0, 55, 0, 50, 0,
             48, 0, 55, 0, 57, 0, 55, 0, 53, 0, 55, 0, 48, 55, 60, 0]
    },
    lava: {
      tempo: 152,
      leadWave: "sawtooth",
      bassWave: "square",
      lead: [69, 0, 72, 76, 75, 72, 69, 0, 68, 71, 74, 71, 69, 68, 64, 0,
             69, 72, 77, 76, 74, 72, 71, 0, 69, 71, 72, 76, 75, 74, 69, 0],
      bass: [45, 45, 52, 45, 45, 52, 45, 48, 44, 44, 51, 44, 45, 44, 40, 0,
             45, 45, 53, 45, 50, 48, 47, 0, 45, 47, 48, 52, 51, 50, 45, 0]
    },
    castle: {
      tempo: 156,
      leadWave: "square",
      bassWave: "sawtooth",
      lead: [64, 64, 67, 71, 72, 71, 69, 67, 66, 67, 69, 71, 74, 72, 71, 0,
             76, 74, 72, 71, 69, 67, 66, 64, 63, 64, 67, 71, 76, 0, 76, 0],
      bass: [40, 47, 40, 47, 48, 47, 45, 43, 42, 43, 45, 47, 50, 48, 47, 0,
             52, 50, 48, 47, 45, 43, 42, 40, 39, 40, 43, 47, 40, 47, 40, 0]
    }
  };

  var ctx = null;
  var masterGain = null;
  var bgmGain = null;
  var sfxGain = null;

  var bgmEnabled = readFlag(KEY_BGM, true);
  var sfxEnabled = readFlag(KEY_SFX, true);

  var currentTrackName = null;
  var bgmTimer = null;
  var bgmStep = 0;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === "suspended") {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.7;
      masterGain.connect(ctx.destination);

      bgmGain = ctx.createGain();
      bgmGain.gain.value = bgmEnabled ? 0.22 : 0;
      bgmGain.connect(masterGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxEnabled ? 0.45 : 0;
      sfxGain.connect(masterGain);
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function playTone(opts) {
    var ac = ensureContext();
    if (!ac) return;
    var target = opts.isBgm ? bgmGain : sfxGain;
    if (!target) return;
    if (opts.isBgm && !bgmEnabled) return;
    if (!opts.isBgm && !sfxEnabled) return;

    var now = opts.time || ac.currentTime;
    var dur = opts.duration || 0.12;
    var vol = opts.volume !== undefined ? opts.volume : 0.3;

    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = opts.wave || "square";
    osc.frequency.setValueAtTime(opts.freq, now);
    if (opts.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), now + dur);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(target);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playNoise(duration, volume, timeOffset) {
    var ac = ensureContext();
    if (!ac || !sfxEnabled || !sfxGain) return;
    var now = ac.currentTime + (timeOffset || 0);
    var sampleCount = Math.floor(ac.sampleRate * duration);
    var buffer = ac.createBuffer(1, sampleCount, ac.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    var src = ac.createBufferSource();
    src.buffer = buffer;

    var filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 680;

    var gain = ac.createGain();
    gain.gain.setValueAtTime(volume || 0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(sfxGain);
    src.start(now);
  }

  function tickBgm() {
    if (!bgmEnabled || !currentTrackName) return;
    var track = BGM_TRACKS[currentTrackName];
    if (!track) return;
    var ac = ensureContext();
    if (!ac || ac.state !== "running") return;

    var idx = bgmStep % track.lead.length;
    var stepSec = 60 / track.tempo / 2;
    var leadMidi = track.lead[idx];
    var bassMidi = track.bass[idx];
    var now = ac.currentTime + 0.01;

    if (leadMidi > 0) {
      playTone({
        freq: midiToHz(leadMidi),
        duration: stepSec * 0.85,
        wave: track.leadWave,
        volume: 0.22,
        isBgm: true,
        time: now
      });
    }
    if (bassMidi > 0) {
      playTone({
        freq: midiToHz(bassMidi),
        duration: stepSec * 0.9,
        wave: track.bassWave,
        volume: 0.28,
        isBgm: true,
        time: now
      });
    }
    bgmStep++;
  }

  var AudioEngine = {
    unlock: function () {
      ensureContext();
    },
    isBgmEnabled: function () {
      return bgmEnabled;
    },
    isSfxEnabled: function () {
      return sfxEnabled;
    },
    setBgmEnabled: function (val) {
      bgmEnabled = !!val;
      saveFlag(KEY_BGM, bgmEnabled);
      if (bgmGain && ctx) {
        bgmGain.gain.setValueAtTime(bgmEnabled ? 0.22 : 0, ctx.currentTime);
      }
      if (!bgmEnabled) {
        AudioEngine.stopBgm(true);
      } else if (currentTrackName) {
        AudioEngine.startBgm(currentTrackName);
      }
    },
    setSfxEnabled: function (val) {
      sfxEnabled = !!val;
      saveFlag(KEY_SFX, sfxEnabled);
      if (sfxGain && ctx) {
        sfxGain.gain.setValueAtTime(sfxEnabled ? 0.45 : 0, ctx.currentTime);
      }
    },
    toggleBgm: function () {
      AudioEngine.setBgmEnabled(!bgmEnabled);
      return bgmEnabled;
    },
    toggleSfx: function () {
      AudioEngine.setSfxEnabled(!sfxEnabled);
      return sfxEnabled;
    },
    startBgm: function (themeName) {
      currentTrackName = themeName || "meadow";
      if (bgmTimer) {
        global.clearInterval(bgmTimer);
        bgmTimer = null;
      }
      if (!bgmEnabled) return;
      var track = BGM_TRACKS[currentTrackName] || BGM_TRACKS.meadow;
      bgmStep = 0;
      var stepMs = Math.round((60 / track.tempo / 2) * 1000);
      bgmTimer = global.setInterval(tickBgm, stepMs);
    },
    stopBgm: function (keepTrackName) {
      if (bgmTimer) {
        global.clearInterval(bgmTimer);
        bgmTimer = null;
      }
      if (!keepTrackName) {
        currentTrackName = null;
      }
    },

    // Original Sound Effects
    sfxJump: function () {
      var ac = ensureContext();
      if (!ac) return;
      playTone({ freq: 240, endFreq: 580, duration: 0.14, wave: "square", volume: 0.26 });
    },
    sfxSpring: function () {
      var ac = ensureContext();
      if (!ac) return;
      playTone({ freq: 220, endFreq: 860, duration: 0.24, wave: "triangle", volume: 0.36 });
      playTone({ freq: 380, endFreq: 980, duration: 0.18, wave: "square", volume: 0.2, time: ac.currentTime + 0.04 });
    },
    sfxCoin: function () {
      var ac = ensureContext();
      if (!ac) return;
      var t = ac.currentTime;
      playTone({ freq: 988, duration: 0.065, wave: "square", volume: 0.24, time: t });
      playTone({ freq: 1319, duration: 0.16, wave: "square", volume: 0.24, time: t + 0.06 });
    },
    sfxBump: function () {
      playTone({ freq: 170, endFreq: 95, duration: 0.09, wave: "triangle", volume: 0.32 });
    },
    sfxBreak: function () {
      playNoise(0.14, 0.38, 0);
      playTone({ freq: 160, endFreq: 60, duration: 0.12, wave: "square", volume: 0.25 });
    },
    sfxPowerup: function () {
      var ac = ensureContext();
      if (!ac) return;
      var notes = [523, 659, 784, 1046];
      var t = ac.currentTime;
      for (var i = 0; i < notes.length; i++) {
        playTone({ freq: notes[i], duration: 0.09, wave: "square", volume: 0.24, time: t + i * 0.065 });
      }
    },
    sfxStomp: function () {
      var ac = ensureContext();
      if (!ac) return;
      playTone({ freq: 320, endFreq: 130, duration: 0.09, wave: "square", volume: 0.28 });
      playNoise(0.06, 0.22, 0.01);
    },
    sfxHurt: function () {
      var ac = ensureContext();
      if (!ac) return;
      playTone({ freq: 280, endFreq: 85, duration: 0.24, wave: "sawtooth", volume: 0.3 });
      playNoise(0.16, 0.28, 0);
    },
    sfxCheckpoint: function () {
      var ac = ensureContext();
      if (!ac) return;
      var notes = [587, 740, 880, 1175];
      var t = ac.currentTime;
      for (var i = 0; i < notes.length; i++) {
        playTone({ freq: notes[i], duration: 0.12, wave: "triangle", volume: 0.32, time: t + i * 0.07 });
      }
    },
    sfxPipe: function () {
      var ac = ensureContext();
      if (!ac) return;
      var t = ac.currentTime;
      playTone({ freq: 440, endFreq: 160, duration: 0.16, wave: "square", volume: 0.24, time: t });
      playTone({ freq: 340, endFreq: 120, duration: 0.18, wave: "square", volume: 0.22, time: t + 0.12 });
    },
    sfxBossHit: function () {
      var ac = ensureContext();
      if (!ac) return;
      playTone({ freq: 220, endFreq: 520, duration: 0.16, wave: "sawtooth", volume: 0.3 });
      playNoise(0.12, 0.3, 0);
    },
    sfxClear: function () {
      var ac = ensureContext();
      if (!ac) return;
      var seq = [523, 659, 784, 659, 784, 1046];
      var durs = [0.1, 0.1, 0.1, 0.1, 0.12, 0.38];
      var t = ac.currentTime;
      var off = 0;
      for (var i = 0; i < seq.length; i++) {
        playTone({ freq: seq[i], duration: durs[i], wave: "square", volume: 0.26, time: t + off });
        off += durs[i] * 0.95;
      }
    },
    sfxVictory: function () {
      var ac = ensureContext();
      if (!ac) return;
      var seq = [523, 659, 784, 1046, 880, 988, 1046, 1318];
      var durs = [0.11, 0.11, 0.11, 0.18, 0.11, 0.11, 0.16, 0.45];
      var t = ac.currentTime;
      var off = 0;
      for (var i = 0; i < seq.length; i++) {
        playTone({ freq: seq[i], duration: durs[i], wave: "square", volume: 0.27, time: t + off });
        playTone({ freq: seq[i] / 2, duration: durs[i], wave: "triangle", volume: 0.25, time: t + off });
        off += durs[i] * 0.95;
      }
    },
    sfxGameOver: function () {
      var ac = ensureContext();
      if (!ac) return;
      var seq = [392, 370, 349, 330, 262];
      var durs = [0.16, 0.16, 0.16, 0.2, 0.48];
      var t = ac.currentTime;
      var off = 0;
      for (var i = 0; i < seq.length; i++) {
        playTone({ freq: seq[i], duration: durs[i], wave: "triangle", volume: 0.32, time: t + off });
        off += durs[i] * 0.92;
      }
    }
  };

  global.AudioEngine = AudioEngine;
})(window);
