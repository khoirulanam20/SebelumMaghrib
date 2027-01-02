import type { NamaKlip } from '../actors/gerak';
import type { NamaGiliran } from '../actors/wargaGiliran';
import { HOUSES, MAKAM, PINTU_AIR, PUSAT, SALURAN, TEMPAT, jalur, padaJalan, type P2 } from '../world/layout';
import type { NamaAlat } from './alatWarga';
import { giliran } from './kabar';
import { BATAS_LUAR, PENJAGA_TEMPAT, bertugas, peranHari } from './penjagaTempat';
import { TETANGGA, beli, depan, di, halaman, jajan, mainPagi, mainSore, titik, type DataWarga, type Tujuan } from './tetanggaTempat';
import { hadap, type Tempat } from './tokoh';
import { orangDari, rumahDari } from './warga';

// Warga yang keluar rumah bergiliran: siapa, membawa apa, ke mana, dan siapa yang mendapat giliran hari ini. Tanpa Three.js.
// Mbah Karso (rumah 1) diurus sendiri di tempat lain, jadi tidak ada di sini. Rumah 15 dan 21 tidak pernah dijadikan tujuan.
export interface DataGiliran extends DataWarga {
  nama: NamaGiliran; kunci: string; alat?: NamaAlat; /** Paling pagi keluar, paling malam mulai pulang, dan lamanya di luar (jam). Bisa dua kali sehari. */ waktu: [number, number, number][]; /** Bekerja di sawah: pulangnya berlumpur. */ lumpur?: boolean;
}
const H = HOUSES, { sd: SD } = PUSAT, { rental: R, warung: W } = TEMPAT, BANGUNAN = (i: number) => H[i].d / 2;
const pakai = (nama: string, d: Tempat, tahan: number, klip: NamaKlip[] = [], q: Partial<Tujuan> = {}): Tujuan => ({ nama, di: d, klip, pakai: true, tahan, ...q });
const singgah = (nama: string, d: Tempat, tahan: number, klip: NamaKlip[], q: Partial<Tujuan> = {}): Tujuan => ({ nama, di: d, klip, tahan, ...q });
/** Di depan pagar rumah orang, menghadap pintunya. */
const muka = (i: number, u = 0.7): Tempat => di(H[i], u, BANGUNAN(i) + 1.7, 0, 0);
/** Di terasnya sendiri, menghadap ke jalan. */
const teras = (i: number, u: number, v = 2.2): Tempat => di(H[i], u, v, u * 0.8, v + 4);
const tepi = (j: string, s: number, sisi: number, keluar: number): Tempat => { const q = jalur(j); return hadap(padaJalan(q, s, sisi) as P2, padaJalan(q, s + 0.2, keluar)); };
const sawah = (x: number, z: number, kx: number, kz: number): Tempat => hadap({ x, z }, { x: x + kx, z: z + kz });
const orang = (nama: NamaGiliran, waktu: [number, number, number][], tujuan: Tujuan[], alat?: NamaAlat, q: Partial<DataGiliran> = {}): DataGiliran => {
  const o = orangDari(nama)!; return { nama, kunci: nama, sapa: o.peran === 'ibu' ? 'ibu' : o.peran === 'bapak' ? 'bapak' : 'anak', rumah: rumahDari(nama)!.no as number, keluar: waktu[0][0], pulang: waktu[waktu.length - 1][1], waktu, tujuan, alat, ...q };
};
const bola = (x: number, z: number, klip: NamaKlip[]): Tujuan => ({ nama: 'lapangan', di: titik(x, z), klip, tahan: 90 });
const rental = (u: number, v: number): Tujuan => singgah('nonton gim', di(R, u, v, 0, -2), 70, ['intip', 'sorak', 'tertawa', 'tunjuk'], { jam: [8, 21] });
const G = SALURAN && padaJalan(SALURAN, PINTU_AIR), makam = jalur('makam').panjang;

/** Tempat bambu yang sudah dipotong: di tepi jalan setapak kebunnya, dan di samping rumah perajinnya. */
export const TUMPUKAN: Record<'ambil' | 'taruh', P2 & { yaw: number }> = { ambil: tumpuk(tepi('bambu', 22, 1.5, 3)), taruh: tumpuk(di(H[28], -2.6, 4.75, -2.6, 9)) };
/** Tumpukannya di depan kaki orangnya, sejajar dengan bahunya. */
function tumpuk(q: Tempat) { return { x: q.x + Math.sin(q.yaw) * 0.45, z: q.z + Math.cos(q.yaw) * 0.45, yaw: q.yaw }; }
/** Para-para tempat Bu Endang menjemur kerupuk. */
const JEMUR = di(H[5], 1.9, 4.75, 1.9, 9); export const PARA: P2 & { yaw: number } = { x: JEMUR.x + Math.sin(JEMUR.yaw) * 0.52, z: JEMUR.z + Math.cos(JEMUR.yaw) * 0.52, yaw: JEMUR.yaw };

export const GILIRAN: DataGiliran[] = [
  orang('Tukiman', [[5.8, 9.5, 2.6], [15, 17.1, 1.7]], [pakai('sawah', sawah(29, 14.2, 0, 3), 70), singgah('sawah', sawah(30.4, 13.4, 0, 3), 14, ['silau', 'pinggang']), pakai('sawah', sawah(31.6, 14.2, 0.4, 3), 80)], 'cangkul', { lumpur: true }),
  orang('Supri', [[5.75, 9.4, 2.7], [15, 17, 1.6]], [pakai('sawah', sawah(17, 64, 3, 3), 75), pakai('sawah', sawah(17, 66.4, 3, 2), 75)], 'arit', { lumpur: true }),
  orang('Teguh', [[5.9, 9.5, 2.6], [15, 17, 1.8]], [pakai('sawah', sawah(17.6, 14.2, 0, 3), 60), pakai('sawah', sawah(20, 14.2, 0, 3), 60)], 'pupuk', { lumpur: true }),
  orang('Painem', [[6, 9.5, 2]], [pakai('jamu', muka(25), 24), pakai('jamu', muka(26), 24), pakai('jamu', muka(6), 24), pakai('jamu', di(W, -3.4, 4.6, 0, 1), 24)], 'jamu'),
  orang('Wartini', [[6, 9.6, 2]], [pakai('sayur', muka(3), 26), pakai('sayur', muka(1), 26), pakai('sayur', muka(5), 26), pakai('sayur', muka(16), 26)], 'sayur'),
  orang('Heru', [[5.8, 9.5, 2.7]], [pakai('sekolah', di(SD, -4, 6.4, -4, 12), 50, ['siul']), pakai('sekolah', di(SD, 0.5, 6.8, 0.5, 12), 50, ['siul']), pakai('sekolah', di(SD, 4.5, 6.4, 4.5, 12), 50, ['siul'])], 'sapu'),
  orang('Marto', [[5.9, 9.4, 1.8]], [pakai('makam', tepi('makam', makam - 1.2, 0.3, -2), 50), pakai('makam', hadap({ x: MAKAM[1][0] - 3, z: MAKAM[1][1] - 4 }, { x: -92, z: -66 }), 50), pakai('makam', tepi('makam', makam - 4, -0.4, -3), 40)], 'sapu'),
  orang('Lastri', [[9.5, 15, 1.5]], [pakai('teras', teras(1, -1.8), 999)], 'jahit') /* sisi kanannya punya Mbah Karso */,
  orang('Bambang', [[9.5, 15, 1.4]], [pakai('teras', teras(5, -1.9), 999)], 'papan'),
  orang('Endang', [[9.3, 14.6, 1.5]], [pakai('jemur', JEMUR, 999, [], { lewat: depan(5) })], 'tampah'),
  orang('Rohmat', [[9.2, 15, 1.7]], [{ ...singgah('bambu', tepi('bambu', 22, 1.5, 3), 14, ['pinggang', 'silau']), pakai: 'ambil' }, { ...singgah('bambu', di(H[28], -2.6, 4.75, -2.6, 9), 16, ['pinggang', 'lipatTangan'], { lewat: depan(28) }), pakai: 'taruh' }], 'bambu'),
  orang('Tarno', [[9.4, 15, 1.7]], [pakai('rumput', tepi('kali', 40, 1.9, 4), 55), pakai('rumput', tepi('kali', 47, 2, 4), 60)], 'karung'),
  orang('Warno', [[9.4, 15, 2.2]], [pakai('pintu air', hadap({ x: G.x + G.nx * -2.6 - G.ax * 1.2, z: G.z + G.nz * -2.6 - G.az * 1.2 }, G), 70), singgah('pintu air', hadap({ x: G.x + G.nx * -3.2 + G.ax * 1, z: G.z + G.nz * -3.2 + G.az * 1 }, G), 20, ['silau', 'amati', 'pinggang'])], 'galah'),
  orang('Sukesi', [[15, 17.3, 1.3]], [pakai('halaman', di(H[4], 1.9, 4.2, 2.6, 5.4), 40, [], { lewat: depan(4) }), pakai('halaman', di(H[4], -1.7, 4.2, -2.6, 5.4), 40, [], { lewat: depan(4) })], 'gembor'),
  orang('Warsinah', [[15, 17.2, 1.4]], [pakai('teras', teras(11, 0, 2.05), 999)], 'cerita'),
  orang('Hartati', [[15, 17.3, 1.8]], [singgah('bertamu', muka(14, 0.9), 26, ['lambai', 'bicaraA', 'tertawa', 'bicaraC']), singgah('bertamu', muka(9, 0.8), 28, ['bicaraB', 'angguk', 'tertawa', 'bicaraA']), singgah('bertamu', muka(8, -0.8), 28, ['bicaraA', 'tunjuk', 'bicaraC', 'tertawa'])], 'rantang'),
  // anak-anak: jadwalnya menurut siapa yang main bola hari ini
  orang('Nanda', [[9, 15, 1.5]], [bola(-18, 54, ['tiruTendang', 'sorak']), rental(1.6, 3.6), beli(-3.3, 3.9)]),
  orang('Reza', [[9, 15, 1.6]], [bola(-20, 43, ['sorak', 'tertawa', 'tiruTendang']), beli(-2.6, 5.2), rental(-1.4, 4.2)]),
  orang('Adit', [[9, 15, 1.5]], [bola(-31, 58, ['lipatTangan', 'pinggang', 'tiruTendang']), rental(0.2, 4.4), jajan('esLilin', 0.1)]),
  orang('Davin', [[9, 15, 1.6]], [bola(-24, 49, ['tiruTendang', 'pinggang', 'tunjuk']), jajan('esLilin', -0.1), rental(1, 4.7)]),
  orang('Iqbal', [[9, 15, 1.4]], [bola(-39, 54, ['terengah', 'tiruTendang', 'sorak']), beli(-1.1, 5.6), jajan('cilok', 0.4)]),
  orang('Kevin', [[9, 15, 1.3]], [bola(-36, 47, ['sorak', 'tertawa', 'tiruTendang']), rental(-0.9, 3.2), halaman(8, 1.5, ['jongkok', 'pungut', 'tertawa'])]),
];
/** Pak Rusdi pulang dari pasar tiap sore (pulangRusdi.ts); ia hanya memakai tempatnya di antara yang sedang di luar. */
export const RUSDI: [number, number] = [16.75, 17.9];
/** Tempat duduk ke-`i` di depan Bu Warsinah, untuk anak yang diajak Farel. */
export const kursiDongeng = (i: number): Tujuan => ({ nama: 'dongeng', di: di(H[11], i ? 0.55 : -0.5, 3, 0, 2.05), klip: ['dudukTanah'], tahan: 999 });
/** Anak yang duduk mendengarkan dongeng Bu Warsinah. */
const PENDENGAR = ['Kevin', 'Reza'] as const, DONGENG: Record<string, Tujuan> = Object.fromEntries(PENDENGAR.map((n, i) => [n, { nama: 'dongeng', di: di(H[11], i ? 0.55 : -0.5, 3, 0, 2.05), klip: ['dudukTanah'], tahan: 999 } satisfies Tujuan]));

// ---------- siapa yang keluar hari ini ----------
export interface Sesi { kunci: string; a: number; b: number; tujuan: Tujuan[] }
const TETAP: [number, number] = [6.3, 17.4];
/** Tujuh warga lama yang punya janji di jam ini, dan yang hari ini main bola. */
function lamaPerlu(hari: number, jam: number) { let n = 0; for (const t of TETANGGA) if (t.nama !== 'anakBola' && t.nama !== 'kiperKecil' && t.tujuan.some((q) => q.jam && jam >= q.jam[0] - 0.4 && jam < q.jam[1] && (q.pasti || (q.hari && q.hari(hari))))) n++; return n; }
let ingat: { hari: number; libur: ReadonlySet<string>; a: Sesi[] } | null = null;
/** Rencana sehari: kira-kira separuh orang keluar, bergantian dengan hari sebelumnya, dan tidak pernah melebihi batas. Selalu sama untuk hari yang sama. */
export function rencana(hari: number, libur: ReadonlySet<string> = KOSONG): Sesi[] {
  if (ingat?.hari === hari && ingat.libur === libur) return ingat.a; const a: Sesi[] = [], LANGKAH = 0.1, sisa = new Int8Array(Math.round(24 / LANGKAH) + 1);
  for (let i = 0; i < sisa.length; i++) { const j = i * LANGKAH; let n = BATAS_LUAR - Math.max(1, lamaPerlu(hari, j)); for (const d of PENJAGA_TEMPAT) if (peranHari(hari, d.kunci) && bertugas(d, j)) n--; if (j >= TETAP[0] - 0.1 && j < TETAP[1]) n -= 2; if (j >= RUSDI[0] && j < RUSDI[1]) n--; sisa[i] = n; }
  const muat = (dari: number, ke: number) => { for (let i = Math.floor(dari / LANGKAH); i <= Math.ceil(ke / LANGKAH); i++) if (sisa[i] < 1) return false; return true; }, u = (n: string) => giliran(`${hari}.${n}.keluar`);
  const pasang = (kunci: string, dari: number, ke: number, tujuan: Tujuan[], paksa = false) => { if (!paksa && !muat(dari, ke)) return false; for (let i = Math.floor(dari / LANGKAH); i <= Math.ceil(ke / LANGKAH); i++) sisa[i]--; a.push({ kunci, a: dari, b: ke, tujuan }); return true; };
  const cari = (kunci: string) => GILIRAN.find((d) => d.kunci === kunci && !libur.has(kunci)), lapangan = (d: DataGiliran) => [d.tujuan[0]];
  // lapangan dulu: datang satu per satu, pulangnya bersama-sama menjelang magrib
  const pagi = cari(mainPagi(hari)), sore = mainSore(hari).map(cari); if (pagi) pasang(pagi.kunci, 7.6 + u(pagi.kunci) * 0.3, 10.4, lapangan(pagi), true); sore.forEach((d, i) => d && pasang(d.kunci, 14.9 + i * 0.16 + u(d.kunci) * 0.1, 17.3 + i * 0.03, lapangan(d), true));
  const main = (n: string) => a.some((q) => q.kunci === n), hariIni = (d: DataGiliran, i: number) => (hari + i) % 2 === 0;
  const urut = GILIRAN.map((d, i) => ({ d, i })).filter(({ d }) => !libur.has(d.kunci) && !main(d.kunci) && (d.kunci !== 'Warsinah' || PENDENGAR.some((n) => !main(n) && !libur.has(n)))).sort((x, y) => +hariIni(y.d, y.i) - +hariIni(x.d, x.i) || +(x.d.sapa === 'anak') - +(y.d.sapa === 'anak') || u(x.d.kunci) - u(y.d.kunci));
  let banyak = 0; for (const { d, i } of urut) {
    if (banyak >= 11 || (!hariIni(d, i) && banyak >= 9) || (d.sapa === 'anak' && !hariIni(d, i))) continue; let dapat = false;
    for (const [dari, ke, lama] of d.waktu) for (let t = dari + u(d.kunci) * 0.25; t + lama <= ke + 0.26; t += 0.2) if (pasang(d.kunci, t, Math.min(ke, t + lama), d.sapa === 'anak' ? d.tujuan.slice(1) : d.tujuan)) { dapat = true; break; }
    if (!dapat) continue; banyak++;
    if (d.kunci === 'Warsinah') { const s = a[a.length - 1]; for (const n of PENDENGAR) if (!main(n) && !libur.has(n)) pasang(n, s.a + 0.12, s.b - 0.1, [DONGENG[n]]); }
  }
  ingat = { hari, libur, a }; return a;
}
const KOSONG: ReadonlySet<string> = new Set();
/** Giliran yang sedang berlangsung, atau null. */
export const sesiKini = (hari: number, jam: number, kunci: string, libur?: ReadonlySet<string>) => rencana(hari, libur).find((q) => q.kunci === kunci && jam >= q.a && jam < q.b) ?? null;
