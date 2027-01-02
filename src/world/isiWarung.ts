import * as THREE from 'three';
import { benda, type Benda } from '../render/kumpulan';
import { indeksRingan, pasangVersi, sambung } from '../render/versi';
import { bendaHalus, bentuk as halus, type BendaHalus } from './bendaHalus';
import { KANVAS, cahaya, soft } from '../core/materials';
import { NAMA_BARANG, type NamaBarang } from '../game/warungAturan';
import { bulanKalender, lukisKalender } from './kalender';
import { TEMPAT, diTapak } from './layout';

// Dagangan dan perabot di dalam warung Mbah. Semuanya satu geometri dan satu gambar label, jadi raknya yang penuh cukup digambar sekali.
// Barang yang laku disembunyikan dengan mengosongkan segitiganya. Bangunannya dari tools/blender/tempat.py.

type V3 = [number, number, number];
const W = TEMPAT.warung;
/** Bangunannya. Selama yang tampak versi jauhnya, raknya sudah berisi kotak polos dan isi ini tidak digambar. */
let rumah: Benda | undefined;

// ---------- label ----------
const PETAK = 128, KOLOM = 8, BARIS = 7;
type Lukis = (g: CanvasRenderingContext2D) => void;
/** Tulisan yang mengecil sendiri supaya muat selebar `w`. */
const tulis = (g: CanvasRenderingContext2D, t: string, y: number, besar: number, warna: string, w = 112, tepi?: string) => {
  let k = besar; do g.font = `800 ${k}px "Baloo 2", sans-serif`; while (g.measureText(t).width > w && --k > 8);
  g.textAlign = 'center'; g.textBaseline = 'middle'; if (tepi) { g.strokeStyle = tepi; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeText(t, 64, y); } g.fillStyle = warna; g.fillText(t, 64, y);
};
const latar = (g: CanvasRenderingContext2D, a: string, b = a, y = 64) => { g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.fillStyle = b; g.fillRect(0, y, 128, 128 - y); };
const bulat = (g: CanvasRenderingContext2D, x: number, y: number, r: number, w: string, rx = 1) => { g.fillStyle = w; g.beginPath(); g.ellipse(x, y, r * rx, r, 0, 0, 7); g.fill(); };
const garis = (g: CanvasRenderingContext2D, w: string, tebal: number, gambar: () => void) => { g.strokeStyle = w; g.lineWidth = tebal; g.lineCap = 'round'; g.beginPath(); gambar(); g.stroke(); };
const mangkuk: Lukis = (g) => { for (let i = 0; i < 4; i++) garis(g, '#f6d36a', 6, () => { g.moveTo(34, 84 - i * 7); g.bezierCurveTo(50, 70 - i * 7, 70, 98 - i * 7, 96, 80 - i * 6); }); g.fillStyle = '#fff6df'; g.beginPath(); g.arc(64, 84, 36, 0, Math.PI); g.fill(); bulat(g, 84, 68, 9, '#fff6df'); bulat(g, 84, 68, 5, '#f2b632'); };
/** Semua mereknya karangan. */
const LABEL = {
  polos: (g) => latar(g, '#ffffff'),
  mi: (g) => { latar(g, '#d8322c', '#f2b632', 74); tulis(g, 'MI JAGOAN', 26, 28, '#fff6df', 116, '#8a1c18'); mangkuk(g); },
  miSoto: (g) => { latar(g, '#2f8a54', '#f6e08a', 74); tulis(g, 'MI JAGOAN', 22, 26, '#fff6df', 112, '#1c5a35'); tulis(g, 'SOTO', 46, 20, '#f6e08a'); mangkuk(g); },
  kecap: (g) => { latar(g, '#f2c23c', '#d8322c', 92); bulat(g, 64, 44, 30, '#3a1c12'); bulat(g, 56, 36, 7, '#8a5a35'); tulis(g, 'KECAP', 80, 26, '#7a1c18'); tulis(g, 'CAP KENDIL', 110, 20, '#fff6df'); },
  sabun: (g) => { latar(g, '#e98aa8', '#fff0f4', 82); for (const [x, y, r] of [[36, 40, 16], [70, 30, 11], [92, 50, 15], [58, 58, 9]]) { bulat(g, x, y, r, '#fff6fa'); bulat(g, x - r / 4, y - r / 4, r / 2, '#f6b8cb'); } tulis(g, 'SABUN MELATI', 104, 20, '#a83a60'); },
  sabunHijau: (g) => { latar(g, '#7cc08a', '#f0fff0', 82); for (const [x, y, r] of [[36, 40, 16], [70, 30, 11], [92, 50, 15], [58, 58, 9]]) { bulat(g, x, y, r, '#f6fff6'); bulat(g, x - r / 4, y - r / 4, r / 2, '#b8e4c0'); } tulis(g, 'SABUN SIRIH', 104, 20, '#2a6a3c'); },
  kopi: (g) => { latar(g, '#4a2818', '#d8322c', 96); tulis(g, 'KOPI', 20, 26, '#f7c93e', 112, '#2a1410'); g.save(); g.translate(64, 62); g.lineJoin = 'round'; bulat(g, 0, 0, 31, '#f3e4c0'); g.fillStyle = '#e8b083'; g.strokeStyle = '#5a2c18'; g.lineWidth = 3; g.beginPath(); g.moveTo(-15, 22); g.lineTo(-15, -2); g.quadraticCurveTo(-5, -6, -4, -24); g.quadraticCurveTo(6, -28, 6, -14); g.lineTo(5, -4); g.lineTo(17, -4); g.quadraticCurveTo(22, 2, 17, 7); g.quadraticCurveTo(20, 12, 15, 15); g.quadraticCurveTo(16, 22, 9, 22); g.closePath(); g.fill(); g.stroke(); g.beginPath(); for (const y of [7, 15]) { g.moveTo(4, y); g.lineTo(16, y); } g.stroke(); g.fillStyle = '#2f6fb0'; g.fillRect(-24, -4, 10, 28); g.restore(); tulis(g, 'JEMPOL', 112, 28, '#fff6df'); },
  teh: (g) => { latar(g, '#2f7a46', '#f2c23c', 90); bulat(g, 64, 48, 32, '#f3e4c0'); g.fillStyle = '#3f9a56'; for (const a of [-0.7, 0, 0.7]) { g.save(); g.translate(64, 70); g.rotate(a); g.beginPath(); g.ellipse(0, -22, 8, 21, 0, 0, 7); g.fill(); g.restore(); } tulis(g, 'TEH', 109, 30, '#1c4a2a'); },
  garam: (g) => { latar(g, '#2f7fc0', '#ffffff', 60); garis(g, '#ffffff', 5, () => { for (let i = 0; i < 4; i++) { g.moveTo(4 + i * 32, 42); g.quadraticCurveTo(20 + i * 32, 22, 36 + i * 32, 42); } }); tulis(g, 'GARAM', 84, 32, '#1f4f8a'); tulis(g, 'CAP OMBAK', 112, 16, '#d8322c'); },
  tepung: (g) => { latar(g, '#f7f4ea', '#3a74b8', 92); bulat(g, 64, 50, 30, '#d9e8f4'); garis(g, '#d9a23c', 4, () => { g.moveTo(64, 78); g.lineTo(64, 34); }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) bulat(g, 64 + s * 8, 36 + i * 10, 7, '#e8b84a', 0.7); tulis(g, 'TEPUNG', 111, 26, '#ffffff'); },
  beras: (g) => { latar(g, '#f3ead0', '#c8452f', 94); garis(g, '#6a9a3c', 5, () => { g.moveTo(40, 86); g.quadraticCurveTo(50, 40, 88, 22); }); for (let i = 0; i < 6; i++) bulat(g, 52 + i * 8, 52 - i * 6, 7, '#e0b040', 0.6); tulis(g, 'BERAS', 112, 28, '#fff6df'); },
  obatNyamuk: (g) => { latar(g, '#1f6a45', '#f2c23c', 98); garis(g, '#e8f4d8', 7, () => { for (let a = 0; a < 17; a += 0.2) { const r = 5 + a * 2.1; g.lineTo(64 + Math.cos(a) * r, 50 + Math.sin(a) * r); } }); bulat(g, 101, 50, 5, '#f0582c'); tulis(g, 'OBAT NYAMUK', 113, 18, '#1c4a2a'); },
  chikiMerah: (g) => { latar(g, '#e2362c'); bulat(g, 64, 66, 40, '#f7c93e'); for (const [x, y] of [[50, 58], [74, 54], [62, 76], [84, 74], [44, 78]]) { bulat(g, x, y, 11, '#e88a2c'); bulat(g, x - 3, y - 3, 4, '#ffd89a'); } g.save(); g.translate(0, 8); g.rotate(-0.07); tulis(g, 'KRIUK', 16, 33, '#ffffff', 112, '#7a1410'); g.restore(); tulis(g, 'BALADO', 97, 14, '#ffffff', 100, '#7a1410'); tulis(g, 'BERHADIAH!', 113, 19, '#f7e03e', 118, '#7a1410'); },
  chikiBiru: (g) => { latar(g, '#2a62b8'); bulat(g, 64, 66, 40, '#fff0b0'); g.fillStyle = '#e8a03c'; for (const [x, y] of [[44, 60], [70, 52], [60, 80], [86, 72]]) { g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 14, y + 10); g.lineTo(x - 14, y + 10); g.fill(); } g.save(); g.translate(0, 8); g.rotate(-0.07); tulis(g, 'KRIUK', 16, 33, '#ffffff', 112, '#142f60'); g.restore(); tulis(g, 'JAGUNG', 97, 14, '#ffffff', 100, '#142f60'); tulis(g, 'BERHADIAH!', 113, 19, '#f7e03e', 118, '#142f60'); },
  chikiHijau: (g) => { latar(g, '#3f9a3c'); bulat(g, 64, 66, 40, '#f6e6b0'); for (const [x, y] of [[48, 56], [76, 58], [62, 78]]) { garis(g, '#e0a040', 7, () => g.arc(x, y, 10, 0, 7)); } g.save(); g.translate(0, 8); g.rotate(-0.07); tulis(g, 'KRIUK', 16, 33, '#ffffff', 112, '#1c4a1a'); g.restore(); tulis(g, 'KEJU', 97, 14, '#ffffff', 100, '#1c4a1a'); tulis(g, 'BERHADIAH!', 113, 19, '#f7e03e', 118, '#1c4a1a'); },
  umpan: (g) => { latar(g, '#3f8f5a', '#2a6a42', 92); bulat(g, 58, 50, 24, '#dfeaf0', 1.4); g.fillStyle = '#dfeaf0'; g.beginPath(); g.moveTo(84, 50); g.lineTo(110, 32); g.lineTo(110, 68); g.fill(); bulat(g, 42, 45, 4, '#221815'); tulis(g, 'PELET', 111, 28, '#fff6df'); },
  gelasan: (g) => { latar(g, '#f2e4c0', '#c23b6a', 92); garis(g, '#c23b6a', 3, () => { for (let i = 0; i < 9; i++) { g.moveTo(36, 20 + i * 8); g.lineTo(92, 26 + i * 8); } }); tulis(g, 'GELASAN', 111, 24, '#fff6df'); },
  lem: (g) => { latar(g, '#f7c93e', '#ffffff', 60); tulis(g, 'LEM', 34, 40, '#1f4f8a'); tulis(g, 'KERTAS', 92, 26, '#d8322c'); },
  /** Pita huruf di bungkus permen, tiga baris: putih, biru, merah muda. */
  huruf: (g) => { ['#faf3e2', '#7cc0e8', '#f3b6c4'].forEach((w, i) => { g.fillStyle = w; g.fillRect(0, i * 42, 128, 44); g.fillStyle = '#c8322a'; g.fillRect(0, i * 42, 128, 4); g.fillRect(0, i * 42 + 38, 128, 4); g.textAlign = 'center'; g.textBaseline = 'middle'; [...['AKSARA', 'FMBTRL', 'NDGSUP'][i]].forEach((h, k) => { g.save(); g.translate(11 + k * 21.3, i * 42 + 22); g.scale(0.62, 1); g.font = '800 34px "Baloo 2", sans-serif'; g.fillStyle = k % 2 ? '#1f4f8a' : '#c8322a'; g.fillText(h, 0, 0); g.restore(); }); }); },
  aksara: (g) => { latar(g, '#fff6df'); for (const [y, w] of [[0, '#c8322a'], [118, '#1f4f8a']] as const) { g.fillStyle = w; g.fillRect(0, y, 128, 10); } tulis(g, 'PERMEN', 32, 26, '#1f4f8a'); [...'AKSARA'].forEach((h, k) => { g.fillStyle = ['#c8322a', '#2f8a54', '#e8893c', '#2f6fb0', '#8a4aa0', '#c8322a'][k]; g.beginPath(); g.roundRect(5 + k * 20, 50 + (k % 2) * 4, 18, 34, 5); g.fill(); g.font = '800 25px "Baloo 2", sans-serif'; g.fillStyle = '#ffffff'; g.fillText(h, 14 + k * 20, 69 + (k % 2) * 4); }); tulis(g, 'SATU BUTIR SATU HURUF', 105, 15, '#3a241b', 118); },
  esLilin: (g) => { latar(g, '#ffffff', '#e8f6fa'); tulis(g, 'ES LILIN', 44, 34, '#d8322c'); (['#f08fb0', '#8ac84a', '#f2b632'] as const).forEach((w, i) => { g.fillStyle = w; g.fillRect(34 + i * 24, 70, 14, 40); bulat(g, 41 + i * 24, 70, 7, w); }); },
  radio: (g) => { latar(g, '#5a3a26'); g.fillStyle = '#d9b98a'; g.fillRect(8, 34, 60, 84); g.fillStyle = '#8a6844'; for (let i = 0; i < 9; i++) g.fillRect(12, 40 + i * 9, 52, 3); g.fillStyle = '#f3e4c0'; g.fillRect(8, 10, 112, 18); g.fillStyle = '#c8322a'; g.fillRect(58, 8, 3, 22); bulat(g, 96, 62, 18, '#2a211c'); bulat(g, 96, 62, 11, '#c9cfd0'); bulat(g, 96, 100, 10, '#2a211c'); },
  rokok: (g) => { latar(g, '#ded6c6', '#cfc6b4', 100); g.fillStyle = '#6b6258'; for (let i = 0; i < 6; i++) g.fillRect(20, 34 + i * 10, 88 - (i % 3) * 14, 4); },
  kardus: (g) => { latar(g, '#b98a56'); g.fillStyle = '#d9b98a'; g.fillRect(0, 58, 128, 12); tulis(g, 'MI JAGOAN', 32, 24, '#8a2a1c'); tulis(g, 'ISI 40', 96, 24, '#6b4a2c'); },
  uang: (g) => { latar(g, '#c8322a', '#8a1c18', 100); bulat(g, 64, 54, 36, '#f3e4c0'); bulat(g, 64, 54, 26, '#d8a25c'); for (const [x, y] of [[54, 46], [72, 44], [64, 60], [78, 60], [52, 62]]) bulat(g, x, y, 3, '#8a5a35'); tulis(g, 'BISKUIT', 113, 22, '#f7e0a0'); },
  gosok: (g) => { latar(g, '#2f7fc0', '#f2c23c', 88); garis(g, '#ffffff', 9, () => { for (const [x, y] of [[40, 34], [64, 52], [90, 32]]) { g.moveTo(x - 12, y); g.lineTo(x + 12, y); g.moveTo(x, y - 12); g.lineTo(x, y + 12); } }); tulis(g, 'CUCI BERSIH', 109, 20, '#1f4f8a'); },
} satisfies Record<string, Lukis>;
/** Kalender memakai kotak 256 x 320 sendiri di bawah petak-petaknya, karena angkanya kecil. */
type Label = keyof typeof LABEL | 'kalender';
const URUT = Object.keys(LABEL) as (keyof typeof LABEL)[];
/** Titik (a, b) di dalam petak label, 0..1 dari kiri bawah. Tepinya disisihkan supaya warnanya tidak bocor dari petak sebelah. */
const uvLabel = (l: Label, a: number, b: number): [number, number] => { if (l === 'kalender') return [(1 + a * 254) / 1024, 1 - (513 + (1 - b) * 318) / 896]; const i = URUT.indexOf(l), s = 0.03, k = (v: number) => (l === 'polos' ? 0.5 : s + v * (1 - 2 * s)); return [((i % KOLOM) + k(a)) / KOLOM, 1 - (Math.floor(i / KOLOM) + 1 - k(b)) / BARIS]; };
const kalenderDi = (g: CanvasRenderingContext2D, b: number) => { g.save(); g.translate(0, 512); lukisKalender(g, b); g.restore(); };
function lukisLabel() {
  const c = document.createElement('canvas'); c.width = PETAK * KOLOM; c.height = PETAK * BARIS; const g = c.getContext('2d', KANVAS)!;
  URUT.forEach((l, i) => { g.save(); g.translate((i % KOLOM) * PETAK, Math.floor(i / KOLOM) * PETAK); g.beginPath(); g.rect(0, 0, PETAK, PETAK); g.clip(); (LABEL[l] as Lukis)(g); g.restore(); }); kalenderDi(g, 0);
  // label yang lama dipajang: warnanya pudar sedikit ke krem, tulisannya tetap terbaca
  g.fillStyle = 'rgba(226,210,176,.16)'; g.fillRect(0, 0, c.width, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------- perakit ----------
const C = new THREE.Color(), P = new THREE.Vector3(), NOR = new THREE.Vector3();
class Tukang {
  private pos: number[] = []; private nor: number[] = []; private uv: number[] = []; private col: number[] = []; readonly idx: number[] = []; private m = new THREE.Matrix4();
  /** Rakit `fn` di letak dan arah ini. */
  di(x: number, y: number, z: number, ry: number, fn: () => void, skala = 1) { const lama = this.m.clone(); this.m.multiply(new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(skala, skala, skala)).setPosition(x, y, z)); fn(); this.m = lama; }
  /** Miringkan `fn` ke depan sebesar `a`. */
  condong(a: number, fn: () => void) { const lama = this.m.clone(); this.m.multiply(new THREE.Matrix4().makeRotationX(a)); fn(); this.m = lama; }
  /** `label` menempel di sisi yang menghadap +z, sisanya memakai `warna`. `semua` = seluruh bentuknya memakai uv sendiri. */
  bentuk(geo: THREE.BufferGeometry, warna: number, label?: Label, semua = false) {
    const p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv, awal = this.pos.length / 3, putar = new THREE.Matrix3().getNormalMatrix(this.m); C.set(warna);
    for (let i = 0; i < p.count; i++) {
      const depan = !!label && (semua || n.getZ(i) > 0.4); P.fromBufferAttribute(p, i).applyMatrix4(this.m); NOR.fromBufferAttribute(n, i).applyMatrix3(putar).normalize(); this.pos.push(P.x, P.y, P.z); this.nor.push(NOR.x, NOR.y, NOR.z);
      this.uv.push(...(depan ? uvLabel(label, u.getX(i), u.getY(i)) : uvLabel('polos', 0, 0))); depan ? this.col.push(1, 1, 1) : this.col.push(C.r, C.g, C.b);
    }
    for (let i = 0, j = geo.index?.count ?? p.count; i < j; i++) this.idx.push(awal + (geo.index ? geo.index.getX(i) : i)); geo.dispose();
  }
  /** Bentuk halus dari benda.glb di titik nol `di`, warna titiknya dikali `warna`. */
  benda(n: BendaHalus, warna = 0xffffff) {
    const g = halus(n), p = g.attributes.position, k = g.attributes.color, q = g.attributes.normal, awal = this.pos.length / 3, putar = new THREE.Matrix3().getNormalMatrix(this.m), polos = uvLabel('polos', 0, 0); C.set(warna);
    for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i).applyMatrix4(this.m); NOR.fromBufferAttribute(q, i).applyMatrix3(putar).normalize(); this.pos.push(P.x, P.y, P.z); this.nor.push(NOR.x, NOR.y, NOR.z); this.uv.push(...polos); this.col.push(k.getX(i) * C.r, k.getY(i) * C.g, k.getZ(i) * C.b); }
    for (let i = 0; i < g.index!.count; i++) this.idx.push(awal + g.index!.getX(i));
  }
  kotak(w: number, h: number, d: number, x: number, y: number, z: number, warna: number, label?: Label) { this.bentuk(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), warna, label); }
  tabung(r0: number, r1: number, h: number, x: number, y: number, z: number, warna: number, seg = 14) { this.bentuk(new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h / 2, z), warna); }
  bola(r: number, x: number, y: number, z: number, warna: number, s: V3 = [1, 1, 1], halus = 10) { this.bentuk(new THREE.SphereGeometry(r, halus, Math.max(4, halus - 3)).scale(...s).translate(x, y, z), warna); }
  /** Label melengkung di muka tabung. */
  lengkung(r: number, h: number, x: number, y: number, z: number, label: Label, lebar = 2) { this.bentuk(new THREE.CylinderGeometry(r, r, h, 10, 1, true, -lebar / 2, lebar).translate(x, y + h / 2, z), 0xffffff, label, true); }
  /** Bungkus plastik berisi: tebal di tengah, rapat di tepinya. */
  bantal(w: number, h: number, d: number, warna: number, label: Label, [depan, belakang] = [4, 2]) {
    for (const s of [1, -1]) {
      const g = new THREE.PlaneGeometry(w, h, s > 0 ? depan : belakang, s > 0 ? depan : belakang), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (d / 2) * (1 - Math.abs((2 * p.getX(i)) / w) ** 3) * (1 - Math.abs((2 * p.getY(i)) / h) ** 4));
      g.computeVertexNormals(); if (s < 0) g.rotateY(Math.PI); g.translate(0, h / 2, 0); this.bentuk(g, warna, s > 0 ? label : undefined, s > 0);
    }
  }
  jadi() {
    const g = new THREE.BufferGeometry(), f = (a: number[], n: number) => new THREE.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(this.pos, 3)); g.setAttribute('normal', f(this.nor, 3)); g.setAttribute('uv', f(this.uv, 2)); g.setAttribute('color', f(this.col, 3));
    g.setIndex(new THREE.BufferAttribute(this.pos.length / 3 > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1)); return g;
  }
}

// ---------- bentuk tiap barang ---------- alasnya di titik nol, mukanya ke +z
const KELERENG = [0x4d9fd0, 0xd9584c, 0x5fae62, 0xf7c93e, 0x9a6ac0], PERMEN = [0xfaf3e2, 0x7cc0e8, 0xf3b6c4];
const ES = [0xf08fb0, 0x8ac84a, 0xf2b632];
const plastik = (t: Tukang, isi: number, ikat: number, r = 0.08) => { t.bola(r, 0, r, 0, isi, [1, 1, 0.8], 10); t.tabung(r * 0.4, r * 0.16, 0.035, 0, r * 1.9, 0, 0xe6eaec, 8); t.tabung(r * 0.15, r * 0.5, 0.06, 0, r * 2.25, 0, 0xf0f3f4, 8); t.tabung(r * 0.24, r * 0.24, 0.012, 0, r * 2.2, 0, ikat, 8); };
const CHIKI = [['chikiMerah', 0xe2362c], ['chikiBiru', 0x2a62b8], ['chikiHijau', 0x3f9a3c]] as const;
/** Renceng chiki di palang, [renceng, urutan dari atas]. Di depan tempat Farel melayani dibuat pendek supaya pembelinya tetap terlihat. Yang paling bawah diambil dulu. */
const RENCENG = Array.from({ length: 5 }, (_, k) => Array.from({ length: 16 }, (_, i) => [i, k] as const).filter(([i]) => k < (i < 10 ? 4 + ((i * 7) % 2) : 3)).reverse()).flat();
const KERTAS = [0xffffff, 0x8a5ac0, 0xe98ac0, 0x5fae4d, 0x3f8fd0, 0xf7c93e, 0xd8322c], LAYANGAN = [[0xd8322c, 0xf7c93e], [0x3f8fd0, 0xffffff]];
/** Condongnya gulungan kertas ke-`i` di dalam embernya. */
const condong = (i: number): [number, number] => { const a = i * 0.9, r = i ? 0.068 : 0; return [Math.cos(a) * r, Math.sin(a) * r]; };
const BENTUK: Record<NamaBarang, (t: Tukang, i: number) => void> = {
  kertas: (t, i) => { const [x, z] = condong(i); t.bentuk(new THREE.CylinderGeometry(0.026, 0.026, 0.33, 8).rotateZ(-x * 2).rotateX(z * 2).translate(0, 0.165, 0), KERTAS[i]); },
  gelasan: (t) => { t.tabung(0.066, 0.066, 0.12, 0, 0, 0, 0xc23b6a, 14); t.lengkung(0.0675, 0.1, 0, 0.01, 0, 'gelasan', 2.2); },
  lem: (t) => { t.kotak(0.05, 0.075, 0.03, 0, 0, 0, 0xf7f0d8, 'lem'); t.tabung(0.012, 0.005, 0.03, 0, 0.075, 0, 0xd8322c, 6); },
  layangan: (t, i) => t.di(0, 0.25, 0, 0, () => {
    const [a, b] = LAYANGAN[i], muka = (q: number[][]) => new THREE.ShapeGeometry(new THREE.Shape(q.map(([x, y]) => new THREE.Vector2(x, y)))), s = [[0, 0.25], [0.21, 0.07], [0, -0.25], [-0.21, 0.07]];
    t.bentuk(muka(s), a); t.bentuk(muka(s).rotateY(Math.PI), a); for (const q of [[[0, 0.25], [0.21, 0.07], [0, 0.07]], [[0, 0.07], [0, -0.25], [-0.21, 0.07]]]) t.bentuk(muka(q).translate(0, 0, 0.002), b);
    t.kotak(0.007, 0.5, 0.006, 0, -0.25, 0.006, 0xd7b066); t.bentuk(new THREE.CylinderGeometry(0.0035, 0.0035, 0.42, 5).rotateZ(1.57).translate(0, 0.07, 0.008), 0xd7b066); for (let k = 0; k < 4; k++) t.bentuk(new THREE.ConeGeometry(0.022, 0.05, 3).rotateZ(k % 2 ? 1.2 : -1.2).translate((k % 2) * 0.03 - 0.015, -0.29 - k * 0.05, 0.004), k % 2 ? a : b); t.kotak(0.003, 0.2, 0.003, 0, 0.25, 0, 0xf4efe6);
  }),
  chiki: (t, i) => { const [l, w] = CHIKI[(RENCENG[i][0] * 2) % 3]; t.bantal(0.155, 0.176, 0.05, w, l, [3, 1]); },
  esLilin: (t, i) => { t.tabung(0.02, 0.02, 0.13, 0, 0, 0, ES[i % 3], 10); t.bola(0.02, 0, 0.13, 0, ES[i % 3], [1, 1, 1], 8); t.tabung(0.007, 0.016, 0.035, 0, 0.145, 0, 0xf6dfe8, 6); },
  permen: (t) => [[-0.028, 0.02], [0.026, 0.024], [0, 0.055]].forEach(([x, y], i) => { t.bola(0.021, x, y, 0, PERMEN[i], [1.25, 1, 1], 8); for (const s of [-1, 1]) t.bentuk(new THREE.ConeGeometry(0.015, 0.02, 6).rotateZ(s * 1.57).translate(x + s * 0.034, y, 0), PERMEN[i]); const g = new THREE.CylinderGeometry(0.0216, 0.0216, 0.019, 12, 1, true), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setY(k, (2 - i + u.getY(k)) / 3); t.bentuk(g.rotateZ(1.57).translate(x, y, 0), 0xffffff, 'huruf', true); }),
  kelereng: (t, i) => [[-0.03, 0, 0.02], [0.03, 0, 0.022], [0, 0, -0.03], [0.004, 0.036, 0.002]].forEach(([x, y, z], k) => t.bola(0.022, x, y + 0.022, z, KELERENG[(i + k) % 5], [1, 1, 1], 9)),
  umpan: (t) => { t.benda('kaleng_umpan'); t.lengkung(0.0501, 0.062, 0, 0.0075, 0, 'umpan', 2.2); },
  jagung: (t, i) => { for (let k = 0; k < 6; k++) { const a = k * 2.4 + i, r = 0.018 * k ** 0.5; t.bola(0.017, Math.cos(a) * r * 1.6, 0.012 + (k ? 0 : 0.012), Math.sin(a) * r * 1.6, (i + k) % 4 ? 0xf0c33a : 0xf9dc74, [1, 0.8, 1.2], 5); } },
  kopi: (t) => t.bantal(0.11, 0.17, 0.035, 0x4a2818, 'kopi'), teh: (t) => t.kotak(0.14, 0.17, 0.08, 0, 0, 0, 0x2f7a46, 'teh'), mi: (t, i) => t.bantal(0.18, 0.16, 0.07, i % 6 < 3 ? 0xd8322c : 0x2f8a54, i % 6 < 3 ? 'mi' : 'miSoto'),
  gula: (t) => plastik(t, 0xf3e2b4, 0x2f7fc0, 0.09), garam: (t) => t.bantal(0.15, 0.18, 0.08, 0xf4f6f6, 'garam'), tepung: (t) => t.kotak(0.15, 0.21, 0.09, 0, 0, 0, 0xf7f4ea, 'tepung'),
  kecap: (t) => { t.benda('botol_kecap'); t.lengkung(0.0449, 0.118, 0, 0.026, 0, 'kecap', 2.4); },
  sabun: (t, i) => t.kotak(0.17, 0.1, 0.09, 0, 0, 0, i % 2 ? 0x7cc08a : 0xe98aa8, i % 2 ? 'sabunHijau' : 'sabun'), obatNyamuk: (t) => t.kotak(0.18, 0.18, 0.045, 0, 0, 0, 0x1f6a45, 'obatNyamuk'),
  telur: (t, i) => t.bola(0.027, 0, 0.032, 0, i % 5 === 2 ? 0xf0cfa8 : 0xd9a273, [0.86, 1.15, 0.86], 8), beras: (t) => t.bantal(0.22, 0.27, 0.12, 0xf3ead0, 'beras'),
  minyak: (t) => t.benda('botol_minyak'),
  kerupuk: (t) => t.benda('kerupuk'),
};
/** Tinggi barangnya, untuk titik tengahnya. */
const TINGGI: Record<NamaBarang, number> = { chiki: 0.18, kertas: 0.33, gelasan: 0.12, lem: 0.1, layangan: 0.5, esLilin: 0.16, permen: 0.07, kelereng: 0.08, umpan: 0.08, jagung: 0.05, kopi: 0.17, teh: 0.17, mi: 0.16, gula: 0.2, garam: 0.18, tepung: 0.21, kecap: 0.27, sabun: 0.1, obatNyamuk: 0.18, telur: 0.06, beras: 0.27, minyak: 0.27, kerupuk: 0.24 };

// ---------- letak ---------- u = kanan, v = ke depan, dari tengah warung (sama dengan tapaknya)
/** Permukaan tiap papan rak dan meja, dan barisan belakang serta depannya. */
const PAPAN = [0.775, 1.275, 1.775, 2.275], MEJA = 1.115, BELAKANG = -2.12, DEPAN = -1.9;
export const TOPLES_KELERENG: V3 = [-2.34, MEJA, 1.1], TERMOS: V3 = [-0.16, 0.18, 1.52], KARUNG: V3 = [-2.4, 0.18, 1.56], TELUR: V3 = [-1.2, MEJA, 1.05];
/** Barang berjajar di rak: `k` kolom, dua baris, `tumpuk` lapis. Urut dari yang paling belakang dan paling bawah, supaya yang laku diambil dari depan atas. */
const jajar = (u: number, y: number, k: number, sela: number, tumpuk = 1, tinggi = 0): V3[] => [BELAKANG, DEPAN].flatMap((v) => Array.from({ length: tumpuk * k }, (_, i): V3 => [u + (i % k) * sela, PAPAN[y] + Math.floor(i / k) * tinggi, v]));
const LETAK: Record<NamaBarang, V3[]> = {
  chiki: RENCENG.map(([i, k]): V3 => [i < 10 ? -2.48 + i * 0.185 : 0.16 + (i - 10) * 0.19, 2.34 - k * 0.182, 1.1 + ((i * 5 + k * 3) % 4) * 0.008]),
  kertas: KERTAS.map((_, i): V3 => { const [x, z] = condong(i); return [-2.2 + x, PAPAN[1] + 0.075, -1.98 + z]; }), gelasan: Array.from({ length: 5 }, (_, i): V3 => [-1.88 + (i % 3) * 0.17 + (i > 2 ? 0.085 : 0), PAPAN[1] + (i > 2 ? 0.125 : 0), -1.93]),
  lem: Array.from({ length: 3 }, (_, i): V3 => [-0.92 + i * 0.066, MEJA + 0.016, 1.1]), layangan: [[1.62, 1.87, 1.44], [2.2, 1.91, 1.44]],
  mi: jajar(-2.35, 2, 3, 0.2, 2, 0.162), kopi: jajar(-1.6, 2, 6, 0.125), teh: jajar(-0.66, 2, 3, 0.165), sabun: jajar(0.62, 2, 2, 0.19, 2, 0.102), obatNyamuk: jajar(1.75, 2, 3, 0.21),
  garam: jajar(-0.98, 1, 3, 0.17), gula: jajar(0.62, 1, 3, 0.21), tepung: jajar(1.3, 1, 3, 0.175), kecap: jajar(2.02, 1, 3, 0.125), beras: jajar(-2.3, 0, 3, 0.25), minyak: jajar(-1.32, 0, 3, 0.135), kerupuk: jajar(0.6, 0, 4, 0.175),
  telur: Array.from({ length: 30 }, (_, i): V3 => [TELUR[0] - 0.15 + (i % 6) * 0.06, TELUR[1] + 0.02, TELUR[2] - 0.12 + Math.floor(i / 6) * 0.06]),
  umpan: Array.from({ length: 6 }, (_, i): V3 => (i < 3 ? [0.14 + i * 0.125, MEJA, 1.17] : [0.2025 + (i === 5 ? 0.0625 : (i - 3) * 0.125), MEJA + (i === 5 ? 0.17 : 0.085), 1.17])),
  kelereng: Array.from({ length: 12 }, (_, i): V3 => { const a = i * 2.1, r = i % 4 ? 0.062 : 0; return [TOPLES_KELERENG[0] + Math.cos(a) * r, TOPLES_KELERENG[1] + 0.012 + Math.floor(i / 4) * 0.062, TOPLES_KELERENG[2] + Math.sin(a) * r]; }),
  esLilin: Array.from({ length: 6 }, (_, i): V3 => [TERMOS[0] - 0.09 + (i % 3) * 0.09, 0.85, TERMOS[2] - 0.045 + Math.floor(i / 3) * 0.09]),
  jagung: Array.from({ length: 20 }, (_, i): V3 => { const a = i * 2.4, r = 0.17 * Math.sqrt(((i * 7) % 10) / 10); return [KARUNG[0] + Math.cos(a) * r, KARUNG[1] + 0.42 + Math.floor(i / 10) * 0.035, KARUNG[2] + Math.sin(a) * r]; }),
  permen: [[0.98, MEJA + 0.31, 1.08]], // toplesnya sendiri digambar di game/peraga.ts
};
/** Arah hadap tiap barang supaya raknya tidak terlalu rapi. */
const miring = (n: NamaBarang, i: number) => (n === 'kertas' ? 0 : n === 'jagung' || n === 'telur' || n === 'esLilin' ? i * 1.3 : (((i * 37 + n.length * 11) % 13) / 13 - 0.5) * 0.2);

/** Yang tidak pernah berkurang: pajangan, wadah, dan perabot. */
function pajangan(t: Tukang) {
  // rokok dibelakangi, dan kardus di rak paling atas
  for (let i = 0; i < 16; i++) t.di(-2.4 + (i % 8) * 0.095, PAPAN[3] + (i > 7 ? 0.122 : 0), -1.93, 0, () => t.kotak(0.085, 0.12, 0.04, 0, 0, 0, 0xcfc6b4, 'rokok'));
  for (const [u, a] of [[-1.25, 0.05], [-0.72, -0.04], [0.75, 0.03], [1.28, -0.06]]) t.di(u, PAPAN[3], -2.02, a, () => t.kotak(0.46, 0.28, 0.32, 0, 0, 0, 0xb98a56, 'kardus'));
  for (let i = 0; i < 5; i++) t.di(1.8 + i * 0.16, PAPAN[3], -1.96, 0.05 * (i % 3), () => t.bantal(0.15, 0.21, 0.07, 0x2f7fc0, 'gosok'));
  // ember kertas layangan
  t.di(-2.2, PAPAN[1], -1.98, 0, () => { t.tabung(0.1, 0.125, 0.16, 0, 0, 0, 0xe8893c, 14); });
  for (let i = 0; i < 6; i++) t.di(1.5 + (i % 3) * 0.3, PAPAN[0], i < 3 ? -2.1 : -1.93, 0.04, () => { t.tabung(0.075, 0.09, 0.16 + (i % 2) * 0.05, 0, 0, 0, [0x3f8fd0, 0xd8483a, 0x5fae74][i % 3], 14); t.tabung(0.094, 0.094, 0.014, 0, 0.16 + (i % 2) * 0.05, 0, 0xf4f4ee, 14); });
  // meja: toples kue, laci lem dan karet, rak telur, tutup toples kelereng, dan radio
  const stoples = (r: number, u: number, h: number, v: number, warna: number) => { t.di(u, MEJA + h - 0.002, v, 0.3, () => t.benda('stoples_tutup', warna), r / 0.1); t.bentuk(new THREE.LatheGeometry([[0, 0.009], [r * 0.9, 0.009], [r * 0.93, 0.006], [r * 0.93, 0], [r * 0.97, 0.002], [r * 0.985, 0.007]].map(([x, y]) => new THREE.Vector2(x, y)), 26).translate(u, MEJA, v), 0xc9dfe2); };
  for (const [u, i] of [[-2.05, 0], [-1.79, 1]] as const) { for (let k = 0; k < 14; k++) { const a = k * 2.4, r = k % 5 ? 0.058 : 0; t.di(u + Math.cos(a) * r, MEJA + (i ? 0.03 : 0.036) + Math.floor(k / 5) * 0.05, 1.12 + Math.sin(a) * r, a, () => (i ? t.benda('nastar') : t.condong(0.25 + (k % 4) * 0.35, () => t.benda('kue')))); } stoples(0.1, u, 0.22, 1.12, i ? 0x3f86c9 : 0xd8463c); }
  stoples(0.115, TOPLES_KELERENG[0], 0.25, TOPLES_KELERENG[2], 0xe3b13e);
  t.di(TELUR[0], TELUR[1], TELUR[2], 0, () => { t.kotak(0.4, 0.03, 0.34, 0, 0, 0, 0x9a8f80); for (const s of [-1, 1]) t.kotak(0.4, 0.05, 0.012, 0, 0, s * 0.166, 0x857a6c); });
  t.di(-0.84, MEJA, 1.08, 0.04, () => { t.kotak(0.27, 0.012, 0.24, 0, 0, 0, 0x8a6240); for (const s of [-1, 1]) { t.kotak(0.27, 0.06, 0.012, 0, 0, s * 0.114, 0xa87b4e); t.kotak(0.012, 0.06, 0.24, s * 0.129, 0, 0, 0xa87b4e); } t.bola(0.013, 0, 0.032, 0.124, 0xd9b45c, [1, 1, 1], 6); for (let i = 0; i < 6; i++) t.bentuk(new THREE.TorusGeometry(0.018, 0.0035, 4, 12).rotateX(1.5).translate(0.09 + (i % 2) * 0.014, 0.018 + i * 0.006, -0.05 + (i % 3) * 0.05), [0xd8483a, 0xf2c23c, 0x3f8fd0][i % 3]); });
  t.di(-1.52, MEJA, 0.93, 0.12, () => t.benda('radio'));
  // termos es di atas bangku kecil dengan tutup bersandar di kakinya, dan karung jagung di samping meja
  t.di(TERMOS[0], TERMOS[1], TERMOS[2], 0, () => { t.kotak(0.4, 0.035, 0.3, 0, 0.32, 0, 0xa87b4e); for (const x of [-0.16, 0.16]) for (const z of [-0.11, 0.11]) t.kotak(0.035, 0.32, 0.035, x, 0, z, 0x7d5a3a); t.kotak(0.36, 0.3, 0.26, 0, 0.355, 0, 0xf4f6f6, 'esLilin'); t.kotak(0.375, 0.05, 0.275, 0, 0.64, 0, 0x2f7fc0); t.kotak(0.32, 0.004, 0.22, 0, 0.6905, 0, 0xcfe6f0); t.bentuk(new THREE.BoxGeometry(0.035, 0.3, 0.27).rotateZ(0.2).translate(0.245, 0.15, 0.02), 0x2f7fc0); });
  const karung = (r: number, h: number, isi: number, label?: Label) => { t.bentuk(new THREE.LatheGeometry([[0, 0], [r * 0.9, 0], [r * 1.06, h * 0.2], [r, h * 0.7], [r * 0.9, h * 0.93], [r * 1.02, h], [r * 0.98, h * 1.05], [r * 0.84, h * 0.97]].map(([x, y]) => new THREE.Vector2(x, y)), 16), 0xd9c49a); t.bentuk(new THREE.CircleGeometry(r * 0.9, 16).rotateX(-Math.PI / 2).translate(0, h * 0.92, 0), isi); if (label) t.lengkung(r * 1.045, h * 0.42, 0, h * 0.24, 0, label, 1.3); };
  t.di(...KARUNG, 0, () => karung(0.21, 0.46, 0xd9a52a)); t.di(-2.32, 0.18, -1.3, 0.9, () => { karung(0.25, 0.56, 0xf7f2e4, 'beras'); t.bola(0.17, 0, 0.5, 0, 0xfaf6ea, [1, 0.35, 1], 10); }); t.di(-2.3, 0.18, -0.72, 1.3, () => karung(0.23, 0.5, 0xf7f2e4, 'beras'));
  t.lengkung(0.1312, 0.15, 0.98, MEJA + 0.06, 1.08, 'aksara', 1.5); // label toples permen, toplesnya di game/peraga.ts
  // kalender dan kipas di dinding samping, tempat duduk Mbah, kabel lampu, dan gantungan kresek
  t.di(-2.645, 1.42, 0.05, Math.PI / 2, () => { t.kotak(0.4, 0.5, 0.012, 0, 0, 0, 0xfbf6e6, 'kalender'); t.kotak(0.42, 0.025, 0.02, 0, 0.5, 0.004, 0xc8322a); });
  t.di(...KIPAS, -Math.PI / 2, () => { t.kotak(0.06, 0.1, 0.12, 0, -0.05, -0.1, 0x7d868b); t.bola(0.045, 0, 0, -0.03, 0x4a8a78, [1, 1, 1.2], 8); for (const z of [0.0, 0.065]) t.bentuk(new THREE.TorusGeometry(0.16, 0.005, 5, 22).translate(0, 0, z), 0xdfe6e4); for (let i = 0; i < 6; i++) t.bentuk(new THREE.BoxGeometry(0.32, 0.004, 0.004).rotateZ((i * Math.PI) / 6).translate(0, 0, 0.066), 0xdfe6e4); });
  t.di(DUDUK_MBAH.u, 0.18, DUDUK_MBAH.v, 0, () => { t.kotak(0.5, 0.04, 0.34, 0, 0.38, 0, 0xa87b4e); t.kotak(0.42, 0.05, 0.03, 0, 0.18, 0, 0x8a6644); for (const x of [-0.2, 0.2]) for (const z of [-0.13, 0.13]) t.kotak(0.045, 0.38, 0.045, x, 0, z, 0x7d5a3a); });
  t.tabung(0.006, 0.006, 0.24, 0.6, 2.5, 0.2, 0x2a211c, 6); t.tabung(0.03, 0.018, 0.05, 0.6, 2.475, 0.2, 0x3a302a, 10);
  t.di(GANTUNGAN[0], GANTUNGAN[1], GANTUNGAN[2], 0, () => { t.kotak(0.006, 0.42, 0.006, 0, 0.14, 0, 0x8d9095); for (let i = 0; i < 5; i++) t.di((i - 2) * 0.006, -i * 0.008, i * 0.012, (i - 2) * 0.05, () => { t.kotak(0.2, 0.24, 0.006, 0, -0.14, 0, i % 2 ? 0xf4f4f0 : 0xe8574c); for (const x of [-0.07, 0.07]) t.kotak(0.045, 0.1, 0.006, x, 0.09, 0, i % 2 ? 0xf4f4f0 : 0xe8574c); }); });
}
export const DUDUK_MBAH = { u: -1.72, v: -0.62, tinggi: 0.42 }, GANTUNGAN: V3 = [1.3, 1.98, 0.86];
const KIPAS: V3 = [2.55, 1.85, -0.55];

/** Kresek belang. `isi` = banyaknya barang: makin penuh makin gembung. */
let kresek: THREE.Mesh | null = null;
/** Kresek belang: kantong yang menggembung di bawah, leher yang terbuka, dan dua tali pegangan. Puncak talinya di `TALI_KRESEK`. */
export const TALI_KRESEK = 0.285;
export const bentukKresek = () => (kresek ??= bendaHalus('kresek')).clone();
export const gembung = (n: number) => ({ xz: 0.82 + Math.min(8, n) * 0.055, y: 0.8 + Math.min(8, n) * 0.035 });

let bahan: THREE.MeshToonMaterial | null = null;
const bahannya = () => (bahan ??= soft({ map: lukisLabel(), vertexColors: true, side: THREE.FrontSide }));
/** Bungkus Kriuk, atau dua sachet Kopi Jempol, untuk di tangan. Alasnya di titik nol. */
export function bungkusWarung(n: 'chiki' | 'kopi') { const t = new Tukang(); if (n === 'chiki') t.bantal(0.13, 0.15, 0.042, 0xe2362c, 'chikiMerah'); else [-0.02, 0.024].forEach((x, i) => t.di(x, 0, i * 0.009, 0, () => t.bantal(0.056, 0.1, 0.009, 0x4a2818, 'kopi', [3, 1]))); const m = new THREE.Mesh(t.jadi(), bahannya()); m.castShadow = true; return m; }

/** [jarak dari kamera, galat] dalam meter. Di depan mejanya selalu lengkap. */
const TAHAP: [number, number][] = [[6.5, 0.004], [14, 0.01]];
export class IsiWarung {
  readonly g = new THREE.Group(); private mesh: THREE.Mesh; private kaca: THREE.Mesh; private baling: THREE.Mesh; private mat: THREE.MeshToonMaterial; private asli: ArrayLike<number>;
  /** Untuk tiap barang: rentang segitiga tiap satuannya di geometri gabungan, satu untuk tiap versi. */ private rentang = {} as Record<NamaBarang, [awal: number, akhir: number][][]>;
  private ada = {} as Record<NamaBarang, number>; private satuan = new Map<string, THREE.BufferGeometry>(); private terangkat: THREE.Mesh; private angkatN: NamaBarang | null = null; private naik = 0; private t = 0;
  /** Barang yang sedang di tangan atau di kresek, belum dihitung laku. */ readonly diambil: Partial<Record<NamaBarang, number>> = {};
  constructor(scene: THREE.Scene) {
    const t = new Tukang(); this.mat = bahannya(); pajangan(t);
    for (const n of NAMA_BARANG) { this.rentang[n] = []; if (n === 'permen') continue; LETAK[n].forEach(([u, y, v], i) => { const awal = t.idx.length; t.di(u, y, v, miring(n, i), () => BENTUK[n](t, i)); this.rentang[n].push([[awal, t.idx.length]]); }); }
    const geo = t.jadi(), versi = this.ringankan(geo); this.asli = geo.index!.array.slice(); this.g.position.set(W.x, 0, W.z); this.g.rotation.y = W.rot; scene.add(this.g);
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.receiveShadow = true; this.g.add(this.mesh); pasangVersi(this.mesh, versi);
    const k = new Tukang(), gelas = (r: number, h: number, u: number, v: number) => k.bentuk(new THREE.LatheGeometry([[r * 0.9, 0.004], [r * 0.985, 0.012], [r, 0.024], [r, h - 0.034], [r * 0.975, h - 0.018], [r * 0.9, h - 0.006], [r * 0.89, h]].map(([x, y]) => new THREE.Vector2(x, y)), 28).translate(u, MEJA, v), 0xdff2f4); gelas(0.105, 0.25, TOPLES_KELERENG[0], TOPLES_KELERENG[2]); gelas(0.095, 0.22, -2.05, 1.12); gelas(0.095, 0.22, -1.79, 1.12);
    this.kaca = new THREE.Mesh(k.jadi(), soft({ vertexColors: true, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false })); this.g.add(this.kaca);
    const b = new Tukang(); for (let i = 0; i < 3; i++) b.bentuk(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.6, 0.12).translate(0.075, 0, 0).rotateX(0.35).rotateZ((i * Math.PI * 2) / 3), 0x7cc0b0); b.bola(0.024, 0, 0, 0.01, 0xf4f4ee, [1, 1, 1], 8); this.baling = new THREE.Mesh(b.jadi(), this.mat); this.baling.position.set(KIPAS[0] - 0.035, KIPAS[1], KIPAS[2]); this.baling.rotation.y = -Math.PI / 2; this.g.add(this.baling);
    const bohlam = new THREE.SphereGeometry(0.052, 12, 9), w = new Float32Array(bohlam.attributes.position.count * 3); C.set(0xffe2a0); for (let i = 0; i < w.length; i += 3) C.toArray(w, i); bohlam.setAttribute('color', new THREE.BufferAttribute(w, 3)); const l = new THREE.Mesh(bohlam, cahaya.lampu); l.position.set(0.6, 2.42, 0.2); this.g.add(l);
    this.terangkat = new THREE.Mesh(this.geo('mi', 0), this.mat); this.terangkat.visible = false; this.terangkat.castShadow = true; this.g.add(this.terangkat); this.g.visible = false;
  }
  /** Versi ringan untuk dilihat dari luar. Segitiganya dikelompokkan per barang, supaya yang sudah laku tetap bisa dihilangkan di semua versi. */
  private ringankan(geo: THREE.BufferGeometry) {
    const asli = geo.index!.array.slice(), punya = new Int32Array(geo.attributes.position.count).fill(-1), satuan = Object.values(this.rentang).flat(); satuan.forEach(([[a, b]], i) => { for (let k = a; k < b; k++) punya[asli[k]] = i; });
    let awal = asli.length; const isi = TAHAP.map(([, e]) => {
      const q = indeksRingan(geo, e, asli), per = new Map<number, number[]>(), out: number[] = []; for (let k = 0; k < q.length; k += 3) { const p = punya[q[k]]; if (!per.has(p)) per.set(p, []); per.get(p)!.push(q[k], q[k + 1], q[k + 2]); }
      for (const [p, s] of per) { if (p >= 0) satuan[p].push([awal + out.length, awal + out.length + s.length]); for (const v of s) out.push(v); } awal += out.length; return out;
    });
    const rentang = sambung(geo, [asli, ...isi]); return { rentang, jarak: TAHAP.map(([j]) => j), bayang: rentang[TAHAP.length] };
  }
  private geo(n: NamaBarang, i: number) { const kunci = `${n}${n === 'mi' ? +(i % 6 < 3) : n === 'sabun' ? i % 2 : n === 'esLilin' ? i % 3 : n === 'chiki' ? (RENCENG[i][0] * 2) % 3 : n === 'kertas' || n === 'layangan' ? i : 0}`; let q = this.satuan.get(kunci); if (!q) { const t = new Tukang(); BENTUK[n](t, i); this.satuan.set(kunci, (q = t.jadi())); } return q; }
  /** Satu barang untuk dipegang. Geometri dan bahannya dipakai bersama: cukup dilepas dari dunia, jangan dibuang. */
  barang(n: NamaBarang) { const m = new THREE.Mesh(this.geo(n, this.depan(n)), this.mat); m.castShadow = true; return m; }
  /** Urutan satuan paling depan yang masih terlihat. */
  private depan(n: NamaBarang) { return Math.max(0, Math.min(LETAK[n].length, (this.ada[n] ?? 1) + (n === this.angkatN && n !== 'jagung' ? 1 : 0)) - 1); }
  /** Letak barang berikutnya di dunia, di tengah badannya. */
  titik(n: NamaBarang, ke: THREE.Vector3) { const l = LETAK[n], [u, y, v] = l[Math.min(l.length - 1, this.depan(n))], q = diTapak(W, u, v); return ke.set(q.x, y + TINGGI[n] / 2, q.z); }
  /** Angkat sedikit barang ini, atau turunkan semuanya kalau null. */
  angkat(n: NamaBarang | null) { if (n === this.angkatN) return; this.angkatN = n; this.naik = 0; this.t = 0; }
  private bulan = 0; /** Lembar kalendernya disobek waktu bulannya berganti. */
  tanggal(hari: number) { const b = bulanKalender(hari); if (b === this.bulan) return; this.bulan = b; const m = this.mat.map!; kalenderDi((m.image as HTMLCanvasElement).getContext('2d')!, b); m.needsUpdate = true; }
  /** `sisa` = banyaknya tiap barang di rak sekarang. */
  update(dt: number, mata: THREE.Vector3, sisa: (n: NamaBarang) => number) {
    this.g.visible = (rumah ??= benda.find((b) => b.nama === 'warung'))?.tampil === 'dekat'; if (!this.g.visible) return; this.t += dt; this.baling.rotation.z -= dt * 14;
    let ubah = false; for (const n of NAMA_BARANG) {
      const penuh = this.rentang[n].length, baru = Math.min(penuh, Math.max(0, sisa(n) - (this.diambil[n] ?? 0) - (n === this.angkatN && n !== 'jagung' ? 1 : 0))), lama = this.ada[n] ?? penuh; this.ada[n] = baru; if (baru === lama) continue; ubah = true;
      const idx = this.mesh.geometry.index!; for (let i = Math.min(lama, baru); i < Math.max(lama, baru); i++) { for (const [a, b] of this.rentang[n][i]) for (let k = a; k < b; k++) idx.setX(k, i < baru ? this.asli[k] : 0); }
    }
    if (ubah) this.mesh.geometry.index!.needsUpdate = true;
    const n = this.angkatN, m = this.terangkat; m.visible = !!n; if (!n) return;
    this.naik += (1 - this.naik) * Math.min(1, dt * 9); const l = LETAK[n], i = Math.min(l.length - 1, n === 'jagung' ? this.depan(n) : this.ada[n]), [u, y, v] = l[i], kecil = TINGGI[n] < 0.1; m.geometry = this.geo(n, i);
    m.position.set(u, y + (kecil ? 0.12 : 0.07) * this.naik, v + 0.05 * this.naik); m.rotation.y = miring(n, i) * (1 - this.naik) + Math.sin(this.t * 1.7) * 0.35 * this.naik; m.scale.setScalar(1 + (kecil ? 0.9 : 0.12) * this.naik);
  }
}
