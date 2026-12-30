import { Q, newState, type GameState } from '../game/state';

// Tiga "kaleng biskuit" tempat progres disimpan. Tanpa Three.js.
export const KALENG = [1, 2, 3] as const;
export type Kaleng = (typeof KALENG)[number];
export interface Letak { x: number; z: number; yaw: number }
export interface Simpanan {
  /** Kapan disimpan (ms) dan berapa detik sudah dimainkan. */
  waktu: number; lama: number;
  s: GameState; pemain: Letak; sepeda: Letak; naik: boolean;
  /** Penanda buatan pemain di peta. */
  penanda: { x: number; z: number } | null;
}
export type Isi = { jenis: 'kosong' } | { jenis: 'isi'; data: Simpanan } | { jenis: 'rusak'; sebab: string };

const VERSI = 1;
const kunci = (k: Kaleng) => `bocil.kaleng.${k}`;
const NAMA_QUEST = Object.fromEntries(Object.entries(Q).map(([nama, n]) => [n, nama])) as Record<number, string>;

export function simpan(k: Kaleng, d: Simpanan): boolean {
  // quest disimpan sebagai nama, jadi simpanan lama tetap cocok kalau urutan quest berubah
  try { localStorage.setItem(kunci(k), JSON.stringify({ versi: VERSI, ...d, s: { ...d.s, quest: NAMA_QUEST[d.s.quest] } })); return true; } catch { return false; }
}
export function hapus(k: Kaleng) { try { localStorage.removeItem(kunci(k)); } catch { /* penyimpanan diblokir: memang tidak ada isinya */ } }

export function buka(k: Kaleng): Isi {
  let teks: string | null = null;
  try { teks = localStorage.getItem(kunci(k)); } catch { /* penyimpanan diblokir */ }
  if (teks === null) return { jenis: 'kosong' };
  try {
    const d = JSON.parse(teks);
    if (typeof d.versi !== 'number') throw 0;
    if (d.versi > VERSI) return { jenis: 'rusak', sebab: 'Dibuat oleh versi game yang lebih baru' };
    return { jenis: 'isi', data: { waktu: angka(d.waktu), lama: angka(d.lama), s: bacaState(d.s), pemain: letak(d.pemain), sepeda: letak(d.sepeda), naik: d.naik === true, penanda: d.penanda ? { x: angka(d.penanda.x), z: angka(d.penanda.z) } : null } };
  } catch { return { jenis: 'rusak', sebab: 'Isinya rusak dan tidak bisa dibaca' }; }
}
/** Kaleng yang terakhir dimainkan. */
export function terakhir(): { k: Kaleng; data: Simpanan } | null {
  let t: { k: Kaleng; data: Simpanan } | null = null;
  for (const k of KALENG) { const i = buka(k); if (i.jenis === 'isi' && (!t || i.data.waktu > t.data.waktu)) t = { k, data: i.data }; }
  return t;
}

function angka(v: unknown): number { if (typeof v !== 'number' || !Number.isFinite(v)) throw 0; return v; }
const letak = (v: Letak): Letak => ({ x: angka(v.x), z: angka(v.z), yaw: angka(v.yaw) });
/** Isian yang belum ada di simpanan lama memakai nilai awal; isian yang salah jenis dianggap rusak. */
function bacaState(d: Record<string, unknown>): GameState {
  const s = newState() as unknown as Record<string, unknown>;
  for (const k of Object.keys(s)) {
    if (k === 'quest' || !(k in d)) continue;
    if (typeof d[k] !== typeof s[k] || (typeof d[k] === 'number' && !(angka(d[k]) >= 0))) throw 0;
    s[k] = d[k];
  }
  if (typeof d.quest !== 'string' || !Object.hasOwn(Q, d.quest)) throw 0;
  s.quest = Q[d.quest as keyof typeof Q];
  return s as unknown as GameState;
}
