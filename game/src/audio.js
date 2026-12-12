// Tiny WebAudio sound effects for Lantern Maze.
// One job: every blip and jingle, synthesised in code — no sound files.
// The context is created lazily on the first user gesture, so a quiet
// headless run never throws.
const NOTES = {
  step: 520,
  coin: 880,
  coinHigh: 1318,
  key: 659,
  door: 392,
  trap: 180,
  win: [523, 659, 784, 1046],
  lose: [392, 330, 262, 196],
};

export function createSound() {
  const sound = {
    enabled: true,
    context: null,
    /** Create (or reuse) the AudioContext; null when the browser has none. */
    ensure() {
      if (this.context) return this.context;
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      try {
        this.context = new AudioContext();
      } catch {
        this.context = null;
      }
      return this.context;
    },
    /** One short oscillator blip. */
    blip(frequency, seconds, type, volume, when = 0) {
      if (!this.enabled) return;
      const ctx = this.ensure();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const start = ctx.currentTime + when;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + seconds + 0.02);
    },
    step() {
      this.blip(NOTES.step, 0.05, 'triangle', 0.05);
    },
    coin() {
      this.blip(NOTES.coin, 0.09, 'sine', 0.12);
      this.blip(NOTES.coinHigh, 0.14, 'sine', 0.1, 0.07);
    },
    key() {
      this.blip(NOTES.key, 0.1, 'square', 0.08);
      this.blip(NOTES.coinHigh, 0.16, 'sine', 0.1, 0.08);
    },
    door() {
      this.blip(NOTES.door, 0.12, 'sawtooth', 0.07);
      this.blip(NOTES.door * 1.5, 0.2, 'sine', 0.1, 0.1);
    },
    trap() {
      this.blip(NOTES.trap, 0.25, 'sawtooth', 0.14);
      this.blip(NOTES.trap * 0.6, 0.3, 'square', 0.08, 0.08);
    },
    win() {
      NOTES.win.forEach((frequency, i) => this.blip(frequency, 0.22, 'sine', 0.12, i * 0.11));
    },
    lose() {
      NOTES.lose.forEach((frequency, i) => this.blip(frequency, 0.28, 'triangle', 0.12, i * 0.14));
    },
  };
  return sound;
}
