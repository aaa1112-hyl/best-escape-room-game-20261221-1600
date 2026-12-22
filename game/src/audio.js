// audio.js — every sound is synthesized with WebAudio; the game ships no audio files.
(function () {
  "use strict";
  var ctx = null;
  var muted = false;

  function ensureContext() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // One enveloped oscillator note: the building block for clicks, beeps and chimes.
  function tone(freq, startIn, dur, type, gainPeak, slideTo) {
    var ac = ensureContext();
    if (!ac || muted) return;
    var t0 = ac.currentTime + (startIn || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainPeak || 0.16, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Filtered noise burst: drawer slides, the door's wooden groan.
  function noiseBurst(startIn, dur, filterFreq, gainPeak) {
    var ac = ensureContext();
    if (!ac || muted) return;
    var t0 = ac.currentTime + (startIn || 0);
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buffer = ac.createBuffer(1, len, ac.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource();
    src.buffer = buffer;
    var filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = filterFreq || 700;
    var gain = ac.createGain();
    gain.gain.setValueAtTime(gainPeak || 0.14, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  var sounds = {
    click: function () { tone(660, 0, 0.07, "triangle", 0.1); },
    examine: function () { tone(440, 0, 0.12, "sine", 0.09); tone(554, 0.07, 0.14, "sine", 0.08); },
    keypadBeep: function (digit) { tone(520 + digit * 46, 0, 0.1, "square", 0.055); },
    dialTurn: function () { noiseBurst(0, 0.09, 2400, 0.12); tone(190, 0, 0.09, "triangle", 0.12, 140); },
    denied: function () { tone(165, 0, 0.22, "sawtooth", 0.1); tone(147, 0.16, 0.3, "sawtooth", 0.1); },
    lockedRattle: function () { noiseBurst(0, 0.08, 1600, 0.16); noiseBurst(0.12, 0.08, 1300, 0.14); tone(120, 0, 0.16, "triangle", 0.12, 90); },
    pickup: function () { tone(784, 0, 0.12, "triangle", 0.13); tone(1175, 0.09, 0.2, "triangle", 0.12); },
    unlockClunk: function () {
      tone(98, 0, 0.28, "sine", 0.3, 62);
      noiseBurst(0, 0.14, 900, 0.2);
      tone(523, 0.14, 0.16, "triangle", 0.13);
      tone(784, 0.26, 0.26, "triangle", 0.13);
    },
    drawerSlide: function () { noiseBurst(0, 0.55, 520, 0.16); tone(140, 0.4, 0.16, "sine", 0.16, 95); },
    crankFit: function () { tone(330, 0, 0.1, "square", 0.07); tone(98, 0.08, 0.24, "sine", 0.26, 65); },
    doorCreak: function () {
      tone(82, 0, 1.15, "sawtooth", 0.055, 58);
      noiseBurst(0.1, 1.0, 420, 0.1);
      tone(1047, 0.85, 0.35, "sine", 0.1);
      tone(1319, 1.05, 0.5, "sine", 0.1);
    },
    winChime: function () {
      var notes = [523, 659, 784, 1047, 1319];
      for (var i = 0; i < notes.length; i++) tone(notes[i], i * 0.14, 0.55, "triangle", 0.14);
    },
    hint: function () { tone(988, 0, 0.16, "sine", 0.1); tone(988, 0.22, 0.16, "sine", 0.07); }
  };

  window.Vault = window.Vault || {};
  window.Vault.audio = {
    play: function (name, arg) { if (sounds[name]) sounds[name](arg); },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    unlock: function () { ensureContext(); }
  };
})();
