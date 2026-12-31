import type { Look } from './character';
import { SUPRI, WARGA } from './warga';

// Tampilan warga yang keluar rumah bergiliran (game/giliranWarga.ts). Dipakai juga oleh pembeli di warung dan pemberi pekerjaan, supaya orang yang sama selalu berwajah sama.
const SK = [0xe9a470, 0xf6b98a, 0xd98f5c], HITAM = 0x33272a, COKELAT = 0x4a3734, UBAN = 0x8d8a8c;
const tua = { lash: true, lines: true }, bapak = { lines: true, moustache: true }, caping = { part: 'topi', color: 0xd9bb7a, second: 0xb08e4f };
export const RUPA_GILIRAN = {
  // petani dan yang bekerja pagi
  Tukiman: { skin: SK[2], hair: HITAM, shirt: 0x8a5a3c, pants: 0x4a4438, style: 'topi', adult: true, sleeves: true, extras: [caping], print: 'kotak', printColor: 0xc99a6a, feet: 0x4a3a32, face: { moustache: true, mood: 'biasa' } },
  Supri: SUPRI,
  Teguh: { skin: SK[2], hair: HITAM, shirt: 0x5f8f7a, pants: 0x55525c, style: 'topi', adult: true, sleeves: true, extras: [{ part: 'topi', color: 0xe4cf9a, second: 0xb89a5c }], feet: 0x3a3030, size: 0.99, face: { mood: 'senang' } },
  Painem: { skin: SK[0], hair: COKELAT, shirt: 0x9a4a5c, pants: 0x5a3a2c, style: 'kuncir', skirt: true, adult: true, sleeves: true, print: 'bunga', printColor: 0xf2cdb8, skirtPrint: 'batik', skirtColor: 0xd9a860, feet: 0x6b4a35, size: 0.95, face: tua },
  Wartini: { ...WARGA.ibu, shirt: 0xd9a441, veil: 0x7a4a3a, skirtColor: 0x9a6a4a },
  Heru: { skin: SK[1], hair: HITAM, shirt: 0x9fb6c8, pants: 0x414862, style: 'pendek', adult: true, feet: 0x3a2f2c, size: 1.01, face: { mood: 'senang' } },
  Marto: { skin: SK[2], hair: 0xb5b0ae, shirt: 0x5c6470, pants: 0x4a4438, style: 'cepak', adult: true, sleeves: true, extras: [{ part: 'peci', color: 0x2c2a30 }], feet: 0x4a3a32, size: 0.98, face: bapak },
  // siang di teras, halaman, dan kebun
  Lastri: { skin: SK[1], hair: COKELAT, shirt: 0x8f7fc0, pants: 0x4f4a7a, style: 'bob', skirt: true, adult: true, print: 'garis', printColor: 0xe2dcf2, feet: 0x7a4f3a, size: 0.96, face: tua },
  Bambang: { ...WARGA.bapak, shirt: 0xc98a4a, pants: 0x4a4038, printColor: 0x8a5a2c },
  Endang: { ...WARGA.ibu, shirt: 0x7fb8d8, veil: 0xf4efe6, skirtColor: 0x5a7fa8 },
  Rohmat: { skin: SK[0], hair: UBAN, shirt: 0xa8b070, pants: 0x5a4a3a, style: 'topi', adult: true, extras: [caping], feet: 0x5a3b2c, size: 0.98, face: bapak },
  Tarno: { skin: SK[2], hair: 0x4a4246, shirt: 0xb0605a, pants: 0x55525c, style: 'topi', adult: true, sleeves: true, extras: [{ part: 'topi', color: 0x6b7a4a, second: 0x4a5632 }], print: 'garis', printColor: 0xe6c0a8, feet: 0x3a3030, face: { lines: true } },
  Warno: { skin: SK[2], hair: UBAN, shirt: 0x4f6f8a, pants: 0x3c4260, style: 'cepak', adult: true, sleeves: true, feet: 0x3a3a44, size: 1.02, face: bapak },
  // sore
  Sukesi: { skin: SK[1], hair: COKELAT, shirt: 0x6fae7f, pants: 0x3f6f58, style: 'kerudung', skirt: true, adult: true, veil: 0xd9e8c8, skirtPrint: 'bunga', skirtColor: 0x8fc0a0, feet: 0x7a4f3a, size: 0.96, face: tua },
  Warsinah: { skin: SK[0], hair: 0xb5b0ae, shirt: 0xc07a9a, pants: 0x6b4636, style: 'kuncir', skirt: true, adult: true, sleeves: true, print: 'batik', printColor: 0xf0d8e2, skirtPrint: 'batik', skirtColor: 0xc49a6a, feet: 0x5a3b2c, size: 0.93, face: { lash: true, lines: true, mood: 'senang' } },
  Hartati: { skin: SK[1], hair: COKELAT, shirt: 0xc8503f, pants: 0x7a3a3c, style: 'kerudung', skirt: true, adult: true, veil: 0xf4dcc0, print: 'bunga', printColor: 0xf6d0b0, skirtPrint: 'batik', skirtColor: 0xd99a70, feet: 0x6b3a2c, size: 0.98, face: { lash: true, mood: 'senang' } },
  Rusdi: WARGA.ikan,
  // anak-anak
  Nanda: { ...WARGA.anakKecil, shirt: 0xe0703a, pants: 0x3a5a8c, size: 0.92 },
  Reza: { skin: SK[1], hair: HITAM, shirt: 0x58a8b8, pants: 0x6b5a3c, style: 'cepak', print: 'garis', printColor: 0xe6f4f4, feet: 0x3d63a6, size: 0.88, face: { mood: 'senang' } },
  Adit: { skin: SK[2], hair: HITAM, shirt: 0xe9e2d0, pants: 0x3f6f58, style: 'pendek', print: 'nomor', printColor: 0x3f6f58, feet: 0x4a3a32, size: 0.98 },
  Davin: { skin: SK[0], hair: 0x2b2124, shirt: 0x7a3a8a, pants: 0x33363c, style: 'pendek', print: 'nomor', printColor: 0xf2d25a, feet: 0xb5402f, size: 1.03, face: { smirk: true } },
  Iqbal: { skin: SK[2], hair: HITAM, shirt: 0xd8d0b8, pants: 0xa8402f, style: 'cepak', print: 'garis', printColor: 0xa8402f, feet: 0x2f6fc4, size: 1.06 },
  Kevin: { skin: SK[1], hair: COKELAT, shirt: 0xf2c23c, pants: 0x4a5a86, style: 'topi', extras: [{ part: 'topi_balik', color: 0x3f8fd8, second: 0x2c6aa8 }], print: 'bintang', printColor: 0xc8402f, feet: 0x3a3a44, size: 0.82, face: { smirk: true, mood: 'senang' } },
} satisfies Record<string, Look>;
export type NamaGiliran = keyof typeof RUPA_GILIRAN;
export const rupaGiliran = (nama: string): Look | undefined => (RUPA_GILIRAN as Record<string, Look>)[nama];
