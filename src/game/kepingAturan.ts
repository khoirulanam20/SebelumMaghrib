import { FIELD, MELATI, TEMPAT, diTapak, padaJalan, type P2 } from '../world/layout';
import type { GameState } from './state';
import { jenisTazos, punyaTazos, TAZOS, terima } from './tazosAturan';
import { geser } from './timbangan';
import { bertanda, tandai } from './sampingan';

// Misi "Keping Gambar yang Hilang" (hari 2): tempat keping-kepingnya, hadiahnya, dan kelanjutannya di hari berikutnya. Tanpa Three.js.
const m = (s: number, o: number) => padaJalan(MELATI, s, o), W = TEMPAT.warung;
export type KepingJatuh = 'satu' | 'selokan' | 'ayam';
/** Keping di pinggir gang, yang terselip di tepi penutup selokan, dan yang dibawa ayam. */
export const KEPING: Record<KepingJatuh, { di: P2; id: string }> = { satu: { di: m(17, -1.55), id: 'capung' }, selokan: { di: m(27.16, 2.09), id: 'katak' }, ayam: { di: { x: -30, z: -34.5 }, id: 'jago' } };
/** Dafa ikut mencari di titik-titik ini, bergantian. */
export const DAFA_CARI: Record<KepingJatuh, P2[]> = { satu: [m(15.5, 0.9), m(19.5, 1), m(22, -0.9)], selokan: [m(24.6, 0.5), m(29.6, -1.1), m(31.5, 0.9)], ayam: [m(61.5, 0.4)] };
const hadap = (a: P2, b: P2) => ({ x: a.x, z: a.z, yaw: Math.atan2(b.x - a.x, b.z - a.z) });
export const DAFA = {
  /** Ujung gang tempat ia datang berlari ke warung. */ datang: hadap(diTapak(W, 4.2, 10.5), diTapak(W, 2.3, 4.7)),
  satu: hadap(DAFA_CARI.satu[0], KEPING.satu.di), selokan: hadap(DAFA_CARI.selokan[0], KEPING.selokan.di), ayam: hadap(DAFA_CARI.ayam[0], KEPING.ayam.di),
  /** Sudut lapangan dekat jalan. */ lapangan: hadap({ x: -20.6, z: 29.4 }, { x: -25, z: 31.5 }),
  /** Di sebelah bukunya, sesudah menerimanya dari Farel. */ dariBuku: hadap({ x: FIELD.x + 8.2, z: FIELD.z - FIELD.hd + 2.8 }, { x: -20, z: 27 }),
  /** Jalan rata di depan warung, tempat adu pertama. */ teras: hadap(diTapak(W, 2.7, 5.5), diTapak(W, 1.9, 6.4)),
} as const;
/** Bukunya tergeletak di rumput sudut lapangan. */
export const BUKU_JATUH: P2 & { yaw: number } = { x: FIELD.x + 6.5, z: FIELD.z - FIELD.hd + 2.4, yaw: 1.4 };
/** Tiga keping pertama, dan keping langka kalau bukunya dikembalikan utuh. */
const PERTAMA = ['dafa', 'kuthuk', 'kucing'], LANGKA = 'kunang';
export const terimaBuku = (s: GameState, utuh: boolean) => terima(s, ...PERTAMA, utuh ? LANGKA : 'emas');

/** Kunci pilihan dan tanda yang tersimpan di kaleng: jangan diganti. */
export const DI_BUKU = 'kepingHilang.keLapangan', TANYA = 'kepingHilang.tanya', GACO = 'gacoBesi';
/** Dafa menanyakan halaman yang kosong, mulai sehari sesudahnya. */
export const perluTanyaEmas = (s: GameState) => s.pilih[DI_BUKU] === 'simpan' && !(TANYA in s.pilih) && (s.tamat.kepingHilang ?? Infinity) < s.day;
export function jawabEmas(s: GameState, jawab: 'mengaku' | 'diam') {
  s.pilih[TANYA] = jawab; if (jawab !== 'mengaku') return; geser(s, 2); if (punyaTazos(s, 'emas') > 1) s.tazos.emas--; else delete s.tazos.emas;
}
/** Kedua puluh gambarnya lengkap: Dafa memberi gaco besi. */
export const perluGaco = (s: GameState) => jenisTazos(s) === TAZOS.length && 'kepingHilang' in s.tamat && !bertanda(s, GACO);
export const beriGaco = (s: GameState) => tandai(s, GACO);
export const punyaGaco = (s: GameState) => bertanda(s, GACO);
