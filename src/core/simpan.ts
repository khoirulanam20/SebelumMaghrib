import { newState, type GameState } from '../game/state';
import { bacaAku } from '../game/aku';
import { MISI, babKini, segarkan } from '../game/misi';
import { NAMA_RUANG, type NamaRuang } from '../world/layout';

// Tiga "kaleng biskuit" tempat progres disimpan. Tanpa Three.js.
export const KALENG = [1, 2, 3] as const;
export type Kaleng = (typeof KALENG)[number];
export interface Letak { x: number; z: number; yaw: number }
/** `roboh`: 1 = tergeletak ke kiri, -1 = ke kanan. */
export interface LetakSepeda extends Letak { roboh?: 1 | -1 }
export interface Simpanan {
  /** Kapan disimpan (ms) dan berapa detik sudah dimainkan. */
  waktu: number; lama: number;
  s: GameState; pemain: Letak; sepeda: LetakSepeda; naik: boolean;
  /** Letak sepeda warga, dan nomor yang sedang dinaiki (-1 = sepeda sendiri). Kosong di simpanan lama. */
  sepedaWarga: LetakSepeda[]; pinjam: number;
  /** Ruangan tempat pemain berada; null = di luar. */
  ruang: NamaRuang | null;
  /** Penanda buatan pemain di peta. */
  penanda: { x: number; z: number } | null;
}
export type Isi = { jenis: 'kosong' } | { jenis: 'isi'; data: Simpanan } | { jenis: 'rusak'; sebab: string };

const VERSI = 2;
const kunci = (k: Kaleng) => `bocil.kaleng.${k}`;
/** Versi 1 menyimpan satu nama quest. Urutannya sama dengan urutan langkah misi utama; `selesai` berarti semuanya tamat. */
const QUEST_LAMA: Record<string, string | null> = { temuiIbu: 'disuruhIbu', beliGaram: 'disuruhIbu', antarGaram: 'disuruhIbu', temuiUdin: 'anakLapangan', cetakGol: 'anakLapangan', laporUdin: 'anakLapangan', temuiSiti: 'masakMasakan', cariBahan: 'masakMasakan', masak: 'masakMasakan', beliMainan: 'mobilBalap', pamer: 'mobilBalap', selesai: null };
const UTAMA_LAMA = ['disuruhIbu', 'anakLapangan', 'masakMasakan', 'mobilBalap'];

export function simpan(k: Kaleng, d: Simpanan): boolean {
  try { localStorage.setItem(kunci(k), JSON.stringify({ versi: VERSI, ...d })); return true; } catch { return false; }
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
    return { jenis: 'isi', data: { waktu: angka(d.waktu), lama: angka(d.lama), s: bacaState(d.s, d.versi), pemain: letak(d.pemain), sepeda: letakSepeda(d.sepeda), naik: d.naik === true, sepedaWarga: Array.isArray(d.sepedaWarga) ? d.sepedaWarga.map(letakSepeda) : [], pinjam: Number.isInteger(d.pinjam) ? d.pinjam : -1, ruang: NAMA_RUANG.find((n) => n === d.ruang) ?? null, penanda: d.penanda ? { x: angka(d.penanda.x), z: angka(d.penanda.z) } : null } };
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
const letakSepeda = (v: LetakSepeda): LetakSepeda => (v.roboh === 1 || v.roboh === -1 ? { ...letak(v), roboh: v.roboh } : letak(v));
/** Isian yang belum ada di simpanan lama memakai nilai awal; isian yang salah jenis dianggap rusak. */
function bacaState(d: Record<string, unknown>, versi: number): GameState {
  const awal = newState(), s = awal as unknown as Record<string, unknown>;
  for (const k of Object.keys(s)) {
    if (k === 'aku' || k === 'misi' || k === 'tamat' || !(k in d)) continue;
    if (typeof d[k] !== typeof s[k] || (typeof d[k] === 'number' && !(angka(d[k]) >= 0))) throw 0;
    s[k] = d[k];
  }
  awal.aku = bacaAku(d.aku); // kaleng dari sebelum ada cermin: Budi
  awal.misi = {};
  if (versi < 2) {
    if (typeof d.quest !== 'string' || !Object.hasOwn(QUEST_LAMA, d.quest)) throw 0;
    const m = QUEST_LAMA[d.quest];
    for (const id of UTAMA_LAMA) { if (id === m) break; awal.tamat[id] = awal.day; }
    if (m) awal.misi[m] = d.quest;
    segarkan(awal); awal.bab = babKini(awal) ?? ''; // pemain lama tidak perlu melihat pembukaan lagi
    return awal;
  }
  const isi = (v: unknown) => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw 0; return Object.entries(v); };
  for (const [id, hari] of isi(d.tamat)) if (Object.hasOwn(MISI, id)) awal.tamat[id] = angka(hari);
  // langkah yang sudah tidak ada: ulangi misinya dari awal, daripada kalengnya tidak bisa dibuka
  for (const [id, l] of isi(d.misi)) if (Object.hasOwn(MISI, id) && !(id in awal.tamat)) awal.misi[id] = typeof l === 'string' && Object.hasOwn(MISI[id].langkah, l) ? l : Object.keys(MISI[id].langkah)[0];
  segarkan(awal);
  return awal;
}
