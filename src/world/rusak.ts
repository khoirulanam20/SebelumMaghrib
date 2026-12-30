// Kerusakan jalan aspal: letak lubang dan zebra cross. Murni hitungan, tanpa Three.js.
// world/aspal.ts melukisnya, layout.ts memakainya untuk tinggi pijakan, jadi roda sepeda turun di lubang yang terlihat.
/** Jalan disusun dari ubin sepanjang 14 m. Ada 8 lukisan ubin, dan tiap ubin boleh dicerminkan, jadi polanya tidak terlihat berulang. */
export const UBIN = 14, RAGAM = 8;
/** Letak di dalam ubin: `u` dari garis tengah jalan, `s` dari awal ubin. `air` = tergenang. */
export interface Lubang { u: number; s: number; r: number; pipih: number; air?: boolean }
export const LUBANG: Lubang[][] = [
  [{ u: 1.55, s: 5.2, r: 0.42, pipih: 0.75 }, { u: 1.05, s: 6.1, r: 0.22, pipih: 0.9 }],
  [],
  [{ u: -1.3, s: 9.4, r: 0.36, pipih: 0.8 }],
  [{ u: -1.75, s: 4.6, r: 0.68, pipih: 0.62, air: true }, { u: -0.8, s: 5.9, r: 0.26, pipih: 0.85 }],
  [],
  [{ u: 0.5, s: 7.2, r: 0.3, pipih: 0.8 }, { u: 1.35, s: 7.9, r: 0.46, pipih: 0.7 }, { u: 1.0, s: 9.1, r: 0.24, pipih: 0.9 }],
  [{ u: 2.1, s: 8.4, r: 0.4, pipih: 0.8 }],
  [{ u: 1.5, s: 10.2, r: 0.55, pipih: 0.66, air: true }],
];
const DALAM = 0.028;
/** Ubin tanpa lubang, dipakai di bawah zebra cross. */
const UTUH = 1;
const acak = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7 + 4.2) * 43758.5453; return v - Math.floor(v); };
/** Lukisan ubin ke-`n` di jalan nomor `jalan`. Dua ubin berurutan tidak pernah sama. */
export function ubin(jalan: number, n: number, zebra: number[] = []) {
  const pilih = (k: number) => Math.floor(acak(jalan * 17 + 3, k) * RAGAM);
  let ragam = pilih(n); if (n > 0 && ragam === pilih(n - 1)) ragam = (ragam + 3) % RAGAM;
  if (zebra.some((s) => s > n * UBIN - 2 && s < (n + 1) * UBIN + 2)) ragam = UTUH;
  return { ragam, cerminU: acak(jalan + 7, n * 3.1) < 0.5, cerminS: acak(jalan + 11, n * 5.3) < 0.5 };
}
/** Dalamnya lubang di sebuah titik jalan, dalam meter. Hanya beberapa sentimeter dan landai, supaya sepeda bergoyang tapi tidak terlempar. */
export function dalamLubang(jalan: number, s: number, sisi: number, zebra: number[] = []) {
  if (s < 0) return 0;
  const n = Math.floor(s / UBIN), q = ubin(jalan, n, zebra), f = s - n * UBIN, u = q.cerminU ? -sisi : sisi, v = q.cerminS ? UBIN - f : f; let d = 0;
  for (const l of LUBANG[q.ragam]) { const t = 1 - Math.hypot(u - l.u, (v - l.s) / l.pipih) / l.r; if (t > 0) { const k = Math.min(1, t * 1.6); d = Math.max(d, k * k * (3 - 2 * k)); } }
  return d * DALAM;
}
