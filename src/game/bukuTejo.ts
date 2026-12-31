import { maju, putuskan, type Kabar } from './misi';
import type { Giliran } from './sapaan';
import type { GameState } from './state';

// Malam hari 7: buku utang ditutup di meja makan, dan yang belum diceritakan Farel. Tanpa Three.js.
/** Sapaan di terasnya sesudah urusannya selesai. Malamnya baru dibicarakan dengan Mbah, jadi cukup satu kalimat. */
export const SAPAAN_TEJO: Giliran[] = [{ siapa: 'Bu Tejo', teks: 'Mari, Nak.', klip: 'angguk' }];
export type HasilBuTejo = 'kelonggaran' | 'lunas' | 'tagih';
const M = 'utangBuTejo', SUAP = 2000, KURANG = `${M}.kurang`;
export const hasilBuTejo = (s: GameState) => (s.pilih[`${M}.limaBelasRibu`] ?? null) as HasilBuTejo | null;
/** Yang belum diceritakan Farel ke Mbah. */
export const disembunyikan = (s: GameState) => ({ suap: s.pilih['utangPakRt.sst'] === 'terima', bohong: hasilBuTejo(s) === 'lunas' });
export const OPSI_MALAM = { ngaku: { teks: 'Mengaku', bobot: 3 }, diam: { teks: 'Diam saja' } } as const;
/** Uang dari Pak RT yang masih bisa ditaruh di meja. */
export const sisaSuap = (s: GameState) => Math.min(SUAP, s.money);
/** Bukunya diterima Mbah: catat jawabannya, urus uangnya, lalu tamatkan misinya. */
export function tutupBuku(s: GameState, jawab?: string): Kabar {
  const d = disembunyikan(s); if (!d.suap && !d.bohong) return maju(s, M);
  const n = jawab === 'ngaku' ? 'ngaku' : 'diam'; if (n === 'ngaku' && d.suap) { const ada = sisaSuap(s); s.money -= ada; if (ada < SUAP) s.pilih[KURANG] = String(SUAP - ada); }
  return putuskan(s, M, n, OPSI_MALAM[n]);
}
/** Kekurangan uang Pak RT dipotong dari uang jajan berikutnya. Mengembalikan potongannya. */
export function potongSaku(s: GameState, saku: number): number {
  const kurang = +(s.pilih[KURANG] ?? 0), n = Math.min(kurang, saku); if (!kurang) return 0; if (n < kurang) s.pilih[KURANG] = String(kurang - n); else delete s.pilih[KURANG]; return n;
}
