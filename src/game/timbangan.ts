import type { GameState, Penentuan } from './state';

// Timbangan Farel: -100 (pengakuan sosial) sampai +100 (integritas). Angkanya tidak pernah ditampilkan ke pemain.
export const BATAS = 100;
/** Condong kalau nilainya LEWAT dari ini ke salah satu arah. */
export const CONDONG = 25;
/** Poin tindakan kecil paling banyak per hari cerita, ke tiap arah. */
export const JATAH = 3;
/** Timbangan yang menentukan ending dicatat saat hari ini dimulai. */
export const HARI_PENENTUAN = 12;

export type Condong = 'jujur' | 'geng' | 'seimbang';
export const arah = (n: number): Condong => (n > CONDONG ? 'jujur' : n < -CONDONG ? 'geng' : 'seimbang');
export const condong = (s: GameState) => arah(s.timbangan);
export function geser(s: GameState, n: number) { s.timbangan = Math.max(-BATAS, Math.min(BATAS, s.timbangan + n)); }

/** Bagaimana warga memperlakukan Farel. Di hari-hari awal timbangannya masih kecil, jadi pilihan di markas yang bicara. */
export function sikap(s: GameState): Condong {
  const c = condong(s); if (c !== 'seimbang' || !('markas' in s.tamat)) return c;
  return s.pilih['markas.tantangan'] === 'tolak' || s.pilih['markas.permen'] === 'tolak' ? 'jujur' : s.pilih['markas.permen'] === 'ambil' ? 'geng' : 'seimbang';
}

/** Bobot yang hanya boleh terjadi sekali per hari cerita, di luar jatah tindakan kecil. */
export function sekaliSehari(s: GameState, nama: string, n: number): boolean {
  if (s.hariIni.includes(nama)) return false;
  s.hariIni.push(nama); geser(s, n); return true;
}

/** Tindakan kecil sehari-hari dan arahnya. Namanya tersimpan di kaleng: jangan diganti. */
export const TINDAKAN = {
  sapa: 1, kembalikanUang: 1, bawakanBelanja: 1, pungutSampah: 1, akuiPot: 1,
  ejek: -1, simpanUang: -1, ambilJajan: -1, coretTembok: -1, kaburPot: -1,
} as const;
export type Tindakan = keyof typeof TINDAKAN;
/** Catat satu tindakan kecil. Mengembalikan poin yang benar-benar masuk: 0 kalau sudah dilakukan hari ini atau jatah arahnya habis. */
export function tindakan(s: GameState, t: Tindakan): number {
  const n = TINDAKAN[t], terpakai = s.hariIni.filter((q) => TINDAKAN[q as Tindakan] === n).length;
  return terpakai < JATAH && sekaliSehari(s, t, n) ? n : 0;
}

// ---------- ending ----------
/** Kunci pilihan utama yang dibaca aturan ending. Misinya dibuat di Tahap 3 dan 4 dengan nama ini. */
export const KUNCI = { rahasia: 'rahasiaRangga.pos', benteng: 'bentengRoboh.pagi', mengaku: 'bentengRoboh.sore' } as const;
/** Jalan damai: menjaga rahasia Rangga, dan jujur soal Dafa di depan orang atau lewat kesempatan kedua. */
export const bolehDamai = (s: GameState) => s.pilih[KUNCI.rahasia] === 'jaga' && (s.pilih[KUNCI.benteng] === 'jujur' || s.pilih[KUNCI.mengaku] === 'jujur');

export type Ending = 'olehOleh' | 'letnan' | 'semuaOrang';
/** Ending menurut pilihan hari 12 dan timbangan sebelum hari itu; null kalau Farel belum memilih. */
export function ending(s: GameState): Ending | null {
  const p: Penentuan = s.penentuan, c = arah(s.timbanganPenentuan);
  if (!p) return null;
  if (p === 'netral') return 'semuaOrang';
  if (p === 'ikut') return c === 'jujur' ? 'semuaOrang' : 'letnan';
  return c === 'geng' ? 'semuaOrang' : 'olehOleh';
}
