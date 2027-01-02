import type { Permukaan } from '../world/layout';

// Aturan bunyi yang bergantung pada cuaca dan tempat: pijakan kaki, dan ramainya serangga. Tanpa Web Audio, supaya bisa diuji.
export type Alas = 'paving' | 'aspal' | 'keramik' | 'tanah' | 'rumput' | 'lumpur' | 'air';
/** Rekaman langkah tiap permukaan saat kering: suara, volume, nada. */
export const PIJAK: Record<Permukaan, [Alas, number, number]> = {
  aspal: ['aspal', 0.75, 1], paving: ['paving', 0.8, 1], beton: ['paving', 0.8, 1.1], keramik: ['keramik', 0.7, 1], tanah: ['tanah', 0.8, 1], rumput: ['rumput', 0.6, 1], lumpur: ['lumpur', 0.9, 1], air: ['air', 0.9, 1],
};
const naik = (a: number, b: number, v: number) => Math.max(0, Math.min(1, (v - a) / (b - a)));
export interface Pijakan { alas: Alas; vol: number; nada: number; /** Volume kecipak air yang ditumpangkan di atas langkahnya. 0 = tidak ada. */ cipak: number }
/**
 * Langkah di satu permukaan. `basah` 0..1 = tanah yang masih basah sesudah hujan (naik dalam beberapa detik hujan, kering pelan-pelan).
 * Rumput kering berkeresek lebih nyaring; rumput basah lebih berat dan berkecipak; tanah basah jadi becek; jalan keras tergenang tipis. Lantai rumah, lumpur sawah, dan air tidak berubah.
 */
export function pijakan(di: Permukaan, basah: number): Pijakan {
  const [alas, vol, nada] = PIJAK[di], k = naik(0.3, 0.8, basah);
  if (di === 'rumput') return k > 0 ? { alas, vol: vol * (1 + 0.1 * k), nada: nada * (1 - 0.1 * k), cipak: 0.24 * k } : { alas, vol: vol * 1.12, nada: nada * 1.1, cipak: 0 };
  if (di === 'tanah') return k > 0.5 ? { alas: 'lumpur', vol: 0.72, nada: 1.1, cipak: 0.2 * k } : { alas, vol, nada: nada * (1 - 0.06 * k), cipak: 0.1 * k };
  if (di === 'aspal' || di === 'paving' || di === 'beton') return { alas, vol, nada, cipak: 0.3 * k };
  return { alas, vol, nada, cipak: 0 };
}

export interface Tempat { /** 0 = siang, 1 = malam. */ malam: number; /** 0..1: tengah hari yang panas. */ terik: number; /** 0..1: tanah masih basah sesudah hujan. */ lembap: number; /** 0..1: dekat sawah, saluran, atau kali. */ air: number; /** 0..1: dekat pohon. */ pohon: number }
/** Volume jangkrik, kodok, dan tonggeret, dan laju putar kodok. Sesudah hujan dan di dekat air malamnya lebih ramai; tonggeret hanya di siang terik yang kering, di dekat pohon. */
export function serangga(q: Tempat) {
  const jangkrik = q.malam * Math.min(0.52, 0.32 + 0.1 * q.lembap + 0.1 * q.air);
  const kodok = Math.min(0.6, q.malam * (0.45 * q.air + q.lembap * (0.16 + 0.14 * q.air)) + (1 - q.malam) * q.lembap * 0.2 * q.air);
  const tonggeret = 0.15 * q.terik * (1 - q.malam) * (1 - Math.min(1, q.lembap * 2)) * q.pohon;
  return { jangkrik, kodok, tonggeret, laju: 1 + 0.06 * q.lembap };
}
/** Teriknya siang menurut jam: penuh dari pukul 11 sampai 14.30. */
export const terik = (jam: number) => naik(9.5, 11, jam) * (1 - naik(14.5, 16, jam));

export type BunyiRumah = 'rumah_piring' | 'rumah_tv' | 'rumah_obrol' | 'rumah_bayi';
/**
 * Bunyi yang bisa terdengar dari dalam rumah warga ke-`no` pada jam itu. Piring hanya di sekitar waktu makan, TV sore sampai malam, obrolan sepanjang hari.
 * Bayi hanya di beberapa rumah yang tetap, supaya tidak berpindah-pindah. Di atas pukul 21.30 semuanya tidur.
 */
export function bunyiRumah(no: number, jam: number): BunyiRumah[] {
  if (jam < 6 || jam > 21.5) return [];
  const ada: BunyiRumah[] = []; if ((jam < 8.5) || (jam > 11 && jam < 13.5) || (jam > 16.5 && jam < 19.5)) ada.push('rumah_piring');
  if (jam > 15.5 && no % 3 !== 1) ada.push('rumah_tv'); if (jam > 7) ada.push('rumah_obrol'); if (no % 8 === 3) ada.push('rumah_bayi'); return ada;
}
