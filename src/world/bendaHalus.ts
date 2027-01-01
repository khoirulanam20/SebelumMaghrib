import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { model } from '../core/assets';
import { soft } from '../core/materials';

// Benda kecil halus dari tools/blender/benda.py. Gambarnya (ayam jago, sampul, tulisan tangan) dilukis di satu kanvas untuk semuanya.

export type BendaHalus = 'mangkok' | 'piring' | 'isi_bakso' | 'pentol' | 'isi_biji' | 'sendok' | 'buku_utang' | 'buku_terbuka' | 'tas_terbuka' | 'isi_tas'
  | 'uang' | 'uang_lipat' | 'koin' | 'gelas' | 'gimbot' | 'senter' | 'joran' | 'joran_gagang' | 'garam' | 'gula' | 'kresek' | 'pulpen' | 'toples' | 'petasan' | 'permen'
  | 'yuyu' | 'ikan_nila' | 'ikan_mas' | 'ikan_wader' | 'botol_kecap' | 'botol_minyak' | 'kaleng_umpan' | 'stoples_tutup' | 'kue' | 'nastar' | 'radio' | 'kerupuk';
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
/** Muka uang kertas: pinggiran berulir, angka di kedua ujung, dan gunung di lingkaran tengah. Rekaan sendiri, bukan uang sungguhan. */
function uangKertas(g: G2, x: number, nilai: string, tua: string, muda: string) {
  const w = 200, h = 98, y = 404; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.fillStyle = tua; g.fillRect(0, 0, w, h); isi(g, '#efe8d0', () => g.roundRect(7, 7, w - 14, h - 14, 4)); isi(g, muda, () => g.roundRect(11, 11, w - 22, h - 22, 3)); g.beginPath(); g.roundRect(11, 11, w - 22, h - 22, 3); g.clip();
  g.globalAlpha = 0.35; for (let i = -6; i < 7; i++) garis(g, tua, 0.9, () => { for (let q = 0; q <= w; q += 4) g.lineTo(q, 49 + i * 8 + Math.sin(q * 0.07 + i * 0.7) * 7); }); g.globalAlpha = 1;
  isi(g, '#f4eeda', () => g.ellipse(100, 49, 35, 33, 0, 0, 7)); garis(g, tua, 2, () => g.ellipse(100, 49, 35, 33, 0, 0, 7)); garis(g, tua, 0.9, () => g.ellipse(100, 49, 31, 29, 0, 0, 7));
  g.save(); g.beginPath(); g.ellipse(100, 49, 30, 28, 0, 0, 7); g.clip(); isi(g, tua, () => { g.moveTo(66, 66); g.lineTo(92, 32); g.lineTo(97, 36); g.lineTo(101, 31); g.lineTo(134, 66); }); isi(g, muda, () => g.arc(118, 36, 6, 0, 7)); isi(g, tua, () => g.rect(66, 66, 70, 14)); for (const q of [69, 73]) garis(g, '#f4eeda', 1.2, () => { g.moveTo(74, q); g.lineTo(126, q); }); g.restore();
  g.fillStyle = tua; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${nilai.length > 3 ? 19 : 24}px Georgia, serif`; for (const q of [38, 162]) g.fillText(nilai, q, 34); g.font = '700 9px Georgia, serif'; for (const q of [38, 162]) g.fillText('RUPIAH', q, 55); for (const q of [38, 162]) for (let i = 0; i < 6; i++) { g.save(); g.translate(q, 72); g.rotate(i * 1.047); garis(g, tua, 1.3, () => g.ellipse(0, -5, 2.6, 5, 0, 0, 7)); g.restore(); }
  g.restore(); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
/** Lembar yang sudah lama berpindah tangan: kusam, berlipat, dan bernoda. */
function lusuh(g: G2, x: number) {
  g.save(); g.translate(x, 404); g.beginPath(); g.rect(0, 0, 200, 98); g.clip(); g.fillStyle = 'rgba(150,116,70,.26)'; g.fillRect(0, 0, 200, 98);
  for (const [a, b, r, w] of [[24, 84, 20, .2], [176, 18, 24, .18], [122, 74, 15, .13], [64, 20, 12, .12]]) { const c = g.createRadialGradient(a, b, r * 0.3, a, b, r); c.addColorStop(0, `rgba(96,64,30,${w})`); c.addColorStop(0.85, `rgba(96,64,30,${w * 1.5})`); c.addColorStop(1, 'rgba(96,64,30,0)'); g.fillStyle = c; g.fillRect(0, 0, 200, 98); }
  const lipat = (...q: number[]) => { for (const [w, l, d] of [['rgba(60,44,30,.5)', 1.6, 0], ['rgba(255,250,232,.75)', 1.1, 1.4]] as const) garis(g, w, l, () => { for (let i = 0; i < q.length; i += 2) g.lineTo(q[i] + d, q[i + 1] + d * 0.6); }); };
  lipat(101, 0, 99, 34, 102, 70, 100, 98); lipat(0, 50, 46, 48, 110, 51, 200, 49); lipat(51, 0, 50, 98); lipat(150, 0, 152, 98); lipat(0, 18, 22, 0); lipat(178, 98, 200, 74); lipat(60, 62, 78, 88, 74, 98); lipat(118, 0, 132, 26, 150, 34);
  for (const [a, b, c] of [[0, 30, 5], [200, 62, 6], [70, 0, 5], [140, 98, 6], [0, 0, 8], [200, 98, 8]]) isi(g, '#8c7a5c', () => g.arc(a, b, c * 0.7, 0, 7)); g.restore();
}
/** Muka koin lima ratus: setangkai melati, angkanya di bawah. Lukisan sendiri. */
function melati(g: G2) {
  g.save(); g.translate(657, 447); isi(g, '#c6cbce', () => g.arc(0, 0, 41, 0, 7)); const c = g.createRadialGradient(-12, -14, 4, 0, 0, 40); c.addColorStop(0, '#eef1f2'); c.addColorStop(1, '#b9bfc3'); g.fillStyle = c; g.beginPath(); g.arc(0, 0, 38, 0, 7); g.fill();
  for (let i = 0; i < 40; i++) isi(g, '#8f979c', () => g.arc(Math.cos(i * 0.157) * 36.5, Math.sin(i * 0.157) * 36.5, 0.9, 0, 7)); g.lineWidth = 1.6;
  garis(g, '#6d767c', 2.2, () => { g.moveTo(-4, -4); g.quadraticCurveTo(-20, 0, -26, 10); g.moveTo(0, -8); g.quadraticCurveTo(16, -12, 22, -22); });
  const helai = (x: number, y: number, a: number, p: number, l: number, w: string) => { g.save(); g.translate(x, y); g.rotate(a); isi(g, w, () => { g.moveTo(0, 0); g.quadraticCurveTo(l, -p * 0.5, 0, -p); g.quadraticCurveTo(-l, -p * 0.5, 0, 0); }); garis(g, '#5f686e', 1.3, () => { g.moveTo(0, 0); g.quadraticCurveTo(l, -p * 0.5, 0, -p); g.quadraticCurveTo(-l, -p * 0.5, 0, 0); }); g.restore(); };
  helai(-14, 0, -2.1, 18, 7, '#98a1a6'); helai(-20, 5, -0.9, 15, 6, '#98a1a6'); helai(12, -12, 1.9, 17, 6, '#98a1a6'); for (let i = 0; i < 6; i++) helai(-1, -9, i * 1.047 + 0.2, 19, 8.5, '#fbfcfc'); isi(g, '#7d868b', () => g.arc(-1, -9, 3, 0, 7)); helai(21, -20, 0.5, 11, 5, '#fbfcfc');
  g.fillStyle = '#4c555b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 18px Georgia, serif'; g.fillText('500', 1, 22); g.font = '700 6px Georgia, serif'; g.fillText('RUPIAH', 1, 32); g.restore();
}
/** Pita bungkus Permen Aksara, tiga warna. Hurufnya melingkari permennya. */
const PITA = [[704, 454, '#faf3e2', 'AKSA'], [838, 454, '#7cc0e8', 'RMBT'], [704, 483, '#f3b6c4', 'NGDU']] as const;
function pitaHuruf(g: G2) { g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [x, y, w, h] of PITA) { g.fillStyle = w; g.fillRect(x, y, 132, 27); g.fillStyle = '#c8322a'; g.fillRect(x, y, 132, 2.5); g.fillRect(x, y + 24.5, 132, 2.5); g.font = '800 21px "Baloo 2", sans-serif'; [...h].forEach((q, i) => { g.fillStyle = i % 2 ? '#1f4f8a' : '#c8322a'; g.fillText(q, x + 17 + i * 33, y + 15); }); } g.textAlign = 'left'; g.textBaseline = 'alphabetic'; }
/** Permen berbungkus warna-warni yang bertumpuk di dalam toples. */
function isiToples(g: G2) {
  g.save(); g.beginPath(); g.rect(562, 346, 136, 54); g.clip(); g.fillStyle = '#c98a94'; g.fillRect(562, 346, 136, 54); const W = ['#f3b6c4', '#e2574c', '#f2c84a', '#8fd0e8', '#faf3e2', '#9bd07c'];
  for (let i = 0; i < 46; i++) { const k = i % 23; g.save(); g.translate(566 + (k % 8) * 18 + acak() * 7, 356 + Math.floor(k / 8) * 15 + acak() * 6); g.rotate(acak() * 3.1); const w = W[Math.floor(acak() * 6)]; isi(g, 'rgba(90,40,50,.35)', () => g.ellipse(1, 2, 9, 6, 0, 0, 7)); for (const s of [-1, 1]) isi(g, w, () => { g.moveTo(s * 5, 0); g.lineTo(s * 13, -5); g.lineTo(s * 13, 5); }); isi(g, w, () => g.ellipse(0, 0, 7.5, 5.4, 0, 0, 7)); garis(g, 'rgba(255,255,255,.75)', 1.5, () => { g.moveTo(-3, -4); g.lineTo(-1, 4); g.moveTo(2, -4); g.lineTo(4, 4); }); g.restore(); }
  g.restore();
}
/** Bingkai dan layar gimbot yang mati, ada pantulannya. */
function layarGimbot(g: G2) {
  g.save(); g.translate(564, 232); g.beginPath(); g.rect(0, 0, 132, 114); g.clip(); g.fillStyle = '#565b6e'; g.fillRect(0, 0, 132, 114); garis(g, '#a02c50', 2, () => { g.moveTo(6, 9); g.lineTo(126, 9); }); garis(g, '#4d5fa8', 2, () => { g.moveTo(6, 13); g.lineTo(126, 13); });
  const c = g.createLinearGradient(18, 20, 110, 98); c.addColorStop(0, '#77855a'); c.addColorStop(0.5, '#616d48'); c.addColorStop(1, '#566142'); isi(g, '#33363f', () => g.roundRect(17, 19, 98, 78, 3)); g.fillStyle = c; g.fillRect(20, 22, 92, 72); g.save(); g.beginPath(); g.rect(20, 22, 92, 72); g.clip(); isi(g, 'rgba(255,255,255,.14)', () => { g.moveTo(20, 66); g.lineTo(64, 22); g.lineTo(88, 22); g.lineTo(20, 90); }); g.restore();
  isi(g, '#5a2430', () => g.arc(9, 46, 2.6, 0, 7)); g.fillStyle = '#c9ccd6'; g.textAlign = 'center'; g.font = 'italic 800 12px Arial, sans-serif'; g.fillText('GIMBOT', 66, 109); g.textAlign = 'left'; g.restore();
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
  uangKertas(g, 4, '500', '#3d8250', '#cfe3c4'); uangKertas(g, 208, '1000', '#3a6a9e', '#c9dcea'); uangKertas(g, 412, '5000', '#94582c', '#ecd6b4'); lusuh(g, 208); layarGimbot(g); isiToples(g);
  // biji jagung
  g.fillStyle = '#c98a22'; g.fillRect(702, 130, 314, 320); for (let i = 0; i < 1500; i++) { const x = 706 + acak() * 306, y = 134 + acak() * 312, a = acak() * 3.1; isi(g, '#a86d18', () => g.ellipse(x + 1, y + 1.5, 7, 5.4, a, 0, 7)); isi(g, ['#f4c93f', '#f8d658', '#ecb52f'][i % 3], () => g.ellipse(x, y, 6.6, 5, a, 0, 7)); isi(g, 'rgba(255,246,200,.75)', () => g.ellipse(x - 1.5, y - 1.6, 2, 1.4, a, 0, 7)); }
  g.fillStyle = '#fff'; g.fillRect(702, 450, 322, 62); melati(g); pitaHuruf(g);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let gambar: THREE.Texture | null = null, bahan: THREE.Material | null = null; const jadi = new Map<string, THREE.BufferGeometry>();
const bahannya = () => (bahan ??= soft({ map: (gambar ??= lukis()), vertexColors: true }));
/** Bentuk dalam meter dan bilangan biasa: model aslinya dipadatkan (lihat hemat.py), jadi tidak bisa langsung digeser. Dipakai bersama: salin dulu kalau mau diubah. */
export function bentuk(n: BendaHalus) {
  let g = jadi.get(n); if (g) return g; const m = model('benda', n) as unknown as THREE.Mesh, a = m.geometry.attributes, k = a.position.count, b = (ambil: (v: number) => number[], s: number) => new THREE.BufferAttribute(new Float32Array(Array.from({ length: k }, (_, v) => ambil(v)).flat()), s);
  g = new THREE.BufferGeometry(); g.setAttribute('position', b((v) => [a.position.getX(v), a.position.getY(v), a.position.getZ(v)], 3)); g.setAttribute('normal', b((v) => [a.normal.getX(v), a.normal.getY(v), a.normal.getZ(v)], 3)); g.setAttribute('color', b((v) => [a.color.getX(v), a.color.getY(v), a.color.getZ(v)], 3)); g.setAttribute('uv', b((v) => [a.uv.getX(v) * 2.5 - 0.5, a.uv.getY(v) * 2.5 - 0.5], 2));
  g.setIndex(m.geometry.index!.clone()); m.updateMatrix(); g.applyMatrix4(m.matrix); jadi.set(n, g); return g;
}
/** Satu benda. Bentuknya salinan sendiri, jadi boleh digeser; gambarnya dipakai bersama. */
export function bendaHalus(...n: BendaHalus[]) { const g = n.length > 1 ? mergeGeometries(n.map(bentuk)) : bentuk(n[0]).clone(), m = new THREE.Mesh(g, bahannya()); m.castShadow = m.receiveShadow = true; return m; }
/** Warna titiknya dikali `w`, untuk bagian yang putih di modelnya. */
const warnai = (g: THREE.BufferGeometry, w: number) => { const c = g.attributes.color, q = new THREE.Color(w); for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * q.r, c.getY(i) * q.g, c.getZ(i) * q.b); return g; };
const jaring = (g: THREE.BufferGeometry, b = bahannya()) => { const m = new THREE.Mesh(g, b); m.castShadow = m.receiveShadow = true; return m; };
const LEMBAR = [500, 1000, 5000];
/** Uang kertas yang dikipaskan: [nilai, putaran di tempat jempolnya menjepit]. */
const JEPIT = [-0.04, 0.028] as const;
export function uangHalus(...isi: [nilai: number, putar?: number][]) {
  return jaring(mergeGeometries(isi.map(([n, a = 0], i) => { const g = bentuk('uang').clone(), u = g.attributes.uv, k = LEMBAR.indexOf(n) * 204 / 1024; for (let j = 0; j < u.count; j++) u.setX(j, u.getX(j) + k); return g.translate(-JEPIT[0], -JEPIT[1], 0).rotateZ(a).translate(...JEPIT, (i - (isi.length - 1) / 2) * 0.0009); })));
}
/** Uang logam, rebah di titik nol. */
export const koinHalus = (r: number, warna: number) => jaring(warnai(bentuk('koin').clone().scale(r / 0.031, 1, r / 0.031), warna));
/** Koin lima ratus bergambar melati. `tegak` = berdiri dijepit jari, seperti selembar uang. */
export function koinMelati(r: number, tegak = false) {
  const muka = [1, -1].map((s) => { const g = new THREE.CircleGeometry(0.0285, 26).rotateX((-s * Math.PI) / 2).translate(0, s * 0.0027, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (657 + (u.getX(i) - 0.5) * 78) / 1024, (447 - (u.getY(i) - 0.5) * 78) / 512); return g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(u.count * 3).fill(1), 3)); });
  const k = r / 0.031, g = mergeGeometries([warnai(bentuk('koin').clone(), 0xc4c9ce), ...muka]).scale(k, 1, k); if (tegak) g.rotateX(Math.PI / 2).translate(0, 0.034 + r * 0.55, 0); return jaring(g);
}
/** Tiga Permen Aksara di genggaman: bungkus polosnya dari model, pita hurufnya dipasang di sini. */
export const permenAksara = () => jaring(mergeGeometries([bentuk('permen').clone(), ...([[0.012, 0.066, 0.024, 1.15], [0.022, 0.032, 0, 1.4], [0.004, 0.066, -0.012, 2.3]] as const).map(([x, y, z, a], i) => { const g = new THREE.CylinderGeometry(0.0143, 0.0143, 0.02, 20, 1, true), u = g.attributes.uv, [px, py] = PITA[i]; for (let k = 0; k < u.count; k++) u.setXY(k, (px + u.getX(k) * 132) / 1024, (py + (1 - u.getY(k)) * 27) / 512); return g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(u.count * 3).fill(1), 3)).rotateZ(-Math.PI / 2 - a).translate(x, y, z); })]));
/** Joran bambu 2,6 m, pangkalnya di titik nol. `gagang` = warna lilitan talinya. */
export const joranHalus = (gagang: number) => jaring(mergeGeometries([bentuk('joran').clone(), warnai(bentuk('joran_gagang').clone(), gagang)]));
let pusar: THREE.Texture | null = null, kaca: THREE.Material | null = null;
/** Pusaran di dalam kelereng: pita putih dan pita gelap yang melintir dari kutub ke kutub. */
function lukisPusar() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d')!; g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, 128, 64);
  for (const [x, l, w] of [[10, 9, '#ffffff'], [24, 5, '#9a9a9a'], [52, 10, '#ffffff'], [64, 4, '#8c8c8c'], [92, 9, '#ffffff'], [108, 6, '#a4a4a4']] as const) for (const q of [-128, 0, 128]) garis(g, w, l, () => { g.moveTo(x + q - 22, -4); g.bezierCurveTo(x + q + 14, 18, x + q - 12, 44, x + q + 24, 68); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
/** Bahan kelereng kaca. Tanpa `warna`, warnanya dari titik. */
export const kacaKelereng = (warna?: number) => new THREE.MeshPhysicalMaterial({ color: warna ?? 0xffffff, map: (pusar ??= lukisPusar()), vertexColors: warna === undefined, roughness: 0.1, clearcoat: 1 });
/** Beberapa kelereng jadi satu: [x, y, z, warna]. */
export function kelerengHalus(r: number, isi: [x: number, y: number, z: number, warna: number][]) {
  return jaring(mergeGeometries(isi.map(([x, y, z, w], i) => { const g = new THREE.SphereGeometry(r, 20, 14), n = g.attributes.position.count, q = new THREE.Color(w); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, k) => [q.r, q.g, q.b][k % 3]), 3)); return g.rotateZ(0.7 + i).rotateY(i * 2.1).translate(x, y, z); })), (kaca ??= kacaKelereng()));
}
/** Tas terbuka dengan warna tas pemain: ritsleting dan labelnya tetap krem. */
export function tasHalus(warna: string) {
  const g = new THREE.Group(), m = bendaHalus('tas_terbuka'), c = m.geometry.attributes.color, w = new THREE.Color(warna), q = new THREE.Color();
  for (let i = 0; i < c.count; i++) { const gelap = c.getX(i); q.copy(w).lerp(KREM, c.getY(i)).multiplyScalar(gelap); c.setXYZ(i, q.r, q.g, q.b); }
  g.add(m, bendaHalus('isi_tas')); return g;
}
/** Warna bagian yang tidak ikut warna pilihan: alas sandal, ritsleting, dan label tas. */
export const KREM = new THREE.Color(0xe9dcc0);
