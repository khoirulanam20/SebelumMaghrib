import type { GameState } from './state';
import { muat } from './tas';

// Chiki berhadiah, koleksi tazos, tukar, dan adu tepuk. Tanpa Three.js.

export interface Tazos { id: string; nama: string; kata: string; /** Warna dasar dan pinggirnya. */ warna: [string, string] }
/** Urutannya nomor di koleksi. `id`-nya tersimpan di kaleng, jadi jangan diganti. */
export const TAZOS: Tazos[] = [
  { id: 'mbah', nama: 'Mbah Warung', kata: 'Senyumnya persis waktu ngasih permen.', warna: ['#f6d77a', '#4f8f6a'] },
  { id: 'rizky', nama: 'Raja Pancing', kata: 'Umpannya habis, sabarnya enggak.', warna: ['#8fd0e8', '#2f6fb0'] },
  { id: 'nabila', nama: 'Ratu Kelereng', kata: 'Jangan main curang di depannya.', warna: ['#f9c4b4', '#d8573f'] },
  { id: 'dafa', nama: 'Juragan Petasan', kata: 'Bunyinya dua kali. Kayaknya.', warna: ['#f7c661', '#6a4a9c'] },
  { id: 'rangga', nama: 'Kapten Lapangan', kata: 'Tendangannya bikin sandal terbang.', warna: ['#a9d879', '#b83a30'] },
  { id: 'yanto', nama: 'Raja Ojek', kata: 'Jalan becek juga ditembus.', warna: ['#cfe3f2', '#3f7a6a'] },
  { id: 'pakrt', nama: 'Pak Ronda', kata: 'Jam sepuluh masih di luar? Ketahuan.', warna: ['#c3b6e6', '#46406e'] },
  { id: 'jago', nama: 'Jago Subuh', kata: 'Bangunnya lebih pagi dari Mbah.', warna: ['#ffd06a', '#c8322a'] },
  { id: 'kuthuk', nama: 'Anak Ayam', kata: 'Hilang satu, induknya ngejar sekampung.', warna: ['#bfe6a4', '#e08a2c'] },
  { id: 'kucing', nama: 'Kucing Warung', kata: 'Tidur di atas kardus mi.', warna: ['#b7dcef', '#e0762c'] },
  { id: 'kambing', nama: 'Kambing Lepas', kata: 'Jemuran juga dimakan.', warna: ['#d7ea9c', '#6b8a3a'] },
  { id: 'kerbau', nama: 'Kerbau Sawah', kata: 'Mandinya lebih lama dari aku.', warna: ['#e7cfa0', '#6b5a48'] },
  { id: 'yuyu', nama: 'Yuyu Galak', kata: 'Kecil, tapi capitnya nggak kenal ampun.', warna: ['#9fdcd0', '#b9502c'] },
  { id: 'mujair', nama: 'Mujair Kali', kata: 'Yang ini selalu lolos.', warna: ['#a8d8f4', '#3a6f9a'] },
  { id: 'katak', nama: 'Kodok Hujan', kata: 'Konsernya mulai habis magrib.', warna: ['#f4e29a', '#3f8a4a'] },
  { id: 'capung', nama: 'Capung Merah', kata: 'Kalau hinggap, jangan napas dulu.', warna: ['#d3efc0', '#c03a4a'] },
  { id: 'bebek', nama: 'Bebek Baris', kata: 'Belok satu, belok semua.', warna: ['#b4e2f0', '#d9962c'] },
  { id: 'cicak', nama: 'Cicak Musala', kata: 'Ekornya boleh putus, orangnya enggak.', warna: ['#f0dcc0', '#7a6a9a'] },
  { id: 'kunang', nama: 'Kunang-kunang', kata: 'Lampu paling murah di kampung.', warna: ['#36406e', '#e0c23a'] },
  { id: 'belalang', nama: 'Belalang Sembah', kata: 'Sopan, tapi tatapannya serem.', warna: ['#f7c9a0', '#4a8f3a'] },
];
/** Kepingan langka di luar yang dua puluh. */
export const EMAS: Tazos = { id: 'emas', nama: 'Layangan Emas', kata: 'Jarang ada yang punya. Jangan dipakai adu.', warna: ['#ffe27a', '#c98a1c'] };
export const cariTazos = (id: string) => (id === EMAS.id ? EMAS : TAZOS.find((q) => q.id === id));

export const punyaTazos = (s: GameState, id: string) => s.tazos[id] ?? 0;
const tambah = (s: GameState, id: string, n = 1) => { const k = punyaTazos(s, id) + n; if (k > 0) s.tazos[id] = k; else delete s.tazos[id]; };
export const jenisTazos = (s: GameState) => TAZOS.filter((q) => punyaTazos(s, q.id)).length;
const kurang = (s: GameState) => TAZOS.filter((q) => !punyaTazos(s, q.id));
/** Buku koleksinya, dari Dafa. Sebelum itu kepingnya cuma di saku: belum ada yang mau tukar atau adu. */
export const punyaBuku = (s: GameState) => 'kepingHilang' in s.tamat || ['keWarung', 'adu'].includes(s.misi.kepingHilang);
export const adaTazos = (s: GameState) => jenisTazos(s) > 0 || punyaTazos(s, EMAS.id) > 0;
/** Yang lebih dari satu, dan berapa lebihnya. Yang paling banyak di depan. */
export const dobel = (s: GameState): [Tazos, number][] => TAZOS.flatMap((q): [Tazos, number][] => (punyaTazos(s, q.id) > 1 ? [[q, punyaTazos(s, q.id) - 1]] : [])).sort((a, b) => b[1] - a[1]);
export const banyakDobel = (s: GameState) => dobel(s).reduce((a, [, n]) => a + n, 0);

// ---------- membuka chiki ----------
/** Peluang isi bungkus selain tazos biasa. */
export const PELUANG = { emas: 0.03, lagi: 0.05, kelereng: 0.07 }, ISI_KELERENG = 2;
/** Dobel berturut-turut sebanyak ini, berikutnya pasti gambar baru. Gambar yang belum ada juga lebih sering keluar. */
export const SIAL = 2, BERAT_BARU = 2;
export type Hadiah = { jenis: 'tazos'; id: string; baru: boolean } | { jenis: 'emas' | 'lagi' | 'kelereng' };
function pilihTazos(s: GameState, acak: number): string {
  const belum = kurang(s); if (belum.length && (s.tazosSial >= SIAL || !adaTazos(s))) return belum[Math.min(belum.length - 1, Math.floor(acak * belum.length))].id;
  const berat = TAZOS.map((q) => (punyaTazos(s, q.id) ? 1 : BERAT_BARU)); let r = acak * berat.reduce((a, b) => a + b, 0); for (let i = 0; i < TAZOS.length; i++) if ((r -= berat[i]) < 0) return TAZOS[i].id; return TAZOS[TAZOS.length - 1].id;
}
/** Buka satu bungkus. Isinya langsung masuk koleksi; null = tidak punya chiki. */
export function bukaChiki(s: GameState, acak: () => number): Hadiah | null {
  if (s.chiki < 1) return null; s.chiki--; const r = acak(), pertama = !adaTazos(s);
  if (!pertama && r < PELUANG.emas && !punyaTazos(s, EMAS.id)) { tambah(s, EMAS.id); return { jenis: 'emas' }; }
  if (!pertama && r >= PELUANG.emas && r < PELUANG.emas + PELUANG.lagi) { s.chiki++; return { jenis: 'lagi' }; }
  if (!pertama && r >= PELUANG.emas + PELUANG.lagi && r < PELUANG.emas + PELUANG.lagi + PELUANG.kelereng && muat(s, 'kelereng', ISI_KELERENG)) { s.kelereng += ISI_KELERENG; return { jenis: 'kelereng' }; }
  const id = pilihTazos(s, acak()), baru = !punyaTazos(s, id); s.tazosSial = baru ? 0 : s.tazosSial + 1; tambah(s, id); return { jenis: 'tazos', id, baru };
}

// ---------- tukar ----------
export const TEMAN_TAZOS = ['Rizky', 'Nabila', 'Dafa'] as const;
export type TemanTazos = (typeof TEMAN_TAZOS)[number];
/** Angka acak yang tetap untuk satu teman di satu hari. */
const benih = (hari: number, teman: string, k: number) => { let h = 2166136261 ^ (hari * 7919 + k * 104729); for (const c of teman) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
/** Tiga keping yang dibawa teman itu hari ini. Kalau koleksi Farel belum lengkap, selalu ada yang belum dia punya. */
export function bawaan(s: GameState, teman: TemanTazos): Tazos[] {
  const sisa = [...TAZOS], hasil: Tazos[] = [], ambil = (a: Tazos[], k: number) => { const q = a[Math.floor(benih(s.day, teman, k) * a.length)]; sisa.splice(sisa.indexOf(q), 1); hasil.push(q); };
  const belum = kurang(s); if (belum.length) ambil(belum, 0); while (hasil.length < 3) ambil(sisa, hasil.length); return hasil;
}
const tandaTukar = (t: TemanTazos) => `tukar:${t}`, tandaAdu = (t: TemanTazos) => `tazos:${t}`;
export const sudahTukar = (s: GameState, t: TemanTazos) => s.hariIni.includes(tandaTukar(t));
/** Satu lawan satu, sekali sehari untuk tiap teman. Yang diberikan harus dobel. */
export function tukar(s: GameState, t: TemanTazos, beri: string, minta: string): boolean {
  if (sudahTukar(s, t) || beri === minta || !dobel(s).some(([q]) => q.id === beri) || !bawaan(s, t).some((q) => q.id === minta)) return false;
  tambah(s, beri, -1); tambah(s, minta); s.hariIni.push(tandaTukar(t)); return true;
}

// ---------- adu tepuk ----------
/** Paling banyak dipasang tiap anak, dan berapa kali sehari tiap teman mau diajak. */
export const PASANG = 2, SEHARI = 3, GILIRAN = 8;
export const bisaAdu = (s: GameState, t: TemanTazos) => banyakDobel(s) > 0 && s.hariIni.filter((q) => q === tandaAdu(t)).length < SEHARI;
/** Taruhan kedua anak. Punya Farel diambil dari yang paling banyak dobelnya, dan keluar dari koleksinya sampai permainannya selesai. */
export function pasangAdu(s: GameState, t: TemanTazos, acak: () => number): { farel: string[]; lawan: string[] } | null {
  if (!bisaAdu(s, t)) return null; const farel: string[] = [], n = Math.min(PASANG, banyakDobel(s)), bawa = bawaan(s, t);
  for (let i = 0; i < n; i++) { const id = dobel(s)[0][0].id; tambah(s, id, -1); farel.push(id); }
  s.hariIni.push(tandaAdu(t)); const mulai = Math.floor(acak() * 3); return { farel, lawan: farel.map((_, i) => bawa[(mulai + i) % 3].id) };
}
export const terima = (s: GameState, ...id: string[]) => { for (const q of id) tambah(s, q); };
/** Tenaga yang paling pas untuk membalik. Lebih dari itu tumpukannya cuma berpencar. */
export const PAS = 0.78;
/** Peluang tiap keping terbalik. `meleset` = 0 tepat di tengah sampai 1 di luar tumpukan. */
export function peluangBalik(meleset: number, tenaga: number) { const tepat = Math.max(0, 1 - meleset) ** 1.3, kuat = tenaga <= PAS ? (tenaga / PAS) ** 1.6 : Math.max(0, 1 - ((tenaga - PAS) / (1 - PAS)) * 0.7); return meleset >= 1 ? 0 : 0.04 + 0.62 * tepat * kuat; }
export const tepuk = (meleset: number, tenaga: number, tumpukan: string[], acak: () => number) => { const p = peluangBalik(meleset, tenaga); return tumpukan.map(() => acak() < p); };
/** Gaco besi dari Dafa: peluang membaliknya dikali sekian. */
export const BERAT_GACO = 1.3;
/** Seberapa jauh bidikan dan tenaga tiap teman dari yang pas. */
const LIHAI: Record<TemanTazos, [meleset: number, tenaga: number]> = { Rizky: [0.62, 0.42], Nabila: [0.42, 0.26], Dafa: [0.55, 0.5] };
export const tepukanLawan = (t: TemanTazos, acak: () => number) => ({ meleset: acak() * LIHAI[t][0], tenaga: Math.max(0.2, Math.min(1, PAS + (acak() - 0.6) * LIHAI[t][1])) });
/** Satu permainan: bergantian menepuk tumpukan sampai habis, atau sampai GILIRAN kali. 0 = Farel, 1 = lawannya. */
export class AduTepuk {
  tumpuk: { id: string; punya: 0 | 1 }[]; dapat: [string[], string[]] = [[], []]; ke = 0;
  /** `gaco` = pengali peluang Farel: gaco besi lebih berat. */
  constructor(taruhan: { farel: string[]; lawan: string[] }, public giliran: 0 | 1, private gaco = 1) { this.tumpuk = taruhan.farel.flatMap((id, i) => [{ id, punya: 0 as const }, { id: taruhan.lawan[i], punya: 1 as const }]); }
  get selesai() { return !this.tumpuk.length || this.ke >= GILIRAN; }
  /** Satu tepukan. Mengembalikan keping mana saja yang terbalik, menurut urutan tumpukan sebelumnya. */
  pukul(meleset: number, tenaga: number, acak: () => number): boolean[] { const b = tepuk(meleset, tenaga, this.tumpuk.map((q) => q.id), this.giliran ? acak : () => acak() / this.gaco); b.forEach((v, i) => { if (v) this.dapat[this.giliran].push(this.tumpuk[i].id); }); this.tumpuk = this.tumpuk.filter((_, i) => !b[i]); this.ke++; this.giliran = this.giliran ? 0 : 1; return b; }
  /** Yang dibawa pulang Farel: yang dimenangkan, dan taruhannya sendiri yang masih tertinggal di tumpukan. */
  get pulang() { return [...this.dapat[0], ...this.tumpuk.filter((q) => !q.punya).map((q) => q.id)]; }
}
