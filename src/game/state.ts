import { BAWAAN_AKU, type Aku } from './aku';
import { PETAK_KEPITING, type P2 } from '../world/layout';

// State murni tanpa Three.js: calon data yang nanti dipegang server multiplayer.
export interface GameState {
  /** Nama dan penampilan pemain. */
  aku: Aku;
  hour: number; day: number; money: number;
  ikan: number; kepiting: number; garam: boolean; mainan: boolean;
  goals: number;
  /** Misi yang sedang berjalan: id misi ke nama langkahnya. Awal tiap langkah adalah checkpoint. */
  misi: Record<string, string>;
  /** Misi yang sudah tamat: id misi ke hari tamatnya. Urutannya dipakai Buku Tulis. */
  tamat: Record<string, number>;
  /** Misi yang dilacak pemain; kosong = pilih otomatis. */
  lacak: string;
  /** Bab terakhir yang kartunya sudah tampil. */
  bab: string;
}
export const newState = (): GameState => ({ aku: { ...BAWAAN_AKU.laki }, hour: 7, day: 1, money: 500, ikan: 0, kepiting: 0, garam: false, mainan: false, goals: 0, misi: { disuruhIbu: 'temuiIbu' }, tamat: {}, lacak: '', bab: '' });

export const NEED = { ikan: 2, kepiting: 3, gol: 3 };
export const PRICE = { garam: 500, esLilin: 200, ikan: 500, kepiting: 300, angkot: 500, ps: 500, mainan: 5000, esKrim: 1000, dingdong: 500 };

export const FISH_AT: P2 = { x: 61, z: -24 };
/** Petak kepiting terdekat dari kampung. */
export const CRAB_AT: P2 = [...PETAK_KEPITING].map((q) => q.titik[Math.floor(q.titik.length / 2)]).sort((a, b) => Math.hypot(a.x - 21.5, a.z - 21.5) - Math.hypot(b.x - 21.5, b.z - 21.5))[0] ?? { x: 21.5, z: 21.5 };

export const rupiah = (n: number) => 'Rp' + n.toLocaleString('id');
export const HOME_BY = 19;
