import type * as THREE from 'three';
import { hemat } from '../render/kualitas';
import { rng } from './builder';
import { gundul, lembar } from './lapangan';
import * as L from './layout';

// Jejak di tanah pasar dan lapangan: bekas roda, tapak sandal, kerikil, daun kering, dan bercak yang lembap atau berdebu. Satu lembar untuk tiap tempat, hanya di Sedang dan Tinggi.
type G = CanvasRenderingContext2D; type Acak = () => number;
const GELAP = (a: number) => `rgba(98,68,40,${a.toFixed(3)})`, TERANG = (a: number) => `rgba(240,218,178,${a.toFixed(3)})`;
/** Garis lengkung lewat titik-titik, digeser `geser` meter ke samping. */
function jalur(g: G, t: number[][], geser = 0) {
  g.beginPath(); const n = 40;
  for (let i = 0; i <= n; i++) { const u = i / n, [a, b, c] = t, q = (k: number) => (1 - u) ** 2 * a[k] + 2 * u * (1 - u) * b[k] + u * u * c[k], dx = 2 * (1 - u) * (b[0] - a[0]) + 2 * u * (c[0] - b[0]), dz = 2 * (1 - u) * (b[1] - a[1]) + 2 * u * (c[1] - b[1]), p = Math.hypot(dx, dz) || 1, goyang = Math.sin(u * 17 + a[0]) * 0.03; g.lineTo(q(0) - (dz / p) * (geser + goyang), q(1) + (dx / p) * (geser + goyang)); }
}
/** Bekas roda: cekungan gelap, bibir debu di kedua sisinya, dan kembang bannya. */
function roda(g: G, t: number[][], lebar: number, kuat: number, geser = [0]) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const s of geser) {
    for (const [w, c] of [[2.6, TERANG(0.26 * kuat)], [1.5, GELAP(0.26 * kuat)], [0.9, GELAP(0.34 * kuat)]] as const) { g.lineWidth = lebar * w; g.strokeStyle = c; jalur(g, t, s); g.stroke(); }
    g.setLineDash([0.05, 0.075]); g.lineCap = 'butt'; g.lineWidth = lebar * 0.8; g.strokeStyle = TERANG(0.36 * kuat); jalur(g, t, s); g.stroke(); g.setLineDash([]); g.lineCap = 'round';
  }
}
const bercak = (g: G, x: number, z: number, r: number, warna: (a: number) => string, a: number) => { const q = g.createRadialGradient(x, z, 0, x, z, r); q.addColorStop(0, warna(a)); q.addColorStop(0.55, warna(a * 0.6)); q.addColorStop(1, warna(0)); g.fillStyle = q; g.fillRect(x - r, z - r, r * 2, r * 2); };
function kerikil(g: G, x: number, z: number, r: Acak) {
  const s = 0.025 + r() ** 2 * 0.075, a = r() * 3, t = 150 + r() * 70; g.fillStyle = GELAP(0.4); g.beginPath(); g.ellipse(x + s * 0.35, z + s * 0.4, s, s * 0.7, a, 0, 6.3); g.fill(); g.fillStyle = `rgba(${t | 0},${(t * 0.94) | 0},${(t * 0.85) | 0},.9)`; g.beginPath(); g.ellipse(x, z, s, s * 0.7, a, 0, 6.3); g.fill();
}
function tapak(g: G, x: number, z: number, arah: number, n: number) {
  for (let i = 0; i < n; i++) { const s = i % 2 ? 0.09 : -0.09, d = i * 0.34, a = arah + Math.sin(i * 0.5 + x) * 0.15, px = x + Math.sin(a) * d + Math.cos(a) * s, pz = z + Math.cos(a) * d - Math.sin(a) * s; g.save(); g.translate(px, pz); g.rotate(-a); g.fillStyle = GELAP(0.27); g.beginPath(); g.ellipse(0, 0.05, 0.048, 0.085, 0, 0, 6.3); g.ellipse(0, -0.08, 0.038, 0.05, 0, 0, 6.3); g.fill(); g.restore(); }
}
function daun(g: G, x: number, z: number, r: Acak) { const a = r() * 6.3, s = 0.05 + r() * 0.05; g.fillStyle = ['rgba(158,104,44,.8)', 'rgba(126,82,42,.8)', 'rgba(176,138,58,.8)'][(r() * 3) | 0]; g.beginPath(); g.ellipse(x, z, s, s * 0.45, a, 0, 6.3); g.fill(); }
/** Hapus gambarnya di tempat `isi` bernilai 0, dan biarkan di tempat yang bernilai 1. */
function sisakan(g: G, w: number, d: number, langkah: number, isi: (x: number, z: number) => number) {
  const c = document.createElement('canvas'), nx = Math.round(w / langkah), nz = Math.round(d / langkah); c.width = nx; c.height = nz; const q = c.getContext('2d')!, im = q.createImageData(nx, nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) im.data[(j * nx + i) * 4 + 3] = 255 * isi((i + 0.5) * langkah - w / 2, (j + 0.5) * langkah - d / 2);
  q.putImageData(im, 0, 0); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true; g.drawImage(c, -w / 2, -d / 2, w, d); g.globalCompositeOperation = 'source-over';
}
const lantai = (x: number, z: number) => L.walkHeight(x, z) > 0.012, semua: THREE.Mesh[] = [];

/** Dipanggil sesudah semua lantai dicatat, supaya tidak ada jejak di atas semen. */
export function jejakTanah(scene: THREE.Scene) {
  const P = L.PASAR, W = P.hw * 2 + 6, D = P.hd * 2 + 14, px = P.x, pz = P.z + 4, r = rng(407), x0 = -W / 2, di = (x: number, z: number) => [x - px, z - pz];
  semua.push(lembar(W, D, 20, px, pz, (g) => {
    for (let i = 0; i < 90; i++) bercak(g, x0 + r() * W, (r() - 0.5) * D, 1 + r() * 3.2, r() < 0.55 ? GELAP : TERANG, 0.14 + r() * 0.13);
    // becak, motor, dan mobil bak keluar masuk dari jalan raya
    for (const [a, b, c, jenis] of [[[-32, -3.6], [-14, -9.5], [-3, -13], 2], [[30, -3.6], [13, -8.5], [2.6, -13], 2], [[-20, -3.4], [-12, -7.4], [-10, -9], 1], [[-4, -3.4], [-8, -7], [-7.6, -9.4], 1], [[24, -3.4], [20, -7.5], [19.6, -10], 0], [[9, -3.4], [13, -7.5], [20.6, -9.6], 0], [[-34, -11], [-8, -8], [34, -11.5], 0], [[-30, -9.5], [0, -12.5], [31, -7.6], 0], [[6, -3.4], [4.5, -11], [4.2, -46], 0], [[-5, -3.4], [-4.4, -14], [-4, -48], 1]] as const) {
      const t = [a, b, c].map(([x, z]) => di(P.x + x, z)); roda(g, t, jenis === 2 ? 0.2 : 0.075, jenis === 2 ? 0.95 : 0.85, jenis === 2 ? [-0.68, 0.68] : jenis === 1 ? [-0.45, 0, 0.45] : [0]);
    }
    for (let i = 0; i < 70; i++) tapak(g, x0 + r() * W, (r() - 0.5) * D, r() * 6.3, 5 + ((r() * 9) | 0));
    for (let i = 0; i < 110; i++) { const x = x0 + r() * W, z = (r() - 0.5) * D, n = 4 + r() * 22, s = 0.5 + r() * 1.6; for (let k = 0; k < n; k++) kerikil(g, x + (r() + r() - 1) * s, z + (r() + r() - 1) * s, r); }
    for (const [x, z] of [[269.4, -51.2], [274, -7]]) for (let i = 0; i < 70; i++) { const a = r() * 6.3, d = 0.9 + r() * 4, [u, v] = di(x + Math.cos(a) * d, z + Math.sin(a) * d); daun(g, u, v, r); }
    sisakan(g, W, D, 0.25, (x, z) => { const u = x + px, v = z + pz; return lantai(u, v) || (Math.abs(u - P.x) < 2.8 && v < -12.6 && v > -46.6) || Math.abs(v) < L.RAYA.lebar / 2 + 0.7 ? 0 : Math.max(0, Math.min(1, 1 - Math.max(L.tepiPasar(u, v) * (v > P.z ? 0 : 1), Math.abs(u - P.x) - P.hw) * 0.8)); });
  }));
  const F = L.FIELD, w = F.hw * 2 + 8, d = F.hd * 2 + 8;
  semua.push(lembar(w, d, 20, F.x, F.z, (g) => {
    for (let i = 0; i < 60; i++) bercak(g, (r() - 0.5) * w, (r() - 0.5) * d, 1 + r() * 3.4, r() < 0.5 ? GELAP : TERANG, 0.12 + r() * 0.12);
    for (const s of [-1, 1]) { bercak(g, s * (F.hw - 1), 0, 2.6, GELAP, 0.26); for (let i = 0; i < 90; i++) { const x = s * (F.hw - 0.6 - r() * 5), z = (r() - 0.5) * 7, a = (r() - 0.5) * 1.6; g.lineWidth = 0.05 + r() * 0.05; g.lineCap = 'round'; g.strokeStyle = r() < 0.6 ? GELAP(0.2) : TERANG(0.24); g.beginPath(); g.moveTo(x, z); g.lineTo(x + Math.cos(a) * (0.25 + r() * 0.4), z + Math.sin(a) * 0.4); g.stroke(); } }
    for (const t of [[[-31, -14], [-6, 2], [31, -9]], [[-30, 17], [4, 8], [30, 15]], [[-8, -23], [-2, 0], [12, 23]]]) roda(g, t, 0.055, 0.9);
    for (let i = 0; i < 90; i++) tapak(g, (r() - 0.5) * w, (r() - 0.5) * d, r() * 6.3, 5 + ((r() * 9) | 0));
    for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * w, z = (r() - 0.5) * d, n = 3 + r() * 14, s = 0.4 + r() * 1.3; for (let k = 0; k < n; k++) kerikil(g, x + (r() + r() - 1) * s, z + (r() + r() - 1) * s, r); }
    sisakan(g, w, d, 0.5, (x, z) => Math.max(0, Math.min(1, gundul(x + F.x, z + F.z) * 1.7 - 0.35)) * Math.min(1, (w / 2 - Math.abs(x)) * 0.7, (d / 2 - Math.abs(z)) * 0.7));
  }));
  for (const m of semua) { m.name = 'jejak tanah'; m.renderOrder = -0.5; m.position.y = 0.011; m.updateMatrixWorld(); scene.add(m); }
}
export const pilihJejak = () => { for (const m of semua) m.visible = !hemat.aktif; };
/** Rumput kecil yang tersisa di tepi pelataran pasar. */
export function rumputTepi(r: Acak) {
  const out: [number, number, number, number][] = [], P = L.PASAR;
  for (let i = 0; i < 4000 && out.length < 220; i++) { const x = P.x + (r() - 0.5) * (P.hw * 2 + 4), z = P.z + (r() - 0.5) * (P.hd * 2 + 4), t = L.tepiPasar(x, z); if (t > -1.6 && t < 1.6 && z < -11 && !lantai(x, z) && !L.tertutup(x, z, 0.15)) out.push([x, 0, z, 0.45 + r() * 0.6]); }
  return out;
}
