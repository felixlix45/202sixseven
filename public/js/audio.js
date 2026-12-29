/**
 * Pure Web Audio API 8-Bit Chiptune Synthesizer (NES / Game Boy style)
 * Zero external audio assets; lazy unlock on user gesture; safe no-op when muted/suspended.
 */

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function buildSilentWavDataUri() {
  // 0.1s 8kHz 8-bit mono unsigned PCM silence (128 = zero crossing)
  const sampleRate = 8000;
  const dataLen = 800;
  const totalLen = 44 + dataLen;
  const bytes = new Uint8Array(totalLen);
  const view = new DataView(bytes.buffer);
  const writeStr = (off, s) => {
    for (let i = 0; i < s.length; i++) bytes[off + i] = s.charCodeAt(i);
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true); // byte rate
  view.setUint16(32, 1, true); // block align
  view.setUint16(34, 8, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataLen, true);
  bytes.fill(0x80, 44);

  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
  return `data:audio/wav;base64,${b64}`;
}

function detectIos() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  return navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
}

export class RetroAudio {
  constructor() {
    this._ctx = null;
    this._masterGain = null;
    this._sfxGain = null;
    this._bgmGain = null;
    this._bgmVolume = 0.45;
    this._duckTimer = null;
    this._compressor = null;
    this._noiseBuffer = null;
    this._muted = false;
    this._tickAlt = false;
    this._blipStep = 0;
    this._lastFireworkAt = -Infinity;
    this._lastBlipAt = -Infinity;
    this._lastChargeAt = -Infinity;
    this._lastSnowScoopAt = -Infinity;

    this._onStateChange = null;
    this._iosSilentAudio = null;
    this._hasActivatedSilentEl = false;
    this._isIos = detectIos();

    this._onVisibilityChange = () => {
      if (typeof document === 'undefined') return;
      if (document.hidden) {
        this._pauseIosSilentAudio();
      } else {
        this._recoverFromBackground();
      }
    };
    this._onPageShow = () => {
      this._recoverFromBackground();
    };

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('pageshow', this._onPageShow);
    }
  }

  _notifyStateChange() {
    if (this._onStateChange) {
      try {
        this._onStateChange(this.getState());
      } catch {
        // Keep audio resilient if listener throws
      }
    }
  }

  _ensurePlaybackAudioSession({ forceToggle = false } = {}) {
    if (typeof navigator === 'undefined' || !navigator.audioSession) return false;
    try {
      if (forceToggle) {
        navigator.audioSession.type = 'auto';
      }
      navigator.audioSession.type = 'playback';
      return true;
    } catch {
      return false;
    }
  }

  _ensureIosSilentAudioFallback() {
    if (!this._isIos || typeof document === 'undefined') return;
    if (typeof navigator !== 'undefined' && 'audioSession' in navigator) return;
    try {
      if (!this._iosSilentAudio) {
        const el = document.createElement('audio');
        el.src = buildSilentWavDataUri();
        el.playsInline = true;
        el.setAttribute('playsinline', '');
        el.setAttribute('webkit-playsinline', '');
        el.loop = true;
        el.muted = false;
        el.volume = 0.01;
        this._iosSilentAudio = el;
      }
      if (!this._muted) {
        const p = this._iosSilentAudio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this._hasActivatedSilentEl = true;
          }).catch(() => {});
        } else {
          this._hasActivatedSilentEl = true;
        }
      }
    } catch {
      // Ignore silent element errors
    }
  }

  _pauseIosSilentAudio() {
    if (this._iosSilentAudio) {
      try {
        this._iosSilentAudio.pause();
      } catch {
        // Ignore pause errors
      }
    }
  }

  _recoverFromBackground() {
    this._ensurePlaybackAudioSession({ forceToggle: true });
    if (this._ctx && this._ctx.state !== 'running' && this._ctx.state !== 'closed' && !this._muted) {
      try {
        const p = this._ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => this._notifyStateChange()).catch(() => this._notifyStateChange());
        }
      } catch {
        this._notifyStateChange();
      }
    }
    if (!this._muted && this._hasActivatedSilentEl && this._iosSilentAudio) {
      try {
        const p = this._iosSilentAudio.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {
        // Ignore
      }
    }
  }

  setOnStateChange(fn) {
    this._onStateChange = typeof fn === 'function' ? fn : null;
  }

  getState() {
    if (!this._ctx) return 'uninitialized';
    return this._ctx.state || 'suspended';
  }

  isRunning() {
    return Boolean(this._ctx && this._ctx.state === 'running');
  }

  unlock({ fromGesture = true } = {}) {
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    const hasAudioSession = this._ensurePlaybackAudioSession();

    try {
      if (!this._ctx) {
        this._ctx = new AudioCtx();

        const handleStateChange = () => this._notifyStateChange();
        if (typeof this._ctx.addEventListener === 'function') {
          this._ctx.addEventListener('statechange', handleStateChange);
        } else {
          this._ctx.onstatechange = handleStateChange;
        }

        this._compressor = this._ctx.createDynamicsCompressor();
        this._compressor.threshold.setValueAtTime(-14, this._ctx.currentTime);
        this._compressor.knee.setValueAtTime(12, this._ctx.currentTime);
        this._compressor.ratio.setValueAtTime(6, this._ctx.currentTime);
        this._compressor.attack.setValueAtTime(0.003, this._ctx.currentTime);
        this._compressor.release.setValueAtTime(0.15, this._ctx.currentTime);

        this._sfxGain = this._ctx.createGain();
        this._sfxGain.gain.setValueAtTime(1.0, this._ctx.currentTime);

        this._bgmGain = this._ctx.createGain();
        this._bgmGain.gain.setValueAtTime(this._bgmVolume, this._ctx.currentTime);

        this._masterGain = this._ctx.createGain();
        this._masterGain.gain.setValueAtTime(this._muted ? 0 : 0.7, this._ctx.currentTime);

        this._sfxGain.connect(this._compressor);
        this._bgmGain.connect(this._compressor);
        this._compressor.connect(this._masterGain);
        this._masterGain.connect(this._ctx.destination);

        this._noiseBuffer = this._createRetroNoiseBuffer(this._ctx, 2.0);
      }

      if (this._ctx.state !== 'running' && this._ctx.state !== 'closed') {
        const p = this._ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => this._notifyStateChange()).catch(() => this._notifyStateChange());
        }
      }

      // Play an inaudible 1-sample buffer inside user gestures to help iOS/Safari unlock cleanly.
      if (fromGesture && this._ctx.state !== 'running') {
        const silent = this._ctx.createBuffer(1, 1, this._ctx.sampleRate);
        const src = this._ctx.createBufferSource();
        src.buffer = silent;
        src.connect(this._ctx.destination);
        src.start(0);
      }

      if (fromGesture && !this._muted && !hasAudioSession && this._isIos) {
        this._ensureIosSilentAudioFallback();
      }

      this._notifyStateChange();
      return this.isRunning();
    } catch {
      return false;
    }
  }

  setMuted(muted) {
    this._muted = Boolean(muted);
    if (this._ctx && this._masterGain) {
      try {
        const now = this._ctx.currentTime;
        this._masterGain.gain.cancelScheduledValues(now);
        this._masterGain.gain.setTargetAtTime(this._muted ? 0 : 0.7, now, 0.012);
      } catch {
        // Ignore audio scheduling errors
      }
    }
    if (this._muted) {
      this._pauseIosSilentAudio();
    } else if (this._hasActivatedSilentEl && this._iosSilentAudio) {
      try {
        const p = this._iosSilentAudio.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {
        // Ignore
      }
    }
    this._notifyStateChange();
    return this._muted;
  }

  isMuted() {
    return this._muted;
  }

  toggleMute() {
    if (!this._ctx && this._muted) {
      this.unlock();
    }
    return this.setMuted(!this._muted);
  }

  getContext() {
    return this._ctx;
  }

  getBgmDestination() {
    return this._bgmGain || this._compressor;
  }

  getNoiseBuffer() {
    return this._noiseBuffer;
  }

  getBgmVolume() {
    return this._bgmVolume;
  }

  setBgmVolume(vol) {
    const v = Number.isFinite(vol) ? Math.max(0, Math.min(1, vol)) : this._bgmVolume;
    this._bgmVolume = v;
    if (this._ctx && this._bgmGain) {
      try {
        const now = this._ctx.currentTime;
        this._bgmGain.gain.cancelScheduledValues(now);
        this._bgmGain.gain.setTargetAtTime(v, now, 0.025);
      } catch {
        // Ignore audio scheduling errors
      }
    }
    return this._bgmVolume;
  }

  duckBgm(durationSec = 2.6, factor = 0.22) {
    if (!this._ctx || !this._bgmGain) return;
    try {
      const now = this._ctx.currentTime;
      const duckTarget = Math.max(0.001, this._bgmVolume * factor);
      this._bgmGain.gain.cancelScheduledValues(now);
      this._bgmGain.gain.setTargetAtTime(duckTarget, now, 0.04);
      if (this._duckTimer) {
        clearTimeout(this._duckTimer);
      }
      this._duckTimer = setTimeout(() => {
        this._duckTimer = null;
        if (this._ctx && this._bgmGain) {
          try {
            const t = this._ctx.currentTime;
            this._bgmGain.gain.cancelScheduledValues(t);
            this._bgmGain.gain.setTargetAtTime(this._bgmVolume, t, 0.25);
          } catch {
            // Ignore audio scheduling errors
          }
        }
      }, Math.max(200, Math.round(durationSec * 1000)));
    } catch {
      // Ignore audio scheduling errors
    }
  }

  _canPlay() {
    if (this._muted || !this._ctx || !this._compressor) return false;
    return this._ctx.state === 'running';
  }

  _createRetroNoiseBuffer(ctx, durationSec) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Slight sample-and-hold stepping mimics the crunchy NES LFSR noise channel.
    let hold = 0;
    for (let i = 0; i < length; i++) {
      if (i % 3 === 0) {
        hold = Math.random() * 2 - 1;
      }
      data[i] = hold;
    }
    return buffer;
  }

  _playTone({
    type = 'square',
    freq = 440,
    endFreq = null,
    startTime = null,
    duration = 0.1,
    volume = 0.18,
    attack = 0.004,
    detune = 0,
  }) {
    if (!this._canPlay()) return;
    try {
      const ctx = this._ctx;
      const t0 = startTime !== null ? Math.max(ctx.currentTime, startTime) : ctx.currentTime;
      const t1 = t0 + Math.max(0.015, duration);

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (detune) {
        osc.detune.setValueAtTime(detune, t0);
      }
      if (endFreq !== null && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t1);
      }

      const safeAttack = Math.min(attack, duration * 0.35);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(volume, t0 + safeAttack);
      gain.gain.exponentialRampToValueAtTime(0.0005, t1);

      osc.connect(gain);
      gain.connect(this._sfxGain || this._compressor);

      osc.start(t0);
      osc.stop(t1 + 0.015);
    } catch {
      // Silent no-op
    }
  }

  _playNoise({
    startTime = null,
    duration = 0.16,
    volume = 0.2,
    attack = 0.004,
    filterType = 'bandpass',
    filterFreq = 1800,
    endFilterFreq = null,
    q = 1.1,
  }) {
    if (!this._canPlay() || !this._noiseBuffer) return;
    try {
      const ctx = this._ctx;
      const t0 = startTime !== null ? Math.max(ctx.currentTime, startTime) : ctx.currentTime;
      const t1 = t0 + Math.max(0.02, duration);

      const src = ctx.createBufferSource();
      src.buffer = this._noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(Math.max(40, filterFreq), t0);
      filter.Q.setValueAtTime(q, t0);
      if (endFilterFreq !== null && endFilterFreq > 0) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFilterFreq), t1);
      }

      const safeAttack = Math.min(Math.max(0.002, attack), duration * 0.45);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(volume, t0 + safeAttack);
      gain.gain.exponentialRampToValueAtTime(0.0005, t1);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this._sfxGain || this._compressor);

      // Start at a random offset so repeated bursts sound fresh.
      const maxOffset = Math.max(0, this._noiseBuffer.duration - duration - 0.05);
      const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;

      src.start(t0, offset, duration + 0.02);
      src.stop(t1 + 0.02);
    } catch {
      // Silent no-op
    }
  }

  /**
   * Countdown second tick.
   * urgent = false: gentle retro clock blip (alternating tick/tock).
   * urgent = true: bright high-pitched arcade T-10s warning beep.
   */
  playTick(urgent = false) {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime;

    if (urgent) {
      this._playTone({
        type: 'square',
        freq: midiToFreq(84), // C6
        startTime: now,
        duration: 0.095,
        volume: 0.18,
        attack: 0.003,
      });
      this._playTone({
        type: 'triangle',
        freq: midiToFreq(91), // G6 subtle harmonic ping
        startTime: now,
        duration: 0.07,
        volume: 0.1,
        attack: 0.002,
      });
      return;
    }

    this._tickAlt = !this._tickAlt;
    const baseFreq = this._tickAlt ? 880 : 740;
    this._playTone({
      type: 'triangle',
      freq: baseFreq,
      endFreq: baseFreq * 0.78,
      startTime: now,
      duration: 0.04,
      volume: 0.13,
      attack: 0.002,
    });
    this._playTone({
      type: 'square',
      freq: baseFreq * 1.5,
      startTime: now,
      duration: 0.022,
      volume: 0.04,
      attack: 0.002,
    });
  }

  /**
   * Joyous ~2.6s 8-bit chiptune melody inspired by Auld Lang Syne + arcade victory fanfare.
   */
  playMidnightFanfare() {
    if (!this._canPlay()) return;
    this.duckBgm(2.7, 0.22);
    const now = this._ctx.currentTime + 0.02;

    // Lead melody: [midiNote, startOffsetSec, durationSec]
    const lead = [
      // "Should auld acquaintance be forgot..." in upbeat C major chiptune
      [67, 0.00, 0.15], // G4
      [72, 0.16, 0.24], // C5
      [72, 0.42, 0.12], // C5
      [76, 0.56, 0.22], // E5
      [74, 0.80, 0.22], // D5
      [72, 1.04, 0.12], // C5
      [74, 1.18, 0.16], // D5
      [76, 1.36, 0.16], // E5
      // Arcade victory climax flourish!
      [72, 1.54, 0.12], // C5
      [76, 1.66, 0.12], // E5
      [79, 1.78, 0.14], // G5
      [84, 1.94, 0.62], // C6 triumphant hold!
    ];

    for (const [midi, off, dur] of lead) {
      this._playTone({
        type: 'square',
        freq: midiToFreq(midi),
        startTime: now + off,
        duration: dur,
        volume: 0.17,
        attack: 0.005,
      });
    }

    // Harmony voice (3rds/5ths on key beats + final chord)
    const harmony = [
      [64, 0.16, 0.24], // E4
      [67, 0.56, 0.22], // G4
      [67, 0.80, 0.22], // G4
      [67, 1.36, 0.16], // G4
      [76, 1.94, 0.58], // E5
      [79, 1.94, 0.60], // G5
    ];

    for (const [midi, off, dur] of harmony) {
      this._playTone({
        type: 'square',
        freq: midiToFreq(midi),
        startTime: now + off,
        duration: dur,
        volume: 0.085,
        attack: 0.006,
        detune: 5,
      });
    }

    // Punchy NES triangle bassline
    const bass = [
      [48, 0.16, 0.22], // C3
      [55, 0.40, 0.14], // G3
      [48, 0.56, 0.22], // C3
      [55, 0.80, 0.22], // G3
      [50, 1.04, 0.14], // D3
      [55, 1.18, 0.16], // G3
      [52, 1.36, 0.16], // E3
      [48, 1.54, 0.12], // C3
      [55, 1.78, 0.14], // G3
      [48, 1.94, 0.60], // C3
    ];

    for (const [midi, off, dur] of bass) {
      this._playTone({
        type: 'triangle',
        freq: midiToFreq(midi),
        startTime: now + off,
        duration: dur,
        volume: 0.24,
        attack: 0.004,
      });
    }

    // Fast celebratory 8-bit sparkle arpeggio on the finale
    const sparkle = [72, 76, 79, 84, 88, 91, 96];
    sparkle.forEach((midi, idx) => {
      this._playTone({
        type: 'square',
        freq: midiToFreq(midi),
        startTime: now + 2.02 + idx * 0.055,
        duration: 0.12,
        volume: 0.09,
        attack: 0.002,
      });
    });

    // Crisp retro snare + crash hits
    const snares = [0.42, 0.80, 1.18, 1.54, 1.78];
    for (const off of snares) {
      this._playNoise({
        startTime: now + off,
        duration: 0.08,
        volume: 0.12,
        filterType: 'bandpass',
        filterFreq: 2400,
        q: 1.0,
      });
    }
    // Finale cymbal crash
    this._playNoise({
      startTime: now + 1.94,
      duration: 0.48,
      volume: 0.16,
      filterType: 'highpass',
      filterFreq: 3200,
      endFilterFreq: 1800,
      q: 0.8,
    });
  }

  /**
   * Ascending 8-bit arpeggio slide as the 8-bit face rises onto stage.
   */
  playFaceRise() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.01;

    // Warm rising triangle sweep underneath
    this._playTone({
      type: 'triangle',
      freq: midiToFreq(48), // C3
      endFreq: midiToFreq(72), // C5
      startTime: now,
      duration: 0.68,
      volume: 0.2,
      attack: 0.01,
    });

    // Climbing 8-bit major-7th / octave arpeggio
    const notes = [60, 64, 67, 71, 72, 76, 79, 84];
    notes.forEach((midi, i) => {
      const isLast = i === notes.length - 1;
      this._playTone({
        type: 'square',
        freq: midiToFreq(midi),
        startTime: now + i * 0.075,
        duration: isLast ? 0.26 : 0.085,
        volume: isLast ? 0.16 : 0.12,
        attack: 0.003,
      });
    });
  }

  /**
   * Punchy coin / power-up 2-note jump + sparkle chord for the 6 -> 7 hand flip!
   */
  playFlipSixToSeven() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.005;

    // Classic punchy 2-note coin jump (B5 -> E6)
    this._playTone({
      type: 'square',
      freq: midiToFreq(83), // B5
      startTime: now,
      duration: 0.075,
      volume: 0.18,
      attack: 0.002,
    });
    this._playTone({
      type: 'square',
      freq: midiToFreq(88), // E6
      startTime: now + 0.075,
      duration: 0.18,
      volume: 0.2,
      attack: 0.002,
    });

    // Triangle bass punch on the flip impact
    this._playTone({
      type: 'triangle',
      freq: midiToFreq(64), // E4
      endFreq: midiToFreq(52), // E3
      startTime: now + 0.075,
      duration: 0.14,
      volume: 0.22,
      attack: 0.003,
    });

    // Ascending 8-bit sparkle chord (E6 - G#6 - B6 - E7)
    const sparkle = [88, 92, 95, 100];
    sparkle.forEach((midi, i) => {
      this._playTone({
        type: 'square',
        freq: midiToFreq(midi),
        startTime: now + 0.16 + i * 0.045,
        duration: 0.18,
        volume: 0.1,
        attack: 0.002,
        detune: i % 2 === 0 ? 4 : -4,
      });
    });

    // Crisp shimmer noise dust
    this._playNoise({
      startTime: now + 0.16,
      duration: 0.16,
      volume: 0.09,
      filterType: 'highpass',
      filterFreq: 4800,
      q: 1.2,
    });
  }

  /**
   * Ascending 8-bit NES power-up blip while holding to charge a firework.
   * charge is clamped to 0..1; internally throttled (~95ms).
   */
  playChargeStep(charge = 0) {
    if (!this._canPlay()) return;

    const nowMs = performance.now();
    if (nowMs - this._lastChargeAt < 95) return;
    this._lastChargeAt = nowMs;

    const c = Number.isFinite(charge) ? Math.max(0, Math.min(1, charge)) : 0;
    const midi = 55 + c * 31; // G3 -> D6
    const freq = midiToFreq(midi);
    const now = this._ctx.currentTime;

    this._playTone({
      type: 'square',
      freq,
      endFreq: freq * (1.06 + c * 0.06),
      startTime: now,
      duration: 0.055 + c * 0.02,
      volume: 0.055 + c * 0.035,
      attack: 0.003,
    });

    // Soft triangle undertone adds retro power-up warmth as charge rises
    this._playTone({
      type: 'triangle',
      freq: freq * 0.5,
      endFreq: freq * 0.54,
      startTime: now,
      duration: 0.06 + c * 0.015,
      volume: 0.04 + c * 0.025,
      attack: 0.004,
    });
  }

  /**
   * Bright sparkling 3-note 8-bit "FULL POWER!" chime when charge hits 100%.
   */
  playChargeMax() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.005;

    // 3-note major triad sparkle (C6 -> E6 -> G6)
    const notes = [
      [84, 0.00, 0.075, 0.13],
      [88, 0.065, 0.08, 0.14],
      [91, 0.13, 0.22, 0.16],
    ];
    for (const [midi, off, dur, vol] of notes) {
      this._playTone({
        type: 'square',
        freq: midiToFreq(midi),
        startTime: now + off,
        duration: dur,
        volume: vol,
        attack: 0.002,
        detune: off > 0.1 ? 4 : 0,
      });
    }

    // Punchy octave triangle accent under the final note
    this._playTone({
      type: 'triangle',
      freq: midiToFreq(67), // G4
      endFreq: midiToFreq(79), // G5
      startTime: now + 0.13,
      duration: 0.16,
      volume: 0.14,
      attack: 0.003,
    });

    // Crisp shimmer noise dust on the max glint
    this._playNoise({
      startTime: now + 0.13,
      duration: 0.14,
      volume: 0.08,
      filterType: 'highpass',
      filterFreq: 5200,
      endFilterFreq: 3600,
      q: 1.2,
    });
  }

  /**
   * Cinematic 8-bit rocket launch SFX paired with scale-driven ascent speed.
   * Normal quick taps (scale <= 1.15): crisp subtle retro launch zip (~0.14s).
   * Bigger charged shells (scale > 1.15): punchy mortar thump + slow ascending
   * whistle / filtered LFSR whoosh stretched proportionally with duration.
   */
  playRocketLaunch(scale = 1, duration = 0.4) {
    if (!this._canPlay()) return;

    const s = Number.isFinite(scale) ? Math.max(1, Math.min(3, scale)) : 1;
    const d = Number.isFinite(duration) ? Math.max(0.18, Math.min(3.5, duration)) : 0.4;
    const now = this._ctx.currentTime + 0.004;

    if (s <= 1.15) {
      // Crisp, subtle retro launch zip for normal quick taps
      this._playTone({
        type: 'triangle',
        freq: 320 + Math.random() * 60,
        endFreq: 900 + Math.random() * 140,
        startTime: now,
        duration: 0.13,
        volume: 0.065,
        attack: 0.008,
      });
      this._playNoise({
        startTime: now,
        duration: 0.14,
        volume: 0.045,
        attack: 0.01,
        filterType: 'bandpass',
        filterFreq: 1400,
        endFilterFreq: 3200,
        q: 1.6,
      });
      return;
    }

    // Charged / Mega shell: mortar launch thump + stretched atmospheric whistle & whoosh
    const boost = Math.min(1, (s - 1) / 1.8);

    // 1. Punchy low retro 8-bit mortar thump (deeper & fuller as scale approaches 2.8)
    const mortarStart = 135 - boost * 32;
    const mortarEnd = Math.max(22, 34 - boost * 10);
    this._playTone({
      type: 'triangle',
      freq: mortarStart,
      endFreq: mortarEnd,
      startTime: now,
      duration: 0.14 + boost * 0.14,
      volume: Math.min(0.27, 0.16 + boost * 0.1),
      attack: 0.003,
    });
    this._playNoise({
      startTime: now,
      duration: 0.15 + boost * 0.12,
      volume: 0.10 + boost * 0.06,
      attack: 0.004,
      filterType: 'lowpass',
      filterFreq: 980 + boost * 260,
      endFilterFreq: 240,
      q: 1.2,
    });

    // 2. Atmospheric slow ascending 8-bit whistle + filtered LFSR whoosh
    // Fades out softly right before the dramatic apex hang.
    const sweepDur = Math.max(0.28, Math.min(d * 0.82, 1.55));
    const whooshAttack = Math.min(0.12, sweepDur * 0.2);

    this._playNoise({
      startTime: now + 0.02,
      duration: sweepDur,
      volume: 0.07 + boost * 0.04,
      attack: whooshAttack,
      filterType: 'bandpass',
      filterFreq: 480 + boost * 80,
      endFilterFreq: 2500 + boost * 900,
      q: 2.1,
    });

    this._playTone({
      type: 'triangle',
      freq: 260 - boost * 40,
      endFreq: 860 + boost * 360,
      startTime: now + 0.02,
      duration: sweepDur * 0.96,
      volume: 0.042 + boost * 0.025,
      attack: whooshAttack,
    });

    // Subtle harmonic shimmer climbing alongside the heavy shell
    this._playTone({
      type: 'square',
      freq: 390 - boost * 55,
      endFreq: 1180 + boost * 420,
      startTime: now + 0.03,
      duration: sweepDur * 0.9,
      volume: 0.016 + boost * 0.012,
      attack: Math.min(0.14, sweepDur * 0.25),
    });
  }

  /**
   * Randomized retro noise burst + low triangle thump for 8-bit firework explosions.
   * For scale > 1.2, deepens sub-bass boom, extends crackling LFSR tail, and
   * adds a celebratory high-pitched arcade sparkle cascade at scale >= 2.0.
   */
  playFireworkPop(scale = 1) {
    if (!this._canPlay()) return;

    const s = Number.isFinite(scale) ? Math.max(1, Math.min(3, scale)) : 1;
    const nowMs = performance.now();
    // Always let charged mega bursts (>= 1.6) through normal throttling
    const minGapMs = s >= 1.6 ? 18 : 45;
    if (nowMs - this._lastFireworkAt < minGapMs) return;
    this._lastFireworkAt = nowMs;

    const jitter = Math.random() * 0.018;
    const now = this._ctx.currentTime + jitter;

    if (s <= 1.2) {
      // Low 8-bit explosion thump
      const thumpStart = 140 + Math.random() * 75;
      this._playTone({
        type: 'triangle',
        freq: thumpStart,
        endFreq: 38 + Math.random() * 14,
        startTime: now,
        duration: 0.14 + Math.random() * 0.06,
        volume: 0.22,
        attack: 0.003,
      });

      // Crunchy LFSR noise burst sweeping down
      const burstDur = 0.2 + Math.random() * 0.15;
      this._playNoise({
        startTime: now,
        duration: burstDur,
        volume: 0.17 + Math.random() * 0.06,
        filterType: 'lowpass',
        filterFreq: 2200 + Math.random() * 1400,
        endFilterFreq: 260 + Math.random() * 200,
        q: 1.4,
      });

      // 2 tiny retro sparkle crackles after the pop
      for (let i = 0; i < 2; i++) {
        const crackleOffset = 0.05 + Math.random() * 0.14;
        this._playTone({
          type: 'square',
          freq: 1400 + Math.random() * 1600,
          startTime: now + crackleOffset,
          duration: 0.025,
          volume: 0.045,
          attack: 0.001,
        });
      }
      return;
    }

    // Charged / Mega firework scaling (s > 1.2 up to ~2.8+)
    const boost = Math.min(1, (s - 1) / 1.8);

    // Primary punchy triangle boom (lower pitch, longer sustain)
    const thumpStart = (140 - boost * 28) + Math.random() * 60;
    const thumpEnd = Math.max(24, (38 - boost * 12) + Math.random() * 10);
    this._playTone({
      type: 'triangle',
      freq: thumpStart,
      endFreq: thumpEnd,
      startTime: now,
      duration: 0.16 + boost * 0.24 + Math.random() * 0.06,
      volume: Math.min(0.32, 0.22 + boost * 0.09),
      attack: 0.003,
    });

    // Secondary deep sub-bass rumble layer
    this._playTone({
      type: 'triangle',
      freq: 82 + Math.random() * 18,
      endFreq: 24 + Math.random() * 6,
      startTime: now + 0.01,
      duration: 0.22 + boost * 0.28,
      volume: 0.13 + boost * 0.11,
      attack: 0.005,
    });

    // Richer, longer crackling LFSR noise tail
    const burstDur = 0.26 + boost * 0.42 + Math.random() * 0.14;
    this._playNoise({
      startTime: now,
      duration: burstDur,
      volume: Math.min(0.27, 0.18 + boost * 0.08),
      filterType: 'lowpass',
      filterFreq: 2200 + boost * 1200 + Math.random() * 900,
      endFilterFreq: 180 + Math.random() * 120,
      q: 1.3 + boost * 0.5,
    });

    // Scaled crackling ember pops in the tail
    const crackleCount = 2 + Math.round(boost * 5);
    for (let i = 0; i < crackleCount; i++) {
      const crackleOffset = 0.06 + (i / crackleCount) * (0.28 + boost * 0.34) + Math.random() * 0.07;
      this._playTone({
        type: 'square',
        freq: 1200 + Math.random() * 2000,
        startTime: now + crackleOffset,
        duration: 0.025 + Math.random() * 0.015,
        volume: 0.045 + boost * 0.02,
        attack: 0.001,
      });
    }

    // Celebratory high-pitched arcade sparkle cascade for mega bursts (scale >= 2.0)
    if (s >= 2.0) {
      const cascade = [88, 91, 95, 98, 100]; // E6 - G6 - B6 - D7 - E7
      cascade.forEach((midi, idx) => {
        this._playTone({
          type: 'square',
          freq: midiToFreq(midi),
          startTime: now + 0.09 + idx * 0.048,
          duration: idx === cascade.length - 1 ? 0.18 : 0.085,
          volume: 0.075 + (idx === cascade.length - 1 ? 0.025 : 0),
          attack: 0.002,
          detune: idx % 2 === 0 ? 5 : -5,
        });
      });

      this._playNoise({
        startTime: now + 0.12,
        duration: 0.34,
        volume: 0.085,
        filterType: 'highpass',
        filterFreq: 4600,
        endFilterFreq: 2600,
        q: 1.0,
      });
    }
  }

  /**
   * Cheerful 8-bit chiptune sleigh bell ("jingle-jingle-jingle!").
   * clicked = false: gentle distant pass bell (~0.35s), gain scaled by proximity [0.22..1].
   * clicked = true: fuller festive double-jingle + 3-note sleigh chime sparkle at full volume.
   */
  playSantaBell(clicked = false, proximity = 1) {
    if (!this._canPlay()) return;
    const isClick = Boolean(clicked);
    const prox = Math.max(0.22, Math.min(1, Number.isFinite(proximity) ? proximity : 1));
    const now = this._ctx.currentTime + 0.006;

    if (!isClick) {
      // Gentle distant 3-shake sleigh bell (~0.35s), proximity-attenuated in 360° sky mode
      const shakes = [0.00, 0.11, 0.22];
      shakes.forEach((off, i) => {
        const volScale = (i === 2 ? 0.85 : 1.0) * prox;

        // Crisp high-pass LFSR metallic jingle burst
        this._playNoise({
          startTime: now + off,
          duration: 0.075,
          volume: 0.055 * volScale,
          filterType: 'highpass',
          filterFreq: 5600 + i * 350,
          endFilterFreq: 4200,
          q: 2.2,
        });

        // High-register metallic bell partials (slightly detuned for shimmer)
        this._playTone({
          type: 'square',
          freq: midiToFreq(95 + (i % 2)), // B6 / C7 shimmer
          startTime: now + off,
          duration: 0.055,
          volume: 0.028 * volScale,
          attack: 0.002,
          detune: 11,
        });
        this._playTone({
          type: 'triangle',
          freq: midiToFreq(90), // F#6 metallic overtone
          startTime: now + off + 0.012,
          duration: 0.065,
          volume: 0.036 * volScale,
          attack: 0.002,
          detune: -9,
        });
      });
      return;
    }

    // Clicked Santa: fuller festive double-jingle!
    const doubleJingle = [0.00, 0.075, 0.15, 0.29, 0.365, 0.44];
    doubleJingle.forEach((off, i) => {
      const isSecond = i >= 3;
      const accent = (i % 3 === 0) ? 1.15 : 0.92;

      this._playNoise({
        startTime: now + off,
        duration: 0.09,
        volume: (isSecond ? 0.09 : 0.08) * accent,
        filterType: 'highpass',
        filterFreq: 5400 + (i % 3) * 520,
        endFilterFreq: 3900,
        q: 2.0,
      });

      this._playTone({
        type: 'square',
        freq: midiToFreq(isSecond ? 98 : 95), // D7 / B6
        startTime: now + off,
        duration: 0.055,
        volume: 0.048 * accent,
        attack: 0.002,
        detune: i % 2 === 0 ? 12 : -10,
      });
      this._playTone({
        type: 'triangle',
        freq: midiToFreq(90 + (i % 3) * 2), // F#6 / G#6 / A#6 sparkle
        startTime: now + off + 0.01,
        duration: 0.07,
        volume: 0.055 * accent,
        attack: 0.002,
        detune: -7,
      });
    });

    // Cheerful 3-note 8-bit sleigh chime sparkle (D6 -> F#6 -> A6)
    const chime = [
      [86, 0.16, 0.09, 0.10],
      [90, 0.24, 0.09, 0.11],
      [93, 0.32, 0.26, 0.13],
    ];
    for (const [midi, off, dur, vol] of chime) {
      this._playTone({
        type: 'square',
        freq: midiToFreq(midi),
        startTime: now + off,
        duration: dur,
        volume: vol,
        attack: 0.002,
        detune: 4,
      });
      this._playTone({
        type: 'triangle',
        freq: midiToFreq(midi - 12),
        startTime: now + off,
        duration: dur * 0.9,
        volume: vol * 0.7,
        attack: 0.003,
      });
    }
  }

  /**
   * Crisp low-volume RPG typewriter text blip.
   */
  playTypeBlip() {
    if (!this._canPlay()) return;

    const nowMs = performance.now();
    if (nowMs - this._lastBlipAt < 32) return;
    this._lastBlipAt = nowMs;

    // Subtle pentatonic pitch step so dialogue sounds lively like a classic RPG
    const pitches = [523.25, 587.33, 659.25, 587.33, 698.46, 659.25];
    const freq = pitches[this._blipStep % pitches.length];
    this._blipStep += 1;

    this._playTone({
      type: 'square',
      freq,
      endFreq: freq * 0.94,
      startTime: this._ctx.currentTime,
      duration: 0.024,
      volume: 0.055,
      attack: 0.002,
    });
  }

  /**
   * Classic 8-bit ba-dum-tss + cheeky victorious chime!
   */
  playPunchline() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.01;

    // "Ba" (high tom + subtle rim tap)
    this._playTone({
      type: 'triangle',
      freq: 230,
      endFreq: 120,
      startTime: now,
      duration: 0.095,
      volume: 0.24,
      attack: 0.002,
    });
    this._playNoise({
      startTime: now,
      duration: 0.04,
      volume: 0.1,
      filterType: 'bandpass',
      filterFreq: 1800,
      q: 1.5,
    });

    // "Dum" (low tom + snare snap)
    this._playTone({
      type: 'triangle',
      freq: 165,
      endFreq: 78,
      startTime: now + 0.14,
      duration: 0.12,
      volume: 0.26,
      attack: 0.002,
    });
    this._playNoise({
      startTime: now + 0.14,
      duration: 0.065,
      volume: 0.13,
      filterType: 'bandpass',
      filterFreq: 1500,
      q: 1.1,
    });

    // "Tss!" (crisp 8-bit hi-hat / crash)
    this._playNoise({
      startTime: now + 0.29,
      duration: 0.24,
      volume: 0.16,
      filterType: 'highpass',
      filterFreq: 4200,
      endFilterFreq: 2800,
      q: 0.9,
    });

    // Cheeky 3-note 8-bit chime right on the "tss"
    const chime = [
      [76, 0.30, 0.08], // E5
      [79, 0.37, 0.08], // G5
      [84, 0.44, 0.22], // C6
    ];
    for (const [midi, off, dur] of chime) {
      this._playTone({
        type: 'square',
        freq: midiToFreq(midi),
        startTime: now + off,
        duration: dur,
        volume: 0.11,
        attack: 0.002,
      });
    }
  }

  /**
   * Warm holiday carillon bell chime (layered metallic square+triangle partials at C6/E6/G6)
   * for clicking the Giant Christmas Tree or Town Clock Tower Bell.
   */
  playTownBell() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.006;

    const partials = [
      { midi: 84, off: 0.0, dur: 0.65, vol: 0.14, type: 'triangle', detune: 0 }, // C6
      { midi: 88, off: 0.015, dur: 0.56, vol: 0.09, type: 'square', detune: 6 }, // E6
      { midi: 91, off: 0.03, dur: 0.5, vol: 0.085, type: 'triangle', detune: -5 }, // G6
      { midi: 96, off: 0.045, dur: 0.42, vol: 0.055, type: 'square', detune: 9 }, // C7 shimmer
      // Echo second ding
      { midi: 84, off: 0.24, dur: 0.55, vol: 0.1, type: 'triangle', detune: -4 },
      { midi: 91, off: 0.26, dur: 0.48, vol: 0.065, type: 'square', detune: 5 },
    ];
    for (const p of partials) {
      this._playTone({
        type: p.type,
        freq: midiToFreq(p.midi),
        startTime: now + p.off,
        duration: p.dur,
        volume: p.vol,
        attack: 0.003,
        detune: p.detune,
      });
    }

    this._playNoise({
      startTime: now,
      duration: 0.18,
      volume: 0.065,
      filterType: 'highpass',
      filterFreq: 5200,
      endFilterFreq: 3400,
      q: 1.8,
    });
  }

  /**
   * Playful quick 8-bit whistle-swoop upward for snowman snowball throws.
   */
  playSnowballThrow() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.004;

    this._playTone({
      type: 'triangle',
      freq: 360,
      endFreq: 980,
      startTime: now,
      duration: 0.11,
      volume: 0.13,
      attack: 0.006,
    });
    this._playNoise({
      startTime: now,
      duration: 0.095,
      volume: 0.06,
      attack: 0.008,
      filterType: 'bandpass',
      filterFreq: 1800,
      endFilterFreq: 3800,
      q: 1.6,
    });
  }

  /**
   * Soft crunchy 8-bit snow-puff + tiny descending pop when a snowball lands.
   */
  playSnowballSplat() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.004;

    this._playNoise({
      startTime: now,
      duration: 0.13,
      volume: 0.12,
      attack: 0.004,
      filterType: 'bandpass',
      filterFreq: 2100,
      endFilterFreq: 700,
      q: 1.0,
    });
    this._playTone({
      type: 'triangle',
      freq: 320,
      endFreq: 110,
      startTime: now,
      duration: 0.085,
      volume: 0.12,
      attack: 0.003,
    });
  }

  /**
   * Bright festive 4-note 8-bit joy chord / crowd cheer (C5-E5-G5-C6 arpeggio + sparkle noise)
   * for clicking carolers, villagers, or the 2027 banner.
   */
  playTownCheer() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.006;

    const notes = [
      [72, 0.0, 0.11, 0.12], // C5
      [76, 0.065, 0.11, 0.13], // E5
      [79, 0.13, 0.12, 0.14], // G5
      [84, 0.195, 0.34, 0.16], // C6
    ];
    for (const [midi, off, dur, vol] of notes) {
      this._playTone({
        type: 'square',
        freq: midiToFreq(midi),
        startTime: now + off,
        duration: dur,
        volume: vol,
        attack: 0.003,
        detune: off > 0.1 ? 4 : -3,
      });
      this._playTone({
        type: 'triangle',
        freq: midiToFreq(midi - 12),
        startTime: now + off,
        duration: dur * 0.9,
        volume: vol * 0.72,
        attack: 0.004,
      });
    }

    this._playNoise({
      startTime: now + 0.14,
      duration: 0.28,
      volume: 0.075,
      attack: 0.025,
      filterType: 'bandpass',
      filterFreq: 3400,
      endFilterFreq: 4800,
      q: 0.9,
    });
  }

  /**
   * Bright ascending 4-note 8-bit achievement / stamp fanfare.
   */
  playAchievementChime() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.006;

    const melody = [
      [79, 0.0, 0.085, 0.13], // G5
      [83, 0.075, 0.085, 0.135], // B5
      [86, 0.15, 0.095, 0.145], // D6
      [91, 0.23, 0.34, 0.16], // G6
    ];
    for (const [midi, off, dur, vol] of melody) {
      this._playTone({
        type: 'square',
        freq: midiToFreq(midi),
        startTime: now + off,
        duration: dur,
        volume: vol,
        attack: 0.002,
        detune: off >= 0.2 ? 5 : 0,
      });
      this._playTone({
        type: 'triangle',
        freq: midiToFreq(midi - 12),
        startTime: now + off,
        duration: dur * 0.92,
        volume: vol * 0.68,
        attack: 0.003,
      });
    }

    this._playNoise({
      startTime: now + 0.22,
      duration: 0.2,
      volume: 0.075,
      filterType: 'highpass',
      filterFreq: 5000,
      endFilterFreq: 3400,
      q: 1.3,
    });
  }

  /**
   * Snappy wrapping-paper tear followed by a rising 8-bit Advent treasure chime.
   */
  playGiftUnwrap() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.004;

    // Paper tear swoosh
    this._playNoise({
      startTime: now,
      duration: 0.14,
      volume: 0.14,
      attack: 0.008,
      filterType: 'bandpass',
      filterFreq: 1600,
      endFilterFreq: 4200,
      q: 1.4,
    });
    this._playNoise({
      startTime: now + 0.09,
      duration: 0.11,
      volume: 0.1,
      attack: 0.004,
      filterType: 'highpass',
      filterFreq: 3800,
      endFilterFreq: 2400,
      q: 1.0,
    });

    // Magical rising reward triad
    const notes = [72, 76, 79, 83, 84]; // C5 E5 G5 B5 C6
    notes.forEach((midi, i) => {
      const last = i === notes.length - 1;
      this._playTone({
        type: 'square',
        freq: midiToFreq(midi),
        startTime: now + 0.13 + i * 0.058,
        duration: last ? 0.3 : 0.085,
        volume: last ? 0.15 : 0.11,
        attack: 0.002,
        detune: i % 2 === 0 ? 4 : -4,
      });
    });

    this._playTone({
      type: 'triangle',
      freq: midiToFreq(60),
      endFreq: midiToFreq(72),
      startTime: now + 0.13,
      duration: 0.32,
      volume: 0.15,
      attack: 0.006,
    });
  }

  /**
   * Joyful double-coin arcade pop for catching a parachuting Santa gift.
   */
  playGiftCatch() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.004;

    this._playTone({
      type: 'square',
      freq: midiToFreq(88), // E6
      startTime: now,
      duration: 0.065,
      volume: 0.15,
      attack: 0.002,
    });
    this._playTone({
      type: 'square',
      freq: midiToFreq(93), // A6
      startTime: now + 0.062,
      duration: 0.2,
      volume: 0.16,
      attack: 0.002,
      detune: 5,
    });
    this._playTone({
      type: 'triangle',
      freq: midiToFreq(76), // E5
      endFreq: midiToFreq(81), // A5
      startTime: now + 0.02,
      duration: 0.16,
      volume: 0.15,
      attack: 0.003,
    });
    this._playNoise({
      startTime: now + 0.065,
      duration: 0.11,
      volume: 0.07,
      filterType: 'highpass',
      filterFreq: 5200,
      q: 1.5,
    });
  }

  /**
   * Short crisp filtered white-noise crunch + tiny playful upward square bloop (~90ms)
   * when shoveling snowdrifts.
   */
  playSnowScoop() {
    if (!this._canPlay()) return;

    const nowMs = performance.now();
    if (nowMs - this._lastSnowScoopAt < 55) return;
    this._lastSnowScoopAt = nowMs;

    const now = this._ctx.currentTime + 0.002;
    const jitter = (Math.random() - 0.5) * 70;

    // Crisp filtered white-noise snow crunch (~85ms)
    this._playNoise({
      startTime: now,
      duration: 0.085,
      volume: 0.145,
      attack: 0.004,
      filterType: 'bandpass',
      filterFreq: 2350 + jitter * 3,
      endFilterFreq: 1050,
      q: 1.3,
    });

    // Tiny playful upward 8-bit square bloop (~70ms, finishes within ~90ms)
    this._playTone({
      type: 'square',
      freq: 420 + jitter,
      endFreq: 740 + jitter * 1.2,
      startTime: now + 0.018,
      duration: 0.07,
      volume: 0.085,
      attack: 0.003,
    });
  }

  /**
   * Cheerful 4-note festive arcade arpeggio (C5 -> E5 -> G5 -> C6)
   * when building a snowman from scooped snow.
   */
  playSnowmanBuilt() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.005;

    const notes = [
      [72, 0.0, 0.085, 0.135], // C5
      [76, 0.072, 0.085, 0.14], // E5
      [79, 0.144, 0.095, 0.15], // G5
      [84, 0.218, 0.3, 0.17], // C6
    ];

    for (const [midi, off, dur, vol] of notes) {
      this._playTone({
        type: 'square',
        freq: midiToFreq(midi),
        startTime: now + off,
        duration: dur,
        volume: vol,
        attack: 0.002,
        detune: off >= 0.2 ? 5 : 0,
      });
      this._playTone({
        type: 'triangle',
        freq: midiToFreq(midi - 12),
        startTime: now + off,
        duration: dur * 0.9,
        volume: vol * 0.72,
        attack: 0.003,
      });
    }

    // Light frosty sparkle shimmer on the triumphant C6 landing
    this._playNoise({
      startTime: now + 0.21,
      duration: 0.16,
      volume: 0.065,
      attack: 0.004,
      filterType: 'highpass',
      filterFreq: 5200,
      endFilterFreq: 3600,
      q: 1.4,
    });
  }

  /**
   * Sparkling 2-note coin/star chime (B5 -> E6) when uncovering a buried star/ornament.
   */
  playSnowTreasure() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.004;

    // Classic sparkling 2-note coin/star chime: B5 -> E6
    this._playTone({
      type: 'square',
      freq: midiToFreq(83), // B5
      startTime: now,
      duration: 0.075,
      volume: 0.155,
      attack: 0.002,
    });
    this._playTone({
      type: 'square',
      freq: midiToFreq(88), // E6
      startTime: now + 0.072,
      duration: 0.24,
      volume: 0.17,
      attack: 0.002,
      detune: 5,
    });

    // Shimmering harmonic sparkle overtone
    this._playTone({
      type: 'triangle',
      freq: midiToFreq(95), // B6
      startTime: now + 0.072,
      duration: 0.2,
      volume: 0.095,
      attack: 0.002,
      detune: -4,
    });

    // Crisp icy star glint noise
    this._playNoise({
      startTime: now + 0.07,
      duration: 0.13,
      volume: 0.07,
      attack: 0.003,
      filterType: 'highpass',
      filterFreq: 5400,
      endFilterFreq: 3800,
      q: 1.6,
    });
  }

  /**
   * Nostalgic 2-blast Holiday Express steam train whistle + soft steam chuff.
   */
  playTrainWhistle() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.006;

    const chord = [65, 69, 72]; // F4 - A4 - C5 warm train chord
    const blasts = [
      { off: 0.0, dur: 0.2 },
      { off: 0.25, dur: 0.34 },
    ];
    for (const blast of blasts) {
      chord.forEach((midi, idx) => {
        this._playTone({
          type: idx === 1 ? 'triangle' : 'square',
          freq: midiToFreq(midi),
          endFreq: midiToFreq(midi) * 0.985,
          startTime: now + blast.off,
          duration: blast.dur,
          volume: idx === 0 ? 0.08 : idx === 1 ? 0.1 : 0.06,
          attack: 0.018,
          detune: idx === 2 ? 7 : idx === 0 ? -5 : 0,
        });
      });
    }

    // Soft steam puff noise
    this._playNoise({
      startTime: now + 0.02,
      duration: 0.18,
      volume: 0.065,
      attack: 0.02,
      filterType: 'bandpass',
      filterFreq: 1900,
      endFilterFreq: 1100,
      q: 1.1,
    });
    this._playNoise({
      startTime: now + 0.32,
      duration: 0.26,
      volume: 0.07,
      attack: 0.025,
      filterType: 'bandpass',
      filterFreq: 2100,
      endFilterFreq: 950,
      q: 1.0,
    });
  }

  /**
   * Airy rising shimmer chime as a 2027 wish lantern floats skyward.
   */
  playLanternRelease() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.006;

    this._playTone({
      type: 'triangle',
      freq: midiToFreq(55), // G3
      endFreq: midiToFreq(79), // G5
      startTime: now,
      duration: 0.52,
      volume: 0.11,
      attack: 0.05,
    });

    const chime = [76, 79, 84, 88]; // E5 G5 C6 E6
    chime.forEach((midi, i) => {
      this._playTone({
        type: 'triangle',
        freq: midiToFreq(midi),
        startTime: now + 0.08 + i * 0.09,
        duration: 0.36,
        volume: 0.085,
        attack: 0.012,
        detune: i % 2 === 0 ? 4 : -4,
      });
    });

    this._playNoise({
      startTime: now,
      duration: 0.45,
      volume: 0.045,
      attack: 0.08,
      filterType: 'bandpass',
      filterFreq: 1600,
      endFilterFreq: 3600,
      q: 1.8,
    });
  }

  /**
   * Crisp retro camera shutter click + tiny Polaroid chime ping for postcard captures.
   */
  playSnapshotShutter() {
    if (!this._canPlay()) return;
    const now = this._ctx.currentTime + 0.003;

    // Two-stage mechanical shutter click
    this._playNoise({
      startTime: now,
      duration: 0.045,
      volume: 0.18,
      attack: 0.002,
      filterType: 'bandpass',
      filterFreq: 2800,
      endFilterFreq: 1200,
      q: 1.5,
    });
    this._playNoise({
      startTime: now + 0.06,
      duration: 0.055,
      volume: 0.14,
      attack: 0.002,
      filterType: 'highpass',
      filterFreq: 2400,
      endFilterFreq: 1500,
      q: 1.2,
    });
    this._playTone({
      type: 'triangle',
      freq: 1180,
      endFreq: 420,
      startTime: now,
      duration: 0.035,
      volume: 0.11,
      attack: 0.001,
    });

    // Subtle confirm flash ping
    this._playTone({
      type: 'square',
      freq: midiToFreq(88), // E6
      startTime: now + 0.14,
      duration: 0.11,
      volume: 0.075,
      attack: 0.002,
    });
  }
}
