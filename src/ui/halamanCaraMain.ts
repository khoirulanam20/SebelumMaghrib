import './halamanBaru.css';
import { petunjuk, type Pelajaran } from '../game/ajar';
import type { GameState } from '../game/state';
import { layar, tulisanTombol } from '../core/setelan';
import { el } from './elemen';

const BAGIAN: [string, Pelajaran[]][] = [
  ['Jalan-jalan', ['jalan', 'kamera', 'lari', 'lompat']], ['Mainan dan barang', ['tas', 'roda', 'pakai']], ['Peta dan buku', ['peta', 'buku']], ['Sepeda', ['naik', 'kayuh', 'ngebut', 'rem']],
];
/** Dua ikon badan, dijelaskan sesudah pernah terlihat. Kaleng lama tidak punya catatannya, jadi dilihat dari ceritanya. */
const BADAN: [string, string, string, string][] = [['m:tenaga', 'turunBus', 'Sandal', 'Tenagamu. Habis kalau lari terus, terisi kalau jalan pelan atau duduk.'], ['m:perut', 'pagiMbah', 'Mangkuk', 'Perutmu. Terisi kalau makan di rumah Mbah atau jajan.']];
/** Pernah tampil, atau sudah dikuasai di kaleng lama. */
const muncul = (s: GameState, p: Pelajaran) => !!(s.ajar[`m:${p}`] || s.ajar[p]);

/** Halaman "Cara main": semua tombol dasar, ditulis menurut alat yang sedang dipakai. Bagian sepeda baru ada sesudah Farel pernah naik sepeda. */
export function halamanCaraMain(s: GameState): HTMLElement[] | null {
  const kartu = (judul: string, isi: [string, string][]) => el('article', 'cara-main', el('h3', '', judul), ...isi.map(([t, k]) => el('p', '', el('b', 'tombol-kertas', t), el('span', '', k))));
  const a = BAGIAN.flatMap(([judul, p]) => { const isi = p.filter((q) => judul !== 'Sepeda' || muncul(s, q)).flatMap(petunjuk); if (judul === 'Jalan-jalan') isi.push([layar.sentuh ? 'A' : tulisanTombol('interaksi'), 'lakukan yang tertulis di layar']); return isi.length ? [kartu(judul, isi)] : []; }), badan = BADAN.filter(([m, t]) => s.ajar[m] || t in s.tamat);
  if (badan.length) a.push(kartu('Badan', badan.map(([, , t, k]) => [t, k]))); return a.length ? a : null;
}
