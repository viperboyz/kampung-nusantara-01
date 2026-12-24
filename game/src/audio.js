// Suara ambience desa, semuanya disintesis WebAudio — tanpa file audio.
// Burung berkicau acak, angin sepoi, dengung motor saat naik ojek, dan
// bunyi lonceng kecil saat tugas selesai. AudioContext baru dibuat setelah
// interaksi pertama pengguna (aturan browser), dan diam saat mode screenshot.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.motorOsc = null;
    this.motorGain = null;
    this.birdTimer = 0;
    this.windNode = null;
  }

  /** Dipanggil dari gestur pertama (klik / tombol) — browser mewajibkannya. */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.startWind();
    } catch {
      this.ctx = null;
    }
  }

  /** Angin sepoi: noise putih yang difilter pelan, volume sangat kecil. */
  startWind() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.015;
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start();
    this.windNode = gain;
  }

  /** Satu kicauan burung: 2-4 nada naik-turun cepat. */
  chirp() {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const base = 2200 + Math.random() * 1600;
    const notes = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < notes; i += 1) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const t = t0 + i * 0.09;
      osc.frequency.setValueAtTime(base + Math.random() * 600, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.4, t + 0.07);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0, t);
      g.gain.linearRampToValueAtTime(0.045, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  /** Lonceng kecil dua nada saat tugas selesai. */
  chime() {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    [880, 1318].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      const t = t0 + i * 0.12;
      g.gain.setValueAtTime(0.0, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  /** Bunyi bicara warga: blip pendek. */
  talk() {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(300, t0);
    osc.frequency.setValueAtTime(420, t0 + 0.08);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.05, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.2);
  }

  /** Dengung motor: osilator gergaji pelan, nyala saat naik ojek. */
  motorStart() {
    if (!this.ctx || this.muted) return;
    this.motorStop();
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 70;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const g = this.ctx.createGain();
    g.gain.value = 0.03;
    osc.connect(filter).connect(g).connect(this.ctx.destination);
    osc.start();
    this.motorOsc = osc;
    this.motorGain = g;
  }

  motorStop() {
    if (this.motorOsc) {
      try { this.motorOsc.stop(); } catch { /* sudah berhenti */ }
      this.motorOsc = null;
      this.motorGain = null;
    }
  }

  /** Per detik: kicau burung sesekali (lebih sering di pagi hari). */
  tick(dt, hour) {
    if (!this.ctx || this.muted) return;
    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      this.chirp();
      const morning = hour < 11 ? 2.5 : 5;
      this.birdTimer = morning + Math.random() * 4;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.motorStop();
    return this.muted;
  }
}
