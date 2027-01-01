import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { model } from '../core/assets';
import { soft } from '../core/materials';

// Benda kecil halus dari tools/blender/benda.py. Gambarnya (ayam jago, sampul, tulisan tangan) dilukis di satu kanvas untuk semuanya.

export type BendaHalus = 'mangkok' | 'piring' | 'isi_bakso' | 'pentol' | 'isi_biji' | 'sendok' | 'buku_utang' | 'buku_terbuka' | 'tas_terbuka' | 'isi_tas';
type G2 = CanvasRenderingContext2D;
const garis = (g: G2, w: string, l: number, f: () => void) => { g.strokeStyle = w; g.lineWidth = l; g.beginPath(); f(); g.stroke(); };
const isi = (g: G2, w: string, f: () => void) => { g.fillStyle = w; g.beginPath(); f(); g.fill(); };

/** Ayam jago di tengah (0, 0), tingginya sekitar 76 piksel. */
function jago(g: G2) {
  for (const [w, x, y] of [['#1f4a3a', -40, -22], ['#2d6a4a', -43, -8], ['#17322c', -33, -33]] as const) isi(g, w, () => { g.moveTo(-14, 8); g.quadraticCurveTo(x - 4, y - 8, x, y + 12); g.quadraticCurveTo(-26, 4, -14, 16); });
  isi(g, '#c8372a', () => { g.moveTo(-20, 6); g.quadraticCurveTo(-16, 26, 6, 24); g.quadraticCurveTo(22, 20, 21, 0); g.quadraticCurveTo(23, -16, 17, -26); g.quadraticCurveTo(8, -28, 7, -16); g.quadraticCurveTo(0, 2, -20, 6); });
  isi(g, '#e0892c', () => { g.moveTo(7, -18); g.quadraticCurveTo(2, -2, 8, 8); g.quadraticCurveTo(20, 6, 20, -8); g.quadraticCurveTo(20, -20, 15, -25); });
  isi(g, '#7c2018', () => { g.moveTo(-12, 8); g.quadraticCurveTo(-4, 21, 9, 15); g.quadraticCurveTo(2, 4, -12, 8); });
  isi(g, '#d5281f', () => { g.moveTo(8, -25); g.quadraticCurveTo(5, -36, 11, -32); g.quadraticCurveTo(13, -40, 16, -33); g.quadraticCurveTo(21, -37, 19, -26); }); isi(g, '#d5281f', () => g.ellipse(20, -15, 3, 5, 0, 0, 7));
  isi(g, '#eab23a', () => { g.moveTo(19, -25); g.lineTo(28, -21); g.lineTo(19, -19); }); isi(g, '#241b18', () => g.arc(15, -24, 1.7, 0, 7));
  for (const x of [-2, 7]) garis(g, '#d99a2e', 2.4, () => { g.moveTo(x, 23); g.lineTo(x + 1, 36); g.moveTo(x - 5, 37); g.lineTo(x + 8, 37); });
}
/** Daun pisang dan bunga di sela-sela ayamnya. */
function bunga(g: G2) {
  for (const [a, w] of [[-0.9, '#3f7d46'], [-0.35, '#5a9a52'], [0.35, '#3f7d46'], [0.9, '#5a9a52']] as const) { g.save(); g.translate(0, 34); g.rotate(a); isi(g, w, () => { g.moveTo(0, 0); g.quadraticCurveTo(-7, -18, 0, -36); g.quadraticCurveTo(7, -18, 0, 0); }); garis(g, '#2b5a36', 1, () => { g.moveTo(0, -2); g.lineTo(0, -32); }); g.restore(); }
  for (const [x, y] of [[-9, -12], [10, -8]]) { for (let i = 0; i < 6; i++) isi(g, '#d6587a', () => g.ellipse(x + Math.cos(i * 1.047) * 5, y + Math.sin(i * 1.047) * 5, 4, 3, i * 1.047, 0, 7)); isi(g, '#f2c84a', () => g.arc(x, y, 2.6, 0, 7)); }
}
let acakke = 7; const acak = () => { acakke = (acakke * 16807) % 2147483647; return acakke / 2147483647; };
/** Tulisan tangan Mbah: coretan miring menyambung selebar `w`. */
function coret(g: G2, x: number, y: number, w: number, warna = '#2c4684') {
  garis(g, warna, 1.5, () => { g.moveTo(x, y); for (let q = x; q < x + w; q += 4.2) { const t = acak(), h = t > 0.8 ? 9 : 4.6; if (t < 0.1) { g.moveTo(q + 5, y); continue; } g.bezierCurveTo(q + 1.5, y - h, q + 3.6, y - h, q + 2.2, y); g.quadraticCurveTo(q + 3, y + 1, q + 4.4, y - 1); } });
}
function halaman(g: G2, x: number, kiri: boolean) {
  const w = 176, y = 130, h = 266; g.fillStyle = '#f7efd9'; g.fillRect(x, y, w, h);
  const c = g.createLinearGradient(kiri ? x + w : x, 0, kiri ? x + w - 46 : x + 46, 0); c.addColorStop(0, 'rgba(120,88,52,.5)'); c.addColorStop(1, 'rgba(120,88,52,0)'); g.fillStyle = c; g.fillRect(x, y, w, h);
  for (let i = 0; i < 12; i++) garis(g, 'rgba(96,138,180,.5)', 1, () => { g.moveTo(x + 4, y + 34 + i * 19); g.lineTo(x + w - 4, y + 34 + i * 19); });
  for (const q of [kiri ? 20 : 24, kiri ? 122 : 126]) garis(g, 'rgba(200,80,70,.5)', 1.2, () => { g.moveTo(x + q, y + 4); g.lineTo(x + q, y + h - 4); });
  g.textBaseline = 'alphabetic'; for (let i = 0; i < (kiri ? 11 : 7); i++) {
    const b = y + 32 + i * 19, l = x + (kiri ? 26 : 30); coret(g, l, b, 44 + acak() * 42); g.font = 'italic 600 13px "Comic Sans MS", cursive'; g.fillStyle = '#2c4684'; g.fillText(['1.500', '2.000', '750', '3.500', '500', '5.000'][Math.floor(acak() * 6)], l + 98, b);
    if (acak() > 0.62) garis(g, '#b8392f', 1.8, () => { g.moveTo(l - 2, b - 5); g.lineTo(l + 132, b - 4 - acak() * 3); }); // sudah lunas
  }
}
function lukis() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 512); g.lineCap = g.lineJoin = 'round';
  // dinding mangkok: garis biru di bibir, empat ayam jago, dan bunga di antaranya
  g.fillStyle = '#3b6ea5'; g.fillRect(0, 4, 1024, 6); g.fillRect(0, 13, 1024, 2); g.fillRect(0, 116, 1024, 3);
  for (let i = 0; i < 4; i++) { g.save(); g.translate(128 + i * 256, 66); g.scale(1.1, 0.9); bunga(g); g.restore(); }
  for (let i = 0; i < 5; i++) { g.save(); g.translate(i * 256, 68); g.scale(1.25, 1); jago(g); g.restore(); }
  // sampul buku: kain yang sudah tua, label kertas, dan judul tulisan tangan
  g.fillStyle = '#7c2f2c'; g.fillRect(0, 128, 192, 270); for (let i = 0; i < 900; i++) { g.fillStyle = acak() > 0.5 ? 'rgba(255,190,160,.07)' : 'rgba(40,8,6,.1)'; g.fillRect(acak() * 192, 128 + acak() * 270, 1 + acak() * 7, 1); }
  garis(g, 'rgba(214,160,96,.75)', 1.6, () => g.roundRect(12, 141, 168, 244, 5)); for (const [x, y] of [[186, 134], [186, 392]]) isi(g, 'rgba(196,140,110,.35)', () => g.arc(x, y, 12, 0, 7));
  isi(g, '#f0e2bd', () => g.roundRect(34, 184, 124, 84, 5)); garis(g, '#a8763e', 1.6, () => g.roundRect(39, 189, 114, 74, 3)); g.textAlign = 'center'; g.fillStyle = '#3a2c50'; g.font = '700 25px "Comic Sans MS", cursive'; g.fillText('Buku', 96, 219); g.fillText('Utang', 96, 245); garis(g, '#3a2c50', 1.6, () => { g.moveTo(62, 253); g.quadraticCurveTo(96, 249, 130, 254); }); g.textAlign = 'left';
  halaman(g, 202, true); halaman(g, 382, false);
  g.fillStyle = '#fff'; g.fillRect(596, 124, 100, 102); for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? 'rgba(150,112,66,.34)' : 'rgba(150,112,66,.1)'; g.fillRect(596, 130 + i * 4.1, 100, 1.7); }
  // biji jagung
  g.fillStyle = '#c98a22'; g.fillRect(702, 130, 314, 320); for (let i = 0; i < 1500; i++) { const x = 706 + acak() * 306, y = 134 + acak() * 312, a = acak() * 3.1; isi(g, '#a86d18', () => g.ellipse(x + 1, y + 1.5, 7, 5.4, a, 0, 7)); isi(g, ['#f4c93f', '#f8d658', '#ecb52f'][i % 3], () => g.ellipse(x, y, 6.6, 5, a, 0, 7)); isi(g, 'rgba(255,246,200,.75)', () => g.ellipse(x - 1.5, y - 1.6, 2, 1.4, a, 0, 7)); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let gambar: THREE.Texture | null = null, bahan: THREE.Material | null = null; const jadi = new Map<string, THREE.BufferGeometry>();
const bahannya = () => (bahan ??= soft({ map: (gambar ??= lukis()), vertexColors: true }));
/** Bentuk dalam meter dan bilangan biasa: model aslinya dipadatkan (lihat hemat.py), jadi tidak bisa langsung digeser. */
function bentuk(n: BendaHalus) {
  let g = jadi.get(n); if (g) return g; const m = model('benda', n) as unknown as THREE.Mesh, a = m.geometry.attributes, k = a.position.count, b = (ambil: (v: number) => number[], s: number) => new THREE.BufferAttribute(new Float32Array(Array.from({ length: k }, (_, v) => ambil(v)).flat()), s);
  g = new THREE.BufferGeometry(); g.setAttribute('position', b((v) => [a.position.getX(v), a.position.getY(v), a.position.getZ(v)], 3)); g.setAttribute('normal', b((v) => [a.normal.getX(v), a.normal.getY(v), a.normal.getZ(v)], 3)); g.setAttribute('color', b((v) => [a.color.getX(v), a.color.getY(v), a.color.getZ(v)], 3)); g.setAttribute('uv', b((v) => [a.uv.getX(v) * 2.5 - 0.5, a.uv.getY(v) * 2.5 - 0.5], 2));
  g.setIndex(m.geometry.index!.clone()); m.updateMatrix(); g.applyMatrix4(m.matrix); jadi.set(n, g); return g;
}
/** Satu benda. Bentuknya salinan sendiri, jadi boleh digeser; gambarnya dipakai bersama. */
export function bendaHalus(...n: BendaHalus[]) { const g = n.length > 1 ? mergeGeometries(n.map(bentuk)) : bentuk(n[0]).clone(), m = new THREE.Mesh(g, bahannya()); m.castShadow = m.receiveShadow = true; return m; }
/** Tas terbuka dengan warna tas pemain: ritsleting dan labelnya tetap krem. */
export function tasHalus(warna: string) {
  const g = new THREE.Group(), m = bendaHalus('tas_terbuka'), c = m.geometry.attributes.color, w = new THREE.Color(warna), q = new THREE.Color();
  for (let i = 0; i < c.count; i++) { const gelap = c.getX(i); q.copy(w).lerp(KREM, c.getY(i)).multiplyScalar(gelap); c.setXYZ(i, q.r, q.g, q.b); }
  g.add(m, bendaHalus('isi_tas')); return g;
}
/** Warna bagian yang tidak ikut warna pilihan: alas sandal, ritsleting, dan label tas. */
export const KREM = new THREE.Color(0xe9dcc0);
