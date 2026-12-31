import type { GameState } from './state';

// Aturan layang-layang: bambu, membuat, angin, menerbangkan, dan mengadu. Tanpa Three.js.

const jepit = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rata = (q: number[]) => (q.length ? q.reduce((a, b) => a + b, 0) / q.length : 0);

// ---------- layangan ----------
export const WARNA = ['#d8322c', '#f7c93e', '#2f6fc0', '#3f9a4c', '#ffffff', '#e98ac0', '#8a5ac0', '#2b2024'] as const;
export const MOTIF = ['Polos', 'Belah', 'Silang', 'Selempang'] as const;
export const GAMBAR = ['Tanpa gambar', 'Bintang', 'Mata', 'Ikan', 'Petir'] as const;
export interface Hias { a: number; b: number; motif: number; gambar: number }
/** `miring` -1..1: bilahnya lebih berat ke kiri atau ke kanan, jadi ia menarik ke sana. `berat`, `kuat`, dan `rapi` 0..1. */
export interface Layangan extends Hias { berat: number; miring: number; kuat: number; rapi: number; beli?: boolean }
export const MAKS_LAYANGAN = 3, MAKS_BAMBU = 2;
/** Layangan dari warung: rapi, tetapi terbangnya sedang-sedang saja. */
export const layanganWarung = (ke: number): Layangan => ({ a: ke % 2 ? 2 : 0, b: ke % 2 ? 4 : 1, motif: 1, gambar: 0, berat: 0.5, miring: ke % 2 ? 0.2 : -0.2, kuat: 0.6, rapi: 0.8, beli: true });
/** Seberapa bagus terbangnya, 0..1. */
export const mutu = (l: Layangan) => jepit(0.3 * (1 - Math.abs(l.miring)) + 0.25 * (1 - l.berat) + 0.3 * l.kuat + 0.15 * l.rapi);
export const sebutan = (l: Layangan) => { const m = mutu(l); return m > 0.82 ? 'Jempolan' : m > 0.68 ? 'Bagus' : m > 0.52 ? 'Lumayan' : 'Oleng'; };
/** Yang paling perlu diperbaiki, dengan kata-kata Farel. */
export function catatanLayangan(l: Layangan): string {
  const kurang: [number, string][] = [[Math.abs(l.miring) * 1.1, `Narik terus ke ${l.miring < 0 ? 'kiri' : 'kanan'}. Bilahnya berat sebelah.`], [l.berat, 'Rangkanya berat, butuh angin kencang.'], [1 - l.kuat, 'Rangkanya ringkih. Jangan ditarik kencang-kencang.'], [1 - l.rapi, 'Kertasnya keriput, jadi suka goyang.']], q = kurang.sort((a, b) => b[0] - a[0])[0];
  return q[0] > 0.35 ? q[1] : 'Enteng dan seimbang. Yang ini pasti anteng.';
}

// ---------- bambu ----------
/** Umur batang: muda, pas, tua. */
export type Umur = 'm' | 'p' | 't';
export const BATANG_AWAL: Umur[] = ['m', 'p', 't', 'p', 'm', 't'];
/** Petunjuk yang terlihat di batangnya. Umurnya tidak disebut. */
export const CIRI: Record<Umur, string> = { m: 'Hijau muda, masih ada pelepah di ruasnya. Dipencet agak empuk.', p: 'Hijau tua dan bersih. Diketuk bunyinya nyaring.', t: 'Kuning kusam, berjamur putih. Beratnya minta ampun.' };
export const HASIL: Record<Umur, string> = { m: 'Masih muda, Le. Enteng, tapi gampang patah.', p: 'Pinter milihnya. Ini lentur, kuat, dan enteng.', t: 'Ini sudah tua. Kuat, tapi berat kalau dibuat layangan.' };
/** Umur batang ke-`i` hari ini, atau null kalau baru ditebang. Tunasnya tumbuh lagi sesudah tiga hari. */
export function umurBatang(s: GameState, i: number): Umur | null { const h = s.bambuTebang[i]; if (h === undefined) return BATANG_AWAL[i] ?? null; const n = s.day - h; return n < 3 ? null : n < 5 ? 'm' : n < 9 ? 'p' : 't'; }
const TEBANG = 'tebangBambu', PAMER = 'aduLayangan';
/** Alasan Pak Supri belum bisa dimintai tolong, atau null. */
export const halanganTebang = (s: GameState): string | null => (!('temanPertama' in s.tamat) ? 'Kebun bambunya Pak Supri. Belum kenal.' : s.hour < 7 || s.hour >= 16.5 ? 'Pak Supri sudah pulang. Besok saja.' : s.hariIni.includes(TEBANG) ? 'Satu batang sehari, kata Pak Supri.' : s.bambu.length >= MAKS_BAMBU ? 'Bambumu masih ada. Dibuat dulu.' : null);
export function tebang(s: GameState, i: number): Umur | null { const u = umurBatang(s, i); if (!u || halanganTebang(s)) return null; s.bambuTebang[i] = s.day; s.bambu += u; s.hariIni.push(TEBANG); return u; }

// ---------- membuat ----------
/** Yang masih kurang untuk mulai membuat, atau null. */
export function kurangBahan(s: GameState): string | null {
  const k = [...(s.bambu ? [] : ['bambu']), ...(s.kertas ? [] : ['kertas']), ...(s.lem ? [] : ['lem'])]; if (k.length) return `Kurang ${k.length > 1 ? `${k.slice(0, -1).join(', ')} sama ${k.at(-1)}` : k[0]}.${k[0] === 'bambu' ? ' Bambunya di kebun bambu.' : ' Ada di warung Mbah.'}`;
  return s.layangan.length >= MAKS_LAYANGAN ? 'Layanganmu sudah tiga. Terbangkan dulu.' : null;
}
/** Enam kali raut bergantian kiri dan kanan, dua ikatan, dan empat olesan lem. */
export const RAUT = 6, IKAT = 2, LEM = 4;
/** Tarikan benang yang pas, dan yang sudah memutuskannya. */
export const TARIK_PAS = 0.78, TARIK_PUTUS = 1.02;
/** `raut` = meleset tiap rautan, -1 (kurang dalam) sampai 1 (terlalu dalam). `ikat` = tarikan tiap ikatan. `lem` = meleset tiap olesan, 0..1. */
export function buatLayangan(u: Umur, raut: number[], ikat: number[], lem: number[], h: Hias): Layangan {
  const kiri = rata(raut.filter((_, i) => i % 2 === 0)), kanan = rata(raut.filter((_, i) => i % 2)), kasar = rata(raut.map(Math.abs)), d = kanan - kiri, ikatan = rata(ikat.map((t) => (t >= TARIK_PUTUS ? 0.15 : jepit(1 - Math.abs(t - TARIK_PAS) / 0.55))));
  return { ...h, miring: jepit(d * 0.8 + Math.sign(d || 1) * kasar * 0.35, -1), berat: jepit({ m: 0.2, p: 0.22, t: 0.72 }[u] - (kiri + kanan) * 0.2 + kasar * 0.15), kuat: jepit({ m: 0.5, p: 1, t: 0.95 }[u] * (0.3 + 0.7 * ikatan) - kasar * 0.12), rapi: jepit(1 - rata(lem) * 1.05) };
}
/** Bahannya terpakai begitu mulai menempel, dan layangannya masuk koleksi. */
export function jadikan(s: GameState, l: Layangan) { if (kurangBahan(s)) return false; s.bambu = s.bambu.slice(1); s.kertas--; s.lem--; s.layangan.push(l); return true; }

// ---------- angin ----------
const acakHari = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/** Kencangnya angin 0..1. Pagi hampir selalu diam, siang sampai sore paling enak. */
export function angin(hari: number, jam: number): number { const k = jepit((jam - 7.5) / 3) * jepit((18.5 - jam) / 1.5), a = acakHari(hari), b = acakHari(hari * 31 + Math.floor(jam / 2)); return jepit(k * (0.42 + 0.3 * a + 0.22 * b)); }
export const CUKUP = 0.34;
export const kataAngin = (a: number) => (a < CUKUP ? 'Anginnya mati. Daunnya aja nggak goyang.' : a < 0.55 ? 'Anginnya pelan' : a < 0.75 ? 'Anginnya enak' : 'Anginnya kencang');
/** Hembusan saat itu, di sekitar kencang rata-ratanya. */
export const hembus = (rata: number, t: number) => jepit(rata * (1 + 0.3 * Math.sin(t * 0.62) + 0.2 * Math.sin(t * 1.43 + 1.3) + 0.1 * Math.sin(t * 3.1 + 0.4)), 0.02);

// ---------- terbang ----------
/** `tarik` -1 (mengulur) sampai 1 (menarik), `belok` -1 (kiri) sampai 1 (kanan). */
export interface Kendali { tarik: number; belok: number; sentak?: boolean }
export const PANJANG_AWAL = 7, PANJANG_MAKS = 60, SAMPING = 0.75;
/** Tegangan yang mulai merusak benang. */
export const batasTegang = (l: Layangan) => 0.86 + 0.2 * l.kuat;
/** Satu layangan di udara: sudutnya dilihat dari pemegangnya, dan benangnya. */
export class Terbang {
  panjang = PANJANG_AWAL; /** Sudut dari tanah (radian). */ naik = 0.32; /** Sudut ke samping: positif = kanan. */ sisi = 0; vNaik = 0; vSisi = 0; tegang = 0.3; /** Laju benang (m/detik), positif = terulur. */ laju = 0; /** 0 = utuh, 1 = putus. */ aus = 0; keadaan: 'terbang' | 'jatuh' | 'putus' = 'terbang'; private t: number; private sentakT = 0;
  constructor(readonly l: Layangan, private kencang: number, awal = 0) { this.t = awal; }
  /** Hembusan yang sedang dirasakan. */
  get angin() { return hembus(this.kencang, this.t); }
  update(dt: number, k: Kendali) {
    if (this.keadaan !== 'terbang') return; this.t += dt; const { l } = this, w = this.angin, tarik = jepit(k.tarik, -1, this.panjang > 4.05 ? 1 : 0); if (k.sentak && this.sentakT <= 0) this.sentakT = 0.35; this.sentakT = Math.max(0, this.sentakT - dt); const sentak = this.sentakT > 0 ? 1 : 0;
    // mengulur butuh angin yang membawa layangannya pergi
    const v = tarik < 0 ? -tarik * (1.2 + 7 * w) : -tarik * 2.6 - sentak * 3; this.laju += (v - this.laju) * Math.min(1, dt * 5); const lama = this.panjang; this.panjang = jepit(this.panjang + this.laju * dt, 4, PANJANG_MAKS); if (this.panjang === lama) this.laju = 0;
    // angin yang dirasakan bertambah kalau ditarik dan berkurang kalau diulur
    const rasa = Math.max(0, w * 1.25 - this.laju * 0.085 * (this.laju > 0 ? 0.75 : 1.5)), angkat = rasa * (1.2 - 0.55 * l.berat), miring = Math.abs(this.sisi) / SAMPING;
    const mau = 1.28 * Math.sqrt(jepit(angkat * 1.25)) * (1 - 0.32 * miring ** 2); this.vNaik += ((mau - this.naik) * 1.5 - this.vNaik * 1.9) * dt; this.naik = Math.min(1.3, this.naik + this.vNaik * dt);
    // bilah yang berat sebelah menarik ke sampingnya, dan kertas yang keriput membuatnya goyang
    const goyang = (1 - l.rapi) * (Math.sin(this.t * 2.3) + Math.sin(this.t * 3.7 + 1)) * 0.22, gaya = k.belok * (0.6 + 0.7 * rasa) + l.miring * (0.3 + 0.5 * w) + goyang - this.sisi * 1.05; this.vSisi += (gaya - this.vSisi * 1.6) * dt; this.sisi = jepit(this.sisi + this.vSisi * dt, -1.1, 1.1);
    const tegang = rasa * 0.72 + Math.max(0, tarik) * 0.3 + sentak * 0.32 + Math.abs(this.sisi) * 0.08; this.tegang += (Math.max(0.03, tegang) - this.tegang) * Math.min(1, dt * 7);
    const lebih = this.tegang - batasTegang(l); this.aus = jepit(this.aus + (lebih > 0 ? (0.12 + lebih * 1.1) * dt : -0.05 * dt)); if (this.aus >= 1) this.keadaan = 'putus'; else if (this.naik < 0.05 || (Math.abs(this.sisi) > 1.02 && this.naik < 0.5)) this.keadaan = 'jatuh';
  }
}

// ---------- mengadu ----------
/** Jarak sudut supaya benangnya bersilang. */
export const GESEK = 0.2;
export const jarakBenang = (a: Terbang, b: Terbang) => Math.hypot(a.sisi - b.sisi, (a.naik - b.naik) * 0.8);
/** Tajamnya gesekan: benang yang berjalan memotong, yang diam terpotong. Terlalu kendur atau hampir putus tidak menggigit. */
export function gigit(a: Terbang, b: Terbang): number { const v = jepit(Math.abs(a.laju) / 5), t = a.tegang < 0.12 ? a.tegang / 0.12 : a.tegang > 0.95 ? 0.6 : 1; return (0.018 + 0.15 * v) * t * (a.naik > b.naik ? 1.25 : 1) * (0.85 + 0.3 * a.l.kuat); }
export class AduLayang {
  /** Kikisan benang karena gesekan: 0 utuh, 1 putus. [Farel, lawan] */ kikis: [number, number] = [0, 0]; gesek = false; lama = 0;
  constructor(readonly aku: Terbang, readonly dia: Terbang) {}
  get selesai(): 'menang' | 'kalah' | null { return this.dia.keadaan !== 'terbang' || this.kikis[1] >= 1 ? 'menang' : this.aku.keadaan !== 'terbang' || this.kikis[0] >= 1 ? 'kalah' : null; }
  update(dt: number) { this.lama += dt; this.gesek = jarakBenang(this.aku, this.dia) < GESEK && this.dia.panjang > 9 && this.aku.panjang > 9; if (!this.gesek) return; this.kikis[1] = jepit(this.kikis[1] + gigit(this.aku, this.dia) * dt); this.kikis[0] = jepit(this.kikis[0] + gigit(this.dia, this.aku) * dt); }
}
/** Lawan: ancang-ancang di samping, menyerang, lalu mundur mengatur benang. `lihai` 0..1. */
export class LawanLayang {
  private t = 0; private tahap: 'atur' | 'serang' = 'atur'; private lama = 2; private arah = -1; private k: Kendali = { tarik: 0, belok: 0 };
  constructor(private lihai: number, private acak: () => number) {}
  kendali(dt: number, dia: Terbang, aku: Terbang): Kendali {
    this.t += dt; if (this.t > this.lama) { this.t = 0; this.tahap = this.tahap === 'atur' && aku.panjang > 12 ? 'serang' : 'atur'; this.lama = this.tahap === 'serang' ? 3 + this.acak() * 3 : 2.5 + this.acak() * 2.5; const u = this.acak(), v = 0.16 + this.lihai * 0.55; this.arah = u < v ? -1 : u < v + 0.2 ? 1 : 0; }
    const dekat = jarakBenang(dia, aku) < GESEK * 1.3, tuju = this.tahap === 'serang' ? aku.sisi : aku.sisi > 0 ? -0.35 : 0.35, belok = jepit((tuju - dia.sisi) * 3 - dia.vSisi * 1.2 - dia.l.miring * 0.3, -1); let tarik: number;
    if (dia.tegang > batasTegang(dia.l) - 0.06) tarik = -0.6; else if (dia.naik < 0.42) tarik = 1; else if (this.tahap === 'serang' && dekat) tarik = this.arah * (dia.panjang > PANJANG_MAKS - 4 ? -1 : 1); else tarik = jepit((dia.panjang - 30) * 0.12, -0.7, 0.7);
    this.k.belok = belok * (0.55 + 0.45 * this.lihai); this.k.tarik = tarik; return this.k;
  }
}
/** Layangan tiap calon lawan, dan lihainya. Hanya anak yang memang sedang main di lapangan; ia menyusul ke tepi sawah. */
export const LAWAN: Record<string, { sebut: string; /** Mengajak, waktu benangnya putus, dan waktu benang Farel putus. */ kata: [ajak: string, kalah: string, menang: string]; lihai: number; l: Layangan }> = {
  'Kiper kecil': { sebut: 'Zaki', kata: ['Bang, adu layangan, yuk! Yang putus boleh diambil siapa aja.', 'Yah, putus! Kejar, Bang!', 'Putus! Siapa cepat dia dapat!'], lihai: 0.45, l: { a: 3, b: 4, motif: 2, gambar: 2, berat: 0.4, miring: 0.15, kuat: 0.65, rapi: 0.75 } },
  Rizky: { sebut: 'Rizky', kata: ['Adu, yuk, Rel! Yang putus boleh diambil siapa aja.', 'Yah, putus! Kejar!', 'Punyamu putus, Rel! Ayo kejar!'], lihai: 0.7, l: { a: 1, b: 7, motif: 3, gambar: 3, berat: 0.32, miring: -0.1, kuat: 0.8, rapi: 0.7 } },
  Nabila: { sebut: 'Nabila', kata: ['Berani adu? Yang putus boleh diambil siapa aja.', 'Hah, putus? Awas, aku yang dapat!', 'Benar, kan? Punyamu yang putus.'], lihai: 0.8, l: { a: 5, b: 6, motif: 1, gambar: 1, berat: 0.35, miring: 0.08, kuat: 0.75, rapi: 0.95 } },
  Dafa: { sebut: 'Dafa', kata: ['Ayo adu! Yang putus jadi rebutan!', 'Curang! Anginnya curang!', 'Hahaha, putus! Aku duluan!'], lihai: 0.5, l: { a: 0, b: 7, motif: 2, gambar: 4, berat: 0.3, miring: 0.22, kuat: 0.85, rapi: 0.6 } },
};
/** Sekali sehari untuk tiap lawan. */
export const sudahAdu = (s: GameState, siapa: string) => s.hariIni.includes(`${PAMER}:${siapa}`);
export const catatAdu = (s: GameState, siapa: string) => { s.hariIni.push(`${PAMER}:${siapa}`); };
/** Layangannya lepas dari benang: keluar dari koleksi, dan segulung benangnya habis. */
export function lepas(s: GameState, l: Layangan) { const i = s.layangan.indexOf(l); if (i >= 0) s.layangan.splice(i, 1); s.gelasan = Math.max(0, s.gelasan - 1); }
/** Diambil lagi, atau dapat punya lawan. Tangan penuh = tidak dibawa. */
export function pungut(s: GameState, l: Layangan) { if (s.layangan.length >= MAKS_LAYANGAN) return false; s.layangan.push(l); return true; }
/** Tempat jatuhnya: acak, searah angin, dan `bisa` didatangi. Kalau tidak ketemu, di dekat pemainnya. */
export function tempatJatuh(p: { x: number; z: number }, arah: number, bisa: (q: { x: number; z: number }) => boolean, acak: () => number): { x: number; z: number } {
  for (let i = 0; i < 80; i++) { const lebar = 0.5 + (i / 80) * 2.6, a = arah + (acak() - 0.5) * 2 * lebar, r = (14 + acak() * 24) * (1 - (i / 80) * 0.6), q = { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r }; if (bisa(q)) return q; }
  return { x: p.x, z: p.z };
}
/** Isian simpanan yang masuk akal. */
export function rapikanLayangan(q: unknown): Layangan | null {
  const l = q as Layangan; if (!l || typeof l !== 'object') return null; const n = (v: unknown, a: number, b: number) => (typeof v === 'number' && Number.isFinite(v) ? jepit(v, a, b) : null), i = (v: unknown, p: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < p ? (v as number) : 0);
  const berat = n(l.berat, 0, 1), miring = n(l.miring, -1, 1), kuat = n(l.kuat, 0, 1), rapi = n(l.rapi, 0, 1); if (berat === null || miring === null || kuat === null || rapi === null) return null;
  return { a: i(l.a, WARNA.length), b: i(l.b, WARNA.length), motif: i(l.motif, MOTIF.length), gambar: i(l.gambar, GAMBAR.length), berat, miring, kuat, rapi, ...(l.beli ? { beli: true } : {}) };
}
