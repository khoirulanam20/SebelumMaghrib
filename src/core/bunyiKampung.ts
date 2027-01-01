import { Seruan, alatBunyi, dentang, halus, letakkan, pemosisi } from './audio';

// Bunyi kampung yang dirakit sendiri tanpa rekaman: lonceng es, kentongan, dan radio warung. Kapan berbunyinya diatur game/suaraKampung.ts.
interface Titik { x: number; y: number; z: number }
/** Toa musala untuk pengumuman, dan seruan tukang sayur. */
export const toa = new Seruan({ ref: 30, turun: 0.6, toa: true }), sayur = new Seruan({ ref: 7, turun: 1 });

const berbunyi = new Set<GainNode>();
/** Satu tempat untuk semua pukulan dalam satu bunyi, dilepas sendiri sesudah `lama` detik. */
function tempat(pos: Titik, ref: number, lama: number, redam: number): GainNode | null {
  const a = alatBunyi(); if (!a) return null; const g = a.ctx.createGain(), f = a.ctx.createBiquadFilter(), p = pemosisi(ref); g.gain.value = redam < 1 ? 0.4 : 1; f.type = 'lowpass'; f.frequency.value = redam < 1 ? 1400 : 16000; letakkan(p, pos);
  g.connect(f).connect(p).connect(a.efek); berbunyi.add(g); setTimeout(() => { berbunyi.delete(g); p.disconnect(); }, (lama + 1.5) * 1000); return g;
}
/** Pudarkan yang sedang berbunyi, misalnya karena adegan mulai. */
export function diamkan() { for (const g of berbunyi) halus(g.gain, 0, 0.1); berbunyi.clear(); }
/** Satu pukulan di kayu atau bambu berongga. */
function tok(f: number, vol: number, mulai: number, ke: AudioNode) {
  const a = alatBunyi(); if (!a) return; const t = a.ctx.currentTime + mulai;
  for (const [k, v, lama] of [[1, 1, 0.13], [2.32, 0.5, 0.06], [5.2, 0.28, 0.02]]) { const o = a.ctx.createOscillator(), g = a.ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * k * 1.12, t); o.frequency.exponentialRampToValueAtTime(f * k, t + 0.02); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.0015); g.gain.exponentialRampToValueAtTime(0.0005, t + lama); o.connect(g).connect(ke); o.start(t); o.stop(t + lama + 0.02); o.onended = () => g.disconnect(); }
}
const acak = (a: number, b: number) => a + Math.random() * (b - a);
/** Lonceng kuningan kecil yang digoyang penjual es. */
export function lonceng(pos: Titik, nada = 1) { const g = tempat(pos, 7, 3, 1); if (g) for (let i = 0, n = Math.random() < 0.5 ? 5 : 7; i < n; i++) dentang(1560 * nada * (i % 2 ? 1.02 : 1), 0.15 * (i % 2 ? 0.7 : 1) * acak(0.85, 1), i * 0.2 + acak(0, 0.03), g); }
/** Tok-tok tukang bakso. */
export function ketukBakso(pos: Titik) { const g = tempat(pos, 7, 3, 1); if (g) for (const t of [0, 0.17, 0.62, 0.79, 0.96, 1.6, 1.77]) tok(840, 0.42 * acak(0.8, 1), t + acak(0, 0.012), g); }

/** Kentongan ronda tanda aman: pelan, makin rapat, lalu pelan lagi (detik). Bukan titir, yang berarti bahaya. */
export const POLA_RONDA = (() => { let t = 0.9; return [0, 0.72, 0.66, 0.58, 0.48, 0.38, 0.3, 0.24, 0.2, 0.2, 0.2, 0.24, 0.32, 0.44, 0.6, 0.95, 0.95].map((d) => (t += d)); })(), LAMA_RONDA = POLA_RONDA[POLA_RONDA.length - 1] + 0.9;
/** Satu pukulan, dipanggil oleh yang memukul. */
export function pukulKentongan(pos: Titik) { const g = tempat(pos, 11, 0.3, 1); if (g) tok(305, 0.62 * acak(0.85, 1), 0, g); }
/** Polanya sekaligus, untuk yang mendengar dari jauh atau dari dalam rumah. */
export function kentonganJauh(pos: Titik, dalam: boolean) { const g = tempat(pos, 11, LAMA_RONDA, dalam ? 0.4 : 1); if (g) for (const t of POLA_RONDA) tok(305, 0.62 * acak(0.85, 1), t, g); }
/** Mikrofonnya diketuk dulu sebelum bicara. */
export function ketukMik(pos: Titik, dalam: boolean) { const g = tempat(pos, 30, 1, dalam ? 0.4 : 1); if (g) for (const t of [0, 0.22]) tok(190, 0.5, t, g); }

// ---------- radio warung ----------
interface Lagu { dasar: number; ketuk: number; tangga: number[]; /** Nada dasar akor tiap birama, dan yang minor. */ akor: number[]; minor: number[]; dangdut?: boolean }
const LAGU: Lagu[] = [
  { dasar: 174.6, ketuk: 0.78, tangga: [0, 2, 4, 5, 7, 9, 11], akor: [0, 0, 7, 7, 7, 7, 0, 0, 5, 5, 0, 0, 7, 7, 0, 0], minor: [] }, // keroncong
  { dasar: 220, ketuk: 0.6, tangga: [0, 2, 3, 5, 7, 8, 10], akor: [0, 0, 5, 5, 10, 10, 3, 3, 8, 8, 5, 5, 7, 7, 0, 0], minor: [0, 5], dangdut: true },
  { dasar: 196, ketuk: 0.68, tangga: [0, 4, 5, 7, 11], akor: [0, 0, 5, 0, 7, 7, 0, 0, 5, 5, 0, 7, 5, 7, 0, 0], minor: [] }, // campursari, tangganya mendekati pelog
];
const IRAMA = [[1, 1, 2], [1.5, 0.5, 2], [1, 1, 1, 1], [0.5, 0.5, 1, 2], [2, 1, 1], [1, 0.5, 0.5, 2]], PANJANG_LAGU = 34, JEDA_LAGU = 5;
/** Lagunya dirakit sebirama demi sebirama selama radionya terdengar, jadi tidak pernah berulang persis dan tidak memakan memori. */
export class RadioWarung {
  private masuk: GainNode | null = null; private g!: GainNode; private f!: BiquadFilterNode; private p!: PannerNode; private desis!: AudioBufferSourceNode; private dg!: GainNode; private lfo!: OscillatorNode; private getar!: GainNode;
  private lagu = Math.floor(Math.random() * LAGU.length); private birama = 0; private nanti = 0; private kalimat: { irama: number[]; langkah: number[] }[] = []; private derajat = 7;
  constructor(private pos: Titik) {}
  get hidup() { return !!this.masuk; }
  /** Volume sekarang, untuk alat uji. */ get keras() { return this.masuk ? this.g.gain.value : 0; }
  private nyalakan(c: AudioContext, ke: AudioNode) {
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 330; this.masuk = c.createGain(); this.f = c.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = 2400; this.g = c.createGain(); this.g.gain.value = 0; this.p = pemosisi(3); letakkan(this.p, this.pos); this.masuk.connect(hp).connect(this.f).connect(this.g).connect(this.p).connect(ke);
    const n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), y = b.getChannelData(0); let k = 0; for (let i = 0; i < n; i++) { if (Math.random() < 0.00012) k = acak(0.4, 1); k *= 0.985; y[i] = (Math.random() * 2 - 1) * (0.16 + k); }
    this.desis = c.createBufferSource(); this.desis.buffer = b; this.desis.loop = true; this.dg = c.createGain(); this.dg.gain.value = 0.05; this.desis.connect(this.dg).connect(this.masuk); this.desis.start();
    this.lfo = c.createOscillator(); this.lfo.frequency.value = 5.2; this.getar = c.createGain(); this.getar.gain.value = 14; this.lfo.connect(this.getar); this.lfo.start(); this.nanti = 0;
  }
  /** Panggil tiap frame. `saring` = batas atas nada (Hz). */
  atur(vol: number, saring: number) {
    const a = alatBunyi(); if (!a) return; const c = a.ctx;
    if (vol < 0.002) { if (this.masuk) { const { p } = this; this.masuk = null; halus(this.g.gain, 0, 0.1); this.desis.stop(c.currentTime + 0.6); this.lfo.stop(c.currentTime + 0.6); setTimeout(() => p.disconnect(), 700); } return; }
    if (!this.masuk) this.nyalakan(c, a.suasana); halus(this.g.gain, vol, 0.25); halus(this.f.frequency, Math.min(saring, 2400), 0.2);
    if (this.nanti < c.currentTime) this.nanti = c.currentTime + 0.08; if (this.nanti < c.currentTime + 0.4) this.mainkan(c);
  }
  private nada(c: AudioContext, tipe: OscillatorType, f: number, t: number, lama: number, vol: number, tiup = false) {
    const o = c.createOscillator(), g = c.createGain(); o.type = tipe; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (tiup ? 0.05 : 0.005)); if (tiup) { this.getar.connect(o.detune); g.gain.setValueAtTime(vol, t + lama * 0.7); g.gain.linearRampToValueAtTime(0, t + lama); } else g.gain.exponentialRampToValueAtTime(0.0005, t + lama);
    o.connect(g).connect(this.masuk!); o.start(t); o.stop(t + lama + 0.02); o.onended = () => { g.disconnect(); if (tiup) try { this.getar.disconnect(o.detune); } catch { /* radionya sudah dimatikan */ } }; return o;
  }
  private kendang(c: AudioContext, t: number, f: number, vol: number) { this.nada(c, 'sine', f, t, 0.2, vol).frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.09); }
  /** Satu birama: bas, cuk dan cak bergantian, kendang, lalu suling di atasnya. */
  private mainkan(c: AudioContext) {
    const L = LAGU[this.lagu], k = L.ketuk, t = this.nanti, i = this.birama++, isi = i - 2;
    if (i === 0) this.kalimat = Array.from({ length: 12 }, () => { const irama = IRAMA[Math.floor(Math.random() * IRAMA.length)]; return { irama, langkah: irama.map(() => Math.floor(acak(-2, 3))) }; });
    if (i >= PANJANG_LAGU) { halus(this.dg.gain, 0.16, 0.3); this.nanti = t + JEDA_LAGU; this.birama = 0; this.lagu = (this.lagu + 1) % LAGU.length; return; } if (i < 2) halus(this.dg.gain, 0.05, 0.4);
    const r = isi < 0 ? [0, 7][i] : L.akor[isi % 16], hz = (n: number) => L.dasar * 2 ** (n / 12), tiga = L.minor.includes(r) ? 3 : 4, akhir = i === PANJANG_LAGU - 1; this.nanti = t + 4 * k;
    for (const [d, n] of [[0, r], [2, r + 7 > 12 ? r - 5 : r + 7]] as const) this.nada(c, 'triangle', hz(n), t + d * k, k * 1.3, 0.34); if (akhir) { for (const n of [r, r + tiga, r + 7]) this.nada(c, 'triangle', hz(n + 12), t, 2.2, 0.12); return; }
    for (let j = 0; j < 8; j++) { const u = t + (j * k) / 2 + acak(0, 0.012), atas = j % 2; for (const n of atas ? [r + tiga + 12, r + 19] : [r + 12]) this.nada(c, 'triangle', hz(n), u, atas ? 0.13 : 0.22, atas ? 0.13 : 0.1); }
    for (const [d, f, v] of L.dangdut ? [[0.5, 320, 0.14], [1, 320, 0.16], [1.5, 190, 0.34], [2.5, 320, 0.14], [3, 190, 0.26], [3.5, 190, 0.34]] : [[1, 210, 0.16], [2.5, 300, 0.1], [3, 190, 0.2]]) this.kendang(c, t + d * k, f, v);
    if (isi < 0) return; const bait = Math.floor(isi / 4) % 4, q = this.kalimat[(bait === 2 ? 0 : bait === 3 ? 2 : bait) * 4 + (isi % 4)], tutup = isi % 4 === 3, T = L.tangga, n = T.length, tinggi = (d: number) => T[((d % n) + n) % n] + 12 * Math.floor(d / n), dekat = (d: number) => { for (let e = 0; e < n; e++) for (const s of [e, -e]) if ([r, r + tiga, r + 7].some((x) => (((tinggi(d + s) - x) % 12) + 12) % 12 === 0)) return d + s; return d; };
    let u = 0; for (const [j, panjang] of (tutup ? [3] : q.irama).entries()) { this.derajat = Math.max(Math.floor(n * 0.7), Math.min(Math.floor(n * 2.2), this.derajat + q.langkah[j])); if (u % 2 === 0) this.derajat = dekat(this.derajat); this.nada(c, 'triangle', hz(tinggi(this.derajat)) * 2, t + u * k, panjang * k * 0.94, 0.2, true); u += panjang; }
  }
}
