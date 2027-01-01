import type { P2 } from '../world/layout';

// Orang yang berjalan bergeser ke samping supaya tidak menembus sepeda, ayam, atau orang lain di depannya. Tanpa Three.js.
export interface Halangan { x: number; z: number; r: number; /** Pemiliknya, supaya seseorang tidak menghindari dirinya sendiri. */ siapa?: unknown }
/** `o` = sejauh apa sedang bergeser ke kanan jalurnya (m), `tunggu` = lama tertahan (detik), `minta` = menepi ke sini selama `lama` detik karena Farel mau lewat. */
export interface Geser { o: number; tunggu: number; minta?: number; lama?: number }

/** Setengah lebar badan, jarak yang diperhatikan di depan, dan pergeseran terjauh (m). */
const BADAN = 0.28, LIHAT = 2.8, JAUH = 2.4, SELA = 0.12;
/** Tertahan selama ini baru menerobos, supaya tidak ada yang berhenti selamanya (detik). */
const MENEROBOS = 8;
/**
 * `p` = titik di jalurnya, (`hx`,`hz`) = arah jalurnya. Mengembalikan letak badannya dan apakah ia harus berhenti melangkah sebentar.
 * `boleh` = titik itu bisa diinjak. `sisa` = jarak ke tujuannya, supaya sampai tepat di sana.
 */
export function menyisih(g: Geser, p: P2, hx: number, hz: number, benda: readonly Halangan[], boleh: (q: P2) => boolean, dt: number, sisa = 99): P2 & { henti: boolean } {
  const nx = -hz, nz = hx, di = (o: number, maju = 0): P2 => ({ x: p.x + nx * o + hx * maju, z: p.z + nz * o + hz * maju }), dekat: { a: number; b: number; r: number }[] = [];
  for (const q of benda) { const dx = q.x - p.x, dz = q.z - p.z, a = dx * hx + dz * hz, r = q.r + BADAN; if (a < -r || a > LIHAT + q.r || a - r > sisa) continue; const b = dx * nx + dz * nz; if (Math.abs(b) < JAUH + r) dekat.push({ a, b, r }); }
  const lega = (o: number) => dekat.every((q) => Math.abs(q.b - o) >= q.r), batas = Math.min(JAUH, sisa);
  let tuju: number | null = null;
  if (!dekat.length || lega(0)) tuju = 0;
  else {
    let biaya = Infinity;
    // kanan dulu, jadi dua orang yang berpapasan mengambil sisi yang berbeda
    for (const q of dekat) for (const s of [1, -1]) {
      const o = q.b + s * (q.r + SELA), c = Math.abs(o) + Math.abs(o - g.o) * 0.8 - (s > 0 ? 0.15 : 0); if (c >= biaya || Math.abs(o) > batas || !lega(o) || !boleh(di(o)) || !boleh(di(o, Math.max(0.4, q.a)))) continue;
      biaya = c; tuju = o;
    }
  }
  const menepi = (g.lama ?? 0) > 0 && boleh(di(g.minta!)); if (g.lama) g.lama = Math.max(0, g.lama - dt); if (menepi) tuju = g.minta!;
  const mau = tuju ?? g.o, l = Math.max(-1, Math.min(1, (mau - g.o) * 4)) * (menepi ? 2.6 : 1.3) * dt, baru = g.o + l; if (Math.abs(baru) < Math.abs(g.o) || boleh(di(baru))) g.o = baru;
  // belum cukup menyisih dan bendanya sudah di depan kaki: berhenti melangkah dulu
  const tahan = dekat.some((q) => q.a > 0 && q.a < q.r + 0.3 && Math.abs(q.b - g.o) < q.r - 0.03);
  g.tunggu = tahan ? g.tunggu + dt : Math.max(0, g.tunggu - dt * 2); return { ...di(g.o), henti: tahan && g.tunggu < MENEROBOS };
}
