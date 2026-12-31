import { BUDI, diTapak } from '../world/layout';
import type { GameState } from './state';
import { LETAK, type Tempat } from './tokoh';

// Aturan pengenalan mainan di hari 1 dan 2: sarapan pertama, jagung pertama, dan senter dari Mbah. Tanpa Three.js.

/** Tidak mengimpor misi.ts: cerita.ts membaca berkas ini. */
const diLangkah = (s: GameState, nama: string) => s.misi.pagiMbah === nama;
/** Tempat berdiri di belakang bangku meja makan. */
export const DEKAT_MEJA_MBAH = diTapak(BUDI, 1.75, -1.5);
/** Jagung ditebar di sini selama misinya. Hitungannya tersimpan, jadi memuat ulang tidak mengulang dari nol. */
const HITUNG = 'pagiMbah.ayam';
/** Isi kantong dari Mbah, dan yang harus ditebar. Sisanya menjadi milik Farel. */
export const ISI_KANTONG = 6, TEBARAN = 3;
export const tertebar = (s: GameState) => Number(s.pilih[HITUNG] ?? 0) || 0;
/** Mbah memberi sekantong. Yang kehabisan diisi lagi, bukan ditambah terus. */
export function terimaJagung(s: GameState) { s.jagung = Math.max(s.jagung, ISI_KANTONG); s.pilih['pagiMbah.jagung'] = 'ya'; }
export const pernahJagung = (s: GameState) => 'pagiMbah.jagung' in s.pilih;
/** Jagungnya tidak cukup lagi untuk menyelesaikan misinya, misalnya dibuang dari tas. */
export const kurangJagung = (s: GameState) => s.jagung + tertebar(s) < TEBARAN;
/** Satu genggam ditebar. `misi` = di tempat ayam yang diminta Mbah. */
export function tebar(s: GameState, misi: boolean) { s.jagung--; if (misi) s.pilih[HITUNG] = String(tertebar(s) + 1); }

/** Sesudah jam ini sarapannya boleh dilewatkan: nasinya sudah dibereskan. */
const LEWAT_SARAPAN = 8;
export const sarapanBeres = (s: GameState) => s.makan.includes('sa') || s.hour >= LEWAT_SARAPAN;
export const sarapanPertama = (s: GameState) => diLangkah(s, 'sarapan');
/** Langkahnya berubah karena keadaan Farel, bukan karena kegiatan: harus diperiksa sendiri. */
export const perluPeriksa = (s: GameState) => (sarapanPertama(s) && sarapanBeres(s)) || (diLangkah(s, 'ayam') && kurangJagung(s));

/** Tanda di `hariIni`: senternya baru diterima, jadi rodanya dikenalkan sekali lagi. */
const BARU = 'kasihSenter';
/** Sore sesudah misi hari 2, Mbah sudah di halaman. */
export const saatnyaSenter = (s: GameState, di: Tempat | null) => !s.senter && s.day >= 2 && 'pagiMbah' in s.tamat && s.hour >= 17 && s.hour < 19 && di === LETAK.halaman;
export function terimaSenter(s: GameState) { s.senter = true; s.hariIni.push(BARU, 'disambutSore'); }
export const senterBaru = (s: GameState) => s.senter && s.hariIni.includes(BARU);
/** Tidak sempat bertemu Mbah sore itu: senternya sudah ada di tas. */
export const senterTitipan = (s: GameState) => !s.senter && (s.day > 2 ? s.hour >= 17.5 : s.day === 2 && s.hour >= 19);

/** Langkah memberi makan ayam sedang berjalan: jagungnya diajarkan di tempatnya, bukan di jalan. */
export const sedangAyam = (s: GameState) => diLangkah(s, 'ayam');
/** Ikon perut dan tenaga yang sedang dikenalkan, dan dicatat untuk halaman "Cara main". */
export function badanDikenalkan(s: GameState, dikejar: boolean): [perut: boolean, tenaga: boolean] {
  const perut = sarapanPertama(s), tenaga = dikejar || s.lelah; if (perut) s.ajar['m:perut'] = 1; if (tenaga) s.ajar['m:tenaga'] = 1; return [perut, tenaga];
}
