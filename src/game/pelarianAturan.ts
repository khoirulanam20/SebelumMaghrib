import { DESA, JALUR, MELATI, PLACES, TEMPAT, diTapak, padaJalan, type P2 } from '../world/layout';
import { dekatDi } from '../world/jalur';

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

export const TEMBUS = JALUR.find((j) => j.nama === 'tembus')!;
/** Selokan ada di sisi kanan gang, dan orang berjalan di sisi kiri: motornya di antaranya. */
const SISI_GANG = 0.6, LAJUR = -1.4, S_MOGOK = 104.5;
/** Tempat motornya mogok: bahu jalan di depan pos ronda. */
export const MOGOK: Titik = (() => { const q = padaJalan(DESA, S_MOGOK, 2.9); return { x: q.x, z: q.z, yaw: Math.atan2(q.ax, q.az) }; })();
/** Dari timur Gang Melati, memutar lewat jalan desa, sampai pos ronda. */
export const JALUR_KABUR = new Lintasan([
  ...deret(30, 154, 2).map((s) => padaJalan(MELATI, s, SISI_GANG * (1 - halus((s - 146) / 6) * 1.6))),
  ...deret(63.5, 95, 1.5).map((s) => padaJalan(DESA, s, LAJUR)),
  ...deret(96, S_MOGOK - 0.8, 0.8).map((s) => padaJalan(DESA, s, LAJUR + (2.9 - LAJUR) * halus((s - 95) / 8))), MOGOK,
], 9);
/** Mulai dari meter ini ia sudah di jalan desa. */
export const D_DESA = JALUR_KABUR.dekat(padaJalan(DESA, 68, LAJUR)).s;
/** Meter ke berapa motornya melewati tempat Farel belajar. */
export const D_BELAJAR = JALUR_KABUR.dekat(PLACES.belajar).s;
/** Sepeda Farel di tepi gang saat Mas Yanto lewat, dan tempat Farel berdiri di sampingnya. */
export const SIAP: Titik = { x: PLACES.belajar.x, z: PLACES.belajar.z + 1.05, yaw: -Math.PI / 2 }, DI_SAMPING: P2 = { x: SIAP.x + 0.05, z: SIAP.z - 0.5 };
/** Sisa jalan Farel sampai pos ronda: lewat jalan panjang, atau lewat gang tembus kalau ia sudah di sana. */
export function sisaFarel(q: P2) {
  const j = JALUR_KABUR, a = j.dekat(q), t = dekatDi(TEMBUS, q.x, q.z); if (a.jarak < 3 || t.jarak > 6) return j.panjang - a.s + Math.max(0, a.jarak - 3);
  const keluar = padaJalan(TEMBUS, TEMBUS.panjang); return TEMBUS.panjang - t.s + t.jarak + j.panjang - j.dekat(keluar).s;
}
/** Panjang jalan pintasnya, dari mulut gang tembus sampai pos ronda. Yang kedua lewat jalan motornya. */
export const PINTAS = (() => { const m = padaJalan(TEMBUS, 0), k = padaJalan(TEMBUS, TEMBUS.panjang); return [TEMBUS.panjang + JALUR_KABUR.panjang - JALUR_KABUR.dekat(k).s, JALUR_KABUR.panjang - JALUR_KABUR.dekat(m).s]; })();

/** Selisih yang dijaga (m), dan selisih yang membuat Mas Yanto melambat sambil mengejek. */
export const SELISIH = 11, TERTINGGAL = 35;
const PELAN = 3.4, KENCANG = 10.5;
/** Laju motor yang dituju (m/detik). `selisih` = seberapa jauh Farel di belakang (m, lewat jalan); `jatuh` = Farel sedang jatuh. Tidak pernah nol, jadi motornya selalu sampai. */
export function lajuKabur(q: { selisih: number; jatuh: boolean; tajam: number; sisa: number }) {
  const v = q.jatuh ? 2.6 : q.selisih > TERTINGGAL ? PELAN : batas(6.9 + (SELISIH - q.selisih) * 0.6, PELAN, KENCANG);
  return Math.max(0.5, Math.min(v, Math.sqrt(4.6 / Math.max(q.tajam, 0.03)), Math.sqrt(2 * 1.8 * Math.max(0, q.sisa)) + 0.5));
}
/** Farel dihitung sampai di pos ronda, dan paling lama Mas Yanto menunggunya di sana (detik). */
export const SAMPAI = 15, TUNGGU = 40;
/** Menggeser motor ke samping kalau Farel ada di depannya: ke kiri dan ke kanan (m), di gang lalu di jalan desa. */
export const MENYISIH = { gang: [-1.3, 0.5], desa: [-0.7, 2.2] } as const;
/** Farel tetap berdiri di depan motornya selama ini: ia didesak minggir (detik). */
export const SABAR = 3.5;
/** Farel lebih dulu di pos ronda dan mencegat. Adegan `lagiTidur` memakai pembuka yang lain. */
export const kejaran = { dicegat: false };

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
