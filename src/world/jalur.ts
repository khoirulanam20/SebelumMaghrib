// Kurva jalan dari titik-titik di desa.json. Murni hitungan, tanpa Three.js, supaya bisa dipakai pemeriksa peta dan server.
export interface DataJalan { lebar: number; jenis: string; titik: number[][]; lurus?: number[][] }
/** Jalan yang sudah dihaluskan jadi titik rapat. `s` = jarak dari awal jalan sampai titik itu. */
export interface Jalur { nama: string; lebar: number; jenis: string; x: number[]; z: number[]; s: number[]; panjang: number }
export interface Dekat { jalur: Jalur; s: number; x: number; z: number; jarak: number }

/** Haluskan satu jalan. Ruas di dalam `lurus` (indeks titik awal dan akhir) tetap garis lurus. */
export function buatJalur(nama: string, d: DataJalan, langkah = 1): Jalur {
  const p = d.titik, n = p.length, lurus = (i: number) => (d.lurus ?? []).some(([a, b]) => i >= a && i < b);
  const pjg = (i: number) => Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
  // arah di tiap titik: mengikuti ruas lurus kalau ada, selain itu rata-rata dua tetangganya
  const arah = p.map((_, i) => {
    const k = i > 0 && lurus(i - 1) ? i - 1 : i < n - 1 && lurus(i) ? i : -1;
    const a = k >= 0 ? p[k] : p[Math.max(0, i - 1)], b = k >= 0 ? p[k + 1] : p[Math.min(n - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  const x = [p[0][0]], z = [p[0][1]], s = [0];
  for (let i = 0; i < n - 1; i++) {
    const L = pjg(i), m = Math.max(1, Math.ceil(L / langkah));
    // panjang singgung dibatasi ruas terpendek di sekitarnya supaya kurva tidak melambung
    const t0 = Math.min(L, i > 0 ? pjg(i - 1) : L), t1 = Math.min(L, i < n - 2 ? pjg(i + 1) : L);
    for (let k = 1; k <= m; k++) {
      const t = k / m, a = 2 * t ** 3 - 3 * t * t + 1, b = t ** 3 - 2 * t * t + t, c = -2 * t ** 3 + 3 * t * t, e = t ** 3 - t * t;
      const q = lurus(i) ? [p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t]
        : [0, 1].map((u) => a * p[i][u] + b * t0 * arah[i][u] + c * p[i + 1][u] + e * t1 * arah[i + 1][u]);
      s.push(s[s.length - 1] + Math.hypot(q[0] - x[x.length - 1], q[1] - z[z.length - 1])); x.push(q[0]); z.push(q[1]);
    }
  }
  return { nama, lebar: d.lebar, jenis: d.jenis, x, z, s, panjang: s[s.length - 1] };
}
export const semuaJalur = (jalan: Record<string, DataJalan>, langkah = 1) => Object.entries(jalan).map(([nama, d]) => buatJalur(nama, d, langkah));

/** Titik dan arah jalan pada jarak `s` dari awalnya. */
export function titikPada(j: Jalur, s: number) {
  let i = 1; while (i < j.s.length - 1 && j.s[i] < s) i++;
  const l = j.s[i] - j.s[i - 1] || 1, t = Math.max(0, Math.min(1, (s - j.s[i - 1]) / l));
  return { x: j.x[i - 1] + (j.x[i] - j.x[i - 1]) * t, z: j.z[i - 1] + (j.z[i] - j.z[i - 1]) * t, ax: (j.x[i] - j.x[i - 1]) / l, az: (j.z[i] - j.z[i - 1]) / l };
}
/** Titik terdekat di satu jalan. `jarak` diukur ke garis tengahnya. */
export function dekatDi(j: Jalur, px: number, pz: number): Dekat {
  let best: Dekat = { jalur: j, s: 0, x: j.x[0], z: j.z[0], jarak: Infinity };
  for (let i = 1; i < j.x.length; i++) {
    const ax = j.x[i - 1], az = j.z[i - 1], dx = j.x[i] - ax, dz = j.z[i] - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)), x = ax + dx * t, z = az + dz * t, jarak = Math.hypot(px - x, pz - z);
    if (jarak < best.jarak) best = { jalur: j, s: j.s[i - 1] + Math.sqrt(l2) * t, x, z, jarak };
  }
  return best;
}
/** Jalan terdekat dari sebuah titik. */
export const terdekat = (list: Jalur[], px: number, pz: number) => list.map((j) => dekatDi(j, px, pz)).reduce((a, b) => (b.jarak < a.jarak ? b : a));
/** Jarak ke tepi jalan terdekat. Negatif berarti titiknya di atas jalan. */
export const keTepi = (list: Jalur[], px: number, pz: number) => Math.min(...list.map((j) => dekatDi(j, px, pz).jarak - j.lebar / 2));
