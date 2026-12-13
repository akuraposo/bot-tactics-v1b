// Tiny WebAudio synth: cannon booms, splashes, shanties. No audio files.
let ctx = null;
export function initAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, type = 'sine', vol = 0.15, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
}
function noise(dur, vol = 0.2, freq = 800) {
  if (!ctx) return;
  const len = ctx.sampleRate * dur, buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination); src.start();
}
export const sfx = {
  select: () => tone(660, 0.08, 'triangle', 0.08),
  move: () => { tone(300, 0.12, 'sine', 0.06, 120); },
  sword: () => { noise(0.15, 0.18, 3000); tone(900, 0.12, 'sawtooth', 0.05, -500); },
  cannon: () => { noise(0.5, 0.4, 300); tone(70, 0.45, 'sine', 0.35, -30); },
  splash: () => noise(0.4, 0.25, 900),
  heal: () => { tone(523, 0.15, 'sine', 0.1); setTimeout(() => tone(784, 0.2, 'sine', 0.1), 110); },
  hurt: () => tone(180, 0.18, 'square', 0.08, -60),
  die: () => { tone(400, 0.5, 'sine', 0.12, -320); noise(0.3, 0.12, 600); },
  level: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.12), i * 100)),
  tide: () => { noise(0.9, 0.15, 500); tone(196, 0.8, 'sine', 0.08, 60); },
  win: () => [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.14), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.12), i * 180)),
};
