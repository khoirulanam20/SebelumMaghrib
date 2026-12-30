// Efek suara sintetis sementara, tanpa file audio.
import { ikuti, setelan } from './setelan';

let ctx: AudioContext | null = null, utama: GainNode, efek: GainNode;
function nyalakan() {
  if (ctx) return;
  ctx = new AudioContext(); utama = ctx.createGain(); efek = ctx.createGain();
  efek.connect(utama).connect(ctx.destination); utama.gain.value = setelan.volume; efek.gain.value = setelan.efek;
}
addEventListener('pointerdown', nyalakan); addEventListener('keydown', nyalakan);
ikuti((s) => { if (ctx) { utama.gain.value = s.volume; efek.gain.value = s.efek; } });
function tone(f: number, f2: number, dur: number, type: OscillatorType, vol: number, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(efek); o.start(t); o.stop(t + dur);
}
function hiss(dur: number, freq: number, vol: number) {
  if (!ctx) return;
  const b = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(efek); s.start();
}
export const sfx = {
  blip: () => tone(520, 640, 0.06, 'triangle', 0.08),
  coin: () => { tone(988, 988, 0.08, 'square', 0.05); tone(1319, 1319, 0.22, 'square', 0.05, 0.08); },
  kick: () => { tone(190, 60, 0.13, 'sine', 0.35); hiss(0.05, 900, 0.2); },
  splash: () => hiss(0.4, 1100, 0.35),
  step: (wet: boolean) => (wet ? hiss(0.16, 1300, 0.09) : hiss(0.05, 420, 0.1)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.12, i * 0.1)),
  fail: () => tone(260, 120, 0.3, 'triangle', 0.12),
  bell: () => { tone(2100, 2050, 0.35, 'sine', 0.1); tone(2100, 2050, 0.45, 'sine', 0.1, 0.13); },
  honk: () => tone(370, 365, 0.25, 'square', 0.04),
};
