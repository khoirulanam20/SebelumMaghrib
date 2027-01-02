import type * as THREE from 'three';
import { DERMAGA, HOUSES, PLACES, walkHeight, type P2 } from '../world/layout';
import { pointBlocked } from '../world/collision';
import { KARSO, LACI, RUMAH_KARSO, TINGGI_MEJA, kepalaKarso, tk } from './sampingan';
import type { Babak, Benda, Isyarat, Kamera, Lakon, P3 } from './sutradara';
import { LETAK } from './tokoh';

// Adegan side quest yang ditemukan sendiri: tawarannya, dan isi ceritanya.
const arah = (a: P2, b: P2) => Math.atan2(b.x - a.x, b.z - a.z);
/** Dua orang yang sedang berhadapan di mana saja. Diisi temuan.ts sebelum adegannya diputar. */
export const berdua: { siapa: string; dia: P2; farel: P2 } = { siapa: 'Rizky', dia: { x: 0, z: 0 }, farel: { x: 1, z: 0 } };
/** Titik kamera di samping keduanya: `maju` dari Farel (0) ke lawannya (1), `samping` ke sisi yang lapang. */
function sisi() {
  const { dia: d, farel: f } = berdua, l = Math.hypot(d.x - f.x, d.z - f.z) || 1, ax = (d.x - f.x) / l, az = (d.z - f.z) / l, y = walkHeight(d.x, d.z);
  const di = (maju: number, samping: number, naik: number, s: number): P3 => { const x = f.x + ax * maju - az * samping * s, z = f.z + az * maju + ax * samping * s; return [x, Math.max(y, walkHeight(x, z)) + naik, z]; };
  const lapang = (s: number) => [0.6, 1.2, 1.8, 2.4].reduce((a, k) => a + (pointBlocked(...di(0.4, k, 1.1, s)) ? 0 : 1), 0), s = lapang(1) >= lapang(-1) ? 1 : -1; return (maju: number, samping: number, naik: number) => di(maju, samping, naik, s);
}
/** Tawaran: dua orang berhadapan, satu kalimat ajakan, lalu pilihannya. */
export function tawaran(siapa: string, babak: (k: ReturnType<typeof sisi>, l: number) => Babak[], cabang: (k: ReturnType<typeof sisi>, l: number) => Record<string, Babak[]>): Lakon {
  const k = sisi(), { dia, farel } = berdua, l = Math.hypot(dia.x - farel.x, dia.z - farel.z);
  return { farel: { hadap: dia }, pemeran: { [siapa]: { x: dia.x, z: dia.z, yaw: arah(dia, farel) } }, awal: [{ siapa, lihat: 'Farel', mood: 'senang' }, { siapa: 'Farel', lihat: siapa, mood: 'senang' }], babak: babak(k, l), cabang: cabang(k, l) };
}

// ---------- dermaga ----------
const D = DERMAGA, dm = (x: number, y: number, z: number): P3 => [x, D.h + y, z];
/** Dermaga sesudah ikannya naik. `pasang` memindahkan benda milik kegiatannya, dan boleh dipanggil kapan saja. */
export type AksiSiMbah = 'pegang' | 'keAir' | 'jorankuDiRizky' | 'jorankuDiFarel' | 'joranRizky' | 'jinjing';
export const DARATAN = { ikan: { x: 64.72, z: -24.45 }, farel: { x: 64.0, z: -24.98 }, rizky: { x: 64.05, z: -23.92 }, joranku: { x: 63.9, z: -25.72 }, joranRizky: { x: D.rizky.x - 0.5, z: D.rizky.z + 0.5 } } as const;
export function siMbahDiDermaga(ikan: THREE.Vector3, pasang: (a: AksiSiMbah) => void): Lakon {
  const A = DARATAN, aksi = (t: number, a: AksiSiMbah): [number, (b: Benda) => void] => [t, () => pasang(a)];
  const lebar: Kamera = { dari: dm(66.7, 1.15, -24.9), ke: dm(66.45, 1.1, -24.75), lihat: dm(64.15, 0.62, -24.45), fov: 42, lama: 6 };
  return {
    farel: { di: A.farel, hadap: A.ikan }, pemeran: { Rizky: { ...A.rizky, yaw: arah(A.rizky, A.ikan) } }, lanjutan: true, tinggal: ['Rizky'], awal: [{ siapa: ['Farel', 'Rizky'], lihat: dm(A.ikan.x, 0.1, A.ikan.z), mood: 'kaget' }],
    babak: [
      { siapa: 'Farel', teks: 'Gede banget! Kayak bantal!', jeda: 0.7, kamera: lebar, isyarat: [{ t: 0.3, siapa: 'Farel', klip: 'rentang', mood: 'senang' }, { t: 0.9, siapa: 'Rizky', klip: 'tertawa', mood: 'senang' }] },
      { siapa: 'Rizky', teks: 'Kita lepas lagi aja, ya? Biar tahun depan masih ada.', jeda: 0.3, kamera: { dari: dm(65.75, 1.02, -25.35), ke: dm(65.6, 1, -25.2), lihat: 'Rizky', naik: -0.1, fov: 36, lama: 5 }, isyarat: [{ siapa: 'Rizky', lihat: 'Farel', mood: 'biasa', hadap: A.farel }, { siapa: 'Farel', lihat: 'Rizky' }, { t: 1.2, siapa: 'Rizky', lihat: dm(A.ikan.x, 0.1, A.ikan.z) }, { t: 2.4, siapa: 'Rizky', lihat: 'Farel' }] },
      { pilih: true, kamera: { dari: dm(65.95, 0.95, -23.95), ke: dm(65.8, 0.92, -24.05), lihat: 'Farel', naik: -0.16, fov: 40, lama: 8 }, isyarat: [{ siapa: 'Farel', lihat: dm(A.ikan.x, 0.1, A.ikan.z), mood: 'biasa' }, { t: 1.8, siapa: 'Farel', lihat: 'Rizky' }, { t: 3.6, siapa: 'Farel', lihat: dm(A.ikan.x, 0.1, A.ikan.z) }], tunggu: [{ siapa: 'Farel', klip: 'garuk' }] },
    ],
    cabang: {
      lepas: [
        { siapa: 'Farel', teks: 'Iya. Lepas aja. Biar tahun depan ketemu lagi.', kamera: { dari: dm(65.9, 1, -23.95), ke: dm(65.75, 0.98, -24.05), lihat: 'Farel', naik: -0.08, fov: 34, lama: 4 }, isyarat: [{ siapa: 'Farel', lihat: 'Rizky', mood: 'senang', klip: 'angguk' }, { t: 1, siapa: 'Rizky', mood: 'senang' }] },
        // berjongkok di kiri kanan ikannya, lalu mendorongnya pelan-pelan ke air
        { lama: 1.5, kamera: { dari: dm(66.9, 0.75, -25.3), ke: dm(66.8, 0.7, -25.1), lihat: dm(64.8, 0.3, -24.45), fov: 40, lama: 5 }, isyarat: [{ siapa: 'Farel', ke: { x: 64.62, z: -24.98 }, laju: 1.2, hadap: A.ikan, lihat: dm(A.ikan.x, 0.1, A.ikan.z) }, { siapa: 'Rizky', ke: { x: 64.62, z: -23.92 }, laju: 1.2, lihat: dm(A.ikan.x, 0.1, A.ikan.z) }, { t: 0.75, siapa: 'Rizky', hadap: A.ikan }, { t: 0.8, siapa: 'Farel', hadap: { x: 64.72, z: A.ikan.z } }, { t: 0.95, siapa: ['Farel', 'Rizky'], klip: 'pungut' }, { t: 1.05, siapa: 'Farel', raih: () => [ikan.x - 0.08, ikan.y + 0.03, ikan.z - 0.1], raihKiri: () => [ikan.x + 0.08, ikan.y + 0.03, ikan.z - 0.1] }, { t: 1.05, siapa: 'Rizky', raih: () => [ikan.x + 0.08, ikan.y + 0.03, ikan.z + 0.1], raihKiri: () => [ikan.x - 0.08, ikan.y + 0.03, ikan.z + 0.1] }] },
        { lama: 3.1, kamera: { dari: dm(67.9, 1, -25.6), ke: dm(68.1, 1.1, -25.5), lihat: dm(64.9, 0.42, -24.45), fov: 42, lama: 5 }, benda: [aksi(0, 'keAir')], isyarat: [{ t: 0.95, siapa: ['Farel', 'Rizky'], raih: null, raihKiri: null }, { t: 1.5, siapa: ['Farel', 'Rizky'], klip: null, lihat: dm(67, -0.4, -24.6) }, { t: 1.7, siapa: 'Farel', klip: 'lambai', mood: 'senang' }] },
        // jorannya dipungut dan diberikan
        { lama: 1.9, kamera: { dari: dm(61.6, 1.35, -23.1), ke: dm(61.75, 1.3, -23.25), lihat: dm(63.9, 0.6, -25), fov: 42, lama: 5 }, isyarat: [{ siapa: 'Rizky', ke: { x: 63.75, z: -25.05 }, laju: 1.6, lihat: dm(A.joranku.x, 0, A.joranku.z) }, { siapa: 'Farel', lihat: 'Rizky' }, { t: 1.05, siapa: 'Rizky', hadap: A.joranku, klip: 'pungut', raih: () => dm(A.joranku.x + 0.12, 0.04, A.joranku.z) }], benda: [aksi(1.6, 'jorankuDiRizky')] },
        { siapa: 'Rizky', teks: 'Nih, jorannya buat kamu. Si Mbah aja percaya sama kamu.', jeda: 0.2, kamera: { dari: dm(65.9, 1.15, -23.6), ke: dm(65.7, 1.1, -23.75), lihat: 'Rizky', naik: -0.12, fov: 38, lama: 5 }, isyarat: [{ siapa: 'Rizky', raih: null, klip: null, lihat: 'Farel', hadap: { x: 64.62, z: -24.98 }, mood: 'senang' }, { siapa: 'Farel', hadap: { x: 63.75, z: -25.05 }, lihat: 'Rizky' }, { t: 0.7, siapa: 'Rizky', klip: 'beri' }, { t: 1.2, siapa: 'Farel', mood: 'kaget' }] },
        { lama: 2.2, isyarat: [{ siapa: 'Farel', klip: 'beri', mood: 'senang' }, { t: 0.75, siapa: 'Rizky', klip: null }, { t: 0.8, siapa: 'Farel', klip: null }, { t: 1, siapa: 'Farel', klip: 'jingkrak' }, { t: 1.1, siapa: 'Rizky', klip: 'tertawa' }], benda: [aksi(0.5, 'jorankuDiFarel')] },
      ],
      bawa: [
        { siapa: 'Farel', teks: 'Aku mau bawa pulang. Mbah pasti seneng.', kamera: { dari: dm(65.9, 1, -23.95), ke: dm(65.75, 0.98, -24.05), lihat: 'Farel', naik: -0.08, fov: 34, lama: 4 }, isyarat: [{ siapa: 'Farel', lihat: dm(A.ikan.x, 0.1, A.ikan.z), mood: 'senang' }, { t: 1.4, siapa: 'Farel', lihat: 'Rizky' }, { t: 1.2, siapa: 'Rizky', mood: 'sedih' }] },
        { lama: 2, kamera: { dari: dm(65.75, 1, -25.3), ke: dm(65.55, 0.98, -25.15), lihat: 'Rizky', naik: -0.1, fov: 34, lama: 6 }, isyarat: [{ siapa: 'Rizky', klip: 'tunduk', mood: 'sedih', lihat: dm(A.ikan.x, 0.1, A.ikan.z) }, { t: 0.8, siapa: 'Farel', mood: 'biasa', lihat: 'Rizky' }] },
        { siapa: 'Rizky', teks: 'Ya udah. Dia kan udah tua.', jeda: 0.5, isyarat: [{ siapa: 'Rizky', klip: null, lihat: 'Farel', mood: 'biasa' }, { t: 1.5, siapa: 'Rizky', lihat: dm(A.ikan.x, 0.1, A.ikan.z), mood: 'sedih' }] },
        // ia memungut kedua jorannya, lalu pulang lebih dulu
        { lama: 2.6, kamera: { dari: dm(61.3, 1.5, -22.6), ke: dm(61.4, 1.45, -22.8), lihat: dm(64.2, 0.5, -24.2), fov: 44, lama: 7 }, isyarat: [{ siapa: 'Rizky', lihat: null, ke: { x: A.joranRizky.x - 0.38, z: A.joranRizky.z - 0.3 }, laju: 1.2 }, { siapa: 'Farel', lihat: 'Rizky' }, { t: 0.7, siapa: 'Rizky', hadap: A.joranRizky, klip: 'pungut', raihKiri: () => dm(A.joranRizky.x + 0.05, 0.04, A.joranRizky.z) }, { t: 1.7, siapa: 'Rizky', klip: null, raihKiri: null }], benda: [aksi(1.35, 'joranRizky')] },
        { lama: 3.1, isyarat: [{ siapa: 'Rizky', ke: { x: 63.2, z: -24.95 }, laju: 1.3 }, { siapa: 'Farel', hadap: { x: 63.2, z: -24.95 } }, { t: 1.5, siapa: 'Rizky', hadap: A.joranku, klip: 'pungut', raih: () => dm(A.joranku.x + 0.12, 0.04, A.joranku.z) }, { t: 2.5, siapa: 'Rizky', klip: null, raih: null }], benda: [aksi(2.15, 'jorankuDiRizky')] },
        { lama: 2.5, isyarat: [{ siapa: 'Rizky', ke: { x: 60.6, z: -24.4 }, laju: 1.35, lihat: null }, { siapa: 'Farel', ke: { x: 64.32, z: -24.7 }, laju: 1, lihat: dm(A.ikan.x, 0.1, A.ikan.z) }, { t: 0.6, siapa: 'Farel', hadap: A.ikan, klip: 'pungut', raihKiri: () => [ikan.x, ikan.y + 0.03, ikan.z] }, { t: 1.5, siapa: 'Farel', klip: null, raihKiri: null, lihat: 'Rizky' }], benda: [aksi(1.25, 'jinjing')] },
      ],
    },
  };
}

// ---------- teras Mbah Karso ----------
const KS = 'Mbah Karso', H1 = HOUSES[RUMAH_KARSO], Y = () => walkHeight(KARSO.meja.x, KARSO.meja.z), t3 = (u: number, y: number, v: number): P3 => { const q = tk(u, v); return [q.x, Y() + y, q.z]; };
const MUKA = tk(1.4, 3.06), BENDA = () => t3(1.4, TINGGI_MEJA, 2.55), kepala = (): P3 => [kepalaKarso.x, kepalaKarso.y, kepalaKarso.z];
/** Naik ke teras lewat tangganya, dan tidak menembus meja. */
const naik = (di: P2) => (dari: P2): P2[] => { const s = Math.sin(H1.rot), c = Math.cos(H1.rot), x = dari.x - H1.x, z = dari.z - H1.z, u = x * c - z * s, v = x * s + z * c, r: P2[] = []; if (v > 3.3) { if (Math.abs(u) > 0.6 || v < 3.8) r.push(tk(0, 4.1)); r.push(tk(0, 2.95)); } else if (v < 2.9 && u < 0.85) r.push(tk(0.45, 3)); return r.filter((q) => Math.hypot(q.x - di.x, q.z - di.z) > 0.2); };
const dekatMeja = { farel: { di: MUKA, hadap: KARSO.meja, lewat: naik(MUKA) }, pemeran: { [KS]: KARSO.meja } };
/** Dari halaman, muka dan kepalanya kelihatan. Tidak ada kata yang menyebut di mana kacamatanya. */
const mukaKarso = (): Kamera => ({ dari: t3(0.55, 1.42, 3.75), ke: t3(0.68, 1.4, 3.55), lihat: KS, naik: -0.06, fov: 34, lama: 6 });
const mukaFarel = (): Kamera => ({ dari: t3(0.35, 1.35, 1.6), ke: t3(0.5, 1.3, 1.75), lihat: 'Farel', naik: -0.05, fov: 40, lama: 5 });
const meraba = (t = 0): Isyarat => ({ t, siapa: KS, klip: 'merendah', lihat: BENDA(), raih: (u) => t3(1.12 + Math.sin(u * 1.7) * 0.14, TINGGI_MEJA + 0.04, 2.4), raihKiri: (u) => t3(1.66 + Math.sin(u * 1.4) * 0.13, TINGGI_MEJA + 0.04, 2.4) });
const LACI_DI = (): P3 => t3(LACI.u + 0.12, LACI.y + 0.02, LACI.v);
/** Sama untuk kedua cara menemukannya: duduk bersama, cerita benteng, lalu belnya. */
const cerita = (): Babak[] => [
  { gelap: true, lama: 1.6, acara: [[0.6, 'karsoDuduk']], isyarat: [{ t: 0.65, siapa: 'Farel', klip: 'dudukTanah', lihat: KS, hadap: KARSO.kursi, mood: 'senang' }, { t: 0.65, siapa: KS, klip: null, lihat: 'Farel', raih: null, raihKiri: null, mood: 'senang' }] },
  { siapa: KS, teks: 'Benteng di belakang rumah Mbahmu itu? Yang bikin bapaknya Rangga. Tiga hari tiga malam, demi ulang tahun anaknya.', jeda: 0.7, kamera: { dari: t3(2.95, 1.35, 5), ke: t3(2.85, 1.25, 4.6), lihat: t3(2.32, 0.84, 2.35), fov: 42, fovKe: 39, lama: 9 }, isyarat: [{ t: 0.4, siapa: KS, klip: 'tunjukBelakang' }, { t: 2.6, siapa: 'Farel', mood: 'kaget' }, { t: 5, siapa: KS, klip: 'bicaraB' }, { t: 6.4, siapa: 'Farel', mood: 'biasa' }] },
  { lama: 2.9, kamera: { dari: t3(3.05, 1.55, 4.4), ke: t3(2.98, 1.5, 4.3), lihat: t3(2.28, 0.76, 2.35), fov: 43, lama: 5 }, acara: [[0.75, 'laciBuka'], [2.3, 'laciTutup']], isyarat: [{ siapa: KS, lihat: LACI_DI(), klip: null, raih: (t) => { const q = LACI_DI(); return t < 0.7 ? q : [q[0] + Math.min(1, (t - 0.7) * 2.4) * 0.12, q[1] + Math.max(0, t - 1.7) * 0.2, q[2]]; } }, { siapa: 'Farel', lihat: LACI_DI() }, { t: 1.6, siapa: KS, bawa: 'belKuno', raih: (t) => { const a = t3(2.2, LACI.y + 0.06, 2.55), b = t3(2.5, 0.78, 2.42), k = Math.min(1, t / 0.8); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; } }, { t: 2.2, siapa: KS, lihat: 'Farel' }] },
  { siapa: KS, teks: 'Ini bel sepeda Mbah waktu masih muda. Bunyinya beda. Pasang di sepedamu, ya.', jeda: 0.2, kamera: { dari: t3(2.9, 1.25, 4.7), ke: t3(2.85, 1.2, 4.55), lihat: t3(2.28, 0.82, 2.5), fov: 40, lama: 6 }, isyarat: [{ siapa: KS, raih: null, klip: 'beri', mood: 'senang' }, { t: 0.5, siapa: 'Farel', klip: null, mood: 'senang', lihat: KS }] },
  { lama: 2.3, isyarat: [{ siapa: 'Farel', sambut: { dari: KS, sisi: 'R' } }, { t: 0.55, siapa: 'Farel', bawa: 'belKuno' }, { t: 0.56, siapa: KS, bawa: null, klip: null }, { t: 0.7, siapa: 'Farel', klip: 'amati', lihat: null }, { t: 1.6, siapa: 'Farel', klip: 'angguk', lihat: KS }] },
];
export const rakitLakon = (f: () => Lakon) => { const g = {} as Lakon; for (const k of ['farel', 'pemeran', 'awal', 'babak', 'cabang', 'tinggal', 'lanjutan'] as const) Object.defineProperty(g, k, { enumerable: true, get: () => f()[k] }); return g; }, T = rakitLakon;

/** Lakon yang diputar menurut namanya. Dirakit saat dibaca, karena tempatnya bisa berubah. */
export const SAMPINGAN_LAKON: Record<string, Lakon> = {
  ajakMancing: T(() => tawaran('Rizky', (k, l) => [
    { siapa: 'Farel', teks: 'Jorannya kok dua, Riz?', kamera: { dari: k(l * 0.4, 3.1, 1.3), ke: k(l * 0.45, 2.9, 1.25), lihat: k(l * 0.5, 0, 0.8), fov: 42, lama: 4 }, isyarat: [{ siapa: 'Farel', klip: 'tunjuk' }] },
    { siapa: 'Rizky', teks: 'Satunya buat kamu. Mau mancing, nggak? Ada ikan gede.', jeda: 0.2, kamera: { dari: k(-0.25, 0.75, 1.28), ke: k(-0.05, 0.68, 1.22), lihat: 'Rizky', naik: -0.1, fov: 36, lama: 5 }, isyarat: [{ t: 1.6, siapa: 'Rizky', klip: 'pamer' }] },
    { pilih: true, kamera: { dari: k(l + 0.3, 0.8, 1.15), ke: k(l + 0.1, 0.75, 1.12), lihat: 'Farel', naik: -0.1, fov: 38, lama: 8 }, isyarat: [{ siapa: 'Farel', klip: 'garuk', mood: 'biasa' }] },
  ], (k, l) => ({
    ya: [{ lama: 1.5, kamera: { dari: k(l * 0.45, 3, 1.25), lihat: k(l * 0.5, 0, 0.8), fov: 42, lama: 4 }, isyarat: [{ siapa: 'Farel', klip: 'angguk', mood: 'senang' }, { t: 0.4, siapa: 'Rizky', klip: 'jingkrak', mood: 'senang' }] }],
    nanti: [{ siapa: 'Rizky', teks: 'Ya udah. Kalau berubah pikiran, aku di sini.', kamera: { dari: k(-0.2, 0.75, 1.28), ke: k(0, 0.7, 1.22), lihat: 'Rizky', naik: -0.1, fov: 36, lama: 4 }, isyarat: [{ siapa: 'Farel', klip: 'geleng' }, { siapa: 'Rizky', klip: 'angkatBahu', mood: 'biasa' }] }],
  }))),
  siapMancing: T(() => { const R = LETAK.dermaga, F = PLACES.mancing, dekat = { x: 64.45, z: -24.35 }; return {
    farel: { di: F, hadap: dekat }, pemeran: { Rizky: { x: R.x, z: R.z, yaw: arah(R, F) } }, awal: [{ siapa: 'Rizky', lihat: 'Farel', mood: 'senang' }, { siapa: 'Farel', lihat: 'Rizky', mood: 'senang' }],
    babak: [
      { lama: 1.4, kamera: { dari: dm(67, 1.25, -24.6), ke: dm(66.8, 1.2, -24.65), lihat: dm(64.4, 0.75, -24.75), fov: 40, lama: 4 }, isyarat: [{ siapa: 'Rizky', ke: dekat, laju: 1.2 }, { t: 0.7, siapa: 'Rizky', hadap: F }] },
      { lama: 2.3, isyarat: [{ siapa: 'Rizky', klip: 'beri' }, { t: 0.45, siapa: 'Farel', klip: 'beri' }, { t: 1.3, siapa: ['Farel', 'Rizky'], klip: null }, { t: 1.4, siapa: 'Farel', klip: 'angguk' }], acara: [[0.75, 'joranSatu']] },
    ], tinggal: ['Rizky'] }; }),
  kacamataHilang: T(() => ({
    ...dekatMeja, awal: [{ ...meraba(), mood: 'biasa' }, { siapa: 'Farel', lihat: KS }],
    babak: [
      { siapa: KS, teks: 'Nak, lihat kacamata Mbah, nggak? Tadi ada. Sekarang nggak kelihatan.', jeda: 0.4, kamera: mukaKarso(), isyarat: [{ t: 1, siapa: KS, lihat: 'Farel' }, { t: 2.8, siapa: KS, lihat: BENDA() }] },
      { pilih: true, kamera: mukaFarel(), isyarat: [{ siapa: 'Farel', mood: 'biasa', lihat: KS }, { t: 1.6, siapa: 'Farel', lihat: BENDA() }, { t: 3.4, siapa: 'Farel', lihat: KS }], tunggu: [{ siapa: 'Farel', klip: 'garuk' }] },
    ],
    cabang: {
      ya: [{ siapa: 'Farel', teks: 'Sini, Mbah. Aku bantu cari.', isyarat: [{ siapa: 'Farel', mood: 'senang' }, { t: 0.8, siapa: KS, lihat: 'Farel', mood: 'senang' }] }],
      nanti: [{ siapa: KS, teks: 'Ya sudah, Nak. Nanti juga ketemu sendiri.', kamera: mukaKarso(), isyarat: [{ siapa: KS, raih: null, raihKiri: null, klip: 'angguk', lihat: 'Farel', mood: 'senang' }] }],
    },
  })),
  kacamataKetemu: T(() => ({
    ...dekatMeja, tinggal: [KS], awal: [{ ...meraba(), mood: 'biasa' }, { siapa: 'Farel', lihat: KS }],
    babak: [{ pilih: true, kamera: { dari: t3(-0.15, 1.5, 3.9), ke: t3(0, 1.45, 3.75), lihat: t3(1.4, 0.98, 2.4), fov: 38, lama: 8 }, isyarat: [{ t: 0.8, siapa: 'Farel', lihat: BENDA() }, { t: 2.2, siapa: 'Farel', lihat: KS }], tunggu: [{ siapa: 'Farel', klip: 'garuk' }] }],
    cabang: {
      lagi: [{ lama: 0.7, isyarat: [{ siapa: 'Farel', klip: 'angguk', lihat: BENDA() }] }],
      tunjuk: [
        { siapa: 'Farel', teks: 'Mbah... itu, di kepala Mbah.', kamera: { dari: t3(-0.05, 1.45, 3.75), ke: t3(0.1, 1.42, 3.65), lihat: t3(1.4, 1, 2.45), fov: 38, lama: 4 }, isyarat: [{ siapa: 'Farel', klip: 'tunjuk', mood: 'malu' }, { t: 0.9, siapa: KS, lihat: 'Farel', klip: null, raihKiri: null, raih: null, mood: 'kaget' }] },
        { lama: 2.5, kamera: mukaKarso(), isyarat: [{ t: 0.2, siapa: KS, raih: kepala }, { t: 1.25, siapa: KS, raih: () => t3(1.36, 1.02, 2.34), lihat: t3(1.36, 1.02, 2.34) }], acara: [[0.95, 'kacamataDiambil']] },
        { siapa: KS, teks: 'Di kepala? Walah... pantesan dicari nggak ketemu.', jeda: 0.6, isyarat: [{ siapa: KS, raih: null, mood: 'senang', lihat: 'Farel' }, { t: 2.2, siapa: KS, klip: 'tertawa' }, { t: 2.4, siapa: 'Farel', klip: 'tertawa', mood: 'senang' }] },
        { lama: 1.4, isyarat: [{ siapa: KS, klip: null, raih: () => { const q = kepala(); return [q[0], q[1] - 0.2, q[2] + 0.12]; } }, { t: 0.8, siapa: KS, raih: null }], acara: [[0.55, 'kacamataDipakai']] },
        ...cerita(),
      ],
      meja: [
        // memutar ke sampingnya selagi ia menunduk ke meja
        { lama: 2.5, kamera: { dari: t3(-1.15, 1.95, 3.7), ke: t3(-0.95, 1.9, 3.55), lihat: t3(1.15, 0.95, 2.2), fov: 40, lama: 6 }, isyarat: [{ siapa: 'Farel', ke: tk(0.58, 2.95), laju: 1.3, mood: 'biasa' }, { t: 0.85, siapa: 'Farel', ke: tk(0.62, 2.1), laju: 1.1, hadap: tk(0.62, 1) }, { t: 1.7, siapa: 'Farel', ke: tk(0.98, 1.93), laju: 0.9 }, { t: 2.2, siapa: 'Farel', hadap: KARSO.meja }] },
        { lama: 1.9, isyarat: [{ siapa: KS, klip: 'terengah', lihat: BENDA() }, { siapa: 'Farel', klip: 'jinjit', raih: kepala, lihat: KS }, { t: 1.2, siapa: 'Farel', raih: null, klip: null, mood: 'senang' }, { t: 1.3, siapa: KS, klip: 'merendah' }], acara: [[0.85, 'kacamataFarel']] },
        { siapa: 'Farel', teks: 'Ini, Mbah. Ketemu di meja.', kamera: { dari: t3(0.35, 1.5, 3.95), ke: t3(0.45, 1.47, 3.8), lihat: t3(1.2, 1.13, 2), fov: 37, lama: 5 }, isyarat: [{ siapa: 'Farel', klip: 'beri' }, { t: 0.5, siapa: KS, klip: null, raih: null, raihKiri: null, lihat: 'Farel', hadap: tk(0.98, 1.93), mood: 'kaget' }] },
        { siapa: KS, teks: 'Di meja? Wah, matamu tajam, Nak.', jeda: 0.4, isyarat: [{ siapa: KS, klip: 'terima', mood: 'senang' }, { t: 0.75, siapa: 'Farel', klip: null }, { t: 1.2, siapa: KS, klip: null, raih: () => { const q = kepala(); return [q[0] - 0.08, q[1] - 0.2, q[2]]; } }, { t: 2.1, siapa: KS, raih: null }, { t: 1.6, siapa: 'Farel', mood: 'senang' }], acara: [[0.6, 'kacamataDiambil'], [1.85, 'kacamataDipakai']] },
        ...cerita(),
      ],
    },
  })),
};
