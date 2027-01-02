import type { GameState, Penentuan } from './state';

// Timbangan Farel: -100 (pengakuan sosial) sampai +100 (integritas). Angkanya tidak pernah ditampilkan ke pemain.
export const BATAS = 100;
/** Condong kalau nilainya LEWAT dari ini ke salah satu arah. */
export const CONDONG = 25;
/** Poin tindakan kecil paling banyak per hari cerita, ke tiap arah. */
export const JATAH = 3;

export type Condong = 'jujur' | 'geng' | 'seimbang';
export const arah = (n: number): Condong => (n > CONDONG ? 'jujur' : n < -CONDONG ? 'geng' : 'seimbang');
export const condong = (s: GameState) => arah(s.timbangan);
export function geser(s: GameState, n: number) { s.timbangan = Math.max(-BATAS, Math.min(BATAS, s.timbangan + n)); }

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
/** Pilihan hari 12 mendorong timbangan sejauh ini; yang tidak memihak berjalan setengah jalan ke tengah. */
export const DORONG = 25;
/** Lewat dari ini ke arah lawannya, pilihannya tidak ditawarkan: Rizky sudah tidak percaya, atau Rangga tidak akan mengajak. */
export const TERLALU_JAUH = 50;
export type PilihanAkhir = Exclude<Penentuan, ''>;
/** Yang ditawarkan di hari 12. `netral` selalu ada, jadi tidak ada yang buntu. */
export const bolehPilih = (s: GameState, p: PilihanAkhir) => (p === 'bela' ? s.timbangan >= -TERLALU_JAUH : p === 'ikut' ? s.timbangan <= TERLALU_JAUH : p === 'damai' ? bolehDamai(s) : true);
/** Farel memilih. Posisinya dikunci sesudah dorongan ini, jadi tindakan kecil sesudahnya tidak membalik endingnya. */
export function tentukan(s: GameState, p: PilihanAkhir) { if (p === 'netral') s.timbangan = Math.trunc(s.timbangan / 2); else geser(s, p === 'ikut' ? -DORONG : DORONG); s.penentuan = p; s.timbanganPenentuan = s.timbangan; }
/** Satu garis: ending hanya membaca posisi sesudah pilihan hari 12. null = belum memilih. */
export const ending = (s: GameState): Ending | null => (s.penentuan ? ({ jujur: 'olehOleh', seimbang: 'semuaOrang', geng: 'letnan' } as const)[arah(s.timbanganPenentuan)] : null);
