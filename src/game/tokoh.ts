import { DENAH_MBAH, DESA, HALTE, PLACES, TEMPAT, diTapak, padaJalan, type P2 } from '../world/layout';
import { dekatDi } from '../world/jalur.ts';
import type { GameState } from './state';

// Daftar tokoh cerita dan tempatnya sehari-hari. Tanpa Three.js.
export const TOKOH = ['Mbah', 'Rangga', 'Rizky', 'Nabila', 'Dafa', 'Mas Yanto', 'Pak RT'] as const;
export type Tokoh = (typeof TOKOH)[number];
/** Yang memanggil, mencari, dan memberi izin main malam. */
export const ORANG_RUMAH: Tokoh = 'Mbah';

export interface Tempat extends P2 {
  yaw: number; masak?: boolean;
  /** Duduk di bangku setinggi ini (m). */
  duduk?: number;
  /** Duduk di motor yang diparkir di titik ini. */
  motor?: boolean;
  /** Titik pemain berdiri saat mengajak bicara, kalau bukan di tempat tokohnya (misalnya di depan meja warung). */
  bicara?: P2;
}
/** Menghadap ke sebuah titik. */
export const hadap = (dari: P2, ke: P2): Tempat => ({ ...dari, yaw: Math.atan2(ke.x - dari.x, ke.z - dari.z) });
const di = (p: P2, dx: number, dz: number): P2 => ({ x: p.x + dx, z: p.z + dz });

const L = PLACES.lapangan, M = TEMPAT.markas, B = TEMPAT.benteng;
const halte = dekatDi(DESA, HALTE.x, HALTE.z).s, ojek = padaJalan(DESA, halte + 6.5, 4.3), jalanOjek = padaJalan(DESA, halte + 8, 0);
const OJEK_PASAR = { x: 259.6, z: -6.3 };
export const LETAK = {
  halaman: { ...PLACES.ibu, yaw: 0 }, teras: { ...DENAH_MBAH.bangku, yaw: 0, duduk: 0.42 },
  warung: { x: TEMPAT.warung.x, z: TEMPAT.warung.z, yaw: TEMPAT.warung.rot, bicara: PLACES.warung },
  /** Tempat Mbah berhenti saat berjalan ke warung bersama Farel. */
  depanWarung: { ...diTapak(TEMPAT.warung, 1.9, 3.6), yaw: TEMPAT.warung.rot },
  /** Mbah menata rak di ujung, dekat toples permen. */
  rak: { ...diTapak(TEMPAT.warung, 1.3, -0.95), yaw: TEMPAT.warung.rot, bicara: PLACES.warung },
  /** Mangkal di tepi jalan, motornya menghadap ke jalan. */
  ojek: { ...ojek, yaw: Math.atan2(jalanOjek.x - ojek.x, jalanOjek.z - ojek.z), motor: true },
  /** Hari 1 ia mangkal di depan gerbang pasar. */
  ojekPasar: { ...OJEK_PASAR, yaw: Math.atan2(-1.5, -OJEK_PASAR.z), motor: true },
  balai: { ...PLACES.balai, yaw: 0 }, pos: { ...PLACES.pakRt, yaw: TEMPAT.pos.rot },
  mancing: { ...di(PLACES.mancing, 0.4, 1.6), yaw: 1.4 },
  /** Setengah lingkaran di lapangan, menghadap pemain. */
  mainBola: { Rangga: hadap(di(L, 0.2, -2.6), L), Dafa: hadap(di(L, 1.9, -2.2), L), Rizky: hadap(di(L, -1.9, -2.1), L), Nabila: hadap(di(L, -2.7, -1.1), L) },
  /** Yang menonton dari pinggir lapangan. */
  nonton: { Rizky: { x: -19, z: 31.2, yaw: 0 }, Nabila: { x: -17.8, z: 31, yaw: 0 } },
  /** Anak kecil di pinggir lapangan yang jadi kiper tim Farel. */
  kiperKecil: { x: -27.4, z: 31, yaw: 0 },
  /** Tempat Rangga berdiri sesudah mengembalikan sandal Farel. */
  ajakMain: hadap(di(L, 0.78, -1.64), di(L, 0, 0.5)),
  /** Di depan balai, tempat Dafa mengambil bola, dan ujung larinya di lapangan. */
  ambilBola: { ...di(PLACES.balai, 1.9, -2.6), yaw: 0 }, bawaBola: { ...di(L, 1.6, 0.4), yaw: 0 },
  markas: { Rangga: hadap(diTapak(M, 0.5, 2.1), PLACES.markas), Dafa: hadap(diTapak(M, -1.1, 2.3), PLACES.markas) },
  benteng: { Nabila: hadap(diTapak(B, 0.9, 1.9), PLACES.kelereng), Rizky: hadap(diTapak(B, -1.6, 3), PLACES.kelereng) },
  /** Nabila menata kelereng di lingkaran saat Farel pertama kali datang. */
  susunKelereng: hadap(diTapak(B, 1.4, 3.45), PLACES.kelereng),
  depanRumah: hadap(PLACES.panggil, PLACES.rumah),
} satisfies Record<string, Tempat | Partial<Record<Tokoh, Tempat>>>;

/** Jam pagi saat semua orang keluar rumah, dan jam mereka pulang. */
export const KELUAR = 5.5, PULANG = 17.75, BUBAR = 22;
/** Jam anak-anak berhenti main bola. */
export const BUBAR_BOLA = 17.4;
/** Jam Mbah menutup warung dan pulang ke rumah. */
export const WARUNG_TUTUP = 17;
const siang = (s: GameState) => s.hour >= KELUAR && s.hour < PULANG;
/** Farel sudah kenal markas, jadi gengnya berkumpul di sana sampai malam. */
const kenalMarkas = (s: GameState) => 'markas' in s.tamat;
/** Tempat biasa menurut hari dan jam; null = tidak ada di luar. Langkah misi boleh memindahkan tokoh lewat `letak`. */
export const SEHARI_HARI: Record<Tokoh, (s: GameState) => Tempat | null> = {
  // yang sudah sering telat ditunggu Mbah sambil duduk di teras
  Mbah: (s) => (s.hour >= 8 && s.hour < WARUNG_TUTUP ? LETAK.warung : s.hour >= 19 ? LETAK.teras : LETAK.halaman),
  Rangga: (s) => (kenalMarkas(s) && s.hour >= 13 && s.hour < BUBAR ? LETAK.markas.Rangga : siang(s) ? LETAK.mainBola.Rangga : null),
  Dafa: (s) => (kenalMarkas(s) && s.hour >= 13 && s.hour < BUBAR ? LETAK.markas.Dafa : siang(s) ? LETAK.mainBola.Dafa : null),
  Rizky: (s) => (!siang(s) ? null : s.hour >= 15 && 'temanPertama' in s.tamat ? LETAK.benteng.Rizky : LETAK.mancing),
  Nabila: (s) => (siang(s) ? LETAK.benteng.Nabila : null),
  'Mas Yanto': (s) => (s.hour >= KELUAR && s.hour < 21 ? LETAK.ojek : null),
  // di hari ia menerima garam, ia tetap di balai sampai pulang
  'Pak RT': (s) => (siang(s) ? (s.tamat.turunBus === s.day ? LETAK.balai : LETAK.pos) : null),
};
