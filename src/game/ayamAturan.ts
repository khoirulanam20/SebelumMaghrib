import type { P2 } from '../world/layout';

// Ayam kampung: letak kandangnya, dan kapan ia curiga, kabur, atau bisa ditangkap. Tanpa Three.js.
/** Empat tempat ayam. Selalu dua ekor di tiap tempat: tidak pernah bertambah atau berkurang. */
export const TEMPAT_AYAM: [number, number][] = [[-30, -34.5], [2, -56], [20, -38], [-71, -42]];
export const PER_TEMPAT = 2, JUMLAH_AYAM = TEMPAT_AYAM.length * PER_TEMPAT;
/** Ayam memperhatikan orang sejauh ini, bisa disambar dari sejauh ini, dan lari di atas laju ini selalu membuatnya kabur (m, m, m/detik). */
export const CURIGA = 3.6, JANGKAU_AYAM = 1.25, LAJU_KAGET = 2.9;
/** Lama mematuk, lalu lama mengangkat kepala (detik). Menangkapnya selagi mematuk. */
export const PATUK = 1.5, TENGOK = 1.1;
/** Lama kabur (detik), dan lajunya. */
export const LAMA_KABUR = 2.4, LAJU_KABUR = 3.4;
export interface Dekat { jarak: number; laju: number; /** 1 = Farel tepat di depan paruhnya, -1 = tepat di belakang ekornya. */ depan: number; menunduk: boolean; lapar: boolean }
/** Kecurigaan 0..1 sesudah `dt` detik. 1 = kabur. */
export function curiga(w: number, dt: number, q: Dekat): number {
  if (q.jarak > CURIGA) return Math.max(0, w - dt * 0.6);
  if (q.laju > LAJU_KAGET) return Math.min(1, w + dt * (q.lapar ? 1.2 : 7)); if (q.lapar) return Math.max(0, w - dt * 2);
  const depan = q.depan > 0.35, gerak = Math.min(1, q.laju / 2.4); if (gerak < 0.12) return Math.max(0, Math.min(1, w + dt * (depan && !q.menunduk ? 0.15 : -0.45)));
  return Math.min(1, w + dt * gerak * (depan ? 2.4 : 0.42) * (q.menunduk ? (depan ? 0.65 : 0.4) : 1) * (q.jarak < 1.6 ? 1.35 : 1));
}
/** Sambarannya kena: ayamnya sedang mematuk, atau sibuk dengan jagung. */
export const kenaTangkap = (q: Pick<Dekat, 'jarak' | 'menunduk' | 'lapar'>) => q.jarak <= JANGKAU_AYAM + 0.25 && (q.menunduk || q.lapar);
/** Sudah di wilayahnya sendiri. Lebih jauh dari ini ia pulang lewat jalan. */
export const DI_RUMAH = 7;
export const jauhDariRumah = (q: P2, rumah: P2) => Math.hypot(q.x - rumah.x, q.z - rumah.z) > DI_RUMAH;
