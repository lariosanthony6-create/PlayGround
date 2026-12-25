/* ============================================================
   NEON RONIN — procedural Web Audio engine (zero assets)
   ============================================================ */
'use strict';

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxBus = null;
    this.musicBus = null;
    this.noiseBuf = null;
    this.muted = false;
    this.volume = 0.85;
    this.lastPlay = {};
    this.loops = {};
    this.musicMode = 'menu';
    this.musicStep = 0;
    this.nextNote = 0;
    this.stepDur = 60 / 116 / 4;
    this.ready = false;
    try { this.muted = localStorage.getItem('nr_muted') === '1'; } catch (e) { /* ignore */ }
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      const ctx = this.ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 22; comp.ratio.value = 7; comp.attack.value = 0.003; comp.release.value = 0.22;
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.master.connect(comp); comp.connect(ctx.destination);
      this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = 0.72; this.sfxBus.connect(this.master);
      this.musicBus = ctx.createGain(); this.musicBus.gain.value = 0.34; this.musicBus.connect(this.master);
      // shared white-noise buffer
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      this._buildLoops();
      this.ready = true;
      this.nextNote = ctx.currentTime + 0.08;
      return true;
    } catch (e) { this.ctx = null; return false; }
  }

  _buildLoops() {
    const ctx = this.ctx;
    // --- chainsaw engine: saw + square through waveshaper + bandpass
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(this.sfxBus);
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 78;
    const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = 41;
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 11;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 14; lfo.connect(lfoGain); lfoGain.connect(o1.frequency);
    const ws = ctx.createWaveShaper();
    const curve = new Float32Array(512);
    for (let i = 0; i < 512; i++) { const x = i / 256 - 1; curve[i] = Math.tanh(x * 4.5); }
    ws.curve = curve;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 620; bp.Q.value = 0.9;
    const outG = ctx.createGain(); outG.gain.value = 0.5;
    o1.connect(ws); o2.connect(ws); ws.connect(bp); bp.connect(outG); outG.connect(g);
    o1.start(); o2.start(); lfo.start();
    this.loops.chainsaw = { gain: g, osc: o1, lfo: lfo, filter: bp };
    // --- ki beam hum: detuned saws + sine, wobble
    const bg = ctx.createGain(); bg.gain.value = 0.0001; bg.connect(this.sfxBus);
    const b1 = ctx.createOscillator(); b1.type = 'sawtooth'; b1.frequency.value = 112;
    const b2 = ctx.createOscillator(); b2.type = 'sawtooth'; b2.frequency.value = 168; b2.detune.value = 12;
    const b3 = ctx.createOscillator(); b3.type = 'sine'; b3.frequency.value = 56;
    const blfo = ctx.createOscillator(); blfo.frequency.value = 16;
    const blfoG = ctx.createGain(); blfoG.gain.value = 8; blfo.connect(blfoG); blfoG.connect(b1.frequency); blfoG.connect(b2.frequency);
    const bf = ctx.createBiquadFilter(); bf.type = 'lowpass'; bf.frequency.value = 760; bf.Q.value = 2.5;
    const bout = ctx.createGain(); bout.gain.value = 0.5;
    b1.connect(bf); b2.connect(bf); b3.connect(bf); bf.connect(bout); bout.connect(bg);
    b1.start(); b2.start(); b3.start(); blfo.start();
    this.loops.beam = { gain: bg, filter: bf, osc: b1, osc2: b2 };
  }

  setLoop(name, level, extra) {
    if (!this.ctx || !this.loops[name]) return;
    const l = this.loops[name]; const t = this.ctx.currentTime;
    const target = this.muted ? 0.0001 : Math.max(0.0001, level);
    l.gain.gain.setTargetAtTime(target, t, 0.045);
    if (name === 'chainsaw' && extra) {
      l.osc.frequency.setTargetAtTime(58 + extra * 46, t, 0.08);
      l.lfo.frequency.setTargetAtTime(8 + extra * 12, t, 0.1);
      l.filter.frequency.setTargetAtTime(420 + extra * 680, t, 0.08);
    }
    if (name === 'beam' && extra) {
      l.osc.frequency.setTargetAtTime(96 + extra * 20, t, 0.08);
      l.osc2.frequency.setTargetAtTime(144 + extra * 28, t, 0.08);
      l.filter.frequency.setTargetAtTime(600 + extra * 650, t, 0.1);
    }
  }

  setMuted(m) {
    this.muted = !!m;
    try { localStorage.setItem('nr_muted', this.muted ? '1' : '0'); } catch (e) { /* ignore */ }
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
    if (this.muted && this.ctx) { this.setLoop('chainsaw', 0); this.setLoop('beam', 0); }
    return this.muted;
  }

  /* ---------- low level synth helpers ---------- */
  _tone(o) {
    if (!this.ensure() || this.muted) return;
    const ctx = this.ctx, t0 = ctx.currentTime + (o.when || 0);
    const osc = ctx.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(1, o.freq), t0);
    if (o.freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.freqEnd), t0 + (o.slide || o.dur));
    if (o.detune) osc.detune.value = o.detune;
    let node = osc;
    if (o.filter) {
      const f = ctx.createBiquadFilter(); f.type = o.filter; f.frequency.setValueAtTime(o.ff || 900, t0); f.Q.value = o.q || 1;
      if (o.ffEnd) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.ffEnd), t0 + o.dur);
      node.connect(f); node = f;
    }
    const g = ctx.createGain();
    const peak = Math.max(0.0002, o.gain || 0.15), att = o.attack || 0.006;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(att + 0.02, o.dur));
    node.connect(g); g.connect(o.bus || this.sfxBus);
    osc.start(t0); osc.stop(t0 + o.dur + 0.06);
  }

  _noise(o) {
    if (!this.ensure() || this.muted) return;
    const ctx = this.ctx, t0 = ctx.currentTime + (o.when || 0);
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.filter || 'bandpass'; f.Q.value = o.q || 0.8;
    f.frequency.setValueAtTime(o.ff || 1400, t0);
    if (o.ffEnd) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.ffEnd), t0 + o.dur);
    const g = ctx.createGain(); const peak = Math.max(0.0002, o.gain || 0.15), att = o.attack || 0.004;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(att + 0.02, o.dur));
    src.connect(f); f.connect(g); g.connect(o.bus || this.sfxBus);
    src.start(t0, Math.random() * 1.5); src.stop(t0 + o.dur + 0.06);
  }

  _throttle(name, ms) {
    const now = performance.now();
    if (this.lastPlay[name] && now - this.lastPlay[name] < ms) return false;
    this.lastPlay[name] = now; return true;
  }

  /* ---------- SFX ---------- */
  ui() { this._tone({ type: 'square', freq: 660, freqEnd: 880, dur: 0.06, gain: 0.045, filter: 'lowpass', ff: 2600 }); }
  hover() { this._tone({ type: 'sine', freq: 980, freqEnd: 1180, dur: 0.035, gain: 0.022 }); }
  select() { [520, 780, 1040].forEach((f, i) => this._tone({ type: 'triangle', freq: f, dur: 0.11, gain: 0.07, when: i * 0.045 })); }
  buy() { [880, 1174, 1568].forEach((f, i) => this._tone({ type: 'square', freq: f, dur: 0.1, gain: 0.045, when: i * 0.055, filter: 'lowpass', ff: 3200 })); }
  merge() {
    this._tone({ type: 'sawtooth', freq: 180, freqEnd: 620, dur: 0.28, gain: 0.1, filter: 'lowpass', ff: 1800 });
    [660, 990, 1320, 1980].forEach((f, i) => this._tone({ type: 'triangle', freq: f, dur: 0.22, gain: 0.075, when: 0.12 + i * 0.055 }));
  }
  error() { this._tone({ type: 'square', freq: 150, freqEnd: 90, dur: 0.16, gain: 0.07, filter: 'lowpass', ff: 500 }); }
  levelUp() {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this._tone({ type: 'square', freq: f, dur: 0.24, gain: 0.055, when: i * 0.075, filter: 'lowpass', ff: 3200 });
      this._tone({ type: 'triangle', freq: f * 2, dur: 0.3, gain: 0.04, when: i * 0.075 + 0.01 });
    });
    this._tone({ type: 'sine', freq: 98, dur: 0.55, gain: 0.12 });
  }
  xp(streak) {
    if (!this._throttle('xp', 34)) return;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const semi = scale[Math.min(scale.length - 1, Math.floor(streak || 0))];
    const f = 660 * Math.pow(2, semi / 12);
    this._tone({ type: 'triangle', freq: f, dur: 0.085, gain: 0.05 });
    this._tone({ type: 'sine', freq: f * 2, dur: 0.06, gain: 0.025, when: 0.025 });
  }
  heart() { this._tone({ type: 'sine', freq: 520, freqEnd: 760, dur: 0.16, gain: 0.08 }); this._tone({ type: 'triangle', freq: 1040, dur: 0.12, gain: 0.035, when: 0.06 }); }
  dash() {
    if (!this._throttle('dash', 70)) return;
    this._tone({ type: 'sawtooth', freq: 190, freqEnd: 1700, slide: 0.11, dur: 0.22, gain: 0.1, filter: 'bandpass', ff: 500, ffEnd: 3200, q: 1.4 });
    this._noise({ dur: 0.2, gain: 0.11, filter: 'highpass', ff: 800, ffEnd: 3600 });
  }
  sandStart() {
    this._tone({ type: 'sine', freq: 150, freqEnd: 30, slide: 0.9, dur: 1.05, gain: 0.34, attack: 0.008 });
    this._tone({ type: 'sawtooth', freq: 92, freqEnd: 28, slide: 0.8, dur: 0.9, gain: 0.12, filter: 'lowpass', ff: 700, ffEnd: 120 });
    this._tone({ type: 'sine', freq: 1450, freqEnd: 320, slide: 0.45, dur: 0.5, gain: 0.06, when: 0.03 });
    this._noise({ dur: 0.65, gain: 0.1, filter: 'bandpass', ff: 1800, ffEnd: 160, q: 2.5, attack: 0.12 });
  }
  sandEnd() { this._tone({ type: 'sine', freq: 64, freqEnd: 190, slide: 0.18, dur: 0.22, gain: 0.1 }); }
  overclock() { this._tone({ type: 'sawtooth', freq: 420, freqEnd: 880, dur: 0.22, gain: 0.035, filter: 'lowpass', ff: 2200 }); }
  overdrive() {
    this._tone({ type: 'sine', freq: 120, freqEnd: 34, dur: 1.0, gain: 0.36 });
    this._tone({ type: 'sawtooth', freq: 110, freqEnd: 440, slide: 0.5, dur: 0.65, gain: 0.11, filter: 'lowpass', ff: 3200 });
    this._noise({ dur: 1.1, gain: 0.2, filter: 'bandpass', ff: 180, ffEnd: 3800, q: 1.6, attack: 0.15 });
    [293.66, 369.99, 440, 587.33, 880].forEach((f, i) => this._tone({ type: 'sawtooth', freq: f, dur: 1.3, gain: 0.045, when: 0.32 + i * 0.015, filter: 'lowpass', ff: 2800 }));
    this._tone({ type: 'triangle', freq: 1174.66, dur: 0.8, gain: 0.06, when: 0.42 });
  }
  hit() {
    if (!this._throttle('hit', 38)) return;
    this._noise({ dur: 0.06, gain: 0.06, filter: 'bandpass', ff: 1800, q: 1.2 });
    this._tone({ type: 'square', freq: 190, freqEnd: 90, dur: 0.06, gain: 0.035, filter: 'lowpass', ff: 800 });
  }
  crit() {
    if (!this._throttle('crit', 65)) return;
    this._noise({ dur: 0.1, gain: 0.12, filter: 'highpass', ff: 1800 });
    this._tone({ type: 'triangle', freq: 1500, freqEnd: 520, dur: 0.15, gain: 0.09 });
    this._tone({ type: 'sine', freq: 120, freqEnd: 55, dur: 0.12, gain: 0.13 });
  }
  punch() {
    if (!this._throttle('punch', 48)) return;
    this._tone({ type: 'sine', freq: 150, freqEnd: 48, dur: 0.11, gain: 0.15 });
    this._noise({ dur: 0.07, gain: 0.13, filter: 'bandpass', ff: 950, ffEnd: 320, q: 0.9 });
  }
  serious() {
    this._tone({ type: 'sine', freq: 110, freqEnd: 26, dur: 0.72, gain: 0.42 });
    this._tone({ type: 'sawtooth', freq: 220, freqEnd: 42, dur: 0.36, gain: 0.16, filter: 'lowpass', ff: 1600, ffEnd: 160 });
    this._noise({ dur: 0.6, gain: 0.3, filter: 'lowpass', ff: 2600, ffEnd: 140 });
    this._tone({ type: 'square', freq: 55, freqEnd: 28, dur: 0.45, gain: 0.12, filter: 'lowpass', ff: 240 });
  }
  kameCharge() { this._tone({ type: 'sawtooth', freq: 130, freqEnd: 760, dur: 0.56, gain: 0.085, filter: 'lowpass', ff: 2400, ffEnd: 3600 }); this._tone({ type: 'sine', freq: 390, freqEnd: 1560, dur: 0.56, gain: 0.055 }); }
  kameFire() {
    this._noise({ dur: 0.75, gain: 0.22, filter: 'bandpass', ff: 2400, ffEnd: 480, q: 0.7 });
    this._tone({ type: 'sine', freq: 76, freqEnd: 36, dur: 0.8, gain: 0.26 });
    this._tone({ type: 'sawtooth', freq: 220, freqEnd: 110, dur: 0.5, gain: 0.08, filter: 'lowpass', ff: 1400 });
  }
  kiShot() {
    if (!this._throttle('ki', 55)) return;
    this._tone({ type: 'triangle', freq: 940, freqEnd: 320, dur: 0.16, gain: 0.07 });
    this._tone({ type: 'sine', freq: 1700, freqEnd: 700, dur: 0.1, gain: 0.035, when: 0.01 });
  }
  explode() {
    if (!this._throttle('explode', 55)) return;
    this._noise({ dur: 0.22, gain: 0.15, filter: 'lowpass', ff: 1900, ffEnd: 180 });
    this._tone({ type: 'sine', freq: 130, freqEnd: 42, dur: 0.24, gain: 0.16 });
  }
  slash() {
    if (!this._throttle('slash', 75)) return;
    this._noise({ dur: 0.14, gain: 0.13, filter: 'bandpass', ff: 4600, ffEnd: 900, q: 1.6 });
    this._tone({ type: 'sawtooth', freq: 1250, freqEnd: 320, dur: 0.12, gain: 0.055, filter: 'highpass', ff: 500 });
  }
  whip() {
    this._tone({ type: 'sawtooth', freq: 1700, freqEnd: 180, dur: 0.24, gain: 0.075, filter: 'bandpass', ff: 2000, ffEnd: 600, q: 2 });
    this._noise({ dur: 0.2, gain: 0.11, filter: 'bandpass', ff: 3000, ffEnd: 700, q: 1.5 });
  }
  hurt() {
    this._tone({ type: 'sawtooth', freq: 170, freqEnd: 54, dur: 0.26, gain: 0.2, filter: 'lowpass', ff: 900 });
    this._noise({ dur: 0.18, gain: 0.18, filter: 'lowpass', ff: 1100, ffEnd: 200 });
  }
  dodge() { this._tone({ type: 'sine', freq: 1300, freqEnd: 2200, dur: 0.09, gain: 0.055 }); this._noise({ dur: 0.09, gain: 0.04, filter: 'highpass', ff: 2600 }); }
  enemyDie() {
    if (!this._throttle('die', 45)) return;
    this._tone({ type: 'square', freq: 360, freqEnd: 80, dur: 0.12, gain: 0.055, filter: 'lowpass', ff: 1400 });
    this._noise({ dur: 0.1, gain: 0.08, filter: 'bandpass', ff: 1300, ffEnd: 380 });
  }
  shieldBlock() {
    if (!this._throttle('shield', 130)) return;
    this._tone({ type: 'square', freq: 1400, freqEnd: 420, dur: 0.08, gain: 0.06, filter: 'highpass', ff: 600 });
  }
  shieldBreak() {
    this._noise({ dur: 0.3, gain: 0.19, filter: 'highpass', ff: 2400, ffEnd: 700 });
    [1850, 1420, 980, 620].forEach((f, i) => this._tone({ type: 'square', freq: f, freqEnd: f * 0.45, dur: 0.18, gain: 0.055, when: i * 0.035 }));
  }
  telegraph() { if (this._throttle('tele', 300)) this._tone({ type: 'sine', freq: 1250, dur: 0.09, gain: 0.03 }); }
  bossPhase() {
    this._tone({ type: 'sawtooth', freq: 70, freqEnd: 32, dur: 1.15, gain: 0.34, filter: 'lowpass', ff: 900, ffEnd: 110 });
    this._noise({ dur: 1.0, gain: 0.28, filter: 'lowpass', ff: 2800, ffEnd: 160, attack: 0.06 });
    this._tone({ type: 'square', freq: 880, freqEnd: 110, dur: 0.5, gain: 0.07, filter: 'bandpass', ff: 900 });
  }
  bossDie() {
    this._tone({ type: 'sine', freq: 100, freqEnd: 22, dur: 1.7, gain: 0.44 });
    this._noise({ dur: 1.5, gain: 0.34, filter: 'lowpass', ff: 3600, ffEnd: 90, attack: 0.02 });
    [523, 392, 311, 233, 155].forEach((f, i) => this._tone({ type: 'sawtooth', freq: f, freqEnd: f * 0.5, dur: 0.5, gain: 0.055, when: i * 0.09, filter: 'lowpass', ff: 1600 }));
  }
  waveClear() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this._tone({ type: 'triangle', freq: f, dur: 0.3, gain: 0.07, when: i * 0.075 })); this._tone({ type: 'sine', freq: 130.8, dur: 0.55, gain: 0.1 }); }
  bossIntro() {
    this._tone({ type: 'sawtooth', freq: 55, freqEnd: 110, dur: 1.2, gain: 0.16, filter: 'lowpass', ff: 700 });
    this._tone({ type: 'sine', freq: 65.4, dur: 1.6, gain: 0.25 });
    this._noise({ dur: 1.2, gain: 0.1, filter: 'bandpass', ff: 500, ffEnd: 2200, q: 1.2, attack: 0.5 });
  }
  gameOver() { [440, 392, 330, 262, 196, 131].forEach((f, i) => this._tone({ type: 'sawtooth', freq: f, dur: 0.5, gain: 0.085, when: i * 0.16, filter: 'lowpass', ff: 1200 })); this._tone({ type: 'sine', freq: 65, freqEnd: 32, dur: 1.6, gain: 0.22 }); }
  victory() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
    seq.forEach((f, i) => { this._tone({ type: 'square', freq: f, dur: 0.3, gain: 0.06, when: i * 0.1, filter: 'lowpass', ff: 3200 }); this._tone({ type: 'triangle', freq: f / 2, dur: 0.42, gain: 0.08, when: i * 0.1 }); });
    this._tone({ type: 'sine', freq: 130.8, dur: 1.2, gain: 0.18, when: 0.5 });
  }

  /* ---------- procedural synth-noir music loop ---------- */
  updateMusic(mode, playing) {
    this.musicMode = mode || 'menu';
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    if (this.nextNote < now - 0.3) this.nextNote = now + 0.05;
    let guard = 0;
    while (this.nextNote < now + 0.16 && guard++ < 12) {
      this._scheduleStep(this.musicStep, this.nextNote, this.musicMode);
      this.nextNote += this.stepDur;
      this.musicStep++;
    }
  }

  _scheduleStep(step, t, mode) {
    const ctx = this.ctx, bus = this.musicBus;
    const bar = Math.floor(step / 16) % 4;
    const s = step % 16;
    const roots = [55, 43.65, 65.41, 49.0]; // A1 F1 C2 G1
    const root = roots[bar];
    const calm = (mode === 'calm' || mode === 'menu');
    const intense = (mode === 'boss' || mode === 'od');
    const combat = mode === 'combat' || intense;
    const gainMul = calm ? 0.6 : 1.0;
    // bass pulse on 8ths
    if (s % 2 === 0) {
      const f = root * (s === 6 || s === 14 ? 1.5 : 1);
      this._musicNote('sawtooth', f, t, 0.22, 0.16 * gainMul, 320 + (intense ? 260 : 0), bus);
    }
    // arpeggio (16ths in boss, 8ths otherwise)
    if (intense || (combat && s % 2 === 0) || (!calm && s % 4 === 0)) {
      const chord = bar === 0 ? [1, 1.189, 1.498, 2] : bar === 1 ? [1, 1.26, 1.498, 2] : bar === 2 ? [1, 1.26, 1.5, 2] : [1, 1.189, 1.498, 1.782];
      const seqIdx = [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 1, 2, 3, 2];
      const f = root * 4 * chord[seqIdx[s] % 4] * (this.musicMode === 'od' ? 2 : 1);
      this._musicNote('triangle', f, t, 0.16, (intense ? 0.055 : 0.038) * gainMul, 3000, bus);
    }
    // pad swell every bar start
    if (s === 0) {
      [1, 1.189, 1.498].forEach((m, i) => this._musicNote('sine', root * 2 * m, t, 2.2, 0.05 * gainMul, 1200, bus, 0.25, i * 4));
    }
    // drums in combat
    if (combat) {
      if (s === 0 || s === 8 || (intense && s === 10)) this._musicKick(t, intense ? 0.24 : 0.17, bus);
      if (s === 4 || s === 12) this._musicHat(t, 0.07, true, bus);
      if (intense && s % 2 === 1) this._musicHat(t, 0.032, false, bus);
      if (s === 8 && intense) this._musicHat(t, 0.07, true, bus);
    }
  }

  _musicNote(type, freq, t, dur, gain, cutoff, bus, attack, detune) {
    if (this.muted) return;
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = freq; if (detune) o.detune.value = detune;
    f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 0.8;
    const a = attack || 0.01;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }
  _musicKick(t, gain, bus) {
    if (this.muted) return;
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.22);
  }
  _musicHat(t, gain, open, bus) {
    if (this.muted) return;
    const ctx = this.ctx, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = this.noiseBuf; f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (open ? 0.12 : 0.04));
    src.connect(f); f.connect(g); g.connect(bus); src.start(t, Math.random()); src.stop(t + 0.16);
  }
}

const audio = new AudioEngine();
