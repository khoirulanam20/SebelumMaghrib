import { DESA, JALUR, MELATI, PLACES, TEMPAT, diTapak, padaJalan, type P2 } from '../world/layout';

// Aturan kejar-kejaran dengan motor Mas Yanto: jalurnya, lajunya, dan tempat sembunyinya. Tanpa Three.js, supaya bisa diuji.
export interface Titik extends P2 { yaw: number }
const beda = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), batas = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), halus = (t: number) => { const k = batas(t, 0, 1); return k * k * (3 - 2 * k); };
const LANGKAH = 0.5;
/** Garis yang dilewati motor, dibagi rata tiap setengah meter. */
export class Lintasan {
  readonly p: Titik[] = [];
  constructor(kasar: P2[], haluskan = 0) {
    let q = rata(kasar); for (let i = 0; i < haluskan; i++) q = q.map((p, k) => (k < 1 || k > q.length - 2 ? p : { x: (q[k - 1].x + p.x + q[k + 1].x) / 3, z: (q[k - 1].z + p.z + q[k + 1].z) / 3 }));
    q = rata(q); this.p = q.map((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)]; return { ...p, yaw: Math.atan2(b.x - a.x, b.z - a.z) }; });
  }
  get panjang() { return (this.p.length - 1) * LANGKAH; }
  di(d: number, ke: Titik = { x: 0, z: 0, yaw: 0 }) { const s = batas(d / LANGKAH, 0, this.p.length - 1.001), i = Math.floor(s), k = s - i, a = this.p[i], b = this.p[i + 1]; ke.x = a.x + (b.x - a.x) * k; ke.z = a.z + (b.z - a.z) * k; ke.yaw = a.yaw + beda(b.yaw, a.yaw) * k; return ke; }
  /** Belokan paling tajam sampai `depan` meter lagi (radian per meter). */
  tajam(d: number, depan: number) { let m = 0; for (let s = d; s < d + depan; s += 1) m = Math.max(m, Math.abs(beda(this.di(s + 1).yaw, this.di(s - 1).yaw)) / 2); return m; }
  /** Meter ke berapa yang terdekat dari `q`, dan jaraknya. */
  dekat(q: P2) { let d = Infinity, s = 0; this.p.forEach((p, i) => { const l = Math.hypot(p.x - q.x, p.z - q.z); if (l < d) { d = l; s = i * LANGKAH; } }); return { s, jarak: d }; }
}
function rata(q: P2[]): P2[] {
  const r: P2[] = [q[0]]; let sisa = LANGKAH;
  for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], l = Math.hypot(b.x - a.x, b.z - a.z); let t = sisa; for (; t <= l; t += LANGKAH) r.push({ x: a.x + ((b.x - a.x) * t) / l, z: a.z + ((b.z - a.z) * t) / l }); sisa = t - l; }
  return r;
}
const deret = (dari: number, sampai: number, tiap: number) => Array.from({ length: Math.floor((sampai - dari) / tiap) + 1 }, (_, i) => dari + i * tiap);

/** Rumput antara ujung jalan lapangan dan Dusun Kidul, dan meter ke berapa di jalan dusun ia masuk. */
const RUMPUT: P2[] = [{ x: -13.5, z: 33 }, { x: -11.5, z: 40 }, { x: -11.5, z: 58 }, { x: -13.5, z: 68 }, { x: -18, z: 74 }], KIDUL_MASUK = 106;
export const TEMBUS = JALUR.find((j) => j.nama === 'tembus')!;
/** Selokan ada di sisi kanan gang, dan orang berjalan di sisi kiri: motornya di antaranya. */
const SISI_GANG = 0.6, LAJUR = -1.4, S_MOGOK = 104.5;
/** Tempat motornya mogok: bahu jalan di depan pos ronda. */
export const MOGOK: Titik = (() => { const q = padaJalan(DESA, S_MOGOK, 2.9); return { x: q.x, z: q.z, yaw: Math.atan2(q.ax, q.az) }; })();
const jalan = (n: string) => JALUR.find((j) => j.nama === n)!, KIDUL = jalan('kidul'), LAPANGAN = jalan('lapangan');
/** Dari timur Gang Melati ke jalan desa, masuk jalan lapangan, lewat rumput di timur lapangan, memutari Dusun Kidul, lalu balik ke jalan desa sampai pos ronda. */
export const JALUR_KABUR = new Lintasan([
  ...deret(6, 154, 2).map((s) => padaJalan(MELATI, s, SISI_GANG * (1 - halus((s - 146) / 6) * 1.6))),
  ...deret(63.5, 106.5, 1.5).map((s) => padaJalan(DESA, s, LAJUR)),
  ...deret(3, LAPANGAN.panjang - 1, 2).map((s) => padaJalan(LAPANGAN, s, 0)),
  ...RUMPUT,
  ...deret(5, KIDUL_MASUK, 2).reverse().map((s) => padaJalan(KIDUL, s, 0)),
  ...deret(71, 95, 1.5).map((s) => padaJalan(DESA, s, LAJUR)),
  ...deret(96, S_MOGOK - 0.8, 0.8).map((s) => padaJalan(DESA, s, LAJUR + (2.9 - LAJUR) * halus((s - 95) / 8))), MOGOK,
], 9);
/** Mulai dari meter ini ia sudah di jalan desa. */
export const D_DESA = JALUR_KABUR.dekat(padaJalan(DESA, 68, LAJUR)).s;
/** Meter ke berapa motornya melewati tempat Farel belajar. */
export const D_BELAJAR = JALUR_KABUR.dekat(PLACES.belajar).s;
/** Sejauh apa Farel di belakang motor yang sudah di meter `d` (m, lewat jalan). Negatif = Farel di depan. Yang memotong lewat jalan lain dihitung lurus. */
export function selisihKabur(q: P2, d: number) {
  let a = Infinity, m0 = Infinity; JALUR_KABUR.p.forEach((p, i) => { const k = d - i * LANGKAH, l = Math.hypot(p.x - q.x, p.z - q.z), n = l + Math.abs(k) * 0.05; if (l < 7 && n < m0) { m0 = n; a = k; } }); // titik jalur yang paling dekat dengan Farel, bukan yang paling dekat dengan motornya
  if (a !== Infinity) return a; const m = JALUR_KABUR.di(d); return Math.hypot(m.x - q.x, m.z - q.z) * 1.25;
}
/** Panjang jalan pintasnya, dari mulut gang tembus sampai pos ronda. Yang kedua lewat jalan motornya. */
export const PINTAS = (() => { const m = padaJalan(TEMBUS, 0), k = padaJalan(TEMBUS, TEMBUS.panjang); return [TEMBUS.panjang + JALUR_KABUR.panjang - JALUR_KABUR.dekat(k).s, JALUR_KABUR.panjang - JALUR_KABUR.dekat(m).s]; })();

/** Jarak Farel di belakang motornya saat sebuah babak diulang (m). */
export const SELISIH = 10;
/** Mulai dari meter ini tagihan pertama, kedua, dan ketiga bisa dilakukan. */
export const ZONA = [D_BELAJAR + 24, JALUR_KABUR.dekat(padaJalan(LAPANGAN, 14)).s, JALUR_KABUR.dekat(padaJalan(KIDUL, 9)).s];
/** Sedekat ini (m) Farel bisa menagih. Lebih jauh dari `BATAS_LOLOS` selama `LAMA_LOLOS` detik berarti Mas Yanto lolos. */
export const DEKAT_TAGIH = 4.2, BATAS_LOLOS = 45, LAMA_LOLOS = 8;
/** Kejaran yang lolos di meter `d` diulang dari sini, yaitu awal babaknya. */
export const babakUlang = (d: number) => [...ZONA].reverse().find((z) => z <= d + 0.01) ?? ZONA[0];
/** Sisa jalan (m) saat bensinnya habis dan motornya mulai batuk. */
export const SISA_BATUK = 26;
export interface Perintah { /** Farel mengejar tanpa sepeda: tidak ditunggu. */ kaki?: boolean; /** Farel sedang jatuh atau belum naik lagi. */ jatuh?: boolean; /** Sudah boleh ditagih lagi. */ boleh?: boolean; /** Baru ditagih: tancap gas. */ gas?: boolean; batuk?: boolean; /** Pengali laju sesudah berkali-kali lolos. */ lambat?: number; /** Laju tetap (m/detik), dipakai sebelum ia kabur. */ laju?: number }
/** Karet: laju motor (m/detik) menurut jarak Farel di belakangnya (m), disambung halus supaya tidak terasa diatur. Farel mengayuh 6,7 dan mengebut 9.
 * Dekat = ia ngegas. Jauh = ia mengendur, tetapi tetap lebih cepat dari kayuhan biasa, jadi jaraknya hanya bisa dikejar dengan mengebut. */
export const KARET: readonly [jarak: number, laju: number][] = [[3, 9.5], [9, 8.9], [16, 7.8], [26, 7.2], [38, 6.9]];
/** Selama boleh ditagih gasnya ditahan segini, supaya yang mengebut bisa memepet. */
export const TAHAN_GAS = 7.9;
/** Laju kalau Farel mengejar tanpa sepeda, lebih cepat dari larinya. */
export const TANPA_SEPEDA = 8.6;
const karet = (l: number) => { const K = KARET; if (l <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (l < K[i][0]) return K[i - 1][1] + ((K[i][1] - K[i - 1][1]) * (l - K[i - 1][0])) / (K[i][0] - K[i - 1][0]); return K[K.length - 1][1]; };
/** Laju motor yang dituju (m/detik). Tidak pernah nol, jadi motornya selalu sampai. */
export function lajuKabur(q: Perintah & { selisih: number; tajam: number; sisa: number }) {
  const { selisih: l } = q, v = q.laju ?? (q.batuk ? 5 : q.jatuh ? 4.4 : q.kaki ? TANPA_SEPEDA : q.gas ? 10 : l <= 0 ? 7.2 : q.boleh ? Math.min(TAHAN_GAS, karet(l)) : karet(l)) * (q.lambat ?? 1);
  const berani = q.kaki ? 9 : q.gas || (l > 0 && !q.boleh && !q.batuk && !q.jatuh && !q.laju) ? 5.4 + 4.6 * Math.max(q.gas ? 0.6 : 0, Math.min(1, (10 - l) / 6)) : 5.4; // yang hampir terkejar lebih berani menikung
  return Math.max(0.5, Math.min(v, Math.sqrt(berani / Math.max(q.tajam, 0.03)), Math.sqrt(2 * 1.8 * Math.max(0, q.sisa)) + 0.5));
}
/** Menggeser motor ke samping kalau Farel ada di depannya: ke kiri dan ke kanan (m), di gang lalu di jalan desa. */
export const MENYISIH = { gang: [-1.3, 0.5], desa: [-0.7, 2.2], dusun: [-0.75, 0.75] } as const;
export const sisiMenyisih = (d: number) => MENYISIH[d < D_DESA ? 'gang' : Math.abs(JALUR_KABUR.di(d).z) < 6 ? 'desa' : 'dusun'];
/** Farel tetap berdiri di depan motornya selama ini: ia didesak minggir (detik). */
export const SABAR = 3.5;
/** Tempat Farel turun dan mendekati motor yang mogok. Adegan `lagiTidur` dimulai dari situ. */
export const kejaran: { farel: P2 | null; sepeda: Titik | null } = { farel: null, sepeda: null };
const diJalur = (d: number, kiri: number): Titik => { const q = JALUR_KABUR.di(d); return { x: q.x + Math.cos(q.yaw) * kiri, z: q.z - Math.sin(q.yaw) * kiri, yaw: q.yaw }; };
/** Benda di pinggir jalur kejaran, dan ayam yang menyeberang sesudah dikagetkan motornya. */
export const RINTANGAN: (Titik & { apa: 'ember' | 'bangku' })[] = ([['ember', 27, 1.85], ['bangku', 41, 1.8], ['ember', 62, 1.9], ['ember', 63.2, 1.7]] as const).map(([apa, m, kiri]) => ({ apa, ...diJalur(D_BELAJAR + m, kiri) }))
  .concat(([['bangku', 24, 1.15], ['ember', 47, -1.1], ['bangku', 70, 1.15], ['ember', 88, 1.1]] as const).map(([apa, m, kiri]) => ({ apa, ...diJalur(JALUR_KABUR.dekat(RUMPUT[4]).s + m, kiri) })));
export const AYAM_LEWAT: { dari: P2; ke: P2 }[] = [[D_BELAJAR + 50, 1.5, -0.9], [D_BELAJAR + 51.4, 1.4, -0.8], [JALUR_KABUR.dekat(RUMPUT[4]).s + 34, 1.4, -1.4], [JALUR_KABUR.dekat(RUMPUT[4]).s + 35.2, 1.3, -1.3], [JALUR_KABUR.dekat(RUMPUT[4]).s + 58, -1.4, 1.4]].map(([m, a, b]) => ({ dari: diJalur(m, a), ke: diJalur(m + 0.6, b) }));

/** Tinggi lantai pos ronda, dan kepala Mas Yanto saat berbaring di sana. */
export const LANTAI = 0.68, KEPALA_TIDUR = { ...diTapak(TEMPAT.pos, 0.62, 0.4), y: LANTAI + 0.14 };
/** Warga yang sedang lewat di sekitar pos ronda dipindah dulu selama adegannya. */
export const SEPI = { x: MOGOK.x - 2, z: MOGOK.z, r: 13 };
/** Mas Yanto berlari dari pos ronda, masuk gang tembus, lalu ke balik jemuran Warga 16. */
export const LARI = new Lintasan([
  ...([[-1.3, 2.5], [-0.4, 3.3], [2.4, 3.6]] as const).map(([u, v]) => diTapak(TEMPAT.pos, u, v)), padaJalan(DESA, 95.5, 0.6), ...deret(0, 15, 3).map((s) => padaJalan(TEMBUS, TEMBUS.panjang - s)), { x: -37.5, z: -20.6 }, { x: -34.95, z: -20.3 }, { x: -34.2, z: -20.05 }, { x: -33.7, z: -19.3 }, { x: -32.43, z: -19.1 },
], 2);

// ---------- jemuran ----------
/** Tempat yang bisa diintip di sekitar Warga 16. Yang bergerak hanya spreinya. */
export type NamaIntip = 'sprei' | 'karung' | 'pagar';
/** Tengah tali spreinya. */
export const SPREI: Titik = { x: -32.5, z: -19.77, yaw: 0.05 };
export const INTIP: Record<NamaIntip, P2> = { sprei: { x: -32.5, z: -20.2 }, karung: { x: -36.8, z: -22.6 }, pagar: { x: -28.2, z: -20.4 } };
export const JAUH_INTIP = 1.9;
/** Yang bisa diintip dari `q`, kecuali yang sudah kosong. */
export function intipan(q: P2, sudah: ReadonlySet<NamaIntip>): NamaIntip | null { let n: NamaIntip | null = null, d = JAUH_INTIP; for (const k of Object.keys(INTIP) as NamaIntip[]) { const l = Math.hypot(INTIP[k].x - q.x, INTIP[k].z - q.z); if (l < d && !sudah.has(k)) { d = l; n = k; } } return n; }
/** Jeda sampai bersin berikutnya (detik) dan kerasnya. Sesudah 40 detik makin sering dan makin keras. */
export const bersin = (t: number) => (t < 40 ? { jeda: 8, keras: 0.45 } : { jeda: 4.5, keras: 1 });
/** Sejauh ini dari jemuran (m), pencariannya berhenti dulu. */
export const PERGI = 34;
