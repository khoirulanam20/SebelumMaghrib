import { PLACES, TEMPAT, type P2 } from '../world/layout';

// Daftar tokoh yang bisa diajak bicara, dan tempatnya sehari-hari. Tanpa Three.js.
export const TOKOH = ['Ibu', 'Udin', 'Siti', 'Bu Tini', 'Pak RT'] as const;
export type Tokoh = (typeof TOKOH)[number];
/** Yang memanggil, mencari, dan memberi izin main malam. */
export const ORANG_RUMAH: Tokoh = 'Ibu';

export interface Tempat extends P2 {
  yaw: number; masak?: boolean;
  /** Titik pemain berdiri saat mengajak bicara, kalau bukan di tempat tokohnya (misalnya di depan meja warung). */
  bicara?: P2;
}
/** Tempat biasa, dan jam pulangnya. Langkah misi boleh memindahkan tokoh lewat `letak`. */
export const SEHARI_HARI: Record<Tokoh, Tempat & { pulang?: number }> = {
  Ibu: { ...PLACES.ibu, yaw: 0 },
  Udin: { ...PLACES.udin, yaw: 0.2, pulang: 17.75 },
  Siti: { ...PLACES.siti, yaw: -2.2, masak: true, pulang: 17.75 },
  'Bu Tini': { x: TEMPAT.warung.x, z: TEMPAT.warung.z, yaw: TEMPAT.warung.rot, bicara: PLACES.warung, pulang: 17.75 },
  'Pak RT': { ...PLACES.pakRt, yaw: TEMPAT.pos.rot, pulang: 17.75 },
};
/** Jam pagi saat semua orang keluar rumah. */
export const KELUAR = 5.5;
