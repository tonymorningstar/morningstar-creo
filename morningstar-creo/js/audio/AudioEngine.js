export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.active = false;
    this.nodes = [];
    this.metallicInterval = null;
    this._initialized = false;
  }

  async init() {
    if (this._initialized) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.ctx.destination);
    this._initialized = true;
  }

  async start() {
    if (!this._initialized) await this.init();
    if (this.active) return;
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    this.active = true;
    this._createDrone();
    this._createAtmosphere();
    this._createMachinery();
    this._startMetallicResonance();
    this._fadeIn(3);
  }

  stop() {
    if (!this.active) return;
    this.active = false;
    this._fadeOut(1.5);
    if (this.metallicInterval) {
      clearInterval(this.metallicInterval);
      this.metallicInterval = null;
    }
  }

  toggle() {
    if (this.active) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  setDepth(progress) {
    if (!this.master) return;
    const base = 0.12;
    const deep = 0.22;
    const target = base + progress * (deep - base);
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.5);
  }

  playWeldingSound() {
    if (!this.ctx || !this.active) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800 + Math.random() * 400, t);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.15);

    filter.type = 'bandpass';
    filter.frequency.value = 2000;
    filter.Q.value = 5;

    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  playSparkSound() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.05;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.1));
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.04;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 4000;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t);
  }

  playMechanicalPulse() {
    if (!this.ctx || !this.active) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(60, t);
    osc.frequency.setValueAtTime(45, t + 0.1);
    gain.gain.setValueAtTime(0.03, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.35);
  }

  _createDrone() {
    const freqs = [55, 82.5, 110];
    freqs.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = i * 3;

      filter.type = 'lowpass';
      filter.frequency.value = 200;

      gain.gain.value = 0.04 / (i + 1);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      osc.start();

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.05 + i * 0.02;
      lfoGain.gain.value = 0.01;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      lfo.start();

      this.nodes.push(osc, lfo);
    });
  }

  _createAtmosphere() {
    const bufferSize = this.ctx.sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 0.5;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.015;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
    this.nodes.push(source);
  }

  _createMachinery() {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.value = 30;

    filter.type = 'lowpass';
    filter.frequency.value = 100;

    gain.gain.value = 0.02;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.1;
    lfoGain.gain.value = 0.01;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start();
    lfo.start();
    this.nodes.push(osc, lfo);
  }

  _startMetallicResonance() {
    this.metallicInterval = setInterval(() => {
      if (!this.active) return;
      this._playMetallicPing();
    }, 4000 + Math.random() * 6000);
  }

  _playMetallicPing() {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 800 + Math.random() * 1200;
    gain.gain.setValueAtTime(0.015, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 1.6);
  }

  _fadeIn(duration) {
    this.master.gain.setValueAtTime(0, this.ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(0.12, this.ctx.currentTime + duration);
  }

  _fadeOut(duration) {
    this.master.gain.linearRampToValueAtTime(0, this.ctx.currentTime + duration);
  }
}
