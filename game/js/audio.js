// audio.js — every sound in Lantern Tide is synthesized with WebAudio: the cast
// whoosh, the bobber plop, nibble ticks, the bite alarm, reel clicks, splashes,
// the catch jingle, and a soft looping wash of water under it all. No audio files.

export class TideAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambienceGain = null;
  }

  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    this.startWaterAmbience();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.9;
    return this.muted;
  }

  tone(freqFrom, freqTo, seconds, type = 'sine', volume = 0.2, delay = 0) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  noiseBurst(seconds, filterFreq, volume = 0.2, delay = 0, sweepTo = null) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + seconds);
    filter.Q.value = 0.9;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t0);
  }

  startWaterAmbience() {
    const seconds = 4;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * seconds, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {           // pinkish, slow-moving wash
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = 0.05;
    const lfo = this.ctx.createOscillator();          // waves breathing in and out
    lfo.frequency.value = 0.11;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(this.ambienceGain.gain);
    source.connect(filter).connect(this.ambienceGain).connect(this.master);
    source.start();
    lfo.start();
  }

  castWhoosh() { this.noiseBurst(0.45, 500, 0.16, 0, 2400); }
  bobberPlop() {
    this.tone(520, 140, 0.16, 'sine', 0.25);
    this.noiseBurst(0.12, 900, 0.1);
  }
  nibbleTick() { this.tone(1150, 900, 0.05, 'triangle', 0.08); }
  biteAlarm() {
    this.tone(880, 1320, 0.14, 'square', 0.1);
    this.tone(1320, 1760, 0.18, 'square', 0.1, 0.1);
    this.noiseBurst(0.2, 1400, 0.14);
  }
  hookSet() { this.noiseBurst(0.18, 700, 0.2, 0, 200); this.tone(300, 90, 0.2, 'triangle', 0.18); }
  reelClick() { this.noiseBurst(0.03, 2600, 0.05); }
  splash(big = false) {
    this.noiseBurst(big ? 0.5 : 0.28, big ? 650 : 950, big ? 0.3 : 0.16, 0, 300);
    this.tone(big ? 240 : 340, 80, 0.3, 'sine', 0.14);
  }
  lineSnap() {
    this.tone(1900, 240, 0.22, 'sawtooth', 0.16);
    this.noiseBurst(0.15, 3200, 0.18);
  }
  catchJingle(rare = false) {
    const notes = rare ? [659, 784, 988, 1319, 1568] : [523, 659, 784, 1047];
    notes.forEach((freq, i) => this.tone(freq, freq, 0.34, 'triangle', 0.16, i * 0.11));
    if (rare) this.tone(2093, 2093, 0.6, 'sine', 0.1, notes.length * 0.11);
  }
  coinClink() {
    this.tone(1568, 1568, 0.09, 'square', 0.06);
    this.tone(2093, 2093, 0.16, 'square', 0.06, 0.06);
  }
  uiTap() { this.tone(740, 620, 0.07, 'triangle', 0.1); }
  dayEndChime() { [392, 523, 659].forEach((f, i) => this.tone(f, f, 0.7, 'sine', 0.12, i * 0.22)); }
}
