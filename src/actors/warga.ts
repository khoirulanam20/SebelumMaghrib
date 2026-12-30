import type { Look } from './character';

// Tampilan semua warga. Udin dan Siti mengikuti lembar "Friends / NPC"; orang dewasa diturunkan dari gaya yang sama.
const SK = [0xe9a470, 0xf6b98a, 0xd98f5c], HITAM = 0x33272a, COKELAT = 0x4a3734;
const wanita = { lash: true }, bapak = { lines: true, moustache: true };

export const WARGA = {
  udin: { skin: SK[0], hair: HITAM, shirt: 0x38363c, pants: 0x6f86b5, style: 'cepak', extras: [{ part: 'topi_balik', color: 0x66719c, second: 0x3a4468 }], print: 'bintang', printColor: 0xf0b93a, shoes: true, feet: 0x3f5a8c, face: { smirk: true } },
  siti: { skin: SK[1], hair: HITAM, shirt: 0xf2b93c, pants: 0x4f719f, style: 'bob', skirt: true, extras: [{ part: 'bando', color: 0xf5cf4f }], shoes: true, feet: 0xd8573f, face: { mood: 'senang', lash: true } },
  ibu: { skin: SK[1], hair: COKELAT, shirt: 0xe39aa8, pants: 0x8a4f66, style: 'kerudung', skirt: true, adult: true, veil: 0xf0c3c0, skirtPrint: 'batik', skirtColor: 0xe6b9a0, feet: 0x7a4f3a, size: 0.97, face: wanita },
  warung: { skin: SK[0], hair: HITAM, shirt: 0xe88a3c, pants: 0x4f7f77, style: 'kuncir', skirt: true, adult: true, print: 'bunga', printColor: 0xfbe3b0, feet: 0xb5533c, size: 0.97, face: { lash: true, mood: 'biasa' } },
  pakrt: { skin: SK[2], hair: 0x8d8a8c, shirt: 0xefe2c4, pants: 0x5d4a40, style: 'cepak', adult: true, extras: [{ part: 'peci', color: 0x2c2a30 }], print: 'batik', printColor: 0x9a6a3c, feet: 0x5a3b2c, face: bapak },
  toko: { skin: SK[0], hair: HITAM, shirt: 0x3a74b8, pants: 0x3c4260, style: 'topi', adult: true, extras: [{ part: 'topi', color: 0xd8483a, second: 0xb03428 }], feet: 0x3a3030 },
  kiper: { skin: SK[2], hair: HITAM, shirt: 0x4fa362, pants: 0x3a4366, style: 'cepak', print: 'nomor', printColor: 0xf7f0dc, feet: 0x3a3a44 },
  anakRental: { skin: SK[1], hair: COKELAT, shirt: 0x5fae74, pants: 0x4a5a86, style: 'pendek', print: 'garis', printColor: 0xe9f0d2, feet: 0x3d63a6 },
  bapak: { skin: SK[0], hair: HITAM, shirt: 0x8fb0d8, pants: 0x55525c, style: 'pendek', adult: true, print: 'kotak', printColor: 0x5a7fb4, feet: 0x4a3a32, face: { moustache: true } },
  ibuPasar: { skin: SK[1], hair: COKELAT, shirt: 0x5fb3a2, pants: 0x35707a, style: 'kerudung', skirt: true, adult: true, veil: 0xf1e3c2, skirtPrint: 'bunga', skirtColor: 0x8fcabb, feet: 0x8a5a3c, size: 0.96, face: wanita },
  anakBola: { skin: SK[2], hair: HITAM, shirt: 0xf0bd45, pants: 0xb5402f, style: 'topi', extras: [{ part: 'topi', color: 0xc8402f, second: 0x9c2f22 }], feet: 0x35508c },
  orangKota: { skin: SK[0], hair: HITAM, shirt: 0xf4efe6, pants: 0x414862, style: 'pendek', adult: true, feet: 0x3a2f2c },
  ibuKota: { skin: SK[1], hair: 0x5b3a2a, shirt: 0xe88aa8, pants: 0x55629a, style: 'bob', skirt: true, adult: true, feet: 0xb5533c, size: 0.97, face: wanita },
} satisfies Record<string, Look>;
export type WargaName = keyof typeof WARGA;

/** Pengendara motor di jalan desa, dirakit dengan cara yang sama seperti warga. `bonceng` duduk di belakangnya. */
export const PENGENDARA: { look: Look; helm: number; bonceng?: { look: Look; helm: number } }[] = [
  { look: { skin: SK[0], hair: HITAM, shirt: 0x4c8a68, pants: 0x4b5578, style: 'cepak', adult: true, sleeves: true, feet: 0x4a3a32, face: { moustache: true } }, helm: 0xe9e2d0 },
  { look: { skin: SK[2], hair: HITAM, shirt: 0xb0503f, pants: 0x46506e, style: 'cepak', adult: true, sleeves: true, feet: 0x3a3030 }, helm: 0x2f4470,
    bonceng: { look: { skin: SK[1], hair: COKELAT, shirt: 0xe39aa8, pants: 0x55629a, style: 'cepak', adult: true, print: 'bunga', printColor: 0xfbe3d8, feet: 0xb5533c, size: 0.96, face: wanita }, helm: 0xf0c9c4 } },
  { look: { skin: SK[1], hair: HITAM, shirt: 0xd9a441, pants: 0x55525c, style: 'cepak', adult: true, print: 'kotak', printColor: 0x9a6a3c, feet: 0x3a3a44, face: { mood: 'senang' } }, helm: 0xb23a32 },
  { look: { skin: SK[0], hair: 0x8d8a8c, shirt: 0xefe2c4, pants: 0x5d4a40, style: 'cepak', adult: true, print: 'batik', printColor: 0x9a6a3c, feet: 0x5a3b2c, face: bapak }, helm: 0x33363c },
];
