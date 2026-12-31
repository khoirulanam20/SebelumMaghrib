import { TEMPAT, diTapak, walkHeight, type P2 } from '../world/layout';
import type { Babak, Isyarat, Kamera, Lakon, P3 } from './sutradara';
import { LETAK } from './tokoh';

// Hari 4: toples permen di warung, lalu kembali ke markas.

// ---------- warung ---------- (tinggi dihitung dari tanah)
const W = TEMPAT.warung, dw = (u: number, v: number) => diTapak(W, u, v), w3 = (u: number, y: number, v: number): P3 => { const p = dw(u, v); return [p.x, y, p.z]; };
/** Tempat Farel berdiri di depan toples, dan letak toplesnya. */
export const DEPAN_TOPLES = dw(0.95, 1.85); const TOPLES = w3(0.98, 1.28, 1.08), BAWAH = w3(0.82, 1.14, 1.16);
/** Mbah membelakangi meja, menata rak. */
const MENATA = { ...LETAK.rak, yaw: W.rot + 2.5 };
const mengintip: Kamera = { dari: w3(0.1, 1.62, 3.0), ke: w3(0.2, 1.56, 2.8), lihat: w3(1.05, 1.18, 0.4), fov: 42, lama: 9 };
const wajah: Kamera = { dari: w3(0.5, 1.42, 0.2), ke: w3(0.56, 1.4, 0.32), lihat: 'Farel', naik: -0.02, fov: 40, lama: 4 };
const dasar = { farel: { di: DEPAN_TOPLES, hadap: dw(0.98, 1.08) }, tembus: true, pemeran: { Mbah: MENATA } } satisfies Omit<Lakon, 'babak'>;
const bimbang: Babak = { pilih: true, kamera: mengintip, isyarat: [{ siapa: 'Farel', lihat: TOPLES, mood: 'malu' }, { t: 1.4, siapa: 'Farel', lihat: 'Mbah' }, { t: 3.2, siapa: 'Farel', lihat: TOPLES }, { t: 5, siapa: 'Farel', klip: 'garuk' }], tunggu: [{ siapa: 'Farel', klip: 'tunduk', lihat: null }] };
/** Menggenggam permen lalu mundur pelan-pelan. */
const pergi = (mood: 'sedih' | 'malu'): Babak => ({ lama: 1.9, kamera: { dari: w3(3.0, 1.5, 3.9), ke: w3(3.2, 1.6, 4.3), lihat: w3(1.1, 1.0, 1.5), fov: 44, lama: 2.2 }, isyarat: [{ siapa: 'Farel', raih: null, klip: null, mood, lihat: 'Mbah' }, { t: 0.35, siapa: 'Farel', ke: dw(1.1, 3.0), laju: 1.2 }, { t: 1.2, siapa: 'Farel', bawa: null }] });
const ambil = (t: number): Isyarat[] => [{ t, siapa: 'Farel', raih: () => TOPLES }, { t: t + 0.7, siapa: 'Farel', bawa: 'permen' }, { t: t + 0.75, siapa: 'Farel', raih: null }];
const cabang: Record<string, Babak[]> = {
  ambil: [], // permainannya yang melanjutkan
  bayar: [
    { siapa: 'Farel', teks: 'Uangnya kutaruh di sini. Yang penting mereka nggak tahu.', jeda: 0.2, kamera: wajah, isyarat: [{ siapa: 'Farel', klip: null, bawa: 'uang', lihat: BAWAH, mood: 'biasa' }, { t: 0.5, siapa: 'Farel', raih: () => BAWAH }, { t: 1.5, siapa: 'Farel', bawa: null, bunyi: 'coin' }, { t: 1.6, siapa: 'Farel', raih: null, lihat: 'Mbah' }] },
    { lama: 1.5, kamera: { dari: w3(1.95, 1.5, 1.75), ke: w3(1.8, 1.48, 1.68), lihat: TOPLES, fov: 38, lama: 1.8 }, isyarat: [{ siapa: 'Farel', lihat: TOPLES }, ...ambil(0.1)] }, pergi('malu'),
  ],
  tolak: [
    { lama: 1.5, kamera: wajah, isyarat: [{ siapa: 'Farel', klip: 'geleng', mood: 'biasa', lihat: 'Mbah' }, { t: 0.7, siapa: 'Mbah', hadap: DEPAN_TOPLES, lihat: 'Farel', mood: 'senang' }] },
    // Mbah menoleh dan tersenyum
    { lama: 1.9, kamera: { dari: w3(0.5, 1.5, 1.35), ke: w3(0.6, 1.48, 1.0), lihat: 'Mbah', naik: -0.06, fov: 40, fovKe: 37, lama: 2.2 }, isyarat: [{ siapa: 'Farel', mood: 'senang', klip: null }, { t: 0.7, siapa: 'Mbah', klip: 'angguk' }] }, pergi('malu'),
  ],
};
cabang.tolak[2] = { ...cabang.tolak[2], isyarat: [{ siapa: 'Farel', mood: 'senang', klip: 'lambai', lihat: 'Mbah' }, { t: 0.9, siapa: 'Farel', klip: null, ke: dw(1.1, 3.0), laju: 1.4 }] };
/** Pertama kali di depan toples. */
export const depanToples: Lakon = { ...dasar, awal: [{ siapa: 'Mbah', klip: 'amati' }], cabang, babak: [
  { lama: 2.2, kamera: { dari: w3(3.3, 1.75, 4.6), ke: w3(2.7, 1.6, 4.1), lihat: w3(1.0, 1.1, 0.7), fov: 44, lama: 2.6 }, isyarat: [{ siapa: 'Farel', lihat: 'Mbah' }] },
  { lama: 1.9, kamera: { dari: w3(1.62, 1.4, 0.3), ke: w3(1.54, 1.38, 0.4), lihat: w3(0.98, 1.2, 1.4), fov: 42, lama: 2.2 }, isyarat: [{ siapa: 'Farel', lihat: TOPLES }] }, bimbang,
] };
/** Mbah keburu menoleh. Ia tidak curiga, lalu Farel memilih lagi. */
export const ketahuan: Lakon = { ...dasar, lanjutan: true, awal: [{ siapa: 'Mbah', hadap: DEPAN_TOPLES, lihat: 'Farel' }, { siapa: 'Farel', mood: 'kaget', lihat: 'Mbah' }], cabang, babak: [
  { siapa: 'Mbah', teks: 'Mau jajan apa, Le?', jeda: 0.3, kamera: { dari: w3(0.5, 1.5, 1.35), ke: w3(0.55, 1.49, 1.2), lihat: 'Mbah', naik: -0.06, fov: 40, lama: 2.4 }, isyarat: [{ siapa: 'Mbah', mood: 'senang' }] },
  { lama: 1.9, kamera: wajah, isyarat: [{ siapa: 'Farel', klip: 'garuk', mood: 'malu' }, { t: 1, siapa: 'Farel', lihat: null }, { t: 1.2, siapa: 'Mbah', hadap: dw(1.3 + Math.sin(2.5), -0.95 + Math.cos(2.5)), lihat: null, klip: 'amati' }] }, bimbang,
] };
/** Sudah dapat segenggam. */
export const segenggam: Lakon = { ...dasar, lanjutan: true, awal: [{ siapa: 'Farel', bawa: 'permen', mood: 'sedih' }, { siapa: 'Mbah', klip: 'amati' }], babak: [
  { siapa: 'Farel', teks: 'Maaf ya, Mbah... satu genggam aja.', jeda: 0.4, kamera: { dari: w3(1.75, 1.4, 0.35), ke: w3(1.62, 1.38, 0.5), lihat: 'Farel', naik: -0.05, fov: 40, fovKe: 37, lama: 4 }, isyarat: [{ siapa: 'Farel', lihat: 'Mbah' }, { t: 1.7, siapa: 'Farel', klip: 'tunduk', lihat: null }] }, pergi('sedih'),
] };

// ---------- markas ----------
const M = TEMPAT.markas, dm = (u: number, v: number) => diTapak(M, u, v), m3 = (u: number, y: number, v: number): P3 => { const p = dm(u, v); return [p.x, walkHeight(p.x, p.z) + y, p.z]; };
const TAMU = dm(-0.05, 4.05), RADIO = m3(-1.05, 0.78, 0.45), DEKAT = dm(-0.5, 3.45), RANGKUL = dm(0.42, 3.8), BANGKU: P2 = dm(1.15, 2.2);
const tiba: Babak = { lama: 2.4, kamera: { dari: m3(4.7, 1.8, 5.6), ke: m3(4.0, 1.6, 5.2), lihat: m3(-0.1, 0.95, 2.6), fov: 46, lama: 2.8 }, isyarat: [{ t: 0.5, siapa: ['Rangga', 'Dafa'], lihat: 'Farel' }, { t: 1, siapa: 'Rangga', hadap: TAMU, klip: 'pinggang' }, { t: 1, siapa: 'Dafa', hadap: TAMU }] };
const farelDekat: Kamera = { dari: m3(0.95, 1.0, 2.6), ke: m3(0.85, 1.0, 2.72), lihat: 'Farel', naik: -0.06, fov: 36, lama: 3.4 };
/** Dafa merebut permennya, Rangga merangkul Farel, dan senyum Farel tidak sampai ke matanya. */
const setor = (bayar: boolean): Lakon => ({
  farel: { di: TAMU, hadap: dm(0.1, 2) }, pemeran: LETAK.markas, radio: true, awal: [{ siapa: 'Farel', mood: 'malu', lihat: 'Rangga' }],
  babak: [tiba,
    bayar ? { siapa: 'Farel', teks: 'Nih. Aku... aku ambil dari warung.', jeda: 0.3, kamera: farelDekat, isyarat: [{ siapa: 'Farel', bawa: 'permen', klip: 'beri' }, { t: 1, siapa: 'Farel', lihat: null }, { t: 2, siapa: 'Farel', lihat: 'Rangga' }] }
      : { lama: 1.6, kamera: farelDekat, isyarat: [{ siapa: 'Farel', bawa: 'permen', klip: 'beri', lihat: null }] },
    { siapa: 'Dafa', teks: 'Wah, permen susu! Bagi dua, bagi dua!', jeda: 0.2, kamera: { dari: m3(1.2, 1.15, 3.75), ke: m3(1.0, 1.1, 3.72), lihat: m3(-0.36, 0.86, 3.62), fov: 44, lama: 3.4 },
      isyarat: [{ siapa: 'Dafa', ke: DEKAT, laju: 2.6, mood: 'senang' }, { siapa: 'Farel', lihat: 'Dafa' }, { t: 0.6, siapa: 'Dafa', hadap: TAMU, klip: 'terima', sambut: { dari: 'Farel', sisi: 'R' } }, { t: 1, siapa: 'Dafa', bawa: 'permen' }, { t: 1.01, siapa: 'Farel', bawa: null, klip: null }, { t: 1.4, siapa: 'Dafa', klip: 'sorak' }] },
    { siapa: 'Rangga', teks: 'Mantap! Mulai sekarang, kamu anak pos ronda.', jeda: 0.3, kamera: { dari: m3(-0.05, 1.15, 1.55), ke: m3(0, 1.1, 1.85), lihat: m3(0.05, 0.86, 3.85), fov: 42, lama: 4.4 },
      isyarat: [{ siapa: 'Rangga', klip: null, ke: RANGKUL, laju: 1.8, mood: 'senang' }, { t: 1, siapa: 'Rangga', hadap: TAMU, klip: 'tepuk', tepuk: 'Farel' }, { t: 1.2, siapa: 'Farel', mood: 'senang', lihat: 'Rangga' }, { siapa: 'Dafa', klip: 'pamer' }] },
    // senyum, tapi matanya ke tanah
    { lama: 2.6, kamera: { dari: m3(-0.3, 1.0, 2.55), ke: m3(-0.25, 0.98, 2.75), lihat: 'Farel', naik: -0.08, fov: 36, fovKe: 32, lama: 2.8 }, isyarat: [{ t: 0.4, siapa: 'Farel', lihat: m3(-0.2, 0.1, 3.4) }, { t: 1.2, siapa: 'Farel', mood: 'malu' }, { t: 2.2, siapa: 'Rangga', klip: null, tepuk: null }] },
  ],
});
export const HARI4: Record<string, Lakon> = {
  setorAmbil: setor(false), setorBayar: setor(true),
  setorTolak: {
    farel: { di: TAMU, hadap: dm(0.1, 2) }, pemeran: LETAK.markas, radio: true, awal: [{ siapa: 'Farel', mood: 'biasa', lihat: 'Rangga' }],
    babak: [tiba,
      // kedua tangannya kosong
      { siapa: 'Farel', teks: 'Nggak. Itu warung Mbahku.', jeda: 0.4, kamera: { ...farelDekat, fovKe: 34 }, isyarat: [{ siapa: 'Farel', klip: 'angkatBahu', mood: 'kesal' }, { t: 1, siapa: 'Farel', klip: 'geleng' }, { t: 0.6, siapa: 'Rangga', mood: 'kaget', klip: null }] },
      { siapa: 'Dafa', teks: 'Cieee, cucu kesayangan Mbah!', kamera: { dari: m3(0.25, 1.0, 3.3), ke: m3(0.15, 0.98, 3.22), lihat: 'Dafa', naik: -0.14, fov: 34, lama: 2.8 }, isyarat: [{ siapa: 'Dafa', mood: 'senang', klip: 'tunjuk', lihat: 'Farel' }, { t: 1.3, siapa: 'Dafa', klip: 'tertawa' }] },
      { siapa: 'Rangga', teks: 'Hm. Baru kamu yang berani nolak.', jeda: 0.9, kamera: { dari: m3(-0.78, 1.05, 3.9), ke: m3(-0.55, 1.02, 3.6), lihat: 'Rangga', naik: -0.08, fov: 32, fovKe: 30, lama: 5 }, isyarat: [{ siapa: 'Rangga', lihat: 'Farel' }, { t: 1.2, siapa: 'Dafa', klip: null, mood: 'biasa', lihat: 'Rangga' }, { t: 1.8, siapa: 'Rangga', mood: 'biasa' }] },
      // ia bergeser, memberi tempat
      { siapa: 'Rangga', teks: 'Ya udah, kamu tamu. Tapi tamu nggak boleh megang radio.', jeda: 0.7, kamera: { dari: m3(1.9, 1.25, 4.9), ke: m3(2.6, 1.5, 5.4), lihat: m3(0.1, 0.85, 2.8), fov: 42, lama: 5 }, isyarat: [{ siapa: 'Rangga', klip: 'angkatBahu' }, { t: 1.1, siapa: 'Rangga', klip: null, ke: BANGKU, laju: 1.1 }, { t: 2.1, siapa: 'Rangga', hadap: TAMU, klip: 'tunjukBelakang' }, { t: 1.8, siapa: 'Farel', ke: dm(0.25, 3.0), laju: 1.2, mood: 'biasa' }, { t: 3.2, siapa: 'Farel', lihat: RADIO }] },
    ],
  },
};
