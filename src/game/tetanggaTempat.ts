import type { NamaKlip } from '../actors/gerak';
import type { WARGA } from '../actors/warga';
import type { NamaGiliran } from '../actors/wargaGiliran';
import { GEROBAK, type NamaJajan } from '../world/gerobak';
import { FIELD, HOUSES, PLACES, PUSAT, TEMPAT, diTapak, jalur, padaJalan, type P2 } from '../world/layout';
import { JAM } from './hari';
import { LETAK, hadap, type Tempat } from './tokoh';

// Rumah, jam keluar, dan tujuan tiap warga biasa.
export interface Tujuan {
  nama: string; di: Tempat; klip: NamaKlip[]; /** Hanya di antara jam ini. */ jam?: [number, number]; /** Selama jamnya, ia selalu ke sini. */ pasti?: boolean;
  /** Makin besar makin sering dipilih; yang lebih dari 1 boleh dipilih lagi tanpa pergi dulu. */ bobot?: number; warung?: boolean; /** Menyapu dengan sapu lidi. */ sapu?: boolean; /** Tempat jaganya: selama bertugas ia berpindah-pindah di antara yang bertanda ini. */ kerja?: boolean; /** Masuk dan keluarnya lewat titik ini: celah pagar di depan rumah. */ lewat?: P2;
  /** Alat yang dibawanya dipakai di sini; `ambil` dan `taruh` untuk bambu di tumpukan. */ pakai?: boolean | 'ambil' | 'taruh'; /** Lamanya di sini (detik). */ tahan?: number; /** Hanya di hari yang memenuhi ini. */ hari?: (hari: number) => boolean; /** Selama penjual di gerobak ini ada. */ jajan?: NamaJajan;
}
export interface DataWarga { nama: keyof typeof WARGA | NamaGiliran; sapa: 'ibu' | 'bapak' | 'anak'; /** Nomor di HOUSES. */ rumah: number; keluar: number; pulang: number; tujuan: Tujuan[]; /** Nama orangnya, untuk yang di luar tujuh warga lama. */ kunci?: string }
type Letak = { x: number; z: number; rot: number };
/** Berdiri di (u, v) sebuah bangunan, menghadap (ku, kv). */
export const di = (t: Letak, u: number, v: number, ku: number, kv: number): Tempat => hadap(diTapak(t, u, v), diTapak(t, ku, kv));
const { warung: W, rental: R, musala: M, pos: P } = TEMPAT, H = HOUSES, L = PLACES.lapangan, dagang: [number, number] = [JAM.bangun + 0.5, JAM.magrib - 0.4];
/** Letak pintu dari tengah rumahnya: di rumah bertingkat agak ke kanan (rumahHidup.ts). */
export const sumbuPintu = (i: number) => (H[i].kind === 'rumah_c' ? 0.75 : 0);
/** Titik di depan pintu rumah, ambang pintunya di teras, dan letak orang yang sudah di balik gambar ruangannya. */
export const depan = (i: number) => diTapak(H[i], 0, H[i].d / 2 + 0.9), ambang = (i: number) => diTapak(H[i], sumbuPintu(i), 1.65), dalamPintu = (i: number) => diTapak(H[i], sumbuPintu(i), 0.78);
export const beli = (u: number, v: number, jam?: [number, number]): Tujuan => ({ nama: 'warung', di: di(W, u, v, 0.3, 0.6), klip: ['tunjuk', 'bicaraA', 'angguk', 'hitungUang', 'bicaraB', 'terima'], warung: true, jam });
export const jajan = (n: NamaJajan, u: number, jam = dagang): Tujuan => ({ nama: 'jajan', jajan: n, di: di(GEROBAK[n], u, 1.5, u * 0.4, 0), klip: ['tunjuk', 'angguk', 'terima', 'amati'], jam });
const pompa = (i: number, jam?: [number, number]): Tujuan => ({ nama: 'pompa', di: di(H[i], -4.9, -0.45, -5.2, -1.6), klip: ['pungut', 'jongkok', 'pungut', 'pinggang'], jam });
const sapu = (i: number, u: number, jam?: [number, number]): Tujuan => ({ nama: 'sapu', di: di(H[i], u, H[i].d / 2 + 0.95, 0, H[i].d / 2 + 0.7), klip: [], sapu: true, jam, lewat: depan(i) });
export const halaman = (i: number, u: number, klip: NamaKlip[], jam?: [number, number]): Tujuan => ({ nama: 'halaman', di: di(H[i], u, H[i].d / 2 + 0.95, u * 0.6, H[i].d / 2 + 6), klip, jam, lewat: depan(i) });
const kebon = (s: number, sisi: number, keluar: number): Tempat => { const j = jalur('kebon'); return hadap(padaJalan(j, s, sisi) as P2, padaJalan(j, s + 0.3, keluar)); };
export const titik = (x: number, z: number, ke: P2 = L): Tempat => hadap({ x, z }, ke);

/** Mulut jalan ke lapangan. Lapangan tidak punya jalan di dalamnya, jadi yang keluar masuk lewat sini. */
export const GERBANG: P2 = { x: -19.6, z: 31 };
export const diLapangan = (p: P2) => Math.abs(p.x - FIELD.x) < FIELD.hw + 2 && Math.abs(p.z - FIELD.z) < FIELD.hd;
/** Perhentian berikutnya dari `a` ke `b`: `b` sendiri, gerbang lapangan, atau titik di tengah lapangan. */
export function perhentian(a: P2, b: P2): P2 {
  const dalam = diLapangan(a), masuk = diLapangan(b), k = dalam !== masuk && Math.hypot(a.x - GERBANG.x, a.z - GERBANG.z) > 1.5 ? GERBANG : b, l = Math.hypot(k.x - a.x, k.z - a.z);
  return dalam && (masuk || k !== b) && l > 29 ? { x: a.x + ((k.x - a.x) * 28) / l, z: a.z + ((k.z - a.z) * 28) / l } : k; // rutePindah hanya memakai garis lurus di bawah 30 m
}

// ---------- siapa yang main bola hari ini ----------
/** Ilham dan Zaki selalu di lapangan. Yang lain bergantian: satu di pagi hari, dua sampai tiga di sore hari. Yang di TETANGGA memakai nama tampilannya. */
const PEMAIN = ['Kevin', 'anakRental', 'Davin', 'Adit', 'anakKecil', 'Reza', 'Kevin', 'Iqbal', 'Davin', 'Nanda', 'Adit', 'anakRental', 'Reza', 'anakKecil'], PAGI = ['anakKecil', 'Reza', 'anakKecil', 'Kevin', 'anakKecil', 'Nanda'];
export const mainPagi = (hari: number) => PAGI[hari % PAGI.length];
export function mainSore(hari: number): string[] { const n = hari % 2 ? 3 : 2, a: string[] = []; for (let i = Math.ceil(hari * 2.5); a.length < n; i++) { const q = PEMAIN[i % PEMAIN.length]; if (!a.includes(q)) a.push(q); } return a; }

/** Urutannya dipakai kabar (`Warga 0` dan seterusnya) yang tersimpan di kaleng, jadi jangan ditukar. */
export const TETANGGA: DataWarga[] = [
  { nama: 'anakRental', sapa: 'anak', rumah: 16, keluar: 6.6, pulang: 17.2, tujuan: [
    { nama: 'rental', di: { ...diTapak(R, 2.2, 4.3), yaw: R.rot + 0.3 }, klip: ['pinggang', 'garuk', 'siul', 'lipatTangan'], bobot: 2 },
    { nama: 'nonton gim', di: di(R, 0.5, 2.9, 0, -2), klip: ['intip', 'sorak', 'lipatTangan', 'tertawa', 'tunjuk'], bobot: 3, jam: [8, 24] },
    { nama: 'lapangan', di: titik(-14, 45), klip: ['tiruTendang', 'pinggang', 'sorak'], bobot: 6, jam: [15.3, 16.9], hari: (h) => mainSore(h).includes('anakRental') },
    beli(-2.9, 3), jajan('cilok', 0.8), halaman(16, 1.6, ['menguap', 'garuk', 'jongkok'])] },
  { nama: 'bapak', sapa: 'bapak', rumah: 3, keluar: 5.5, pulang: 18.35, tujuan: [
    { nama: 'musala', di: di(M, -0.7, 6.1, -0.4, 0), klip: ['tunduk', 'terima', 'tunduk', 'angguk'], jam: [17.2, 18.35], pasti: true },
    { nama: 'musala', di: di(M, 0.5, 6.3, 0.2, 0), klip: ['tunduk', 'terima', 'angguk'], jam: [11.7, 12.3], pasti: true },
    { nama: 'pos', di: hadap(diTapak(P, -1.1, 3.1), LETAK.pos), klip: ['bicaraA', 'angguk', 'bicaraC', 'lipatTangan', 'tertawa'], jam: [15.2, 17], bobot: 3 },
    beli(-1.8, 5), pompa(3, [5.5, 9]), halaman(3, 1.7, ['pinggang', 'menguap', 'lipatTangan', 'silau']),
    { nama: 'kebun', di: kebon(103, 1.7, 4), klip: ['pungut', 'jongkok', 'pinggang', 'pungut'], jam: [7, 16.5] }] },
  { nama: 'ibuPasar', sapa: 'ibu', rumah: 17, keluar: 5.65, pulang: 17.35, tujuan: [
    sapu(17, 1.7, [5.6, 9]), beli(2.4, 4.6), halaman(17, -1.6, ['pinggang', 'silau', 'lipatTangan']), jajan('cilok', -0.85),
    { nama: 'mengobrol', di: di(H[25], 0.3, 4.1, 1.6, 4), klip: ['bicaraA', 'angguk', 'tertawa', 'bicaraC'], jam: [15.2, 16], pasti: true, lewat: depan(25) },
    { nama: 'kebun', di: kebon(26, 1.7, 4), klip: ['pungut', 'jongkok', 'pungut', 'silau'], jam: [7, 16.5] }] },
  { nama: 'anakBola', sapa: 'anak', rumah: 38, keluar: 6.3, pulang: 17.4, tujuan: [
    { nama: 'lapangan', di: titik(-30.6, 42.2), klip: ['tendang', 'pinggang', 'sorak', 'tunjuk', 'tiruTendang'], bobot: 4 },
    { nama: 'lapangan', di: titik(-44, 38.5), klip: ['lambai', 'sorak', 'terengah', 'tendang'], bobot: 3 },
    { nama: 'lapangan', di: titik(-27, 56, { x: -30, z: 47 }), klip: ['tiruTendang', 'garuk', 'siul', 'tendang'], bobot: 2 },
    jajan('esLilin', 0.55), beli(-1.4, 4.3, [6.9, 7.5])] },
  { nama: 'kiperKecil', sapa: 'anak', rumah: 37, keluar: 6.8, pulang: 17.3, tujuan: [
    { nama: 'pinggir lapangan', di: LETAK.kiperKecil, klip: ['sorak', 'tertawa', 'tunjuk', 'pinggang', 'lambai'], bobot: 8 },
    jajan('esLilin', -0.65), halaman(37, 1.5, ['jongkok', 'pungut', 'garuk'], [6.8, 9])] },
  { nama: 'ibu', sapa: 'ibu', rumah: 25, keluar: 5.85, pulang: 17.5, tujuan: [
    sapu(25, -1.6), beli(-2.1, 3.8), pompa(25, [5.8, 11]),
    { nama: 'mengobrol', di: di(H[25], 1.6, 4, 0.3, 4.1), klip: ['bicaraB', 'angguk', 'tertawa', 'bicaraA'], jam: [15.2, 16], pasti: true, lewat: depan(25) },
    { nama: 'puskesmas', di: di(PUSAT.puskesmas, 1.4, 4.7, 0, 0), klip: ['lipatTangan', 'angguk', 'silau'], jam: [8, 14] }] },
  { nama: 'anakKecil', sapa: 'anak', rumah: 6, keluar: 7, pulang: 17.1, tujuan: [
    { nama: 'lapangan', di: titik(-13, 53), klip: ['sorak', 'tiruTendang', 'tertawa'], bobot: 5, jam: [8, 10.5], hari: (h) => mainPagi(h) === 'anakKecil' }, { nama: 'lapangan', di: titik(-12, 52), klip: ['sorak', 'tiruTendang', 'tertawa'], bobot: 5, jam: [15.6, 16.8], hari: (h) => mainSore(h).includes('anakKecil') },
    halaman(6, 1.5, ['jongkok', 'pungut', 'jongkok', 'sorak']), beli(-3.6, 4.4), jajan('cilok', 0),
    { nama: 'nonton gim', di: di(R, -0.5, 3.9, 0, -2), klip: ['intip', 'sorak', 'tertawa'], jam: [9, 16.8] }] },
];
