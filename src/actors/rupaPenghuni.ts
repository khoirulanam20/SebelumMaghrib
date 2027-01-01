import type { Look } from './character';
import { WARGA, type WargaName } from './warga';
import { rupaGiliran } from './wargaGiliran';
import { giliran } from '../game/kabar';
import { PENJAGA_TEMPAT } from '../game/penjagaTempat';
import { TETANGGA } from '../game/tetanggaTempat';
import { orangDari, rumahDari } from '../game/warga';

// Tampilan setiap penghuni rumah. Yang sudah punya wajah di tempat lain memakai wajah yang sama; sisanya diturunkan dari namanya, jadi tidak pernah berganti.
const KULIT = [0xe9a470, 0xf6b98a, 0xd98f5c], HITAM = 0x33272a, COKELAT = 0x4a3734, UBAN = 0xa8a4a2;
const BAJU_IBU = [0xd98a9a, 0x6fae9f, 0xc98a4a, 0x8f86c0, 0x7fa6c8, 0xb86a5a], BAJU_BAPAK = [0x7f9fb8, 0xa88a5a, 0x6f8f6f, 0x8a6a6a, 0x5f7f96, 0xb5a078], BAJU_ANAK = [0xe0804a, 0x5fa8c8, 0xe2b93c, 0x7fb86a, 0xc8607a, 0x8a7ac8], BAWAH = [0x4b5578, 0x5a4a3a, 0x3f5f5a, 0x55525c, 0x6b4636], ALAS = [0x4a3a32, 0x3a3a44, 0x7a4f3a, 0x35508c];
/** Anak dan remaja perempuan; sisanya laki-laki. */
const PUTRI = new Set(['Alya', 'Tasya', 'Salsa', 'Putri', 'Zahra', 'Keisha', 'Wulan', 'Caca', 'Intan', 'Dinda', 'Syifa', 'Cinta', 'Mita', 'Lala', 'Tika', 'Rara', 'Angel']);
const LAMA: Record<string, WargaName> = { Ujang: 'penjualCilok', Karta: 'penjualGulali', Euis: 'penjualTelur', Asep: 'penjualEs', Parman: 'pakDe', Dadang: 'penjualSiomay', Suroso: 'pakrt', Yanto: 'yanto', 'Bu Tejo': 'buTejo', Rangga: 'rangga', Rizky: 'rizky', Nabila: 'nabila', Dafa: 'dafa' };
export function rupaPenghuni(nama: string): Look {
  const lama = rupaGiliran(nama) ?? WARGA[(LAMA[nama] ?? PENJAGA_TEMPAT.find((q) => q.kunci === nama)?.nama ?? TETANGGA.find((_, i) => orangDari(`Warga ${i}`)?.nama === nama)?.nama) as WargaName]; if (lama) return lama as Look;
  const o = orangDari(nama)!, acak = (apa: string) => giliran(`rupa ${nama} ${apa}`), ambil = <T>(a: readonly T[], apa: string) => a[Math.floor(acak(apa) * a.length)], kulit = KULIT[Math.floor(giliran(`kulit ${rumahDari(nama)?.no}`) * 3)], tua = o.umur >= 55, rambut = tua ? UBAN : acak('rambut') < 0.3 ? COKELAT : HITAM;
  const dasar = { skin: kulit, hair: rambut, pants: ambil(BAWAH, 'bawah'), feet: ambil(ALAS, 'alas') }, motif = ambil(['garis', 'kotak', undefined, 'nomor', 'bintang'] as const, 'motif');
  if (o.umur < 17) { const putri = PUTRI.has(nama), size = Math.min(1.1, 0.78 + (o.umur - 5) * 0.03), print = putri ? ambil(['bunga', 'bintang', undefined] as const, 'motif') : motif; return { ...dasar, shirt: ambil(BAJU_ANAK, 'baju'), style: putri ? ambil(['bob', 'kuncir'] as const, 'gaya') : ambil(['pendek', 'cepak'] as const, 'gaya'), skirt: putri, size, print, printColor: 0xf7f0dc, face: { lash: putri, mood: acak('mood') < 0.5 ? 'senang' : 'biasa' } }; }
  if (o.peran === 'ibu' || PUTRI.has(nama) || nama === 'Sarmi') { const gaya = tua ? 'kuncir' : ambil(['kerudung', 'kerudung', 'bob', 'kuncir'] as const, 'gaya'); return { ...dasar, shirt: ambil(BAJU_IBU, 'baju'), style: gaya, skirt: true, adult: true, sleeves: acak('lengan') < 0.5, veil: gaya === 'kerudung' ? ambil([0xf1e3c2, 0xd9e8c8, 0xf0c3c0, 0xcfdcea], 'kain') : undefined, print: ambil(['bunga', 'garis', undefined] as const, 'motif'), printColor: 0xf4e6d8, skirtPrint: 'batik', skirtColor: 0xd0a070, size: tua ? 0.94 : 0.97, face: { lash: true, lines: o.umur >= 45 } }; }
  return { ...dasar, shirt: ambil(BAJU_BAPAK, 'baju'), style: o.umur >= 45 ? 'cepak' : 'pendek', adult: true, sleeves: acak('lengan') < 0.4, print: ambil(['kotak', 'garis', undefined] as const, 'motif'), printColor: 0xe8e0d0, size: 0.98 + acak('tinggi') * 0.06, face: { moustache: o.umur >= 30 && acak('kumis') < 0.6, lines: o.umur >= 45 } };
}
