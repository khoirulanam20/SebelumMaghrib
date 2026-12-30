import { PETAK_KEPITING, PLACES, type P2 } from '../world/layout';

// State murni tanpa Three.js: calon data yang nanti dipegang server multiplayer.
export interface GameState {
  hour: number; day: number; money: number;
  ikan: number; kepiting: number; garam: boolean; mainan: boolean;
  goals: number; quest: number;
}
export const newState = (): GameState => ({ hour: 7, day: 1, money: 500, ikan: 0, kepiting: 0, garam: false, mainan: false, goals: 0, quest: 0 });

export const Q = { temuiIbu: 0, beliGaram: 1, antarGaram: 2, temuiUdin: 3, cetakGol: 4, laporUdin: 5, temuiSiti: 6, cariBahan: 7, masak: 8, beliMainan: 9, pamer: 10, selesai: 11 } as const;
export const NEED = { ikan: 2, kepiting: 3, gol: 3 };
export const PRICE = { garam: 500, esLilin: 200, ikan: 500, kepiting: 300, angkot: 500, ps: 500, mainan: 5000, esKrim: 1000, dingdong: 500 };

interface Step { title: string; goal: (s: GameState) => string; at: (s: GameState) => P2 | null }
export const FISH_AT: P2 = { x: 61, z: -24 };
/** Petak kepiting terdekat dari kampung. */
export const CRAB_AT: P2 = [...PETAK_KEPITING].map((q) => q.titik[Math.floor(q.titik.length / 2)]).sort((a, b) => Math.hypot(a.x - 21.5, a.z - 21.5) - Math.hypot(b.x - 21.5, b.z - 21.5))[0] ?? { x: 21.5, z: 21.5 };
export const QUESTS: Step[] = [
  { title: 'Disuruh Ibu', goal: () => 'Temui Ibu di depan rumah', at: () => PLACES.ibu },
  { title: 'Disuruh Ibu', goal: () => 'Beli garam di Warung Bu Tini', at: () => PLACES.warung },
  { title: 'Disuruh Ibu', goal: () => 'Antar garam ke Ibu', at: () => PLACES.ibu },
  { title: 'Anak Lapangan', goal: () => 'Temui Udin di lapangan bola', at: () => PLACES.udin },
  { title: 'Anak Lapangan', goal: (s) => `Cetak gol ke gawang timur (${s.goals}/${NEED.gol})`, at: () => ({ x: -3, z: 49 }) },
  { title: 'Anak Lapangan', goal: () => 'Balik ke Udin', at: () => PLACES.udin },
  { title: 'Masak-masakan', goal: () => 'Temui Siti di kebun belakang', at: () => PLACES.siti },
  { title: 'Masak-masakan', goal: (s) => `Ikan di kali ${Math.min(s.ikan, NEED.ikan)}/${NEED.ikan} · Kepiting di sawah ${Math.min(s.kepiting, NEED.kepiting)}/${NEED.kepiting}`, at: (s) => (s.ikan < NEED.ikan ? FISH_AT : s.kepiting < NEED.kepiting ? CRAB_AT : PLACES.tungku) },
  { title: 'Masak-masakan', goal: () => 'Masak bareng Siti di tungku', at: () => PLACES.tungku },
  { title: 'Pergi ke Kota', goal: (s) => `Beli mobil balap di Mall Ceria (Rp${Math.min(s.money, PRICE.mainan).toLocaleString('id')}/5.000)`, at: () => PLACES.tokoMainan },
  { title: 'Pergi ke Kota', goal: () => 'Pamerkan mobil balapmu ke Udin', at: () => PLACES.udin },
  { title: 'Hari Bebas', goal: () => 'Main sepuasnya di kampung!', at: () => null },
];

/** Bahan masak otomatis lengkap begitu cukup. */
export function refresh(s: GameState) {
  if (s.quest === Q.cetakGol && s.goals >= NEED.gol) s.quest = Q.laporUdin;
  const enough = s.ikan >= NEED.ikan && s.kepiting >= NEED.kepiting;
  if (s.quest === Q.cariBahan && enough) s.quest = Q.masak;
  if (s.quest === Q.beliMainan && s.mainan) s.quest = Q.pamer; // mainannya sudah dibeli duluan
  if (s.quest === Q.masak && !enough) s.quest = Q.cariBahan;
}
export const rupiah = (n: number) => 'Rp' + n.toLocaleString('id');
export const HOME_BY = 19;
