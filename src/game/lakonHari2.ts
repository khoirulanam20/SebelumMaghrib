import type { Look } from '../actors/character';
import { WARGA } from '../actors/warga';
import { BUDI, TEMPAT, diTapak } from '../world/layout';

import type { Bawaan, Babak, Isyarat, Kamera, Lakon, P3 } from './sutradara';
import { LETAK } from './tokoh';

// Hari 2: bangun pagi, buku di warung, tiga pembeli, dan lapor ke Mbah. Tinggi (y) di sini dihitung dari tanah.
const mix = (a: number, b: number, t: number) => a + (b - a) * t, halus = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };

// ---------- kamar ----------
const k2 = (u: number, v: number) => diTapak(BUDI, u, v), k3 = (u: number, y: number, v: number): P3 => { const p = k2(u, v); return [p.x, y, p.z]; };
export const KASUR_ATAS = 0.71, LANTAI = 0.3;
/** Tepi atas selimut di sumbu v: biasanya, dan sesudah ditarik. */
export const SELIMUT = { u: -2.93, bawah: -2.4, atas: -2.98, lama: 0.8 };
/** Bangkit dari kasur sampai tasnya di punggung (detik): berdiri, selangkah ke samping kasur, lalu mengambil tasnya. */
export const BANGKIT = { /** Dari berbaring sampai duduk di tepi kasur. */ duduk: 0.95, berdiri: 0.7, langkah: 1.25, ambil: 1.7, pakai: 0.95 };
/** Tas selama tidur ada di lantai dekat kepala kasur. Letaknya dihitung dari tempatnya di punggung: tergeletak, diangkat, diayun lewat bahu kanan, lalu terpasang. `t` = detik sejak diambil. */
const AYUN_TAS: P3[] = [[-0.05, -0.43, -0.7], [0.16, -0.08, -0.4], [0.36, 0.12, -0.04], [0.2, 0.05, 0.12], [0, 0, 0]];
export const tasDi = (t: number): P3 => { const k = halus(t / BANGKIT.pakai) * (AYUN_TAS.length - 1), i = Math.min(AYUN_TAS.length - 2, Math.floor(k)), a = AYUN_TAS[i], b = AYUN_TAS[i + 1]; return [0, 1, 2].map((n) => mix(a[n], b[n], k - i)) as P3; };
const gagangTas = (t: number): P3 => { const [u, y, v] = tasDi(t - 0.55); return k3(-2.05 + u, LANTAI + y + 0.78, -1.75 + v + 0.06); };
/** 0 = selimut di dada, 1 = menutup kepala. */
export const tarikan = (t: number) => halus(t / SELIMUT.lama);
const tepi = (s: 1 | -1) => (t: number): P3 => k3(SELIMUT.u + s * 0.13, KASUR_ATAS + mix(0.32, 0.43, tarikan(t)), mix(SELIMUT.bawah, SELIMUT.atas, tarikan(t)) + 0.05);

// ---------- warung ----------
const W = TEMPAT.warung, dw = (u: number, v: number) => diTapak(W, u, v), w3 = (u: number, y: number, v: number): P3 => { const p = dw(u, v); return [p.x, y, p.z]; };
const TULIS = dw(0.62, 0.45), MASUK = dw(1.45, 0.5), LUAR = dw(2, 2.7), MEJA = dw(0.86, 0.44), BELI = dw(0.7, 1.78), PERGI = dw(-1.4, 7);
/** Buku utang di meja: tempatnya ditulisi, dan tempatnya diselipkan di bawah kaleng kerupuk. */
export const BUKU = { tinggi: 1.117, lama: 1.1 };
export const bukuDi = (t: number): { u: number; v: number } => { const e = halus(t / BUKU.lama); return { u: mix(0.66, -0.4, e), v: mix(0.95, 0.9, e) - Math.sin(e * Math.PI) * 0.06 }; };
const pegangBuku = (t: number): P3 => { const q = bukuDi(t); return w3(q.u + 0.03, BUKU.tinggi + 0.04, q.v - 0.05); }, pena = (t: number): P3 => w3(0.6 + ((t * 0.045) % 0.07) + Math.sin(t * 13) * 0.006, BUKU.tinggi + 0.07, 0.93 + Math.floor((t * 0.045) / 0.07) * 0.018 + Math.sin(t * 17) * 0.004);
const saku = (): P3 => w3(0.7, 0.9, 0.52);
/** Barang di balik meja: diambil dari bawah, lalu diangkat ke atasnya. */
const BAWAH_MEJA = (u: number): P3 => w3(u, 0.74, 0.55), angkat = (u: number, t: number): P3 => w3(u, mix(0.74, u < 0.7 ? 1.36 : 1.24, halus(t / 0.7)), mix(0.55, 0.9, halus(t / 0.7)));

export const HARI2: Record<string, Lakon> = {
  bangunPagi: {
    farel: { hadap: k2(0, 0), diam: true }, langsung: true, pemeran: { Mbah: LETAK.halaman }, awal: [{ siapa: 'Farel', merem: true }],
    babak: [
      { lama: 2.8, acara: [[0, 'tidur']], isyarat: [{ t: 0.7, siapa: 'Farel', bunyi: 'jago' }], kamera: { dari: k3(-1.35, 1.95, 0.55), ke: k3(-1.6, 1.75, 0.05), lihat: k3(-2.8, 0.75, -2.2), fov: 48, lama: 3 } },
      { siapa: 'Mbah', teks: 'Bangun, Le. Ayamnya udah sarapan duluan, lho. Eh, belum. Kan kamu yang ngasih.', jeda: 0.1, acara: [[2.6, 'selimut']], kamera: { dari: k3(-1.75, 1.8, -1.75), ke: k3(-1.42, 1.95, -1.3), lihat: k3(-2.9, 0.95, -2.45), fov: 38, fovKe: 46, lama: 5 },
        isyarat: [{ t: 0.9, siapa: 'Farel', mood: 'kesal' }, { t: 2.6, siapa: 'Farel', raih: tepi(-1), raihKiri: tepi(1) }] },
      { siapa: 'Farel', teks: 'Ini masih jam enam, Mbah...', jeda: 0.3, kamera: { dari: k3(-1.35, 1.55, -1.0), ke: k3(-1.42, 1.5, -1.12), lihat: k3(-2.88, 0.9, -2.3), fov: 40, lama: 3.4 } },
      { siapa: 'Mbah', teks: 'Jam enam itu udah siang, Le. Halamannya nungguin kamu.', jeda: 0.1, acara: [[1.7, 'dudukDiKasur']], kamera: { dari: k3(-1.22, 1.3, -2.5), ke: k3(-1.24, 1.32, -2.42), lihat: k3(-2.45, 1.12, -2.08), fov: 60, lama: 5 },
        isyarat: [{ t: 1.7, siapa: 'Farel', raih: null, raihKiri: null, klip: 'lesu', mood: 'sedih' }, { t: 2.6, siapa: 'Farel', merem: false }] },
      { lama: 2.7, kamera: { dari: k3(-1.24, 1.3, -1.55), ke: k3(-1.26, 1.28, -1.65), lihat: 'Farel', naik: -0.04, fov: 50, lama: 2.8 }, isyarat: [{ siapa: 'Farel', klip: 'menguap', mood: 'biasa' }, { t: 0.5, siapa: 'Farel', merem: true }, { t: 1.9, siapa: 'Farel', merem: false }] },
      { lama: 1.5, kamera: { dari: k3(-1.26, 1.28, -1.65), lihat: 'Farel', naik: -0.04, fov: 50, lama: 2, geser: 0.3 }, isyarat: [{ siapa: 'Farel', klip: 'garuk' }] },
      // turun dari kasur dan memakai tasnya, dilihat dari belakang supaya kameranya tinggal menyambung ke permainan
      { lama: 3.15, acara: [[0.15, 'turunKasur']], kamera: { dari: k3(-1.62, 1.72, 0.62), ke: k3(-1.75, 1.8, 0.8), lihat: k3(-2.15, 0.95, -1.95), fov: 46, lama: 3.4 }, isyarat: [{ siapa: 'Farel', klip: null, merem: false }, { t: 1.2, siapa: 'Farel', klip: 'pungut' }, { t: 1.3, siapa: 'Farel', raih: gagangTas }, { t: 1.95, siapa: 'Farel', klip: null }, { t: 2.5, siapa: 'Farel', raih: null }] },
      { lama: 0.1, acara: [[0, 'bangun']] },
    ],
  },
  bukuWarung: {
    farel: { di: LUAR, hadap: BELI }, tamu: { 'Ibu pembeli': { look: WARGA.buTejo, di: dw(-2.2, 3.6), yaw: W.rot + Math.PI / 2 } }, langsung: true, potong: true, tembus: true, pemeran: { Mbah: { ...TULIS, yaw: W.rot } }, awal: [{ siapa: 'Mbah', lihat: 'Ibu pembeli', mood: 'senang' }, { siapa: 'Farel', lihat: 'Ibu pembeli' }],
    babak: [
      // seorang ibu membeli beras setengah liter, dan telurnya tidak jadi (ia baru dikenal Farel di hari 7)
      { siapa: 'Ibu pembeli', teks: 'Beras setengah liter, Mbah. Sama telurnya satu.', jeda: 0.2, kamera: { dari: w3(3.0, 1.75, 4.6), ke: w3(2.7, 1.7, 4.3), lihat: w3(0.2, 1.1, 1.6), fov: 46, lama: 4 }, isyarat: [{ siapa: 'Ibu pembeli', ke: dw(0.5, 2.5), laju: 1.5 }, { t: 1.8, siapa: 'Ibu pembeli', ke: BELI, laju: 1.2, hadap: TULIS, lihat: 'Mbah' }] },
      { lama: 2.7, kamera: { dari: w3(-0.15, 1.95, 1.75), ke: w3(-0.08, 1.9, 1.68), lihat: w3(0.72, 1.18, 0.8), fov: 46, lama: 2.8 }, isyarat: [{ siapa: 'Mbah', raih: () => BAWAH_MEJA(0.9), raihKiri: () => BAWAH_MEJA(0.55), lihat: BAWAH_MEJA(0.7) }, { t: 0.6, siapa: 'Mbah', bawa: 'telur', bawaKiri: 'beras', raih: (t) => angkat(0.9, t), raihKiri: (t) => angkat(0.55, t) }, { t: 1.4, siapa: 'Mbah', lihat: 'Ibu pembeli' }, { siapa: 'Ibu pembeli', bawaKiri: 'uang', klip: 'hitungUang', lihat: null }, { t: 1.7, siapa: 'Ibu pembeli', mood: 'sedih' }] },
      { siapa: 'Ibu pembeli', teks: 'Aduh, uangnya nggak sampai. Telurnya nggak jadi aja.', jeda: 0.3, kamera: { dari: w3(0.1, 1.62, 0.15), ke: w3(0.16, 1.6, 0.22), lihat: 'Ibu pembeli', naik: -0.1, fov: 42, lama: 4.2 }, isyarat: [{ siapa: 'Ibu pembeli', klip: 'geleng', mood: 'malu', lihat: 'Mbah' }, { t: 1.4, siapa: 'Ibu pembeli', klip: null, lihat: w3(0.9, 1.25, 0.95) }, { t: 2.4, siapa: 'Mbah', raih: () => BAWAH_MEJA(0.9) }, { t: 3, siapa: 'Mbah', bawa: null, raih: null }] },
      { siapa: 'Mbah', teks: 'Bawa berasnya dulu. Yang kemarin belakangan aja.', jeda: 0.3, lama: 3.6, kamera: { dari: w3(-0.9, 1.6, 2.4), ke: w3(-0.8, 1.57, 2.35), lihat: w3(0.66, 1.2, 1.1), fov: 48, lama: 4.2 }, isyarat: [{ siapa: 'Mbah', raihKiri: () => w3(0.62, 1.28, 1.15), lihat: 'Ibu pembeli' }, { siapa: 'Ibu pembeli', bawaKiri: null, bawa: 'uang', lihat: 'Mbah' }, { t: 0.5, siapa: 'Ibu pembeli', sambut: { dari: 'Mbah', sisi: 'L' } }, { t: 1, siapa: 'Ibu pembeli', bawaKiri: 'beras' }, { t: 1.01, siapa: 'Mbah', bawaKiri: null, raihKiri: null }, { t: 1.4, siapa: 'Ibu pembeli', klip: 'beri' }, { t: 1.7, siapa: 'Mbah', sambut: { dari: 'Ibu pembeli', sisi: 'R' } }, { t: 2.2, siapa: 'Mbah', bawa: 'uang' }, { t: 2.21, siapa: 'Ibu pembeli', bawa: null, klip: 'angguk' }] },
      { lama: 2.7, kamera: { dari: w3(2.75, 1.8, 1.6), ke: w3(2.65, 1.78, 1.58), lihat: w3(-0.5, 1.1, 1.5), fov: 54, lama: 2.8 }, isyarat: [{ siapa: 'Ibu pembeli', klip: null, lihat: null, ke: dw(-5.5, 5.2), laju: 1.3 }, { siapa: 'Mbah', lihat: 'Ibu pembeli', mood: 'sedih' }, { t: 0.9, siapa: 'Farel', lihat: 'Ibu pembeli' }, { t: 1.9, siapa: 'Mbah', raih: () => BAWAH_MEJA(0.9) }, { t: 2.5, siapa: 'Mbah', bawa: null }] },
      { lama: 2.8, acara: [[0, 'bukuBuka']], isyarat: [{ siapa: 'Mbah', klip: 'menulis', bawa: 'pulpen', raih: pena, lihat: w3(0.66, 1.1, 0.95), mood: 'biasa' }, { siapa: 'Farel', lihat: 'Mbah' }], kamera: { dari: w3(1.02, 1.62, 0.42), ke: w3(1.1, 1.66, 0.3), lihat: w3(0.6, 1.12, 0.95), fov: 36, lama: 3 } },
      { lama: 2.5, kamera: { dari: w3(-0.75, 1.62, -0.75), ke: w3(-0.6, 1.6, -0.65), lihat: w3(1.05, 1.05, 0.75), fov: 46, lama: 2.8 }, isyarat: [{ siapa: 'Farel', ke: MASUK, laju: 1.4 }, { t: 1.9, siapa: 'Farel', hadap: TULIS, klip: 'intip', lihat: w3(0.66, 1.1, 0.95) }] },
      { siapa: 'Farel', teks: 'Itu buku apa, Mbah?', jeda: 0, kamera: { dari: w3(0.72, 1.6, -0.45), ke: w3(0.8, 1.55, -0.35), lihat: 'Farel', naik: -0.05, fov: 42, lama: 2.4 }, isyarat: [{ siapa: 'Farel', klip: 'intip' }] },
      { siapa: 'Mbah', teks: 'Eh, Le! Ngagetin Mbah aja.', jeda: 0.1, acara: [[0.35, 'bukuTutup']], kamera: { dari: w3(0.98, 1.55, 1.98), ke: w3(0.98, 1.53, 1.88), lihat: 'Mbah', naik: -0.1, fov: 40, lama: 2.6 },
        isyarat: [{ siapa: 'Mbah', klip: 'kaget', mood: 'kaget', raih: null, bawa: null, lihat: 'Farel' }, { t: 0.15, siapa: 'Farel', klip: 'kaget', mood: 'kaget', lihat: 'Mbah' }, { t: 1.1, siapa: 'Mbah', raih: () => pegangBuku(0), lihat: w3(0.6, 1.1, 0.95) }] },
      { lama: 1.6, acara: [[0.25, 'bukuSelip']], kamera: { dari: w3(1.05, 1.92, 0.92), ke: w3(0.72, 1.86, 0.88), lihat: w3(0.45, 1.12, 0.88), lihatKe: w3(-0.35, 1.15, 0.86), fov: 48, lama: 1.6 },
        isyarat: [{ siapa: 'Mbah', ke: dw(-0.05, 0.42), laju: 0.8, lihat: w3(-0.4, 1.15, 0.95) }, { t: 0.25, siapa: 'Mbah', raih: pegangBuku }] },
      // ujungnya masih kelihatan
      { lama: 1.9, kamera: { dari: w3(-0.62, 1.5, 0.38), ke: w3(-0.55, 1.42, 0.5), lihat: w3(-0.39, 1.12, 0.93), fov: 34, fovKe: 29, lama: 2 }, isyarat: [{ siapa: 'Mbah', raih: null, hadap: MASUK, lihat: 'Farel' }] },
      { siapa: 'Mbah', teks: 'Bukan apa-apa. Cuma catatan orang tua.', jeda: 0.2, kamera: { dari: w3(1.15, 1.45, -0.35), ke: w3(1.05, 1.45, -0.3), lihat: 'Mbah', naik: -0.05, fov: 42, lama: 3.4 }, isyarat: [{ siapa: 'Mbah', klip: 'bicaraC', mood: 'senang' }, { siapa: 'Farel', klip: null, mood: 'biasa', lihat: w3(-0.4, 1.2, 1) }] },
      { siapa: 'Mbah', teks: 'Jaga warung sebentar, ya. Mbah ke belakang dulu.', jeda: 0, kamera: { dari: w3(1.95, 1.65, -1.0), ke: w3(2.0, 1.65, -1.1), lihat: w3(0.75, 1.08, 0.55), fov: 50, lama: 4 },
        isyarat: [{ siapa: 'Farel', lihat: 'Mbah' }, { siapa: 'Mbah', klip: 'tunjuk' }, { t: 1.7, siapa: 'Mbah', ke: dw(0.8, -0.65), laju: 1.4 }, { t: 1.7, siapa: 'Farel', klip: 'angguk', mood: 'senang' }] },
      { lama: 2.6, kamera: { dari: w3(1.45, 1.65, -1.45), ke: w3(1.4, 1.6, -1.3), lihat: w3(1.45, 1.05, 1.5), fov: 48, lama: 2.8 }, isyarat: [{ siapa: 'Mbah', ke: dw(1.95, 0.2), laju: 1.7 }, { t: 0.5, siapa: 'Farel', ke: MEJA, laju: 1.3, hadap: BELI }, { t: 1, siapa: 'Mbah', ke: dw(2.05, 5), laju: 1.7, lihat: null }, { t: 1.4, siapa: 'Farel', hadap: BELI, lihat: null }] },
    ],
  },
  ...lapor(),
};

/** Mbah kembali. Yang dikatakannya mengikuti uang lima ratus tadi. */
function lapor(): Record<string, Lakon> {
  const DEKAT = dw(1.55, 0.35), datang: Babak = { siapa: 'Mbah', teks: 'Gimana, Le? Warungnya aman?', jeda: 0.2, kamera: { dari: w3(0.6, 1.8, -1.35), ke: w3(0.7, 1.76, -1.2), lihat: w3(1.6, 1.25, 0.9), fov: 50, lama: 3.2 }, isyarat: [{ siapa: 'Mbah', ke: dw(1.95, 0.9), laju: 1.8 }, { t: 1.1, siapa: 'Mbah', ke: DEKAT, laju: 1.2 }, { t: 0.4, siapa: 'Farel', hadap: DEKAT, lihat: 'Mbah' }, { t: 1.8, siapa: 'Mbah', hadap: MEJA }] };
  // waktu melompat: ibu tadi sudah sempat bertemu Mbah
  const nanti: Babak = { lama: 1.1, gelap: true, kamera: { dari: w3(0.2, 1.62, 1.5), ke: w3(0.22, 1.6, 1.42), lihat: 'Farel', naik: -0.1, fov: 44, lama: 1.4 } };
  const aman = (mood: 'senang' | 'malu', o: Isyarat[] = []): Babak => ({ siapa: 'Farel', teks: 'Aman, Mbah. Tadi ada tiga orang yang beli.', jeda: 0.2, kamera: { dari: w3(1.75, 1.45, -0.55), ke: w3(1.68, 1.45, -0.5), lihat: 'Farel', naik: 0, fov: 42, lama: 3.6 }, isyarat: [{ siapa: 'Farel', mood, hadap: DEKAT }, { siapa: 'Mbah', hadap: MEJA }, ...o] });
  const keluar: Babak = { lama: 2.4, kamera: { dari: w3(3.4, 1.9, 5.6), ke: w3(3.7, 2.05, 6.1), lihat: w3(0.9, 1.0, 0.9), fov: 44, lama: 2.6 }, isyarat: [{ siapa: 'Mbah', sentuh: null, klip: null, ke: dw(0.7, -0.6), laju: 1.3 }, { siapa: 'Farel', klip: null, raih: null, ke: dw(1.75, 0.75), laju: 1.8 }, { t: 0.9, siapa: 'Farel', ke: dw(1.7, 3.4), laju: 1.9, lihat: null }] };
  const dasar = { farel: { di: MEJA, hadap: BELI }, langsung: true, potong: true, tembus: true, pemeran: { Mbah: { ...dw(2.1, 3.2), yaw: W.rot + Math.PI } }, awal: [{ siapa: 'Mbah', mood: 'senang', lihat: 'Farel' }] } satisfies Omit<Lakon, 'babak'>;
  const samping: Kamera = { dari: w3(1.25, 1.65, -1.55), ke: w3(1.22, 1.62, -1.35), lihat: w3(1.2, 1.38, 0.4), fov: 44, lama: 5 };
  return {
    laporJujur: { ...dasar, babak: [nanti, datang, aman('senang'),
      { siapa: 'Mbah', teks: 'Ibu yang beli gula tadi cerita ke Mbah. Uangnya kamu balikin, ya.', jeda: 0.2, kamera: samping, isyarat: [{ siapa: 'Mbah', klip: 'bicaraA' }, { t: 2.8, siapa: 'Farel', klip: 'angguk', mood: 'malu' }] },
      { siapa: 'Mbah', teks: 'Orang jujur itu tidurnya nyenyak, Le.', jeda: 0.8, kamera: { dari: w3(1.3, 1.6, -1.05), ke: w3(1.25, 1.58, -0.92), lihat: w3(1.08, 1.48, 0.42), fov: 42, fovKe: 39, lama: 4 }, isyarat: [{ siapa: 'Mbah', ke: dw(1.38, 0.38), laju: 0.8, klip: null }, { t: 0.4, siapa: 'Mbah', sentuh: { siapa: 'Farel', di: 'kepala' } }, { t: 0.9, siapa: 'Farel', mood: 'senang' }] }, keluar] },
    laporSimpan: { ...dasar, babak: [nanti, datang, aman('malu', [{ t: 1.6, siapa: 'Farel', lihat: w3(1.2, 0.3, 0.6) }]),
      { siapa: 'Mbah', teks: 'Ibu yang beli gula bilang uangnya kurang lima ratus. Ya sudah... mungkin dia salah hitung.', jeda: 0.2, kamera: samping, isyarat: [{ siapa: 'Mbah', klip: 'hitungUang', bawaKiri: 'seribu', mood: 'biasa', lihat: null }, { siapa: 'Farel', lihat: 'Mbah' }, { t: 2.2, siapa: 'Farel', raih: saku, mood: 'kaget' }, { t: 4.4, siapa: 'Mbah', klip: 'angkatBahu', lihat: 'Farel' }] },
      { siapa: 'Farel', teks: 'I-iya... mungkin, Mbah.', jeda: 1, kamera: { dari: w3(0.16, 1.62, 1.36), ke: w3(0.24, 1.55, 1.22), lihat: 'Farel', naik: -0.08, fov: 44, fovKe: 40, lama: 3.4 }, isyarat: [{ siapa: 'Farel', klip: 'tunduk', mood: 'malu', raih: saku, lihat: null, hadap: BELI }, { siapa: 'Mbah', bawaKiri: null, klip: null }] }, keluar] },
  };
}

// ---------- pembeli ----------
export interface Pembeli { look: Look; anak?: boolean; minta: string; barang: [teks: string, apa: Bawaan, rak: number][]; benar: number; salah: string; harga: number; uang: number; lembar: Bawaan; /** Farel menghitung keras-keras; pada pembeli yang uangnya kelebihan, ia menyebut harganya. */ hitung: string; kembali?: number[]; pas?: string; banyak?: string; kurang?: string }
export const ANTRE: Pembeli[] = [
  { look: WARGA.anakKecil, anak: true, minta: 'Bang, permen susu tiga. Ini uangku.', barang: [['Permen susu tiga', 'permen', 0.95], ['Kerupuk satu', 'kerupuk', 0.1], ['Obat nyamuk', 'obatNyamuk', 0.5]], benar: 0, salah: 'Itu bukan permen, Bang...', harga: 300, uang: 500, lembar: 'uang', hitung: 'Tiga ratus. Uangnya lima ratus, berarti kembaliannya...', kembali: [100, 200, 500], pas: 'Makasih, Bang! Abang cucunya Mbah, ya?', banyak: 'Kok banyak banget, Bang? Hitung lagi, deh.', kurang: 'Kurang, Bang. Uangku kan lima ratus.' },
  { look: WARGA.bapak, minta: 'Kopi sachet dua, Le. Uangnya seribu, ya.', barang: [['Teh celup', 'teh', 0.2], ['Kopi sachet dua', 'kopi', 0.6], ['Gula setengah kilo', 'gula', 1]], benar: 1, salah: 'Lho, saya mintanya kopi. Buat ronda ini.', harga: 600, uang: 1000, lembar: 'seribu', hitung: 'Enam ratus. Uangnya seribu, berarti kembaliannya...', kembali: [600, 300, 400], pas: 'Pinter ngitungnya. Salam buat Mbahmu.', banyak: 'Eh, kebanyakan ini. Hitung lagi coba.', kurang: 'Kayaknya kurang, deh. Coba hitung lagi.' },
  { look: WARGA.ibuPasar, minta: 'Beli gula setengah kilo, Dek. Ini uangnya.', barang: [['Garam sebungkus', 'garam', 0.2], ['Tepung setengah kilo', 'tepung', 0.6], ['Gula setengah kilo', 'gula', 1]], benar: 2, salah: 'Bukan yang itu, Dek. Gula.', harga: 2500, uang: 3000, lembar: 'tigaRibu', hitung: 'Dua ribu lima ratus, Bu.' },
];
const B = 'Pembeli', dasar = { farel: { di: MEJA, hadap: BELI }, langsung: true, potong: true, tembus: true } satisfies Partial<Lakon>, diMeja = { [B]: { ...BELI, yaw: W.rot + Math.PI } };
/** Dari pundak Farel ke pembeli, dari samping pembeli ke Farel, dan dari depan ke wajah Farel. */
const kePembeli = (q: Pembeli, lama = 4): Kamera => (q.anak ? { dari: w3(3.05, 1.6, 1.5), ke: w3(2.9, 1.55, 1.45), lihat: w3(0.8, 1.08, 1.2), fov: 46, lama } : { dari: w3(0.18, 1.8, -0.4), ke: w3(0.22, 1.77, -0.28), lihat: B, naik: -0.12, fov: 44, fovKe: 41, lama });
/** Barang berpindah tangan di atas meja, mulai detik `t`. */
const serahkan = (dari: string, ke: string, apa: Bawaan, t: number, kiri = false): Isyarat[] => [{ t, siapa: dari, klip: 'beri' }, { t: t + 0.3, siapa: ke, klip: 'terima', sambut: { dari, sisi: kiri ? 'L' : 'R' } }, { t: t + 0.75, siapa: ke, ...(kiri ? { bawaKiri: apa } : { bawa: apa }) }, { t: t + 0.76, siapa: dari, bawa: null }, { t: t + 1.05, siapa: [dari, ke], klip: null }];

/** Ibu pembeli sudah berbalik, dan uangnya kelebihan lima ratus. */
export function kelebihan(q: Pembeli): Lakon {
  return {
    ...dasar, lanjutan: true, pemeran: diMeja, awal: [{ siapa: B, bawaKiri: 'kresekGula', mood: 'senang' }, { siapa: 'Farel', bawa: 'tigaRibu', lihat: B }],
    babak: [
      { lama: 1.5, kamera: kePembeli(q, 2), isyarat: [{ siapa: B, klip: 'angguk', lihat: 'Farel' }, { t: 0.6, siapa: B, lihat: null, ke: PERGI, laju: 0.95 }] },
      { siapa: 'Farel', teks: 'Lho, ini tiga ribu. Kelebihan lima ratus.', jeda: 0.2, kamera: { dari: w3(0.2, 1.68, 1.3), ke: w3(0.26, 1.64, 1.2), lihat: 'Farel', naik: -0.17, fov: 40, lama: 3.6 }, isyarat: [{ siapa: 'Farel', klip: 'amati', lihat: null }, { t: 0.5, siapa: 'Farel', mood: 'kaget' }] },
      { lama: 1.7, kamera: { dari: w3(0.2, 1.8, -0.45), ke: w3(0.24, 1.76, -0.3), lihat: B, naik: -0.25, fov: 40, lama: 2 }, isyarat: [{ siapa: 'Farel', lihat: B, klip: 'amati' }] },
      { pilih: true, kamera: { dari: w3(0.3, 1.62, 1.4), ke: w3(0.36, 1.58, 1.28), lihat: 'Farel', naik: -0.12, fov: 42, lama: 6 }, isyarat: [{ siapa: 'Farel', klip: 'amati', mood: 'biasa', lihat: null }], tunggu: [{ siapa: 'Farel', lihat: B }] },
    ],
    cabang: {
      kembalikan: [
        { siapa: 'Farel', teks: 'Bu, ini uangnya kelebihan lima ratus.', jeda: 0.1, kamera: { dari: w3(0.25, 1.68, 1.5), ke: w3(0.28, 1.66, 1.55), lihat: 'Farel', naik: -0.1, fov: 40, lama: 3 }, isyarat: [{ siapa: 'Farel', klip: 'lambai', bawa: null, bawaKiri: 'uang', lihat: B }, { t: 1, siapa: B, ke: BELI, laju: 2.4 }] },
        { lama: 1.6, kamera: { dari: w3(0.16, 1.82, -0.5), ke: w3(0.2, 1.78, -0.35), lihat: B, naik: -0.2, fov: 44, lama: 2 }, isyarat: [{ siapa: B, lihat: 'Farel', mood: 'kaget' }, { siapa: 'Farel', bawaKiri: null, bawa: 'uang' }] },
        { siapa: B, teks: 'Eh, jujur banget. Makasih, ya, Nak.', jeda: 0.7, kamera: { dari: w3(2.75, 1.7, 1.35), ke: w3(2.6, 1.66, 1.3), lihat: w3(0.75, 1.25, 1.25), fov: 48, lama: 4 }, isyarat: [{ siapa: B, hadap: MEJA, mood: 'senang' }, ...serahkan('Farel', B, 'uang', 0.1), { t: 1.3, siapa: 'Farel', mood: 'senang' }] },
      ],
      simpan: [
        { siapa: 'Farel', teks: 'Lima ratus... nggak ada yang lihat, kan?', jeda: 0.2, kamera: { dari: w3(0.25, 1.64, 1.4), ke: w3(0.32, 1.6, 1.25), lihat: 'Farel', naik: -0.08, fov: 42, lama: 3.6 }, isyarat: [{ siapa: 'Farel', klip: 'bisik', bawa: null, bawaKiri: 'uang', lihat: w3(-2.4, 1.3, 1.5) }, { t: 1.5, siapa: 'Farel', lihat: w3(3.6, 1.3, 2) }] },
        { lama: 2.1, kamera: { dari: w3(0.05, 1.72, 1.0), ke: w3(0.02, 1.66, 0.92), lihat: w3(0.8, 1.24, 0.47), fov: 50, lama: 2.2 }, isyarat: [{ siapa: 'Farel', klip: null, bawaKiri: null, bawa: 'uang', raih: saku, lihat: null }, { t: 0.7, siapa: 'Farel', bawa: null, klip: 'tunduk', mood: 'malu' }] },
      ],
    },
  };
}
/** Semua adegan pembeli, untuk alat pemeriksa. Yang lain dimainkan sendiri di kegiatan/jagaWarung.ts. */
export const SEMUA_PEMBELI = (): [string, Lakon][] => [['kelebihan', kelebihan(ANTRE[2])]];
