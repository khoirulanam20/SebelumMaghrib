import type { NamaKlip } from '../actors/gerak';
import type { WARGA } from '../actors/warga';
import { PUSAT, TEMPAT, diTapak, type P2 } from '../world/layout';
import { RUSDI, rencana } from './giliranWarga';
import { giliran } from './kabar';
import { rutePindah } from './pindah';
import { TETANGGA, depan, di, type DataWarga, type Tujuan } from './tetanggaTempat';
import type { Tempat } from './tokoh';
import { PENJAGA, orangDari, rumahDari, watakDari } from './warga';
import { TINGKAH } from './watak';

// Penjaga tempat di kampung: di mana ia duduk dan berdiri, siapa yang masuk hari ini, dan berapa orang yang boleh di luar. Tanpa Three.js.
/** `jaga` = tempatnya kosong tanpa dia, `bantu` = datang kalau ada sisa tempat, `lama` = tujuh warga lama. */
export type Peran = 'jaga' | 'bantu' | 'lama';
export interface DataPenjaga extends DataWarga { kunci: string; tempat: string; sesi: [number, number][] }
type Letak = { x: number; z: number; rot: number };
/** Dudukan bangku 47 cm dari lantai, untuk badan orang dewasa. */
const BANGKU = 0.42;
const kerja = (nama: string, d: Tempat, klip: NamaKlip[], q: Partial<Tujuan> = {}): Tujuan => ({ nama, di: d, klip, pasti: true, kerja: true, ...q });
const duduk = (t: Letak, u: number, v: number, klip: NamaKlip[], q: Partial<Tujuan> = {}): Tujuan => kerja('duduk', { ...di(t, u, v, u, v + 3), duduk: BANGKU }, klip, { bobot: 3, ...q });
const berdiri = (t: Letak, u: number, v: number, ku: number, kv: number, klip: NamaKlip[], q: Partial<Tujuan> = {}) => kerja('jaga', di(t, u, v, ku, kv), klip, q);
const { puskesmas: S, kud: K, warnet: N, balai: B } = PUSAT, { rental: R, musala: M } = TEMPAT, SELASAR: P2 = diTapak(M, 0, 3.3);
const orang = (nama: string, look: keyof typeof WARGA, tempat: string, tujuan: Tujuan[], sesi = PENJAGA.find((p) => p.siapa.includes(nama))!.jam): DataPenjaga => {
  const o = orangDari(nama)!; return { kunci: nama, tempat, nama: look, sapa: o.peran === 'ibu' ? 'ibu' : 'bapak', rumah: rumahDari(nama)!.no as number, keluar: sesi[0][0], pulang: sesi[sesi.length - 1][1], sesi, tujuan };
};
const lantai = (u: number, v: number, ku: number): Tujuan => kerja('duduk', di(M, u, v, ku, v + 0.6), ['dudukTanah'], { bobot: 3, lewat: SELASAR });
const kud = [duduk(K, -1.4, 1.75, ['menguap', 'lipatTangan', 'angguk', 'hitungUang']), berdiri(K, 2.5, 2.55, 3.3, 2.05, ['menulis', 'amati', 'garuk']), berdiri(K, 0.4, 2.85, 0.4, 2.1, ['pungut', 'pinggang', 'jongkok'])];
export const PENJAGA_TEMPAT: DataPenjaga[] = [
  orang('Herlina', 'bidan', 'puskesmas', [duduk(S, 1.9, 1.75, ['menulis', 'angguk', 'lipatTangan']), berdiri(S, 0.7, 2.5, 0.2, 6, ['lambai', 'silau', 'lipatTangan'])]),
  orang('Ratna', 'buRatna', 'puskesmas', [duduk(S, -1.9, 1.75, ['menulis', 'lipatTangan', 'telunjuk']), berdiri(S, -0.8, 2.6, -0.2, 6, ['menulis', 'telunjuk', 'lipatTangan'])]),
  orang('Fajar', 'fajar', 'rental', [duduk(R, -2.4, 2.5, ['menguap', 'hitungUang', 'siul', 'garuk']), berdiri(R, 1.5, 1.1, 0, -1.8, ['lipatTangan', 'tunjuk', 'garuk']), berdiri(R, -0.9, 0.9, -0.4, -1.8, ['amati', 'intip', 'angguk'])]),
  orang('Hadi', 'hadi', 'rental', [duduk(R, -1.6, 2.5, ['hitungUang', 'lipatTangan', 'telunjuk']), berdiri(R, 1.7, 2.6, 0.3, 5, ['pinggang', 'lipatTangan', 'telunjuk'])], [[9, 11]]),
  orang('Edi', 'edi', 'kud', kud), orang('Arif', 'arif', 'kud', kud), orang('Eko', 'eko', 'kud', kud),
  orang('Wagiman', 'wagiman', 'balai', [duduk(B, -2.8, 1.2, ['menulis', 'lipatTangan', 'angguk']), berdiri(B, -1.2, 3.1, -1.6, 7, ['silau', 'telunjuk', 'pinggang'])]),
  orang('Hasan', 'hasan', 'musala', [lantai(-2.5, 2.9, -1.6), kerja('sapu', di(M, 2.1, 6.5, 0, 5.4), [], { sapu: true })]),
  orang('Kosim', 'kosim', 'musala', [lantai(2.5, 2.9, 1.6), berdiri(M, 0.95, 3.25, 0.4, 6.4, ['silau', 'tunduk', 'angguk'], { lewat: SELASAR })]),
  orang('Wahyu', 'wahyu', 'warnet', [duduk(N, 2.7, 1.55, ['menguap', 'garuk', 'lipatTangan']), berdiri(N, -0.6, 2.2, -0.2, 5.5, ['menguap', 'lipatTangan', 'pinggang'])]),
];

// ---------- siapa yang masuk hari ini ----------
const KUD = ['Edi', 'Arif', 'Eko'], MUSALA = ['Hasan', 'Kosim'], /** Satu orang tiap hari, supaya jumlahnya tetap dan ia tidak pulang di tengah jam kerjanya. */ BERGILIR = ['Ratna', 'Wagiman', 'Hadi'];
/** Kedudukannya hari ini. null = libur. */
export function peranHari(hari: number, kunci: string): Peran | null {
  if (KUD.includes(kunci)) return KUD[hari % 3] === kunci ? 'jaga' : null; if (MUSALA.includes(kunci)) return MUSALA[hari % 2] === kunci ? 'jaga' : 'bantu';
  return !BERGILIR.includes(kunci) ? 'jaga' : BERGILIR[hari % 3] === kunci ? 'bantu' : null;
}
/** Paling pagi keluar rumah: sebelum subuh kampungnya kosong. */
const PALING_PAGI = 4.75, LEBIH_AWAL = 0.5, DETIK_SEJAM = 120, jalan = new WeakMap<DataPenjaga, number>();
/** Lama berjalan ke tempatnya (jam). */
export function lamaJalan(d: DataPenjaga) {
  let l = jalan.get(d); if (l === undefined) { const r = rutePindah(depan(d.rumah), d.tujuan[0].di, () => {}); l = 0; for (let i = 1; i < r.length; i++) l += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); jalan.set(d, (l = l / TINGKAH[watakDari(d.kunci)!].laju / DETIK_SEJAM)); } return l;
}
/** Berangkat setengah jam sebelum buka, atau lebih awal kalau rumahnya jauh. */
export const berangkat = (d: DataPenjaga, buka: number) => Math.max(PALING_PAGI, buka - Math.max(LEBIH_AWAL, lamaJalan(d) + 0.08));
/** Sedang waktunya di luar rumah, menurut jamnya saja. */
export const bertugas = (d: DataPenjaga, jam: number) => d.sesi.some(([a, b]) => jam < b && jam >= a - 2 && jam >= berangkat(d, a));

// ---------- batas orang di luar ----------
/** Tujuh warga lama ditambah tiga. Baru boleh 12 sesudah diukur di HP. */
export const BATAS_LUAR = 10, /** Tidak pernah lebih dari ini, termasuk saat orang bergantian. */ PALING_BANYAK = 12, /** Yang digambar di dekat kamera. */ DIGAMBAR = 8;
/** Dipakai misi dan main bola: tidak ikut bergantian istirahat. */
const TETAP = ['anakBola', 'kiperKecil'], BLOK = [0, 7.5, 11, 13, 15, 24], keBlok = (jam: number) => BLOK.findIndex((b) => jam < b);
/** Siapa yang boleh di luar rumah. Penjaga didahulukan, lalu yang membantu hari itu, lalu yang mendapat giliran keluar, dan warga lama bergantian istirahat di rumah kalau tempatnya penuh. `libur` = yang seharian dipakai pekerjaan kecil, `dipakai` = yang baru saja dipakai misi. */
export function jatah(hari: number, jam: number, libur?: ReadonlySet<string>, dipakai?: (kunci: string) => boolean): Set<string> {
  const jaga: string[] = [], bantu: string[] = []; for (const d of PENJAGA_TEMPAT) if (bertugas(d, jam)) { const p = peranHari(hari, d.kunci); if (p === 'jaga') jaga.push(d.kunci); else if (p) bantu.push(d.kunci); }
  const lama = TETANGGA.filter((t) => jam >= t.keluar && jam < t.pulang), u = (n: string, b: number | string = '') => giliran(`${hari}.${b}.${n}.jatah`), blok = keBlok(jam), keluar = rencana(hari, libur).filter((q) => jam >= q.a && jam < q.b && !dipakai?.(q.kunci)).map((q) => q.kunci), penuh = jaga.length + bantu.length + keluar.length + (jam >= RUSDI[0] && jam < RUSDI[1] ? 1 : 0);
  const perlu = (t: DataWarga) => (TETAP.includes(t.nama) ? 3 : t.tujuan.some((q) => q.hari?.(hari) && q.jam && q.jam[0] < BLOK[blok] && q.jam[1] > BLOK[blok - 1]) ? 2 : t.tujuan.some((q) => q.pasti && q.jam && q.jam[0] < BLOK[blok] && q.jam[1] > BLOK[blok - 1]) ? 1 : 0);
  lama.sort((a, b) => perlu(b) - perlu(a) || u(a.nama, blok) - u(b.nama, blok));
  return new Set([...jaga, ...bantu, ...keluar, ...lama.slice(0, Math.max(0, BATAS_LUAR - penuh)).map((t) => t.nama)]);
}
