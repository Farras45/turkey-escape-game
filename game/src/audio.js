// Gobble Dash — synthesized WebAudio sound effects. No audio files.
// One job: every gobble, whoosh, sting and jingle, made from oscillators.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try {
      this.muted = window.localStorage.getItem('gobble-dash-muted') === '1';
    } catch (err) {
      this.muted = false;
    }
    this._stepFlip = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      } catch (err) {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      window.localStorage.setItem('gobble-dash-muted', this.muted ? '1' : '0');
    } catch (err) { /* storage unavailable: mute still applies this session */ }
    return this.muted;
  }

  // A short tone with a pitch slide and a gain envelope.
  _tone(freq0, freq1, dur, type, vol, delay) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq0, t0);
    if (freq1 && freq1 !== freq0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq1), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Filtered noise burst (whoosh / thud).
  _noise(dur, vol, freq, delay) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq || 1200;
    filter.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t0);
  }

  gobble() {
    // Two quick descending "gob-gob" blurts.
    this._tone(320, 140, 0.09, 'square', 0.16, 0);
    this._tone(280, 120, 0.09, 'square', 0.16, 0.11);
    this._tone(360, 160, 0.07, 'square', 0.10, 0.22);
  }

  step() {
    this._stepFlip = !this._stepFlip;
    this._noise(0.05, 0.06, this._stepFlip ? 500 : 380, 0);
  }

  jump() { this._tone(300, 620, 0.14, 'sine', 0.14, 0); }

  dash() { this._noise(0.22, 0.22, 2400, 0); this._tone(500, 900, 0.16, 'sine', 0.08, 0); }

  pickup() { this._tone(660, 660, 0.07, 'sine', 0.16, 0); this._tone(990, 990, 0.1, 'sine', 0.16, 0.07); }

  feather() {
    this._tone(523, 523, 0.1, 'triangle', 0.18, 0);
    this._tone(659, 659, 0.1, 'triangle', 0.18, 0.1);
    this._tone(784, 784, 0.16, 'triangle', 0.18, 0.2);
  }

  gravy() {
    this._tone(440, 220, 0.5, 'sine', 0.14, 0);
    this._tone(554, 277, 0.5, 'sine', 0.1, 0.08);
  }

  whoosh() { this._noise(0.28, 0.2, 1800, 0); }

  thud() { this._noise(0.12, 0.3, 220, 0); this._tone(120, 55, 0.14, 'sine', 0.25, 0); }

  hurt() { this._tone(220, 90, 0.25, 'sawtooth', 0.2, 0); }

  alert() {
    // Rising two-note sting when the farmer spots Gus.
    this._tone(392, 392, 0.12, 'square', 0.14, 0);
    this._tone(587, 587, 0.2, 'square', 0.16, 0.12);
  }

  lost() { this._tone(587, 330, 0.3, 'sine', 0.12, 0); }

  caught() {
    // Sad descending sting.
    this._tone(392, 392, 0.18, 'sawtooth', 0.18, 0);
    this._tone(311, 311, 0.18, 'sawtooth', 0.18, 0.18);
    this._tone(233, 155, 0.45, 'sawtooth', 0.18, 0.36);
  }

  stageClear() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this._tone(n, n, 0.14, 'triangle', 0.16, i * 0.1));
  }

  escape() {
    // Thanksgiving freedom jingle.
    const notes = [523, 659, 784, 1047, 784, 1047, 1319];
    notes.forEach((n, i) => this._tone(n, n, 0.16, 'triangle', 0.18, i * 0.11));
    this._tone(262, 262, 0.5, 'sine', 0.1, 0);
  }

  click() { this._tone(800, 700, 0.05, 'sine', 0.1, 0); }
}
