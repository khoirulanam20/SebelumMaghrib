// ?uji=performa: halaman sekali pakai untuk tes performa. Harus diimpor paling awal di main.ts dan tidak mengimpor apa pun,
// supaya penyimpanan sudah tertutup sebelum ada modul lain yang berjalan.
export const modeUji = new URLSearchParams(location.search).get('uji') === 'performa';

/** Acak yang selalu sama urutannya, supaya kampungnya serupa di tiap tes. */
export function ulangAcak(benih = 20001224) {
  Math.random = () => { benih = (benih + 0x6d2b79f5) | 0; let t = Math.imul(benih ^ (benih >>> 15), 1 | benih); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
if (modeUji) {
  // tidak ada satu pun yang boleh menulis ke penyimpanan pemain dari halaman ini: kaleng maupun setelan
  for (const n of ['setItem', 'removeItem', 'clear'] as const) Storage.prototype[n] = () => {};
  ulangAcak(); document.documentElement.classList.add('uji');
}
const pindah = (ubah: (q: URLSearchParams) => void) => { const u = new URL(location.href); ubah(u.searchParams); location.replace(u); };
/** Muat ulang halaman ke tes, dengan tingkat grafis yang sedang dipakai. */
export const bukaUji = (tingkat: string) => pindah((q) => { q.set('uji', 'performa'); q.set('tingkat', tingkat); });
/** Kembali ke game biasa. */
export const tutupUji = () => pindah((q) => { q.delete('uji'); q.delete('tingkat'); });
