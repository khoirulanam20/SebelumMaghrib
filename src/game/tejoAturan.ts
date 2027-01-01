import { HOUSES, diTapak, keTapak, type P2 } from '../world/layout';
import { hadap, type Tempat } from './tokoh';

// Hari 7: rumah di gang tembus, jemurannya, dan orang-orangnya. Tanpa Three.js.
export const NOMOR_TEJO = 15, H = HOUSES[NOMOR_TEJO];
/** u ke kanan rumahnya, v ke halaman. */
export const dt = (u: number, v: number): P2 => diTapak(H, u, v), uv = (p: P2) => keTapak(H, p.x, p.z);
/** Di depan undakan teras. */
export const DEPAN_TEJO = dt(0.1, 4.7);
/** Di balik pintu, di teras sesudah keluar, dan di dalam lagi. */
export const DALAM: Tempat = { ...dt(-0.08, 0.5), yaw: H.rot }, TERAS: Tempat = { ...dt(-0.1, 2.7), yaw: H.rot };
/** Tali jemuran: dari tiang ke tiang, tingginya, dan letak embernya di tepi teras. */
export const TALI = { u0: 1.45, u1: 6.45, v: 6.9, y: 1.74, /** Tali kedua di belakangnya. */ dua: -0.5 }, EMBER = { u: 1.45, v: 2.92, y: 0.3 };
export const SANDAL = { farel: { u: 0.32, v: 4.08 }, rangga: { u: -0.16, v: 4.12 } };
/** Ikan yang ditinggalkan Farel di tepi teras, dan tandanya di `s.hariIni`. */
export const IKAN = { u: 2.12, v: 3.06 }, TANDA_IKAN = 'ikanTeras';
/** Rangga pulang membawa air: tempat berhentinya, dan perginya. */
export const RANGGA_LIHAT: Tempat = hadap(dt(-4.8, 10.9), dt(0, 3.5)), RANGGA_PERGI = dt(-6.7, 17), /** Ujung larinya, jauh di timur. */ RANGGA_KABUR: P2 = { x: -8, z: -5.9 };
export type NamaKain = 'kaosBola' | 'sarung' | 'handuk' | 'kemeja' | 'celana' | 'batik' | 'daster' | 'kaosKecil' | 'taplak' | 'jarik' | 'sprei' | 'rok' | 'bantal' | 'kerudung' | 'lap' | 'singlet';
/** Ukuran, tempat jatuhnya, dan tinggi yang disangkutinya (semak, batu). `gel` = embusan ke berapa yang melepasnya: 0 sudah di cutscene. `lagi` = terangkat lagi tepat sebelum tertangkap. `dua` = di tali belakang. `kepala` = menutupi muka Farel, `ayam` = dibawa lari ayam. */
export const KAIN: { n: NamaKain; w: number; h: number; gel: 0 | 1 | 2 | 3; ke: [u: number, v: number]; y?: number; lagi?: [u: number, v: number][]; dua?: boolean; kepala?: boolean; ayam?: boolean }[] = [
  { n: 'kaosBola', w: 0.54, h: 0.56, gel: 0, ke: [-1.5, 9.4] }, { n: 'sarung', w: 0.74, h: 0.82, gel: 1, ke: [6.3, 9.8], y: 0.6 }, { n: 'handuk', w: 0.42, h: 0.78, gel: 2, ke: [12, 14.35], y: 1.05 }, { n: 'kemeja', w: 0.6, h: 0.62, gel: 2, ke: [2.4, 8.2], kepala: true },
  { n: 'celana', w: 0.42, h: 0.72, gel: 1, ke: [8.6, 7.4], ayam: true }, { n: 'batik', w: 0.8, h: 0.8, gel: 0, ke: [4.6, 10.4], lagi: [[6.1, 12.2], [4.4, 13.4]] }, { n: 'daster', w: 0.6, h: 0.92, gel: 0, ke: [-2.9, 11.6], lagi: [[-1.2, 13.1]] }, { n: 'kaosKecil', w: 0.4, h: 0.42, gel: 1, ke: [11.6, 8.4], lagi: [[13.9, 9.4], [15.6, 11.6]] },
  { n: 'taplak', w: 0.7, h: 0.6, gel: 0, ke: [9.6, 6.4], lagi: [[12.2, 7.1], [13.4, 9]], dua: true }, { n: 'jarik', w: 0.72, h: 0.86, gel: 1, ke: [8.95, 11.8], y: 0.53, dua: true }, { n: 'sprei', w: 1.05, h: 1, gel: 2, ke: [14.4, 7.2], lagi: [[16.2, 8.9]], dua: true }, { n: 'rok', w: 0.5, h: 0.62, gel: 2, ke: [5.6, -1.2], dua: true },
  { n: 'bantal', w: 0.46, h: 0.62, gel: 3, ke: [-3.4, 8], lagi: [[-1.8, 10.2]], dua: true }, { n: 'kerudung', w: 0.46, h: 0.46, gel: 3, ke: [10.2, 9.6], lagi: [[11.9, 11.2]], dua: true }, { n: 'lap', w: 0.38, h: 0.4, gel: 3, ke: [6.3, 4.7], y: 0.56, dua: true }, { n: 'singlet', w: 0.36, h: 0.5, gel: 3, ke: [4.2, 12], lagi: [[2.4, 13.6]], dua: true },
];
/** Sejauh ini Farel dianggap pergi, dan paling banyak sebegini kain di pelukannya. */
export const PERGI = 32, PENUH = 3;
/** Yang tersangkut di semak dan batu ditarik pelan-pelan sebegini lama (detik). */
export const TARIK = 1.9;

// ---------- hujannya jadi pengganti timer ----------
/** Detik cuaca saat gerimis dan derasnya mulai, dan detik sungguhan saat yang punya rumah keluar membantu. */
export const GERIMIS = 34, DERAS = 82, BANTU = 165;
export type Cuaca = 'angin' | 'gerimis' | 'deras';
const naik = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
export const tahapCuaca = (w: number): Cuaca => (w < GERIMIS ? 'angin' : w < DERAS ? 'gerimis' : 'deras');
/** Derasnya hujan, 0..1. Selalu naik sedikit demi sedikit. */
export const derasnya = (w: number) => 0.35 * naik((w - GERIMIS) / 8) + 0.65 * naik((w - DERAS) / 9);
export const anginnya = (w: number) => 0.45 + 0.15 * naik((w - GERIMIS) / 8) + 0.15 * naik((w - DERAS) / 9);
/** Jarak antarembusan (detik): sesudah `cepat` boleh datang kalau semua sudah dipungut atau Farel mendekati talinya, sesudah `paling` pasti datang. */
export const EMBUSAN = { cepat: 14, paling: 30, akhir: 3 };
export const embusanDatang = (gel: number, sejak: number, diLuar: number, dekatTali: boolean) => gel < EMBUSAN.akhir && (sejak >= EMBUSAN.paling || (sejak >= EMBUSAN.cepat && (!diLuar || dekatTali)));
/** Embusan membawa cuacanya maju, jadi pemain yang gesit pun sempat kehujanan. */
export const majuCuaca = (w: number, gel: number) => Math.max(w, gel >= 3 ? DERAS - 4 : gel >= 2 ? DERAS - 26 : gel >= 1 ? GERIMIS - 6 : 0);
export type Mutu = 'bersih' | 'basah' | 'kotor';
/** Sedetik kehujanan: di ember teras tetap kering, di pelukan basahnya lambat. */
export const basahi = (b: number, dt: number, hujan: number, di: 'luar' | 'peluk' | 'ember') => Math.min(1, b + (di === 'ember' ? 0 : (hujan * dt) / (di === 'luar' ? 40 : 110)));
/** Sedetik tergeletak di tanah: tanah yang kehujanan jadi lumpur. */
export const kotori = (k: number, dt: number, hujan: number) => Math.min(1, k + (0.004 + 0.014 * hujan) * dt);
export const KOTOR_JATUH = 0.16;
export const mutuKain = (basah: number, kotor: number): Mutu => (kotor >= 0.5 ? 'kotor' : basah >= 0.35 ? 'basah' : 'bersih');
/** Tidak bisa gagal: yang terlambat hanya basah atau kotor. */
export function kataJemuran(m: Mutu[]): string {
  const n = (q: Mutu) => m.filter((x) => x === q).length, isi = (['basah', 'kotor'] as const).filter(n).map((q) => `${n(q)} ${q}`); return isi.length ? `${m.length} potong lengkap. ${isi.join(', ')}.` : 'Semua jemurannya selamat!';
}
/** Yang dicatat di `s.pilih`, dan dibaca adegan sesudahnya. */
export const hasilJemuran = (dibantu: boolean) => (dibantu ? 'dibantu' : 'sendiri');
/** Catatan hariIni: pintu Bu Tejo sudah diketuk hari ini. */
export const KETUK_TEJO = 'ketukTejo';
