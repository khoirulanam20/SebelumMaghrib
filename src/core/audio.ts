// Semua bunyi game: berkasnya di public/suara (asalnya di SUMBER.md).
import type { Permukaan } from '../world/layout';
import { kodeSuara } from './ucapan';
import { ikuti, setelan } from './setelan';
import { layarMuat } from './memuat';
import { pijakan } from './bunyiAturan';

interface Titik { x: number; y: number; z: number }
type Bus = 'efek' | 'suasana';
/** Jumlah variasi tiap suara pendek. 1 = berkas tanpa nomor. */
const PENDEK = {
  klakson: 1, bel: 1, jago: 4, babon: 3, ayam_ribut: 1, kucing: 4, kucing_geram: 1, plung: 1, tendang: 1, cebur: 1, koin: 1, menang: 1, gagal: 1, klik: 1, terengah: 1, perut: 1, sendok: 4, rumah_piring: 1, rumah_tv: 1, rumah_obrol: 1, rumah_bayi: 1,
  langkah_paving_jalan: 6, langkah_paving_lari: 6, langkah_aspal_jalan: 6, langkah_aspal_lari: 6, langkah_keramik_jalan: 5, langkah_keramik_lari: 6, langkah_tanah_jalan: 6, langkah_tanah_lari: 6,
  langkah_rumput_jalan: 6, langkah_rumput_lari: 6, langkah_lumpur_jalan: 6, langkah_lumpur_lari: 6, langkah_air_jalan: 6, langkah_air_lari: 6,
} as const;
/** Suara berulang, dengan lama campuran ujung ke awalnya (detik). */
const LOOP = { motor: 0.3, angkot: 0.5, mobil: 0.5, ban: 0.8, rantai: 0.4, roda_bebas: 0.08, angin: 2, kali: 1.5, burung: 2, jangkrik: 2, kodok: 2 } as const;
export type Pendek = keyof typeof PENDEK;
/** `hujan` dan `tonggeret` tidak punya berkas: dibuat sendiri, lihat `desisHujan` dan `dengingTonggeret`. */
export type Berulang = keyof typeof LOOP | 'hujan' | 'tonggeret';
export const DAFTAR_PENDEK = Object.keys(PENDEK) as Pendek[], DAFTAR_LOOP = Object.keys(LOOP) as Berulang[];
const HEWAN_MAKS = 3;

let ctx: AudioContext | null = null, utama: GainNode, efek: GainNode, suasana: GainNode, dijeda = false, hewanAktif = 0;
/** Gerbang suara dunia. Ditutup saat jeda, sedangkan bunyi menu langsung ke `efek`. */
let gerbang: Record<Bus, GainNode>;
const isi = new Map<string, AudioBuffer>(), terakhir = new Map<Pendek, number>(), aktif = new Set<AudioScheduledSourceNode>();
const alamat = (nama: string) => `${import.meta.env.BASE_URL}suara/${nama}.mp3`;

function nyalakan() {
  if (layarMuat.tampil) return; // ketukan selama memuat hanya untuk jingle: suara lain jangan berebut unduhan dengan model
  if (ctx) { bangun(); return; }
  ctx = new AudioContext(); const buat = (ke: AudioNode, v: number) => { const g = ctx!.createGain(); g.gain.value = v; g.connect(ke); return g; };
  utama = buat(ctx.destination, setelan.volume); efek = buat(utama, setelan.efek); suasana = buat(utama, setelan.suasana);
  gerbang = { efek: buat(efek, dijeda ? 0 : 1), suasana: buat(suasana, dijeda ? 0 : 1) };
  adzan.siapkan(); pujian.siapkan(); suaraDialog.siapkan(); void muatSuara();
}
/** Safari memberi keadaan "interrupted" sesudah pindah aplikasi atau ditelepon, dan bisa menolak bangun sebelum layar diketuk lagi. */
function bangun() { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) ctx.resume().catch(() => {}); }
addEventListener('pointerdown', nyalakan); addEventListener('keydown', nyalakan);
// Di iPhone yang dianggap ketukan adalah saat jarinya diangkat. Pemutar adzan juga harus pernah diputar dari ketukan, supaya boleh berbunyi sendiri sesudahnya.
let terbuka = false;
addEventListener('touchend', () => {
  nyalakan(); if (terbuka || !ctx) return; terbuka = true;
  for (const q of [adzan, pujian]) if (q.el && !q.jalan) { q.el.play().catch(() => {}); q.el.pause(); }
}, true);
ikuti((s) => { if (ctx) { utama.gain.value = s.volume; efek.gain.value = s.efek; suasana.gain.value = s.suasana; suaraDialog.g!.gain.value = s.dialog; } });
// loop gambar berhenti di tab tersembunyi, jadi suara dihentikan dari sini, bukan dari game.step
addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) void ctx.suspend(); else bangun(); adzan.sesuaikan(); pujian.sesuaikan(); });

/** Mencampur ujung rekaman ke awalnya supaya sambungannya tidak terdengar. Tepinya dibuang sedikit karena MP3 menambah hening di sana. */
function sambung(b: AudioBuffer, detik: number) {
  const x = b.getChannelData(0), tepi = Math.round(b.sampleRate * 0.03), f = Math.round(b.sampleRate * detik), n = b.length - tepi * 2 - f, hasil = ctx!.createBuffer(1, n, b.sampleRate), y = hasil.getChannelData(0);
  for (let i = 0; i < n; i++) y[i] = x[tepi + i];
  for (let i = 0; i < f; i++) { const t = (i / f) * (Math.PI / 2); y[i] = x[tepi + i] * Math.sin(t) + x[tepi + n + i] * Math.cos(t); }
  return hasil;
}
/** Suara hujan: desis yang dilunakkan, ditambah tetes-tetes kecil. */
function desisHujan() {
  const hz = 22050, n = hz * 5, b = ctx!.createBuffer(1, n, hz), x = b.getChannelData(0); let a = 0, c = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a += (w - a) * 0.55; c += (a - c) * 0.06; x[i] = (a - c) * 0.16; }
  for (let k = 0; k < 900; k++) { const i0 = Math.floor(Math.random() * (n - 400)), f = 0.35 + Math.random() * 0.5, v = 0.03 + Math.random() * 0.09; for (let i = 0; i < 260; i++) x[i0 + i] += Math.sin(i * f) * Math.exp(-i / 45) * v; }
  return sambung(b, 0.8);
}
/**
 * Tonggeret siang hari: denging tinggi yang bergetar rapat, naik pelan, bertahan, lalu surut. Dua ekor dengan nada dan giliran berbeda, supaya tidak terdengar seperti mesin.
 */
function dengingTonggeret() {
  const hz = 22050, lama = 13, n = hz * lama, b = ctx!.createBuffer(1, n, hz), x = b.getChannelData(0), P = Math.PI * 2; let a = 0, c = 0;
  for (const [mulai, panjang, nada, keras, getar] of [[0.3, 6.4, 1, 1, 168], [6.2, 5.6, 0.91, 0.55, 151]]) {
    for (let i = Math.round(mulai * hz), akhir = Math.min(n, Math.round((mulai + panjang) * hz)); i < akhir; i++) {
      const t = i / hz, u = (t - mulai) / panjang, selubung = Math.min(1, u / 0.28) ** 1.6 * Math.min(1, (1 - u) / 0.22) ** 1.3, w = Math.random() * 2 - 1; a += (w - a) * 0.7; c += (a - c) * 0.35;
      const denyut = (0.5 + 0.5 * Math.sin(P * getar * t)) ** 2, ayun = 0.8 + 0.2 * Math.sin(P * (4.2 + 2.5 * u) * t), f = 4400 * nada;
      x[i] += (Math.sin(P * f * t) * 0.5 + Math.sin(P * f * 1.09 * t + 1) * 0.3 + Math.sin(P * f * 1.21 * t + 2) * 0.2 + (a - c) * 1.2) * denyut * ayun * selubung * keras * 0.22;
    }
  }
  return sambung(b, 0.3);
}
/** Muat semua rekaman di latar. Yang gagal dimuat hanya tidak berbunyi. Hanya beberapa sekaligus, supaya rekaman dialog tidak ikut mengantre di belakangnya. */
export async function muatSuara() {
  const nama = [...DAFTAR_LOOP, ...DAFTAR_PENDEK.flatMap((n) => (PENDEK[n] === 1 ? [n] : Array.from({ length: PENDEK[n] }, (_, i) => `${n}_${i + 1}`)))];
  isi.set('hujan', desisHujan()); isi.set('tonggeret', dengingTonggeret()); const muat = async (n: string) => {
    try {
      const r = await fetch(alamat(n)); if (!r.ok) throw new Error(String(r.status));
      const b = await ctx!.decodeAudioData(await r.arrayBuffer()); isi.set(n, n in LOOP ? sambung(b, LOOP[n as keyof typeof LOOP]) : b);
    } catch (err) { console.warn(`Suara "${n}" gagal dimuat`, err); }
  };
  await Promise.all([0, 1, 2].map(async () => { for (let n; (n = nama.shift()); ) await muat(n); }));
}

export const halus = (p: AudioParam, v: number, tempo = 0.06) => p.setTargetAtTime(v, ctx!.currentTime, tempo);
export function pemosisi(ref: number, turun = 1) { const p = ctx!.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = turun; return p; }
/** Simpul untuk bunyi yang dirakit di berkas lain (bunyiKampung.ts), atau null selagi belum siap atau dijeda. */
export const alatBunyi = () => (ctx && !dijeda && ctx.state === 'running' ? { ctx, efek: gerbang.efek, suasana: gerbang.suasana } : null);
export function letakkan(p: PannerNode, q: Titik) { p.positionX.value = q.x; p.positionY.value = q.y; p.positionZ.value = q.z; }
/** Telinga pemain. `yaw` = arah kamera dari input: kamera melihat ke -(sin yaw, cos yaw). */
export function pendengar(q: Titik, yaw: number) {
  if (!ctx) return; const l = ctx.listener;
  if (!l.positionX) { l.setPosition(q.x, q.y + 1.1, q.z); l.setOrientation(-Math.sin(yaw), 0, -Math.cos(yaw), 0, 1, 0); return; } // Firefox lama
  l.positionX.value = q.x; l.positionY.value = q.y + 1.1; l.positionZ.value = q.z; l.forwardX.value = -Math.sin(yaw); l.forwardY.value = 0; l.forwardZ.value = -Math.cos(yaw);
}
/** Bisukan suara dunia selama menu terbuka. */
export function jedaDunia(ya: boolean) { dijeda = ya; if (ctx) for (const g of Object.values(gerbang)) halus(g.gain, ya ? 0 : 1, 0.05); adzan.sesuaikan(); pujian.sesuaikan(); suaraDialog.sesuaikan(); for (const q of SERUAN) q.sesuaikan(); }

export interface Opsi { pos?: Titik; vol?: number; laju?: number; /** Jarak (m) saat volumenya penuh. */ ref?: number; bus?: Bus; /** Bunyi menu: tetap terdengar saat jeda. */ menu?: boolean; selesai?: () => void }
/** Bunyikan suara pendek sekali, memilih variasi yang berbeda dari sebelumnya. Mengembalikan false kalau belum siap. */
export function mainkan(nama: Pendek, o: Opsi = {}) {
  if (!ctx || (dijeda && !o.menu) || ctx.state !== 'running') return false;
  const n = PENDEK[nama]; let k = 0;
  if (n > 1) { const lama = terakhir.get(nama); k = Math.floor(Math.random() * (lama === undefined ? n : n - 1)); if (lama !== undefined && k >= lama) k++; terakhir.set(nama, k); }
  const b = isi.get(n > 1 ? `${nama}_${k + 1}` : nama); if (!b) return false;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = o.laju ?? 1; g.gain.value = o.vol ?? 1; s.connect(g);
  let akhir: AudioNode = g; if (o.pos) { const p = pemosisi(o.ref ?? 3); letakkan(p, o.pos); g.connect(p); akhir = p; }
  akhir.connect(o.menu ? efek : gerbang[o.bus ?? 'efek']); aktif.add(s);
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

/** Adzan dan pujian dialirkan dari berkasnya, supaya rekaman beberapa menit tidak memenuhi memori. */
const pemutar = (nama: string, keras: number) => ({
  el: null as HTMLAudioElement | null, jalan: false, g: null as GainNode | null, p: null as PannerNode | null, mati: 0,
  siapkan() {
    const el = (this.el = new Audio(alamat(nama))); el.preload = keras < 1 ? 'metadata' : 'auto'; el.onended = () => { this.jalan = false; };
    this.g = ctx!.createGain(); this.p = pemosisi(30, 0.6); ctx!.createMediaElementSource(el).connect(this.g).connect(this.p).connect(gerbang.suasana);
  },
  /** `berkas` = rekaman lain dari yang terakhir diputar. */
  mulai(pos: Titik, berkas = nama) {
    if (!this.el || this.jalan) return; clearTimeout(this.mati); if (berkas !== nama) { nama = berkas; this.el.src = alamat(nama); }
    letakkan(this.p!, pos); this.g!.gain.cancelScheduledValues(0); this.g!.gain.value = keras; this.el.currentTime = 0; this.jalan = true; this.sesuaikan();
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
});
export const adzan = pemutar('adzan', 1);
/** Pujian dari toa musala menjelang magrib. */
export const pujian = pemutar('pujian_1', 0.8);

/**
 * Rekaman dialog, dicari menurut teksnya. Hanya satu yang berbunyi; kalimat tanpa rekaman cukup terbaca.
 * Dimuat utuh lewat `siap` sebelum gilirannya. Kalau baru diminta saat kalimatnya muncul, di HP rekamannya datang setelah kalimatnya lewat.
 */
export const suaraDialog = {
  g: null as GainNode | null, ukur: null as AnalyserNode | null, data: new Float32Array(512), jalan: false,
  simpanan: new Map<string, Promise<AudioBuffer | null>>(), s: null as AudioBufferSourceNode | null, b: null as AudioBuffer | null, /** Waktu mulai menurut jam audio, dan posisi terakhir saat dijeda (detik). */ sejak: 0, posisi: 0, /** Sebab kegagalan terakhir, dan yang memberi tahu pemain sekali saja: tanpa ini dialog yang bisu tidak ketahuan sebabnya. */ galat: '', lapor: null as ((teks: string) => void) | null, /** Lama menunggu berkasnya (detik). */ telat: 0, giliran: 0,
  siapkan() { this.g = ctx!.createGain(); this.g.gain.value = setelan.dialog; this.ukur = ctx!.createAnalyser(); this.ukur.fftSize = 512; this.ukur.connect(this.g).connect(utama); },
  muat(kode: string) {
    let p = this.simpanan.get(kode); if (p) { this.simpanan.delete(kode); this.simpanan.set(kode, p); return p; }
    p = fetch(alamat(`dialog/${kode}`), { priority: 'high' }).then(async (r) => { if (!r.ok) throw new Error(String(r.status)); return ctx!.decodeAudioData(await r.arrayBuffer()); })
      .catch((err) => { console.warn(`Dialog "${kode}" gagal dimuat`, err); this.galat = String(err); this.simpanan.delete(kode); this.lapor?.(`Suara dialog gagal dimuat (${this.galat})`); this.lapor = null; return null; });
    this.simpanan.set(kode, p); if (this.simpanan.size > 60) this.simpanan.delete(this.simpanan.keys().next().value!); return p;
  },
  /** Muat rekaman kalimat yang sebentar lagi diucapkan, urut dari yang pertama. */
  async siap(teks: (string | undefined)[]) { for (const t of teks) { const kode = t && kodeSuara(t); if (kode && ctx) await this.muat(kode); } },
  tetap: false,
  /** Mengembalikan true kalau kalimatnya punya rekaman. `tetap` = berbunyi juga selama dunia berhenti, misalnya di meja warung. */
  ucap(teks: string, tetap = false) {
    this.henti(); this.tetap = tetap; const kode = kodeSuara(teks); if (!kode) return false; if (!ctx) return true;
    if (!setelan.dialog || !setelan.volume) { this.lapor?.('Suara dialog sedang 0%. Nyalakan di Setelan, bagian Suara.'); this.lapor = null; }
    const no = this.giliran, t0 = performance.now(); this.jalan = true; this.b = null; this.posisi = 0; this.telat = 0;
    void this.muat(kode).then((b) => { if (no !== this.giliran) return; if (!b) { this.jalan = false; return; } this.b = b; this.telat = (performance.now() - t0) / 1000; this.sesuaikan(); }); return true;
  },
  lepas() { if (!this.s) return; this.s.onended = null; this.s.stop(); this.s.disconnect(); this.s = null; },
  henti() { this.giliran++; this.jalan = false; this.b = null; this.lepas(); },
  /** Sisa rekaman yang sedang berbunyi (detik), atau null kalau tidak ada. */
  sisa() { return !this.jalan ? null : !this.b ? 1 : Math.max(0, this.b.duration - (this.s ? ctx!.currentTime - this.sejak : this.posisi)); },
  /** Panjang rekaman yang sedang dipakai termasuk waktu menunggunya, atau `lain` kalau belum diketahui. */
  lama(lain: number) { return this.b ? this.b.duration + this.telat : lain; },
  /** Kerasnya suara sekarang, 0..1, untuk gerak mulut. */
  keras() { if (!this.ukur || !this.jalan) return 0; this.ukur.getFloatTimeDomainData(this.data); let q = 0; for (const v of this.data) q += v * v; return Math.min(1, Math.sqrt(q / this.data.length) * 4.5); },
  /** Bunyikan satu kalimat dari menu setelan, dan kembalikan kabarnya kalau tidak berbunyi. */
  async coba() {
    nyalakan(); this.galat = ''; const b = await this.muat('mbah_01_01'); if (!b) return `Rekamannya gagal dimuat: ${this.galat}`; if (!setelan.dialog || !setelan.volume) return 'Volumenya 0%. Geser ke kanan.';
    this.contoh?.stop(); const s = (this.contoh = ctx!.createBufferSource()); s.buffer = b; s.connect(this.ukur!); s.onended = () => s.disconnect(); s.start(); let puncak = 0;
    for (let i = 0; i < 12; i++) { await new Promise((r) => setTimeout(r, 100)); this.ukur!.getFloatTimeDomainData(this.data); for (const v of this.data) puncak = Math.max(puncak, Math.abs(v)); }
    return ctx!.state !== 'running' ? `Pemutar suaranya belum menyala (${ctx!.state}).` : puncak < 0.005 ? 'Rekamannya diputar, tetapi isinya kosong.' : `Suara Mbah sedang diputar (${Math.round(setelan.dialog * 100)}%).`;
  },
  contoh: null as AudioBufferSourceNode | null,
  /** Samakan dengan keadaan jeda. Di tab tersembunyi seluruh audio sudah dihentikan. */
  sesuaikan() {
    if (!this.jalan || !this.b) return; if (dijeda && !this.tetap) { if (this.s) { this.posisi = ctx!.currentTime - this.sejak; this.lepas(); } return; } if (this.s) return;
    const s = (this.s = ctx!.createBufferSource()); s.buffer = this.b; s.connect(this.ukur!); s.onended = () => { s.disconnect(); if (this.s === s) { this.s = null; this.jalan = false; } }; this.sejak = ctx!.currentTime - this.posisi; s.start(0, this.posisi);
  },
};

/** Corong pengeras suara: sempit, sedikit pecah, dan memantul di kampung. */
function corong(dari: AudioNode) {
  const c = ctx!, hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), w = c.createWaveShaper(), gema = c.createDelay(1), balik = c.createGain(), ke = c.createGain(); hp.type = 'highpass'; hp.frequency.value = 480; lp.type = 'lowpass'; lp.frequency.value = 3000;
  w.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh(((i - 128) / 128) * 3) * 0.6); gema.delayTime.value = 0.19; balik.gain.value = 0.26; dari.connect(hp).connect(lp).connect(w).connect(ke); w.connect(gema).connect(balik).connect(gema); balik.connect(ke); return ke;
}
const SERUAN = new Set<Seruan>();
/** Rekaman yang terdengar dari satu titik di dunia, misalnya seruan penjual dan toa. Mengikuti volume dialog, tetapi tidak memotong dialog yang sedang berjalan. */
export class Seruan {
  jalan = false; private s: AudioBufferSourceNode | null = null; private g: GainNode | null = null; private p: PannerNode | null = null; private no = 0; private vol = 1;
  constructor(private o: { ref: number; turun: number; toa?: boolean }) { SERUAN.add(this); }
  /** `usai` dipanggil kalau rekamannya habis, bukan kalau dihentikan. */
  ucap(teks: string, pos: Titik, usai?: () => void) {
    const kode = kodeSuara(teks); if (!kode || !ctx || this.jalan) return; this.jalan = true; const no = ++this.no;
    void suaraDialog.muat(kode).then((b) => {
      if (no !== this.no) return; if (!b) { this.jalan = false; usai?.(); return; } const s = (this.s = ctx!.createBufferSource()), g = (this.g = ctx!.createGain()), p = (this.p = pemosisi(this.o.ref, this.o.turun)); s.buffer = b; g.gain.value = 0; letakkan(p, pos); (this.o.toa ? corong(s) : s).connect(g).connect(p).connect(suaraDialog.g!);
      s.onended = () => { setTimeout(() => p.disconnect(), 900); if (this.s === s) { this.s = null; this.jalan = false; usai?.(); } }; this.sesuaikan(); s.start();
    });
  }
  atur(vol: number, pos?: Titik) { this.vol = vol; if (!this.s) return; if (pos) letakkan(this.p!, pos); halus(this.g!.gain, vol, 0.12); }
  /** Selama jeda rekamannya berhenti di tempat, lalu diteruskan. */
  sesuaikan() { if (this.s) { this.s.playbackRate.value = dijeda ? 0 : 1; halus(this.g!.gain, dijeda ? 0 : this.vol, 0.03); } }
  henti() { this.no++; this.jalan = false; const { s, g } = this; this.s = null; if (s && ctx) { halus(g!.gain, 0, 0.08); s.stop(ctx.currentTime + 0.4); } }
}

/** Seberapa basah tanah sesudah hujan, 0..1. Diisi dari suara.ts tiap frame; dibaca bunyi langkah. */
let lembap = 0;
export function aturLembap(v: number) { lembap = v; }
const catatan = { alas: '', vol: 0, nada: 0, cipak: 0, n: 0 };
/** Laju jalan biasa (m/detik). */
export const LAJU_JALAN = 2.4;
/** Batas laju (m/detik) antara jalan dan lari, untuk pose dan bunyi langkah. */
export const LAJU_LARI = 4.6;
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

/** Radio tua di markas: lagu pendek yang dirakit sendiri, terdengar tipis dan berkeresek. */
export const radio = {
  s: null as AudioBufferSourceNode | null, g: null as GainNode | null, b: null as AudioBuffer | null,
  rakit() {
    const r = 22050, ketuk = 0.27, lagu = [0, 3, 5, 7, 5, 3, 5, 0, 0, 3, 5, 8, 7, 5, 3, 3, 7, 7, 8, 10, 8, 7, 5, 7, 5, 3, 5, 3, 0, -2, 0, 0], bas = [0, 0, 5, 5, 8, 7, 5, 0], n = Math.round(r * ketuk * lagu.length), b = ctx!.createBuffer(1, n, r), y = b.getChannelData(0);
    const nada = (k: number) => 220 * 2 ** (k / 12), acak = (i: number) => { const q = Math.sin(i * 127.1) * 43758.5; return (q - Math.floor(q)) * 2 - 1; };
    for (let i = 0; i < n; i++) {
      const t = i / r, k = Math.floor(t / ketuk), u = t - k * ketuk, f = nada(lagu[k % lagu.length]) * 2, fb = nada(bas[Math.floor(k / 4) % 8]) / 2, a = Math.min(1, u * 60) * Math.exp(-u * 3.2), p = t * f + 0.004 * Math.sin(t * 34) * f * 0.1;
      const suling = Math.sin(6.283 * p) + 0.35 * Math.sin(12.566 * p) + 0.2 * Math.sin(18.85 * p), dung = u < 0.16 && k % 4 !== 1 ? Math.sin(6.283 * (150 - 180 * u) * u) * Math.exp(-u * 16) : 0;
      y[i] = 0.3 * suling * a + 0.3 * Math.sign(Math.sin(6.283 * t * fb)) * 0.4 * Math.exp(-u * 4) + 0.5 * dung + 0.05 * acak(i) + (acak(Math.floor(i / 9)) > 0.996 ? 0.35 * acak(i) : 0);
    }
    return b;
  },
  /** Volume 0..1. Nol = mati. */
  atur(v: number) {
    if (!ctx) return; if (v <= 0) { const { s, g } = this; if (s && g) { this.s = this.g = null; halus(g.gain, 0, 0.3); s.stop(ctx.currentTime + 1.5); s.onended = () => g.disconnect(); } return; }
    if (!this.s) {
      this.s = ctx.createBufferSource(); this.s.buffer = this.b ??= this.rakit(); this.s.loop = true; this.g = ctx.createGain(); this.g.gain.value = 0;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 0.8; this.s.connect(f).connect(this.g).connect(gerbang.suasana); this.s.start();
    }
    halus(this.g!.gain, v * (suaraDialog.jalan ? 0.09 : 0.2), 0.25);
  },
};
/** Nada pendek berurutan, dibuat langsung tanpa rekaman. */
function nada(daftar: number[], tipe: OscillatorType, vol: number, jarak: number, menu = false) {
  if (!ctx || (dijeda && !menu) || ctx.state !== 'running') return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), akhir = t + daftar.length * jarak; o.type = tipe; g.gain.setValueAtTime(0, t);
  daftar.forEach((f, i) => { const a = t + i * jarak; o.frequency.setValueAtTime(f, a); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(vol, a + Math.min(0.02, jarak * 0.2)); g.gain.linearRampToValueAtTime(0, a + jarak * 0.95); });
  o.connect(g).connect(menu ? efek : gerbang.efek); o.start(t); o.stop(akhir + 0.05); o.onended = () => g.disconnect();
}
/** Satu dentang logam: nada dasar dan dua nada atas yang tidak selaras, lalu meluruh. */
export function dentang(f: number, vol: number, mulai: number, ke: AudioNode = gerbang?.efek) {
  if (!ctx || dijeda || ctx.state !== 'running') return; const t = ctx.currentTime + mulai;
  for (const [k, v, lama] of [[1, 1, 1.3], [2.76, 0.5, 0.7], [5.4, 0.22, 0.28]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0004, t + lama); o.connect(g).connect(ke); o.start(t); o.stop(t + lama + 0.02); o.onended = () => g.disconnect(); }
}
export const sfx = {
  /** Bunyi gimbot, juga selama dunia dijeda. */ gimbot: (daftar: number[], jarak: number) => nada(daftar, 'square', 0.045, jarak, true),
  blip: () => { mainkan('klik', { menu: true, vol: 0.3 }); },
  /** Selembar kertas dibalik. Terdengar juga selama dunia dijeda. */
  kertas: () => { mainkan('langkah_rumput_jalan', { menu: true, vol: 0.55, laju: 1.9 + Math.random() * 0.3 }); },
  coin: () => { mainkan('koin', { menu: true, vol: 0.35 }); },
  win: () => { mainkan('menang', { menu: true, vol: 0.45 }); },
  jago: () => { mainkan('jago', { vol: 0.3 }); },
  fail: () => { mainkan('gagal', { menu: true, vol: 0.4 }); },
  kick: () => { mainkan('tendang', { vol: 0.9, laju: 0.95 + Math.random() * 0.1 }); },
  /** Bola disentuh pelan: dioper, dihentikan, atau memantul. */
  operBola: () => { mainkan('tendang', { vol: 0.45, laju: 1.15 + Math.random() * 0.1 }); },
  giringBola: (laju: number) => { mainkan('tendang', { vol: 0.1 + laju * 0.02, laju: 1.35 + Math.random() * 0.15 }); },
  jaring: () => { mainkan('langkah_rumput_lari', { vol: 0.8, laju: 0.55 }); },
  /** Buku jari di daun pintu. */
  ketuk: () => { mainkan('tendang', { vol: 0.4, laju: 2.3 + Math.random() * 0.15 }); },
  /** Sapuan lidi di tanah. */
  sapu: () => { mainkan('langkah_rumput_lari', { vol: 0.5, laju: 0.7 + Math.random() * 0.12 }); },
  /** Segenggam jagung jatuh ke tanah. */
  tabur: () => { mainkan('langkah_rumput_jalan', { vol: 0.7, laju: 1.6 }); },
  /** Dua kelereng beradu. */
  kelereng: (keras: number) => { mainkan('klik', { vol: 0.25 + 0.6 * Math.min(1, keras), laju: 1.7 + Math.random() * 0.3 }); },
  /** Siulan dua jari: naik tajam, lalu turun panjang. */
  siul: () => {
    if (!ctx || dijeda || ctx.state !== 'running') return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = o.frequency, v = g.gain; o.type = 'sine';
    f.setValueAtTime(1500, t); f.exponentialRampToValueAtTime(2700, t + 0.22); f.setValueAtTime(1700, t + 0.34); f.exponentialRampToValueAtTime(2500, t + 0.48); f.exponentialRampToValueAtTime(1300, t + 0.95);
    v.setValueAtTime(0, t); v.linearRampToValueAtTime(0.13, t + 0.05); v.linearRampToValueAtTime(0.11, t + 0.2); v.linearRampToValueAtTime(0, t + 0.27); v.setValueAtTime(0, t + 0.34); v.linearRampToValueAtTime(0.14, t + 0.42); v.linearRampToValueAtTime(0, t + 0.97);
    o.connect(g).connect(gerbang.efek); o.start(t); o.stop(t + 1); o.onended = () => g.disconnect();
  },
  /** Tanda honor: dua nada naik, atau dua nada turun. */
  honor: (naik: boolean) => nada(naik ? [523, 784] : [330, 247], 'triangle', 0.16, 0.17),
  /** Farel bersiul pelan sambil berjalan. */
  siulan: () => nada([1319, 1568, 1760, 1568, 2093, 1760], 'sine', 0.035, 0.2),
  /** Bersin yang ditahan: tarikan napas pendek, lalu semburan. */
  bersin: (pos: Titik, keras: number) => {
    if (!ctx || dijeda || ctx.state !== 'running') return; const c = ctx, r = c.sampleRate, n = Math.round(r * 0.62), b = c.createBuffer(1, n, r), y = b.getChannelData(0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = pemosisi(4);
    for (let i = 0; i < n; i++) { const u = i / r; y[i] = (Math.random() * 2 - 1) * (u < 0.2 ? 0.8 * u : u < 0.27 ? 0 : Math.exp(-(u - 0.27) * 11)) + (u > 0.27 ? 0.35 * Math.sin(u * 1500 - u * u * 700) * Math.exp(-(u - 0.27) * 16) : 0); }
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.6; g.gain.value = 0.9 * keras; letakkan(p, pos); s.connect(f).connect(g).connect(p).connect(gerbang.efek); s.start(); s.onended = () => p.disconnect();
  },
  splash: () => { mainkan('cebur', { vol: 0.6 }); },
  /** Farel kehabisan napas, dan perutnya yang kosong. */
  terengah: () => { mainkan('terengah', { vol: 0.4 }); }, perut: () => { mainkan('perut', { vol: 0.5 }); }, sendok: () => { mainkan('sendok', { vol: 0.3 }); },
  bell: () => { mainkan('bel', { vol: 0.45 }); },
  /** Bel kuno Mbah Karso: dua dentang kuningan yang bergantian dan lama berdengung. */
  belKuno: () => { dentang(1108, 0.1, 0); dentang(831, 0.12, 0.17); dentang(1108, 0.07, 0.34); },
  /** Sepeda jatuh ke tanah: gedebuk, lalu belnya ikut berdenting. */
  roboh: (pos: Titik, keras: number) => { mainkan('tendang', { pos, vol: 0.9 * keras, laju: 0.6 }); mainkan('bel', { pos, vol: 0.22 * keras, laju: 1.35 }); },
  /** Roda menghantam gundukan atau mendarat. */
  guncang: (keras: number) => { mainkan('tendang', { vol: 0.4 * keras, laju: 0.75 }); mainkan('bel', { vol: 0.08 * keras, laju: 1.5 }); },
  honk: (pos: Titik, motor: boolean) => { mainkan('klakson', { pos, vol: 0.8, laju: motor ? 1.35 : 1, ref: 6 }); },
  /** Satu langkah, atau mendarat setelah lompat. `laju` dalam m/detik. */
  langkah(di: Permukaan, laju: number, mendarat = false) {
    const { alas, vol, nada, cipak } = pijakan(di, lembap), gaya = laju > LAJU_LARI ? 'lari' : 'jalan', kuat = mendarat ? 1.5 : 0.6 + Math.min(1, laju / 6.2) * 0.5; Object.assign(catatan, { alas, vol, nada, cipak }); catatan.n++;
    mainkan(`langkah_${alas}_${gaya}`, { vol: vol * kuat, laju: nada * (mendarat ? 0.85 : 0.94 + Math.random() * 0.12) });
    // tanah dan jalan yang masih basah: kecipak tipis di atas langkahnya
    if (cipak > 0.02) mainkan(`langkah_air_${gaya}`, { vol: cipak * kuat, laju: 1.2 + Math.random() * 0.15 });
  },
};
/** Untuk alat uji: simpul keluaran dan jumlah sumber yang sedang berbunyi. */
export const uji = () => ({ ctx, utama, isi: isi.size, aktif: aktif.size, adzan: adzan.jalan, pujian: pujian.jalan, lembap, langkah: { ...catatan }, kuat: (nama: string) => { const b = isi.get(nama); if (!b) return 0; const x = b.getChannelData(0); let q = 0; for (let i = 0; i < x.length; i += 4) q += x[i] * x[i]; return Math.sqrt(q / (x.length / 4)); } });
