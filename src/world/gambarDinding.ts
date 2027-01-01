import * as THREE from 'three';
import { KANVAS, soft } from '../core/materials';
import { bulanKalender, lukisKalender } from './kalender';

// Kalender dan dua poster pahlawan di ruang tengah rumah Mbah. Tokohnya karangan. Satu gambar untuk ketiganya.
type G = CanvasRenderingContext2D;
const isi = (g: G, w: string, f: () => void) => { g.fillStyle = w; g.beginPath(); f(); g.fill(); }, garis = (g: G, w: string, l: number, f: () => void) => { g.strokeStyle = w; g.lineWidth = l; g.beginPath(); f(); g.stroke(); };
const TINTA = '#3a241c', KULIT = '#c98d5c';
/** Latar sinar matahari, pita judul di bawah, dan bingkai tipis. Ukurannya 318 x 448. */
function latar(g: G, a: string, b: string, judul: string, kata: string) {
  g.fillStyle = '#f3e7c8'; g.fillRect(0, 0, 318, 448); g.save(); g.beginPath(); g.rect(12, 12, 294, 424); g.clip(); g.fillStyle = a; g.fillRect(0, 0, 318, 448); for (let i = 0; i < 18; i++) isi(g, b, () => { const q = (i / 18) * 6.283; g.moveTo(159, 190); g.lineTo(159 + Math.cos(q) * 400, 190 + Math.sin(q) * 400); g.lineTo(159 + Math.cos(q + 0.175) * 400, 190 + Math.sin(q + 0.175) * 400); }); g.restore();
  return () => { isi(g, '#b3262a', () => g.rect(12, 356, 294, 80)); isi(g, '#f3e7c8', () => g.rect(12, 352, 294, 5)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 34px "Baloo 2", sans-serif'; g.fillStyle = '#fff3cf'; g.fillText(judul, 159, 384, 274); g.font = 'italic 700 19px Georgia, serif'; g.fillStyle = '#f7d98a'; g.fillText(kata, 159, 416, 270); garis(g, TINTA, 2, () => g.rect(12, 12, 294, 424));
    // lipatan dan warna yang memudar
    g.fillStyle = 'rgba(232,206,150,.2)'; g.fillRect(0, 0, 318, 448); for (const y of [149, 298]) { garis(g, 'rgba(80,56,36,.28)', 1.4, () => { g.moveTo(0, y); g.lineTo(318, y + 1); }); garis(g, 'rgba(255,250,230,.4)', 1, () => { g.moveTo(0, y + 2); g.lineTo(318, y + 3); }); } };
}
function wajah(g: G, x: number, y: number) {
  isi(g, '#a86c40', () => g.rect(x - 17, y + 34, 34, 34)); isi(g, KULIT, () => g.ellipse(x, y, 44, 50, 0, 0, 7)); for (const s of [-1, 1]) { isi(g, KULIT, () => g.ellipse(x + s * 44, y + 4, 8, 12, 0, 0, 7)); isi(g, '#fffaf0', () => g.ellipse(x + s * 17, y + 2, 9, 8, 0, 0, 7)); isi(g, TINTA, () => g.arc(x + s * 16, y + 2, 5, 0, 7)); garis(g, TINTA, 5, () => { g.moveTo(x + s * 7, y - 11); g.lineTo(x + s * 28, y - 17); }); } garis(g, '#8a5430', 3, () => { g.moveTo(x, y + 4); g.lineTo(x - 5, y + 17); g.lineTo(x + 3, y + 18); });
}
function pejuang(g: G) {
  const tutup = latar(g, '#e8a13c', '#f4c460', 'PAHLAWAN BANGSA', 'Berani karena benar'); g.lineCap = g.lineJoin = 'round';
  garis(g, '#8f6a34', 6, () => { g.moveTo(66, 352); g.lineTo(66, 40); }); isi(g, '#d23a34', () => { g.moveTo(66, 44); g.quadraticCurveTo(28, 34, 16, 50); g.lineTo(16, 78); g.quadraticCurveTo(30, 62, 66, 72); }); isi(g, '#fbf6ea', () => { g.moveTo(66, 72); g.quadraticCurveTo(30, 62, 16, 78); g.lineTo(16, 106); g.quadraticCurveTo(30, 90, 66, 100); });
  // bambu runcing di tangan kanannya
  garis(g, '#5f7d34', 15, () => { g.moveTo(252, 352); g.lineTo(252, 78); }); garis(g, '#9dbb5a', 9, () => { g.moveTo(252, 352); g.lineTo(252, 78); }); isi(g, '#e6dca0', () => { g.moveTo(244, 82); g.lineTo(260, 60); g.lineTo(260, 82); }); for (const y of [130, 186, 318]) garis(g, '#5f7d34', 3, () => { g.moveTo(245, y); g.lineTo(259, y); });
  isi(g, '#6d6a3e', () => { g.moveTo(76, 352); g.quadraticCurveTo(80, 244, 132, 236); g.lineTo(186, 236); g.quadraticCurveTo(222, 238, 236, 262); g.lineTo(262, 250); g.lineTo(272, 282); g.lineTo(234, 306); g.lineTo(238, 352); }); isi(g, '#8a8752', () => { g.moveTo(132, 236); g.lineTo(159, 276); g.lineTo(186, 236); }); garis(g, '#4a4828', 3, () => { g.moveTo(159, 276); g.lineTo(159, 352); }); garis(g, '#5a3a22', 11, () => { g.moveTo(112, 244); g.lineTo(206, 352); }); for (const y of [300, 330]) isi(g, '#d9c27a', () => g.arc(150, y, 4, 0, 7));
  isi(g, KULIT, () => g.roundRect(238, 244, 32, 34, 11)); for (const y of [253, 262, 271]) garis(g, '#8a5430', 2, () => { g.moveTo(242, y); g.lineTo(258, y); });
  wajah(g, 159, 178); garis(g, '#7a3c26', 4, () => { g.moveTo(144, 202); g.quadraticCurveTo(160, 209, 176, 200); }); isi(g, '#241a18', () => { g.moveTo(113, 166); g.quadraticCurveTo(108, 112, 159, 110); g.quadraticCurveTo(212, 112, 205, 166); g.lineTo(200, 152); g.lineTo(118, 152); }); isi(g, '#d23a34', () => g.roundRect(112, 142, 94, 10, 3)); isi(g, '#fbf6ea', () => g.roundRect(112, 152, 94, 10, 3)); isi(g, '#d23a34', () => { g.moveTo(206, 146); g.lineTo(236, 128); g.lineTo(230, 148); }); isi(g, '#fbf6ea', () => { g.moveTo(206, 156); g.lineTo(238, 154); g.lineTo(226, 168); }); tutup();
}
function guru(g: G) {
  const tutup = latar(g, '#5fa0a8', '#82bcc0', 'GURU PEJUANG', 'Membaca itu melawan'); g.lineCap = g.lineJoin = 'round';
  isi(g, '#f7f2e2', () => { g.moveTo(70, 352); g.quadraticCurveTo(76, 250, 130, 238); g.lineTo(188, 238); g.quadraticCurveTo(242, 250, 248, 352); }); isi(g, KULIT, () => { g.moveTo(134, 236); g.lineTo(159, 282); g.lineTo(184, 236); }); garis(g, '#c9b98e', 3, () => { g.moveTo(134, 238); g.lineTo(159, 284); g.lineTo(184, 238); g.moveTo(159, 284); g.lineTo(159, 300); }); isi(g, '#b3383a', () => { g.moveTo(182, 240); g.lineTo(218, 252); g.lineTo(206, 352); g.lineTo(168, 352); }); for (let i = 0; i < 4; i++) isi(g, '#e0b04a', () => g.arc(196 - i * 4, 262 + i * 24, 5, 0, 7));
  isi(g, '#2a1c1a', () => g.ellipse(159, 124, 60, 38, 0, 0, 7)); isi(g, '#2a1c1a', () => g.ellipse(210, 150, 22, 28, 0.3, 0, 7)); wajah(g, 159, 178); garis(g, '#9a3a34', 5, () => { g.moveTo(144, 200); g.quadraticCurveTo(159, 212, 174, 200); }); isi(g, '#2a1c1a', () => { g.moveTo(113, 176); g.quadraticCurveTo(108, 120, 159, 122); g.quadraticCurveTo(210, 120, 205, 176); g.quadraticCurveTo(196, 142, 159, 144); g.quadraticCurveTo(122, 142, 113, 176); }); for (const s of [-1, 1]) isi(g, '#e0b04a', () => g.arc(159 + s * 45, 198, 4.5, 0, 7)); for (let i = 0; i < 5; i++) isi(g, '#fbf6ea', () => g.ellipse(214 + Math.cos(i * 1.257) * 7, 132 + Math.sin(i * 1.257) * 7, 5, 4, i * 1.257, 0, 7)); isi(g, '#e0b04a', () => g.arc(214, 132, 3.5, 0, 7));
  // buku terbuka yang diangkatnya
  isi(g, '#7c2f2c', () => { g.moveTo(74, 300); g.lineTo(159, 314); g.lineTo(244, 300); g.lineTo(244, 348); g.lineTo(159, 362); g.lineTo(74, 348); }); for (const s of [-1, 1]) { isi(g, '#fbf3da', () => { g.moveTo(159, 308); g.quadraticCurveTo(159 + s * 40, 284, 159 + s * 79, 296); g.lineTo(159 + s * 79, 340); g.quadraticCurveTo(159 + s * 40, 330, 159, 353); }); for (let i = 0; i < 4; i++) garis(g, '#9a8a6a', 2, () => { g.moveTo(159 + s * 12, 310 + i * 9); g.quadraticCurveTo(159 + s * 40, 297 + i * 9, 159 + s * 68, 304 + i * 9); }); isi(g, KULIT, () => g.ellipse(159 + s * 82, 330, 12, 17, s * 0.3, 0, 7)); } garis(g, '#9a8a6a', 2, () => { g.moveTo(159, 308); g.lineTo(159, 353); }); tutup();
}
/** [lebar, tinggi, x, y, z, arah], dalam koordinat rumah. Kalender menutup kalender lama di modelnya. */
type Letak = [l: number, t: number, x: number, y: number, z: number, hadap: number, kotak: [number, number, number, number]];
const KALENDER: Letak[] = [[0.44, 0.55, 0.1, 2.05, -3.05, 0, [0, 0, 384, 480]]], POSTER: Letak[] = [[0.5, 0.704, -1.13, 1.58, -2.15, Math.PI / 2, [388, 0, 318, 448]], [0.5, 0.704, -1.13, 1.58, -0.85, Math.PI / 2, [706, 0, 318, 448]]];
function lembar(daftar: Letak[], tebal: number, mat: THREE.Material) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = []; for (const [l, t, x, y, z, a, [kx, ky, kw, kh]] of daftar) {
    const g = new THREE.BoxGeometry(l, t, tebal).translate(0, 0, tebal / 2).rotateY(a).translate(x, y, z), awal = pos.length / 3, u = g.attributes.uv; pos.push(...g.attributes.position.array);
    for (let i = 0; i < u.count; i++) { const muka = i >= 16 && i < 20, p = muka ? u.getX(i) : 0.01, q = muka ? u.getY(i) : 0.01; uv.push((kx + 1 + p * (kw - 2)) / 1024, 1 - (ky + 1 + (1 - q) * (kh - 2)) / 512); } for (const i of g.index!.array) idx.push(awal + i);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
export class GambarDinding {
  private g: G; private t: THREE.CanvasTexture; private bulan = -1;
  /** `utara` dan `sekat` = bagian rumah tempatnya menempel, supaya ikut tersembunyi kalau dindingnya disembunyikan. */
  constructor(utara: THREE.Object3D, sekat: THREE.Object3D, layer: number) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = (this.g = c.getContext('2d', KANVAS)!); g.save(); g.translate(388, 0); pejuang(g); g.restore(); g.save(); g.translate(706, 0); guru(g); g.restore();
    this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8; const mat = soft({ map: this.t }); for (const [induk, m] of [[utara, lembar(KALENDER, 0.02, mat)], [sekat, lembar(POSTER, 0.004, mat)]] as const) { m.layers.set(layer); induk.add(m); } this.tanggal(1);
  }
  tanggal(hari: number) { const b = bulanKalender(hari); if (b === this.bulan) return; this.bulan = b; this.g.save(); this.g.scale(1.5, 1.5); lukisKalender(this.g, b); this.g.restore(); this.t.needsUpdate = true; }
}
