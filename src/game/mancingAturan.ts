import type { GameState } from './state';

// Aturan mancing pertama bersama Rizky di hari 3: tiga bagian, dan tarik ulurnya yang tidak bisa gagal.
export const KUNCI_IKAN = 'temanPertama.ikan';
/** Bagian yang sedang dimainkan: 0 diajari, 1 mencoba sendiri, 2 lomba. Sama dengan banyaknya ikan yang sudah didapat, supaya sesudah berhenti dilanjutkan dari situ. */
export const bagianMancing = (s: GameState): 0 | 1 | 2 => { const n = s.pilih[KUNCI_IKAN]; return n === '1' ? 1 : n === '2' ? 2 : 0; };
export const TUGAS_MANCING = ['Belajar mancing sama Rizky', 'Coba dapat ikan sendiri', 'Lomba mancing lawan Rizky'];

export interface AturanTarik {
  /** Kemajuan tiap detik saat ikannya lemah. */ tarik: number; /** Lama ikannya melawan dan lama ia lemah (detik). */ lawan: [number, number]; capek: [number, number];
  /** Tegangnya senar tiap detik kalau tetap ditahan. */ tegang: number; /** Yang hilang waktu senarnya tersentak. */ mundur: number; /** Sesudah selama ini (detik) ikannya cepat lelah, jadi tidak pernah buntu. */ sabar: number;
  /** Sekali, di titik ini, ikannya lari ke tengah dan membawa senar sebanyak ini. */ lari?: { di: number; bawa: number };
}
export const TARIK: AturanTarik[] = [
  { tarik: 0.085, lawan: [0.9, 1.3], capek: [1.8, 2.6], tegang: 0.5, mundur: 0.08, sabar: 30 },
  { tarik: 0.095, lawan: [1, 1.6], capek: [1.5, 2.3], tegang: 0.85, mundur: 0.12, sabar: 30 },
  { tarik: 0.068, lawan: [1.2, 2], capek: [1.5, 2.4], tegang: 0.8, mundur: 0.08, sabar: 50, lari: { di: 0.55, bawa: 0.22 } },
];
export interface Tarikan { maju: number; tegang: number; melawan: boolean; ganti: number; t: number; /** Senar yang masih dibawanya lari; undefined = belum pernah lari. */ lari?: number }
export const tarikanBaru = (): Tarikan => ({ maju: 0.12, tegang: 0, melawan: true, ganti: 0.8, t: 0 });
/** Satu langkah tarik ulur. `tekan` = tombolnya ditahan. Ikannya tidak pernah lepas dari sini: senar yang tersentak cuma membuatnya menjauh. */
export function tarikUlur(k: Tarikan, a: AturanTarik, dt: number, tekan: boolean, acak: (a: number, b: number) => number): 'balik' | 'lari' | 'sentak' | 'dapat' | null {
  let ada: 'balik' | 'lari' | 'sentak' | null = null; const lelah = k.t > a.sabar; k.t += dt;
  if (k.lari) { const l = Math.min(k.lari, dt * 0.17); k.lari -= l; k.maju -= l; k.melawan = true; k.tegang = Math.max(0, k.tegang - dt); if (k.lari <= 0) k.ganti = 0.4; return null; }
  if ((k.ganti -= dt) <= 0) { k.melawan = !k.melawan; k.ganti = acak(...(k.melawan ? a.lawan : a.capek)); if (k.melawan) ada = 'balik'; }
  k.maju = Math.max(0.04, k.maju + dt * (tekan ? (k.melawan ? 0.008 : a.tarik * (lelah ? 2 : 1)) : -0.012)); k.tegang = Math.max(0, k.tegang + dt * (tekan && k.melawan ? a.tegang : -1.3));
  if (a.lari && k.lari === undefined && k.maju >= a.lari.di) { k.lari = a.lari.bawa; return 'lari'; }
  if (k.tegang >= 1) { k.tegang = 0.4; k.maju = Math.max(0.04, k.maju - a.mundur); return 'sentak'; }
  return k.maju >= 1 ? 'dapat' : ada;
}
