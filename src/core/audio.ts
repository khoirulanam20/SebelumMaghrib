// Semua bunyi game: rekaman di public/suara (lihat SUMBER.md) dan beberapa nada sintetis untuk menu.
import type { Permukaan } from '../world/layout';
import { ikuti, setelan } from './setelan';

interface Titik { x: number; y: number; z: number }
type Bus = 'efek' | 'suasana';
/** Jumlah variasi tiap suara pendek. 1 = berkas tanpa nomor. */
const PENDEK = { klakson: 1, jago: 3, babon: 2, ayam_ribut: 1, kucing: 4, kucing_geram: 1, plung: 1, langkah_keras: 4, langkah_keramik: 5, langkah_tanah: 6, langkah_rumput: 5, langkah_lumpur: 6, langkah_air: 6 } as const;
/** Suara berulang, dengan lama campuran ujung ke awalnya (detik). */
const LOOP = { motor: 0.3, angkot: 0.5, mobil: 0.5, ban: 0.8, rantai: 0.4, roda_bebas: 0.08, angin: 2, kali: 1.5, burung: 2, jangkrik: 2, kodok: 2 } as const;
export type Pendek = keyof typeof PENDEK;
export type Berulang = keyof typeof LOOP;
export const DAFTAR_PENDEK = Object.keys(PENDEK) as Pendek[], DAFTAR_LOOP = Object.keys(LOOP) as Berulang[];
const HEWAN_MAKS = 3;

let ctx: AudioContext | null = null, utama: GainNode, efek: GainNode, suasana: GainNode, dijeda = false, hewanAktif = 0;
/** Gerbang suara dunia. Ditutup saat jeda, sedangkan bunyi menu langsung ke `efek`. */
let gerbang: Record<Bus, GainNode>;
const isi = new Map<string, AudioBuffer>(), terakhir = new Map<Pendek, number>(), aktif = new Set<AudioScheduledSourceNode>();
const alamat = (nama: string) => `${import.meta.env.BASE_URL}suara/${nama}.mp3`;

function nyalakan() {
  if (ctx) { if (ctx.state === 'suspended' && !document.hidden) void ctx.resume(); return; }
  ctx = new AudioContext(); const buat = (ke: AudioNode, v: number) => { const g = ctx!.createGain(); g.gain.value = v; g.connect(ke); return g; };
  utama = buat(ctx.destination, setelan.volume); efek = buat(utama, setelan.efek); suasana = buat(utama, setelan.suasana);
  gerbang = { efek: buat(efek, dijeda ? 0 : 1), suasana: buat(suasana, dijeda ? 0 : 1) };
  adzan.siapkan(); void muatSuara();
}
addEventListener('pointerdown', nyalakan); addEventListener('keydown', nyalakan);
ikuti((s) => { if (ctx) { utama.gain.value = s.volume; efek.gain.value = s.efek; suasana.gain.value = s.suasana; } });
// loop gambar berhenti di tab tersembunyi, jadi suara dihentikan dari sini, bukan dari game.step
addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) void ctx.suspend(); else void ctx.resume(); adzan.sesuaikan(); });

/** Mencampur ujung rekaman ke awalnya supaya sambungannya tidak terdengar. Tepinya dibuang sedikit karena MP3 menambah hening di sana. */
function sambung(b: AudioBuffer, detik: number) {
  const x = b.getChannelData(0), tepi = Math.round(b.sampleRate * 0.03), f = Math.round(b.sampleRate * detik), n = b.length - tepi * 2 - f, hasil = ctx!.createBuffer(1, n, b.sampleRate), y = hasil.getChannelData(0);
  for (let i = 0; i < n; i++) y[i] = x[tepi + i];
  for (let i = 0; i < f; i++) { const t = (i / f) * (Math.PI / 2); y[i] = x[tepi + i] * Math.sin(t) + x[tepi + n + i] * Math.cos(t); }
  return hasil;
}
/** Muat semua rekaman di latar. Yang gagal dimuat hanya tidak berbunyi. */
export async function muatSuara() {
  const nama = [...DAFTAR_LOOP, ...DAFTAR_PENDEK.flatMap((n) => (PENDEK[n] === 1 ? [n] : Array.from({ length: PENDEK[n] }, (_, i) => `${n}_${i + 1}`)))];
  await Promise.all(nama.map(async (n) => {
    try {
      const r = await fetch(alamat(n)); if (!r.ok) throw new Error(String(r.status));
      const b = await ctx!.decodeAudioData(await r.arrayBuffer()); isi.set(n, n in LOOP ? sambung(b, LOOP[n as Berulang]) : b);
    } catch (err) { console.warn(`Suara "${n}" gagal dimuat`, err); }
  }));
}

const halus = (p: AudioParam, v: number, tempo = 0.06) => p.setTargetAtTime(v, ctx!.currentTime, tempo);
function pemosisi(ref: number, turun = 1) { const p = ctx!.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = turun; return p; }
function letakkan(p: PannerNode, q: Titik) { p.positionX.value = q.x; p.positionY.value = q.y; p.positionZ.value = q.z; }
/** Telinga pemain. `yaw` = arah kamera dari input: kamera melihat ke -(sin yaw, cos yaw). */
export function pendengar(q: Titik, yaw: number) {
  if (!ctx) return; const l = ctx.listener;
  if (!l.positionX) { l.setPosition(q.x, q.y + 1.1, q.z); l.setOrientation(-Math.sin(yaw), 0, -Math.cos(yaw), 0, 1, 0); return; } // Firefox lama
  l.positionX.value = q.x; l.positionY.value = q.y + 1.1; l.positionZ.value = q.z; l.forwardX.value = -Math.sin(yaw); l.forwardY.value = 0; l.forwardZ.value = -Math.cos(yaw);
}
/** Bisukan suara dunia selama menu terbuka. */
export function jedaDunia(ya: boolean) { dijeda = ya; if (ctx) for (const g of Object.values(gerbang)) halus(g.gain, ya ? 0 : 1, 0.05); adzan.sesuaikan(); }

export interface Opsi { pos?: Titik; vol?: number; laju?: number; /** Jarak (m) saat volumenya penuh. */ ref?: number; bus?: Bus; selesai?: () => void }
/** Bunyikan suara pendek sekali, memilih variasi yang berbeda dari sebelumnya. Mengembalikan false kalau belum siap. */
export function mainkan(nama: Pendek, o: Opsi = {}) {
  if (!ctx || dijeda || ctx.state !== 'running') return false;
  const n = PENDEK[nama]; let k = 0;
  if (n > 1) { const lama = terakhir.get(nama); k = Math.floor(Math.random() * (lama === undefined ? n : n - 1)); if (lama !== undefined && k >= lama) k++; terakhir.set(nama, k); }
  const b = isi.get(n > 1 ? `${nama}_${k + 1}` : nama); if (!b) return false;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = o.laju ?? 1; g.gain.value = o.vol ?? 1; s.connect(g);
  let akhir: AudioNode = g; if (o.pos) { const p = pemosisi(o.ref ?? 3); letakkan(p, o.pos); g.connect(p); akhir = p; }
  akhir.connect(gerbang[o.bus ?? 'efek']); aktif.add(s);
  s.onended = () => { aktif.delete(s); akhir.disconnect(); o.selesai?.(); };
  s.start(); return true;
}
/** Suara hewan di dunia, paling banyak tiga sekaligus. */
export function hewan(nama: Pendek, pos: Titik, vol: number, ref: number, laju = 1) {
  if (hewanAktif < HEWAN_MAKS && mainkan(nama, { pos, vol, ref, laju: laju * (0.96 + Math.random() * 0.08), selesai: () => hewanAktif-- })) hewanAktif++;
}

/** Suara berulang. Panggil `atur` tiap frame: sumbernya dibuat saat mulai terdengar, dan dilepas saat volumenya nol. */
export class Loop {
  private s: AudioBufferSourceNode | null = null; private g!: GainNode; private f!: BiquadFilterNode; private p: PannerNode | null = null;
  constructor(readonly nama: Berulang, private o: { ref?: number; bus?: Bus } = {}) {}
  get hidup() { return !!this.s; }
  /** `pos` hanya untuk loop yang dibuat dengan `ref`. `saring` = batas atas nada (Hz). */
  atur(vol: number, laju = 1, pos?: Titik, saring = 20000) {
    if (!ctx) return;
    if (vol < 0.002) return this.henti();
    if (!this.s) {
      const b = isi.get(this.nama); if (!b) return;
      this.s = ctx.createBufferSource(); this.s.buffer = b; this.s.loop = true; this.s.playbackRate.value = laju;
      this.g = ctx.createGain(); this.g.gain.value = 0; this.f = ctx.createBiquadFilter(); this.f.type = 'lowpass'; this.f.frequency.value = saring; this.s.connect(this.f).connect(this.g);
      const ke = gerbang[this.o.bus ?? 'efek']; if (this.o.ref) { this.p = pemosisi(this.o.ref); this.g.connect(this.p).connect(ke); } else this.g.connect(ke);
      this.s.start(0, Math.random() * b.duration); aktif.add(this.s);
    }
    if (this.p && pos) letakkan(this.p, pos);
    halus(this.g.gain, vol, 0.1); halus(this.s.playbackRate, laju, 0.1); halus(this.f.frequency, Math.min(saring, ctx.sampleRate / 2), 0.1);
  }
  henti() {
    const { s, g, p } = this; if (!s || !ctx) return; this.s = this.p = null;
    halus(g.gain, 0, 0.08); s.stop(ctx.currentTime + 0.5); s.onended = () => { aktif.delete(s); (p ?? g).disconnect(); };
  }
}

/** Adzan dialirkan dari berkasnya, supaya rekaman beberapa menit tidak memenuhi memori. */
export const adzan = {
  el: null as HTMLAudioElement | null, jalan: false, g: null as GainNode | null, p: null as PannerNode | null, mati: 0,
  siapkan() {
    const el = (this.el = new Audio(alamat('adzan'))); el.preload = 'auto'; el.onended = () => { this.jalan = false; };
    this.g = ctx!.createGain(); this.p = pemosisi(30, 0.6); ctx!.createMediaElementSource(el).connect(this.g).connect(this.p).connect(gerbang.suasana);
  },
  mulai(pos: Titik) {
    if (!this.el || this.jalan) return; clearTimeout(this.mati);
    letakkan(this.p!, pos); this.g!.gain.cancelScheduledValues(0); this.g!.gain.value = 1; this.el.currentTime = 0; this.jalan = true; this.sesuaikan();
  },
  /** Redupkan lalu berhenti. */
  henti(detik = 2) {
    if (!this.jalan) return; this.jalan = false; halus(this.g!.gain, 0, detik / 4); clearTimeout(this.mati); this.mati = window.setTimeout(() => this.el!.pause(), detik * 1000);
  },
  /** Samakan pemutar dengan keadaan jeda dan tab. */
  sesuaikan() {
    if (!this.el || !this.jalan) return;
    if (dijeda || document.hidden) this.el.pause(); else this.el.play().catch(() => { this.jalan = false; });
  },
};

const PIJAK: Record<Permukaan, [Pendek, number, number]> = { // suara, volume, nada
  aspal: ['langkah_keras', 0.75, 0.92], paving: ['langkah_keras', 0.8, 1], beton: ['langkah_keras', 0.8, 1.1], keramik: ['langkah_keramik', 0.7, 1], tanah: ['langkah_tanah', 0.8, 1], rumput: ['langkah_rumput', 0.6, 1], lumpur: ['langkah_lumpur', 0.9, 1], air: ['langkah_air', 0.9, 1],
};
const GELINDING: Record<Permukaan, [number, number]> = { // volume, batas atas nada (Hz)
  aspal: [0.5, 1800], paving: [0.75, 2800], beton: [0.5, 2100], keramik: [0.4, 1600], tanah: [1, 9000], rumput: [0.8, 3500], lumpur: [0.9, 1300], air: [0.9, 800],
};
/** Ban, rantai, dan roda bebas sepeda. */
export class BunyiSepeda {
  private ban = new Loop('ban'); private rantai = new Loop('rantai'); private bebas = new Loop('roda_bebas'); private t = 0; private di: Permukaan = 'tanah';
  update(dt: number, laju: number, kayuh: boolean, di: () => Permukaan) {
    const v = Math.min(1.2, laju / 10); if (v < 0.04) { this.ban.henti(); this.rantai.henti(); this.bebas.henti(); this.t = 0; return; }
    if ((this.t -= dt) <= 0) { this.t = 0.2; this.di = di(); }
    const [vol, saring] = GELINDING[this.di];
    this.ban.atur(vol * Math.min(1, 0.2 + v), 0.7 + v * 0.6, undefined, saring); this.rantai.atur(kayuh ? 0.3 : 0, 0.6 + v * 0.6); this.bebas.atur(kayuh ? 0 : 0.35, 0.45 + v);
  }
}

// ---------- bunyi sintetis ----------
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
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.12, i * 0.1)),
  fail: () => tone(260, 120, 0.3, 'triangle', 0.12),
  bell: () => { tone(2100, 2050, 0.35, 'sine', 0.1); tone(2100, 2050, 0.45, 'sine', 0.1, 0.13); },
  honk: (pos: Titik, motor: boolean) => { mainkan('klakson', { pos, vol: 0.8, laju: motor ? 1.35 : 1, ref: 6 }); },
  /** Satu langkah, atau mendarat setelah lompat. `laju` dalam m/detik. */
  langkah(di: Permukaan, laju: number, mendarat = false) {
    const [nama, vol, nada] = PIJAK[di]; mainkan(nama, { vol: vol * (mendarat ? 1.5 : 0.6 + Math.min(1, laju / 6.2) * 0.5), laju: nada * (mendarat ? 0.85 : 0.94 + Math.random() * 0.12) });
  },
};
/** Untuk alat uji: simpul keluaran dan jumlah sumber yang sedang berbunyi. */
export const uji = () => ({ ctx, utama, isi: isi.size, aktif: aktif.size, adzan: adzan.jalan });
