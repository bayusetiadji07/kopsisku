export type BgmTheme = 'school' | 'wholesale';

const BGM_URLS: Record<BgmTheme, string> = {
  school: '/audio/bgm_school.wav',
  wholesale: '/audio/bgm_wholesale.wav',
};

class SoundManager {
  private ctx: AudioContext | null = null;
  private unlockListenersBound = false;
  public enabled = true;

  // Dedicated BGM Web Audio graph
  private bgmMasterGain: GainNode | null = null;
  private bgmVolume = 0.6;
  private bgmTheme: BgmTheme = 'school';
  private bgmShouldPlay = false;

  // Decoded AudioBuffer cache + active looping source node
  private bgmBuffers: Partial<Record<BgmTheme, AudioBuffer>> = {};
  private bgmLoading: Partial<Record<BgmTheme, Promise<AudioBuffer | null>>> = {};
  private activeBgmNode: {
    theme: BgmTheme;
    source: AudioBufferSourceNode;
    fadeGain: GainNode;
  } | null = null;

  // Fallback procedural sequencer while buffer decodes
  private bgmFallbackTimer: number | null = null;
  private bgmStep = 0;

  constructor() {
    this.bindUnlockListeners();
  }

  private bindUnlockListeners() {
    if (typeof window === 'undefined' || this.unlockListenersBound) return;
    this.unlockListenersBound = true;

    const unlockHandler = () => {
      this.unlock();
    };

    window.addEventListener('pointerdown', unlockHandler, {
      capture: true,
      passive: true,
    });
    window.addEventListener('touchstart', unlockHandler, {
      capture: true,
      passive: true,
    });
    window.addEventListener('keydown', unlockHandler, {
      capture: true,
      passive: true,
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.syncMasterGain();
      });
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && !this.bgmMasterGain) {
      this.bgmMasterGain = this.ctx.createGain();
      this.bgmMasterGain.gain.setValueAtTime(
        this.getEffectiveBgmGain(),
        this.ctx.currentTime
      );
      this.bgmMasterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private getEffectiveBgmGain(): number {
    if (!this.enabled) return 0;
    if (typeof document !== 'undefined' && document.hidden) return 0;
    return Math.max(0, Math.min(1, this.bgmVolume)) * 0.55;
  }

  private syncMasterGain() {
    const ctx = this.ctx;
    if (!ctx || !this.bgmMasterGain) return;
    try {
      this.bgmMasterGain.gain.setTargetAtTime(
        this.getEffectiveBgmGain(),
        ctx.currentTime,
        0.04
      );
    } catch {
      // Ignore audio ramp errors
    }
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.preloadAllBgm();

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          this.syncMasterGain();
          if (this.bgmShouldPlay && this.enabled) {
            this.ensureBgmPlaying();
          }
        })
        .catch(() => {});
    } else if (ctx.state === 'running' && this.bgmShouldPlay && this.enabled) {
      this.ensureBgmPlaying();
    }
  }

  private preloadAllBgm() {
    void this.loadBgmBuffer('school');
    void this.loadBgmBuffer('wholesale');
  }

  private loadBgmBuffer(theme: BgmTheme): Promise<AudioBuffer | null> {
    if (this.bgmBuffers[theme]) {
      return Promise.resolve(this.bgmBuffers[theme]!);
    }
    if (this.bgmLoading[theme]) {
      return this.bgmLoading[theme]!;
    }
    const ctx = this.ensureContext();
    if (!ctx || typeof fetch === 'undefined') {
      return Promise.resolve(null);
    }

    const promise = fetch(BGM_URLS[theme])
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        this.bgmBuffers[theme] = decoded;
        if (
          this.bgmShouldPlay &&
          this.enabled &&
          this.bgmTheme === theme &&
          (!this.activeBgmNode || this.activeBgmNode.theme !== theme) &&
          ctx.state === 'running'
        ) {
          this.playBufferLoop(theme);
        }
        return decoded;
      })
      .catch(() => null);

    this.bgmLoading[theme] = promise;
    return promise;
  }

  private withReadyContext(fn: (ctx: AudioContext) => void) {
    if (!this.enabled || typeof window === 'undefined') return;
    this.unlock();
    const ctx = this.ctx;
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (this.enabled) fn(ctx);
        })
        .catch(() => {});
    } else {
      fn(ctx);
    }
  }

  public startBgm(theme: BgmTheme = 'school') {
    this.bgmTheme = theme;
    this.bgmShouldPlay = true;
    this.unlock();
    if (!this.enabled) return;
    const ctx = this.ctx;
    if (ctx && ctx.state === 'running') {
      this.ensureBgmPlaying();
    }
  }

  public setBgmTheme(theme: BgmTheme) {
    if (this.bgmTheme === theme && this.activeBgmNode?.theme === theme) {
      return;
    }
    this.bgmTheme = theme;
    this.bgmStep = 0;
    if (this.bgmShouldPlay && this.enabled && this.ctx?.state === 'running') {
      this.ensureBgmPlaying();
    }
  }

  public stopBgm() {
    this.bgmShouldPlay = false;
    this.stopBufferLoop(0.18);
    this.clearFallbackTimer();
  }

  public setBgmVolume(volume: number) {
    this.bgmVolume = Math.max(0, Math.min(1, volume));
    this.syncMasterGain();
  }

  public getBgmVolume(): number {
    return this.bgmVolume;
  }

  public setEnabled(next: boolean) {
    this.enabled = next;
    this.syncMasterGain();
    if (!next) {
      this.stopBufferLoop(0.12);
      this.clearFallbackTimer();
    } else {
      this.unlock();
      if (this.bgmShouldPlay && this.ctx?.state === 'running') {
        this.ensureBgmPlaying();
      }
    }
  }

  private ensureBgmPlaying() {
    if (!this.enabled || !this.bgmShouldPlay) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const buffer = this.bgmBuffers[this.bgmTheme];
    if (buffer) {
      this.playBufferLoop(this.bgmTheme);
      return;
    }

    // Start procedural fallback until AudioBuffer finishes fetching/decoding
    if (this.bgmFallbackTimer === null && !this.activeBgmNode) {
      this.beginFallbackLoop();
    }
    void this.loadBgmBuffer(this.bgmTheme);
  }

  private playBufferLoop(theme: BgmTheme) {
    const ctx = this.ctx;
    const buffer = this.bgmBuffers[theme];
    if (!ctx || !buffer || !this.bgmMasterGain) return;

    if (this.activeBgmNode?.theme === theme) {
      this.clearFallbackTimer();
      return;
    }

    // Stop fallback cleanly
    this.clearFallbackTimer();

    // Crossfade out previous loop node
    this.stopBufferLoop(0.35);

    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const fadeGain = ctx.createGain();
    fadeGain.gain.setValueAtTime(0.0001, now);
    fadeGain.gain.linearRampToValueAtTime(1.0, now + 0.35);

    source.connect(fadeGain);
    fadeGain.connect(this.bgmMasterGain);
    source.start(now);

    this.activeBgmNode = { theme, source, fadeGain };
  }

  private stopBufferLoop(fadeSec = 0.25) {
    const current = this.activeBgmNode;
    if (!current || !this.ctx) return;
    this.activeBgmNode = null;

    const now = this.ctx.currentTime;
    try {
      current.fadeGain.gain.cancelScheduledValues(now);
      current.fadeGain.gain.setValueAtTime(
        Math.max(0.0001, current.fadeGain.gain.value),
        now
      );
      current.fadeGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      current.source.stop(now + fadeSec + 0.03);
    } catch {
      try {
        current.source.stop();
      } catch {
        // Ignore already stopped
      }
    }
  }

  private clearFallbackTimer() {
    if (this.bgmFallbackTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmFallbackTimer);
      this.bgmFallbackTimer = null;
    }
  }

  private beginFallbackLoop() {
    if (typeof window === 'undefined' || this.bgmFallbackTimer !== null) return;
    this.tickFallbackStep();
    this.bgmFallbackTimer = window.setInterval(() => {
      this.tickFallbackStep();
    }, 280);
  }

  private tickFallbackStep() {
    if (!this.enabled || !this.bgmShouldPlay || this.activeBgmNode) {
      this.clearFallbackTimer();
      return;
    }
    if (typeof document !== 'undefined' && document.hidden) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.bgmMasterGain) return;

    const schoolMelody = [
      523.25, 0, 659.25, 587.33, 523.25, 0, 392.0, 0,
      440.0, 523.25, 587.33, 0, 659.25, 587.33, 523.25, 0,
      698.46, 0, 659.25, 587.33, 523.25, 0, 440.0, 0,
      392.0, 440.0, 523.25, 587.33, 523.25, 0, 0, 0,
    ];
    const wholesaleMelody = [
      587.33, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0,
      440.0, 523.25, 587.33, 659.25, 587.33, 0, 440.0, 0,
      523.25, 587.33, 659.25, 0, 783.99, 659.25, 587.33, 0,
      523.25, 440.0, 392.0, 440.0, 523.25, 0, 0, 0,
    ];

    const melody =
      this.bgmTheme === 'school' ? schoolMelody : wholesaleMelody;
    const freq = melody[this.bgmStep % melody.length];
    this.bgmStep += 1;
    if (!freq) return;

    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.bgmMasterGain);
      osc.start(now);
      osc.stop(now + 0.26);
    } catch {
      // Ignore
    }
  }

  private rainGain: GainNode | null = null;

  /** 0 silent, 1 a downpour. Called every frame, so it only nudges a level. */
  public setRain(amount: number) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || (!this.rainGain && amount < 0.02)) return;
    if (!this.rainGain) {
      // Two seconds of noise, softened: a steady patter with no beat to it
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i++) {
        last = last * 0.72 + (Math.random() * 2 - 1) * 0.28;
        data[i] = last + (Math.random() < 0.0016 ? (Math.random() - 0.5) * 0.9 : 0);
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2600;
      this.rainGain = ctx.createGain();
      this.rainGain.gain.value = 0;
      source.connect(filter).connect(this.rainGain).connect(ctx.destination);
      source.start();
    }
    const on = this.enabled && !document.hidden;
    this.rainGain.gain.setTargetAtTime(on ? amount * 0.26 : 0, ctx.currentTime, 0.25);
  }

  public playBlip(freq = 540, duration = 0.06, volume = 0.15) {
    this.withReadyContext((ctx) => {
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.01);
      } catch {
        // Ignore audio errors
      }
    });
  }

  public playTypeTick() {
    this.playBlip(480 + Math.random() * 80, 0.032, 0.055);
  }

  public playFootstep() {
    this.withReadyContext((ctx) => {
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(260 + Math.random() * 40, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.055);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.13, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.065);
      } catch {
        // Ignore
      }
    });
  }

  public playCoin() {
    this.withReadyContext((ctx) => {
      try {
        const now = ctx.currentTime;
        const tones = [
          { f: 987.77, t: 0, d: 0.09 },
          { f: 1318.51, t: 0.075, d: 0.25 },
        ];
        for (const tone of tones) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(tone.f, now + tone.t);
          gain.gain.setValueAtTime(0.001, now + tone.t);
          gain.gain.linearRampToValueAtTime(0.22, now + tone.t + 0.008);
          gain.gain.exponentialRampToValueAtTime(
            0.001,
            now + tone.t + tone.d
          );
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + tone.t);
          osc.stop(now + tone.t + tone.d + 0.015);
        }
      } catch {
        // Ignore
      }
    });
  }

  public playNotification() {
    this.withReadyContext((ctx) => {
      try {
        const now = ctx.currentTime;
        const notes = [587.33, 783.99, 987.77];
        notes.forEach((n, idx) => {
          const start = now + idx * 0.075;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(n, start);
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.linearRampToValueAtTime(0.18, start + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.15);
        });
      } catch {
        // Ignore
      }
    });
  }

  public playSuccess() {
    this.withReadyContext((ctx) => {
      try {
        const now = ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((n, idx) => {
          const start = now + idx * 0.075;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(n, start);
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.linearRampToValueAtTime(0.2, start + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.17);
        });
      } catch {
        // Ignore
      }
    });
  }

  public playError() {
    this.withReadyContext((ctx) => {
      try {
        const now = ctx.currentTime;
        const notes = [
          { f: 260, t: 0, d: 0.12 },
          { f: 195, t: 0.11, d: 0.18 },
        ];
        for (const n of notes) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(n.f, now + n.t);
          gain.gain.setValueAtTime(0.001, now + n.t);
          gain.gain.linearRampToValueAtTime(0.14, now + n.t + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + n.t);
          osc.stop(now + n.t + n.d + 0.015);
        }
      } catch {
        // Ignore
      }
    });
  }

  public playPortal() {
    this.withReadyContext((ctx) => {
      try {
        const now = ctx.currentTime;
        const notes = [
          { f: 392, t: 0, d: 0.09 },
          { f: 587.33, t: 0.06, d: 0.12 },
        ];
        for (const n of notes) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(n.f, now + n.t);
          gain.gain.setValueAtTime(0.001, now + n.t);
          gain.gain.linearRampToValueAtTime(0.18, now + n.t + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + n.t);
          osc.stop(now + n.t + n.d + 0.015);
        }
      } catch {
        // Ignore
      }
    });
  }

  public playPriceBoardOpen() {
    this.withReadyContext((ctx) => {
      try {
        const now = ctx.currentTime;
        const knock = ctx.createOscillator();
        const knockGain = ctx.createGain();
        knock.type = 'triangle';
        knock.frequency.setValueAtTime(220, now);
        knock.frequency.exponentialRampToValueAtTime(140, now + 0.05);
        knockGain.gain.setValueAtTime(0.001, now);
        knockGain.gain.linearRampToValueAtTime(0.2, now + 0.006);
        knockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        knock.connect(knockGain);
        knockGain.connect(ctx.destination);
        knock.start(now);
        knock.stop(now + 0.08);

        const chime = [
          { f: 523.25, t: 0.05, d: 0.1 },
          { f: 659.25, t: 0.11, d: 0.16 },
        ];
        for (const c of chime) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(c.f, now + c.t);
          gain.gain.setValueAtTime(0.001, now + c.t);
          gain.gain.linearRampToValueAtTime(0.14, now + c.t + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.001, now + c.t + c.d);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + c.t);
          osc.stop(now + c.t + c.d + 0.015);
        }
      } catch {
        // Ignore
      }
    });
  }

  public playPriceBoardClose() {
    this.playBlip(340, 0.06, 0.11);
  }
}

export const soundFX = new SoundManager();
