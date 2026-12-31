import type { Look } from './character';

// Tampilan semua warga. Orang dewasa diturunkan dari gaya yang sama dengan anak-anak.
const SK = [0xe9a470, 0xf6b98a, 0xd98f5c], HITAM = 0x33272a, COKELAT = 0x4a3734;
const wanita = { lash: true }, bapak = { lines: true, moustache: true };

export const WARGA = {
  // tokoh cerita
  mbah: { skin: SK[0], hair: 0xcfcac6, shirt: 0x7f9f86, pants: 0x6b4636, style: 'kuncir', skirt: true, adult: true, sleeves: true, print: 'bunga', printColor: 0xdfe8cf, skirtPrint: 'batik', skirtColor: 0xd9b48a, feet: 0x5a3b2c, size: 0.92, face: { lines: true, mood: 'senang' } },
  rangga: { skin: SK[2], hair: 0x2b2124, shirt: 0xb83a30, pants: 0x3a4366, style: 'pendek', print: 'nomor', printColor: 0xf7f0dc, feet: 0x2f6fc4, feet2: 0xf0b93a, size: 1.1, face: { smirk: true } },
  rizky: { skin: SK[1], hair: HITAM, shirt: 0x6fb0d8, pants: 0xb58a55, style: 'cepak', print: 'garis', printColor: 0xeaf4fa, feet: 0x4a8a5c, size: 0.96 },
  nabila: { skin: SK[1], hair: HITAM, shirt: 0xf2b93c, pants: 0x4f719f, style: 'bob', skirt: true, extras: [{ part: 'bando', color: 0xd8573f }], shoes: true, feet: 0xd8573f, face: { lash: true } },
  dafa: { skin: SK[0], hair: HITAM, shirt: 0x38363c, pants: 0x6f8f5f, style: 'cepak', extras: [{ part: 'topi_balik', color: 0xe08a2c, second: 0xb5641a }], print: 'bintang', printColor: 0xf0b93a, feet: 0x3a3a44, size: 0.92, face: { mood: 'senang', smirk: true } },
  yanto: { skin: SK[2], hair: HITAM, shirt: 0x3f7a6a, pants: 0x4b5578, style: 'pendek', adult: true, sleeves: true, print: 'kotak', printColor: 0x9fd0b8, feet: 0x4a3a32, face: { moustache: true, mood: 'senang' } },
  // warga lain
  kernet: { skin: SK[2], hair: HITAM, shirt: 0xd9a441, pants: 0x46506e, style: 'topi', adult: true, extras: [{ part: 'topi', color: 0x3a74b8, second: 0x2b5a92 }], feet: 0x3a3030, face: { mood: 'senang' } },
  anakKecil: { skin: SK[0], hair: HITAM, shirt: 0x9fcf6a, pants: 0x8a5a3c, style: 'pendek', feet: 0xb5402f, size: 0.8, face: { mood: 'senang' } },
  ibu: { skin: SK[1], hair: COKELAT, shirt: 0xe39aa8, pants: 0x8a4f66, style: 'kerudung', skirt: true, adult: true, veil: 0xf0c3c0, skirtPrint: 'batik', skirtColor: 0xe6b9a0, feet: 0x7a4f3a, size: 0.97, face: wanita },
  pakrt: { skin: SK[2], hair: 0x8d8a8c, shirt: 0xefe2c4, pants: 0x5d4a40, style: 'cepak', adult: true, extras: [{ part: 'peci', color: 0x2c2a30 }], print: 'batik', printColor: 0x9a6a3c, feet: 0x5a3b2c, face: bapak },
  ikan: { skin: SK[2], hair: HITAM, shirt: 0x5f7f96, pants: 0x3c4260, style: 'cepak', adult: true, print: 'garis', printColor: 0xdfe9ee, feet: 0x3a3030, size: 1.02, face: { moustache: true, mood: 'senang' } },
  toko: { skin: SK[0], hair: HITAM, shirt: 0x3a74b8, pants: 0x3c4260, style: 'topi', adult: true, extras: [{ part: 'topi', color: 0xd8483a, second: 0xb03428 }], feet: 0x3a3030 },
  kiper: { skin: SK[2], hair: HITAM, shirt: 0x4fa362, pants: 0x3a4366, style: 'cepak', print: 'nomor', printColor: 0xf7f0dc, feet: 0x3a3a44 },
  anakRental: { skin: SK[1], hair: COKELAT, shirt: 0x5fae74, pants: 0x4a5a86, style: 'pendek', print: 'garis', printColor: 0xe9f0d2, feet: 0x3d63a6 },
  bapak: { skin: SK[0], hair: HITAM, shirt: 0x8fb0d8, pants: 0x55525c, style: 'pendek', adult: true, print: 'kotak', printColor: 0x5a7fb4, feet: 0x4a3a32, face: { moustache: true } },
  /** Penghuni rumah di gang tembus: bajunya sudah luntur. */
  buTejo: { skin: SK[2], hair: 0x3a2b2a, shirt: 0xa8957c, pants: 0x5a5f6e, style: 'kuncir', skirt: true, adult: true, print: 'bunga', printColor: 0xc4b49c, feet: 0x6f6257, size: 0.96, face: { lash: true, lines: true } },
  ibuPasar: { skin: SK[1], hair: COKELAT, shirt: 0x5fb3a2, pants: 0x35707a, style: 'kerudung', skirt: true, adult: true, veil: 0xf1e3c2, skirtPrint: 'bunga', skirtColor: 0x8fcabb, feet: 0x8a5a3c, size: 0.96, face: wanita },
  /** Anak kecil di pinggir lapangan, kiper tim Farel. */
  kiperKecil: { skin: SK[1], hair: COKELAT, shirt: 0xd0503f, pants: 0x35508c, style: 'pendek', print: 'nomor', printColor: 0xf7f0dc, feet: 0x3a3a44, size: 0.86, face: { mood: 'senang' } },
  anakBola: { skin: SK[2], hair: HITAM, shirt: 0xf0bd45, pants: 0xb5402f, style: 'topi', extras: [{ part: 'topi', color: 0xc8402f, second: 0x9c2f22 }], feet: 0x35508c },
  orangKota: { skin: SK[0], hair: HITAM, shirt: 0xf4efe6, pants: 0x414862, style: 'pendek', adult: true, feet: 0x3a2f2c },
  ibuKota: { skin: SK[1], hair: 0x5b3a2a, shirt: 0xe88aa8, pants: 0x55629a, style: 'bob', skirt: true, adult: true, feet: 0xb5533c, size: 0.97, face: wanita },
  // penjual jajanan (game/jajan.ts)
  penjualCilok: { skin: SK[2], hair: HITAM, shirt: 0xc8593a, pants: 0x4b5578, style: 'topi', adult: true, extras: [{ part: 'topi', color: 0x2f6fb0, second: 0x24548a }], print: 'garis', printColor: 0xf3dcc0, feet: 0x4a3a32, face: { mood: 'senang' } },
  pakDe: { skin: SK[0], hair: 0x8d8a8c, shirt: 0xf4efe6, pants: 0x3c4260, style: 'cepak', adult: true, extras: [{ part: 'peci', color: 0x2c2a30 }], feet: 0x4a3a32, size: 1.02, face: { lines: true, moustache: true, mood: 'senang' } },
  penjualTelur: { skin: SK[1], hair: COKELAT, shirt: 0xd8793a, pants: 0x6b4636, style: 'kerudung', skirt: true, adult: true, veil: 0xf2d37a, skirtPrint: 'batik', skirtColor: 0xc49a6a, feet: 0x7a4f3a, size: 0.96, face: wanita },
  penjualGulali: { skin: SK[2], hair: 0xb5b0ae, shirt: 0x7fb7a8, pants: 0x6b5a48, style: 'topi', adult: true, extras: [{ part: 'topi', color: 0xd9b45c, second: 0xa87f45 }], sleeves: true, feet: 0x5a3b2c, size: 0.96, face: bapak },
  penjualEs: { skin: SK[2], hair: HITAM, shirt: 0xf2d25a, pants: 0x55629a, style: 'topi', adult: true, extras: [{ part: 'topi', color: 0x2fa88f, second: 0x1f7f6c }], feet: 0xb5402f, size: 0.98, face: { mood: 'senang' } },
  penjualSiomay: { skin: SK[0], hair: HITAM, shirt: 0x6fae7f, pants: 0x46506e, style: 'pendek', adult: true, print: 'kotak', printColor: 0xe4f0d8, feet: 0x3a3030, face: { smirk: true } },
  penjualEsKrim: { skin: SK[1], hair: HITAM, shirt: 0xf4efe6, pants: 0x3a5a8c, style: 'topi', adult: true, extras: [{ part: 'topi', color: 0xf4efe6, second: 0xe5678c }], feet: 0x3a3030, face: { mood: 'senang' } },
  // penjaga tempat di kampung (game/penjagaTempat.ts)
  bidan: { skin: SK[1], hair: COKELAT, shirt: 0xf7f8f4, pants: 0xf0f2ee, style: 'kerudung', skirt: true, adult: true, veil: 0xf7f8f4, skirtColor: 0xf0f2ee, feet: 0x3a3a44, size: 0.97, face: wanita },
  buRatna: { skin: SK[1], hair: HITAM, shirt: 0x3f8f6a, pants: 0x2f4f4a, style: 'bob', skirt: true, adult: true, sleeves: true, print: 'garis', printColor: 0xd9efdc, feet: 0x4a3a32, size: 0.97, face: { lash: true, lines: true } },
  fajar: { skin: SK[0], hair: HITAM, shirt: 0x4a4f5e, pants: 0x8a7a5c, style: 'pendek', adult: true, print: 'garis', printColor: 0xe08a2c, feet: 0x2f6fc4, size: 0.98 },
  hadi: { skin: SK[1], hair: 0x6f6a6c, shirt: 0xc9b27a, pants: 0x3c4260, style: 'cepak', adult: true, print: 'kotak', printColor: 0x8a6a3c, feet: 0x3a3030, size: 1.03, face: bapak },
  edi: { skin: SK[2], hair: HITAM, shirt: 0x7d8f5a, pants: 0x4a4438, style: 'topi', adult: true, extras: [{ part: 'topi', color: 0x58763a, second: 0x3d5226 }], feet: 0x3a3030, face: { moustache: true } },
  arif: { skin: SK[1], hair: HITAM, shirt: 0xdfe6ee, pants: 0x414862, style: 'pendek', adult: true, sleeves: true, feet: 0x3a2f2c, face: { lines: true } },
  eko: { skin: SK[2], hair: 0x2b2124, shirt: 0xd9573f, pants: 0x46506e, style: 'pendek', adult: true, feet: 0x4a8a5c, size: 1.06, face: { smirk: true, mood: 'senang' } },
  wagiman: { skin: SK[0], hair: 0x8d8a8c, shirt: 0xb5a068, pants: 0x6b5a3c, style: 'pendek', adult: true, sleeves: true, feet: 0x3a2f2c, size: 1.01, face: bapak },
  hasan: { skin: SK[1], hair: HITAM, shirt: 0xf4f1e6, pants: 0x3f6f58, style: 'cepak', adult: true, sleeves: true, extras: [{ part: 'peci', color: 0xf4f1e6 }], feet: 0x5a3b2c, face: { lines: true, mood: 'senang' } },
  kosim: { skin: SK[2], hair: 0xcfcac6, shirt: 0x8fae9a, pants: 0x55525c, style: 'cepak', adult: true, extras: [{ part: 'peci', color: 0x2c2a30 }], print: 'garis', printColor: 0xe6efe2, feet: 0x5a3b2c, size: 0.95, face: bapak },
  wahyu: { skin: SK[1], hair: HITAM, shirt: 0x5a6fb0, pants: 0x33363c, style: 'pendek', adult: true, print: 'bintang', printColor: 0xf0d25a, feet: 0x3a3a44, size: 0.96, face: { smirk: true } },
} satisfies Record<string, Look>;
export type WargaName = keyof typeof WARGA;
/** Bapak Rizky, petani yang menebang bambu. Hanya muncul kalau dipanggil. */
export const SUPRI: Look = { skin: SK[2], hair: 0x4a4246, shirt: 0x6f7f8f, pants: 0x5a4a3a, style: 'topi', adult: true, sleeves: true, extras: [{ part: 'topi', color: 0xc9a56a, second: 0x8f6f3e }], print: 'garis', printColor: 0xc3cdd6, feet: 0x4a3a32, size: 1.02, face: bapak };

/** Pengendara motor di jalan desa, dirakit dengan cara yang sama seperti warga. `bonceng` duduk di belakangnya. */
export interface Pengendara { look: Look; helm: number; bonceng?: { look: Look; helm: number } }
export const PENGENDARA: Pengendara[] = [
  { look: { skin: SK[0], hair: HITAM, shirt: 0x4c8a68, pants: 0x4b5578, style: 'cepak', adult: true, sleeves: true, feet: 0x4a3a32, face: { moustache: true } }, helm: 0xe9e2d0 },
  { look: { skin: SK[2], hair: HITAM, shirt: 0xb0503f, pants: 0x46506e, style: 'cepak', adult: true, sleeves: true, feet: 0x3a3030 }, helm: 0x2f4470,
    bonceng: { look: { skin: SK[1], hair: COKELAT, shirt: 0xe39aa8, pants: 0x55629a, style: 'cepak', adult: true, print: 'bunga', printColor: 0xfbe3d8, feet: 0xb5533c, size: 0.96, face: wanita }, helm: 0xf0c9c4 } },
  { look: { skin: SK[1], hair: HITAM, shirt: 0xd9a441, pants: 0x55525c, style: 'cepak', adult: true, print: 'kotak', printColor: 0x9a6a3c, feet: 0x3a3a44, face: { mood: 'senang' } }, helm: 0xb23a32 },
  { look: { skin: SK[0], hair: 0x8d8a8c, shirt: 0xefe2c4, pants: 0x5d4a40, style: 'cepak', adult: true, print: 'batik', printColor: 0x9a6a3c, feet: 0x5a3b2c, face: bapak }, helm: 0x33363c },
];
