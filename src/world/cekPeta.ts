// Pemeriksa peta desa: bangunan bertabrakan, jalan terputus, dan jarak tempuh quest. Dipakai `npm run cek-peta` dan pratinjau peta.
import { buatJalur, dekatDi, semuaJalur, terdekat, type DataJalan, type Jalur } from './jalur.ts';

export interface Bangunan { nama: string; jenis: string; x: number; z: number; rot: number; w: number; d: number }
export interface Desa {
  jalan: Record<string, DataJalan>; kali: { x: number; ayun: number; frek: number; setengah_lebar: number }; lebar_saluran: number; saluran: number[][];
  bangunan: Bangunan[]; lapangan: { x: number; z: number; hw: number; hd: number }; makam: number[][]; kebun_bambu: number[][]; hamparan_sawah: number[][][];
  tempat: Record<string, number[]>;
}
export interface Hasil { masalah: string[]; peringatan: string[]; jarak: { ke: string; meter: number }[] }
type P = [number, number];

const rad = (b: Bangunan) => (b.rot * Math.PI) / 180;
/** Arah depan bangunan. rot 0 = menghadap selatan (+z), sama dengan rotation.y di game. */
export const depan = (b: Bangunan): P => [Math.sin(rad(b)), Math.cos(rad(b))];
/** Titik (u, v) di bangunan: u ke kanan-kirinya, v ke depannya. */
export const diBangunan = (b: Bangunan, u: number, v: number): P => { const [s, c] = depan(b); return [b.x + u * c + v * s, b.z - u * s + v * c]; };
export const sudut = (b: Bangunan): P[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => diBangunan(b, (i * b.w) / 2, (j * b.d) / 2));
const lokal = (b: Bangunan, [x, z]: P): P => { const [s, c] = depan(b), dx = x - b.x, dz = z - b.z; return [dx * c - dz * s, dx * s + dz * c]; };
/** Jarak titik ke dinding bangunan. 0 kalau di dalamnya. */
const keBangunan = (b: Bangunan, q: P) => { const [u, v] = lokal(b, q); return Math.hypot(Math.max(0, Math.abs(u) - b.w / 2), Math.max(0, Math.abs(v) - b.d / 2)); };
const keliling = (b: Bangunan): P[] => {
  const out: P[] = [];
  for (let u = -b.w / 2; u <= b.w / 2 + 1e-6; u += b.w / 14) for (const v of [-b.d / 2, b.d / 2]) out.push(diBangunan(b, u, v));
  for (let v = -b.d / 2; v <= b.d / 2 + 1e-6; v += b.d / 14) for (const u of [-b.w / 2, b.w / 2]) out.push(diBangunan(b, u, v));
  return out;
};
export function dalamPoligon(poly: number[][], [x, z]: P) {
  let dalam = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) dalam = !dalam;
  }
  return dalam;
}
const kenaPoligon = (b: Bangunan, poly: number[][]) => keliling(b).some((q) => dalamPoligon(poly, q)) || poly.some((q) => keBangunan(b, q as P) === 0);

/** Jarak tempuh lewat jalan dari satu titik ke titik-titik lain. Simpul = titik rapat di tiap jalan, tersambung di pertigaan. */
function jarakJalan(list: Jalur[], dari: P, tujuan: P[]) {
  const node: { x: number; z: number; j: number }[] = [], tepi: [number, number][][] = [];
  list.forEach((j, k) => j.x.forEach((x, i) => { node.push({ x, z: j.z[i], j: k }); tepi.push([]); if (i) { const a = node.length - 1, w = j.s[i] - j.s[i - 1]; tepi[a].push([a - 1, w]); tepi[a - 1].push([a, w]); } }));
  for (let a = 0; a < node.length; a++) for (let b = a + 1; b < node.length; b++) {
    if (node[a].j === node[b].j) continue;
    const w = Math.hypot(node[a].x - node[b].x, node[a].z - node[b].z);
    if (w < Math.max(list[node[a].j].lebar, list[node[b].j].lebar) / 2 + 0.6) { tepi[a].push([b, w]); tepi[b].push([a, w]); }
  }
  const masuk = (q: P) => node.reduce((best, n, i) => { const w = Math.hypot(n.x - q[0], n.z - q[1]); return w < best[1] ? [i, w] : best; }, [0, Infinity]);
  const [awal, w0] = masuk(dari), jarak = node.map(() => Infinity), beres = node.map(() => false); jarak[awal] = w0;
  for (;;) {
    let u = -1; for (let i = 0; i < node.length; i++) if (!beres[i] && (u < 0 || jarak[i] < jarak[u])) u = i;
    if (u < 0 || jarak[u] === Infinity) break;
    beres[u] = true; for (const [v, w] of tepi[u]) if (jarak[u] + w < jarak[v]) jarak[v] = jarak[u] + w;
  }
  return { ke: tujuan.map((q) => { const [i, w] = masuk(q); return jarak[i] + w; }), tersambung: list.map((_, k) => node.some((n, i) => n.j === k && jarak[i] < Infinity)) };
}

export function cekPeta(d: Desa): Hasil {
  const masalah: string[] = [], peringatan: string[] = [], jalur = semuaJalur(d.jalan);
  const saluran = buatJalur('saluran', { lebar: d.lebar_saluran, jenis: 'air', titik: d.saluran });
  const L = d.lapangan, lapangan = [[L.x - L.hw, L.z - L.hd], [L.x + L.hw, L.z - L.hd], [L.x + L.hw, L.z + L.hd], [L.x - L.hw, L.z + L.hd]];
  const area: [string, number[][]][] = [['lapangan', lapangan], ['makam', d.makam], ['kebun bambu', d.kebun_bambu], ...d.hamparan_sawah.map((p, i): [string, number[][]] => [`sawah ${i + 1}`, p])];
  const kaliX = (z: number) => d.kali.x + d.kali.ayun * Math.sin(z * d.kali.frek);

  d.bangunan.forEach((b, i) => {
    // bangunan lain: sudut atau tepi yang masuk, dengan jarak bebas 0,5 m
    for (const o of d.bangunan.slice(i + 1)) if (keliling(b).some((q) => keBangunan(o, q) < 0.5) || keliling(o).some((q) => keBangunan(b, q) < 0.5)) masalah.push(`${b.nama} bertabrakan dengan ${o.nama}`);
    for (const j of [...jalur, saluran]) {
      const kena = j.x.some((x, k) => keBangunan(b, [x, j.z[k]]) < j.lebar / 2);
      if (kena) masalah.push(`${b.nama} menutupi ${j.nama === 'saluran' ? 'saluran' : `jalan ${j.nama}`}`);
    }
    for (const [nama, poly] of area) if (!(b.nama === 'Markas' && nama === 'kebun bambu') && kenaPoligon(b, poly)) masalah.push(`${b.nama} masuk ke ${nama}`);
    if (sudut(b).some(([x, z]) => Math.abs(x - kaliX(z)) < d.kali.setengah_lebar + 1)) masalah.push(`${b.nama} masuk ke kali`);
    // pintu depan harus dekat jalan
    const pintu = diBangunan(b, 0, b.d / 2 + 1), t = terdekat(jalur, ...pintu), jauh = t.jarak - t.jalur.lebar / 2;
    if (jauh > 14) peringatan.push(`${b.nama}: pintu depan ${jauh.toFixed(0)} m dari jalan terdekat (${t.jalur.nama})`);
  });
  for (const j of jalur) for (const [nama, poly] of area) {
    if (nama === 'lapangan' || (nama === 'kebun bambu' && j.nama === 'bambu')) continue; // jalan boleh berakhir di tepi lapangan, dan jalan setapak ke markas masuk kebun bambu
    if (j.x.some((x, k) => dalamPoligon(poly, [x, j.z[k]]))) masalah.push(`Jalan ${j.nama} melewati ${nama}`);
  }
  for (const [nama, q] of Object.entries(d.tempat)) {
    const b = d.bangunan.find((o) => keBangunan(o, q as P) === 0), t = terdekat(jalur, q[0], q[1]);
    if (b) masalah.push(`Tempat "${nama}" berada di dalam ${b.nama}`);
    if (t.jarak - t.jalur.lebar / 2 > 16) masalah.push(`Tempat "${nama}" ${t.jarak.toFixed(0)} m dari jalan terdekat`);
  }
  const nama = Object.keys(d.tempat).filter((n) => n !== 'rumah'), r = jarakJalan(jalur, d.tempat.rumah as P, nama.map((n) => d.tempat[n] as P));
  jalur.forEach((j, k) => { if (!r.tersambung[k]) masalah.push(`Jalan ${j.nama} tidak tersambung ke rumah Budi`); });
  // ujung jalan kecil harus menempel ke jalan lain, kecuali memang jalan buntu
  const jarak = nama.map((ke, i) => ({ ke, meter: r.ke[i] })).sort((a, b) => a.meter - b.meter);
  for (const q of jarak) if (!Number.isFinite(q.meter)) masalah.push(`Tempat "${q.ke}" tidak bisa dicapai lewat jalan`);
  return { masalah, peringatan, jarak };
}
/** Pandangan lurus terpanjang di sepanjang jalan: seberapa jauh garis tengahnya masih terlihat tanpa keluar dari badan jalan. */
export function pandangan(j: Jalur) {
  let best = 0;
  for (let a = 0; a < j.x.length; a += 2) for (let b = j.x.length - 1; b > a; b -= 2) {
    const len = Math.hypot(j.x[b] - j.x[a], j.z[b] - j.z[a]); if (len <= best) continue;
    let ok = true;
    for (let t = 0.1; t < 1 && ok; t += 0.1) ok = dekatDi(j, j.x[a] + (j.x[b] - j.x[a]) * t, j.z[a] + (j.z[b] - j.z[a]) * t).jarak < j.lebar / 2 + 1.5;
    if (ok) best = len;
  }
  return best;
}
