// TUMBLEYARD — suara sintetis WebAudio (tanpa file audio).
// Semua bunyi dibuat dari osilator + noise buffer di tempat, jadi tidak ada
// berkas suara yang perlu dimuat. Suara hanya dipicu dari kejadian fisika
// (patah, benturan) dan aksi antarmuka, dengan pembatas agar tidak berisik.

export function createAudio() {
  return {
    ctx: null,
    enabled: true,
    lastPlay: 0,
    ensure() {
      if (!this.ctx) {
        try {
          const Ctor = window.AudioContext || window.webkitAudioContext;
          this.ctx = new Ctor();
        } catch {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    blip(freq, dur, type, gainValue) {
      if (!this.enabled) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      if (now - this.lastPlay < 0.03) return; // batasi 30 bunyi per detik
      this.lastPlay = now;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * 0.5), now + dur);
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },
    thud(strength) {
      this.blip(70 + strength * 60, 0.16, 'sine', 0.12 + strength * 0.2);
    },
    crack(strength) {
      this.blip(320 + strength * 180, 0.09, 'square', 0.05 + strength * 0.08);
      this.blip(180, 0.12, 'triangle', 0.08);
    },
    click() {
      this.blip(660, 0.05, 'triangle', 0.06);
    },
    success() {
      this.blip(523, 0.12, 'triangle', 0.1);
      setTimeout(() => this.blip(784, 0.18, 'triangle', 0.1), 110);
    },
  };
}
