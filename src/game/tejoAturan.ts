import { HOUSES, diTapak, keTapak, type P2 } from '../world/layout';
import { hadap, type Tempat } from './tokoh';

// Hari 7: rumah di gang tembus, delapan jemurannya, dan orang-orangnya. Tanpa Three.js.
export const NOMOR_TEJO = 15, H = HOUSES[NOMOR_TEJO];
/** u ke kanan rumahnya, v ke halaman. */
export const dt = (u: number, v: number): P2 => diTapak(H, u, v), uv = (p: P2) => keTapak(H, p.x, p.z);
/** Di depan undakan teras. */
export const DEPAN_TEJO = dt(0.1, 4.7);
/** Di balik pintu, di teras sesudah keluar, dan di dalam lagi. */
export const DALAM: Tempat = { ...dt(-0.08, 0.5), yaw: H.rot }, TERAS: Tempat = { ...dt(-0.1, 2.7), yaw: H.rot };
/** Tali jemuran: dari tiang ke tiang, tingginya, dan letak embernya di tepi teras. */
export const TALI = { u0: 1.45, u1: 6.45, v: 6.9, y: 1.74 }, EMBER = { u: 1.45, v: 2.92, y: 0.3 };
export const SANDAL = { farel: { u: 0.32, v: 4.08 }, rangga: { u: -0.16, v: 4.12 } };
/** Ikan yang ditinggalkan Farel di tepi teras, dan tandanya di `s.hariIni`. */
export const IKAN = { u: -0.75, v: 3.12 }, TANDA_IKAN = 'ikanTeras';
/** Rangga pulang membawa air: tempat berhentinya, dan perginya. */
export const RANGGA_LIHAT: Tempat = hadap(dt(-4.8, 10.9), dt(0, 3.5)), RANGGA_PERGI = dt(-6.7, 17);
export type NamaKain = 'kaosBola' | 'sarung' | 'handuk' | 'kemeja' | 'celana' | 'batik' | 'daster' | 'kaosKecil';
/** Ukuran, tempat jatuhnya, dan tinggi yang disangkutinya. `kepala` = baru lepas belakangan, `ayam` = dibawa lari ayam. */
export const KAIN: { n: NamaKain; w: number; h: number; ke: [u: number, v: number]; y?: number; lagi?: [u: number, v: number]; kepala?: boolean; ayam?: boolean }[] = [
  { n: 'kaosBola', w: 0.54, h: 0.56, ke: [-1.5, 9.4] }, { n: 'sarung', w: 0.74, h: 0.82, ke: [2.85, 4.5] }, { n: 'handuk', w: 0.42, h: 0.78, ke: [-3.6, 6.6], lagi: [-2.2, 7.6] }, { n: 'kemeja', w: 0.6, h: 0.62, ke: [2.4, 8.2], kepala: true },
  { n: 'celana', w: 0.42, h: 0.72, ke: [1.1, 9.6], ayam: true }, { n: 'batik', w: 0.8, h: 0.8, ke: [3.4, 10.6] }, { n: 'daster', w: 0.6, h: 0.92, ke: [-2.6, 11.2] }, { n: 'kaosKecil', w: 0.4, h: 0.42, ke: [5.9, 9.2], lagi: [4.7, 8.4] },
];
/** Selama ini memungut sendiri, lalu yang punya jemuran keluar membantu. Dan sejauh ini Farel dianggap pergi. */
export const BANTU = 60, PERGI = 32;
