import * as THREE from 'three';
import { soft } from '../core/materials';
import { kanvasTazos } from '../ui/gambarTazos';
import { bendaHalus, tasHalus, type BendaHalus } from '../world/bendaHalus';

// Benda misi keping gambar: kepingnya, buku koleksi yang tertutup dan terbuka, gaco besi, kilau penanda, dan tas Dafa yang ritsletingnya terbuka.

/** Sedikit lebih besar dari aslinya supaya terlihat di jalan dan di tangan. */
export const R_KEPING = 0.034; const TEBAL = 0.005;
const tekstur = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const MUKA = new Map<string, THREE.Material>(), muka = (id: string) => { let m = MUKA.get(id); if (!m) MUKA.set(id, (m = soft({ map: tekstur(kanvasTazos(id, 256)) }))); return m; };
let pinggir: THREE.Material | null = null, besi: THREE.Material | null = null;
/** Satu keping, rebah di titik nol dengan gambarnya di atas. `tegak` = dijepit jari, gambarnya ke depan. */
export function kepingGambar(id: string, tegak = false) {
  const g = new THREE.CylinderGeometry(R_KEPING, R_KEPING, TEBAL, 24); g.rotateY(Math.PI); if (tegak) g.rotateX(Math.PI / 2).translate(0, R_KEPING * 0.8, 0);
  const m = new THREE.Mesh(g, [(pinggir ??= soft({ color: 0xf4f0e4 })), muka(id), muka('belakang')]); m.castShadow = true; return m;
}
/** Gaco besi: lebih tebal dan berat, mukanya licin karena sering dipakai. */
export function gacoBesi() { const m = new THREE.Mesh(new THREE.CylinderGeometry(R_KEPING * 1.05, R_KEPING * 1.05, 0.009, 28).rotateX(Math.PI / 2).translate(0, R_KEPING * 0.8, 0), (besi ??= new THREE.MeshStandardMaterial({ color: 0x9aa4ab, metalness: 0.75, roughness: 0.38 }))); m.castShadow = true; return m; }

/** Warna sampul buku terbuka diganti, kertasnya tetap. */
const sampul = (n: BendaHalus, w: number) => { const m = bendaHalus(n), c = m.geometry.attributes.color, q = new THREE.Color(w); for (let i = 0; i < c.count; i++) if (c.getX(i) > c.getZ(i) * 2.6) { const k = Math.min(1.5, c.getX(i) / 0.2); c.setXYZ(i, q.r * k, q.g * k, q.b * k); } return m; };
/** Sampul buku koleksi yang tertutup: keping besar di tengah dan tulisan tangan. */
const MUKA_BUKU = new Map<number, THREE.Material[]>();
function bahanBuku(w: number) {
  let b = MUKA_BUKU.get(w); if (b) return b; const c = document.createElement('canvas'); c.width = 192; c.height = 256; const g = c.getContext('2d')!, css = '#' + w.toString(16).padStart(6, '0');
  g.fillStyle = css; g.fillRect(0, 0, 192, 256); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, 16, 256); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.strokeRect(26, 12, 154, 232); g.fillStyle = '#f6efd9'; g.fillRect(42, 24, 122, 54); g.fillStyle = '#33405a'; g.textAlign = 'center'; g.font = 'bold 22px "Comic Sans MS", cursive'; g.fillText('KEPING', 103, 47); g.fillText('GAMBAR', 103, 70); g.drawImage(kanvasTazos(w === BIRU ? 'dafa' : 'kerbau', 128), 48, 100, 112, 112);
  const kain = soft({ color: w }), kertas = soft({ color: 0xf0e6cc }); MUKA_BUKU.set(w, (b = [kertas, kain, kertas, kertas, soft({ map: tekstur(c) }), kain])); return b;
}
/** Ukurannya sama dengan buku tulis biasa, sampul depannya ke arah z. */
const tertutup = (w: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.154, 0.022).translate(0, 0.064, 0), bahanBuku(w)); m.castShadow = true; return m; };
const BIRU = 0x2f6fb0, HIJAU = 0x3f8a5a, DI_HALAMAN = ['rizky', 'bebek', 'mujair', 'yuyu', 'emas', 'kambing', 'kerbau', 'cicak'], HALAMAN = new Map<boolean, THREE.Material>();
/** Dua halaman berisi delapan keping. Keping emasnya di halaman kanan, atau tinggal bekasnya. */
function halaman(emas: boolean) {
  let m = HALAMAN.get(emas); if (m) return m; const c = document.createElement('canvas'); c.width = 512; c.height = 360; const g = c.getContext('2d')!;
  DI_HALAMAN.forEach((id, i) => { const k = i % 4, x = (i < 4 ? 72 : 324) + (k % 2) * 118, y = 94 + Math.floor(k / 2) * 168; g.fillStyle = 'rgba(120,90,60,.22)'; g.beginPath(); g.arc(x + 2, y + 3, 53, 0, 7); g.fill(); if (id === 'emas' && !emas) { g.strokeStyle = 'rgba(120,90,60,.55)'; g.lineWidth = 3; g.setLineDash([9, 7]); g.beginPath(); g.arc(x, y, 49, 0, 7); g.stroke(); g.setLineDash([]); return; } g.drawImage(kanvasTazos(id, 128), x - 52, y - 52, 104, 104); });
  HALAMAN.set(emas, (m = soft({ map: tekstur(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))); return m;
}
const buka = (emas: boolean) => { const m = sampul('buku_terbuka', BIRU); m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!, l = new THREE.Mesh(new THREE.PlaneGeometry((b.max.x - b.min.x) * 0.92, (b.max.y - b.min.y) * 0.92), halaman(emas)); l.position.set((b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, b.max.z + 0.001); m.add(l); return m; };
export const BENDA_KEPING = {
  bukuKeping: () => tertutup(BIRU), bukuKepingFarel: () => tertutup(HIJAU), bukuKepingBuka: () => buka(true), bukuKepingKosong: () => buka(false),
  kepingEmas: () => kepingGambar('emas', true) as unknown as THREE.Mesh, kepingLangka: () => kepingGambar('kunang', true) as unknown as THREE.Mesh, gacoBesi,
};

let bintang: THREE.Texture | null = null;
/** Kilau kecil di atas keping yang tergeletak. */
export class Kilau {
  readonly s: THREE.Sprite; private t = Math.random() * 3;
  constructor(scene: THREE.Scene) {
    if (!bintang) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, k = g.createRadialGradient(32, 32, 0, 32, 32, 30); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.18, 'rgba(255,246,200,.75)'); k.addColorStop(1, 'rgba(255,230,140,0)'); g.fillStyle = k; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 6 : 31; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } g.fill(); bintang = tekstur(c); }
    this.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bintang, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.s.visible = false; scene.add(this.s);
  }
  /** Berkedip pelan: menyala sebentar tiap 1,6 detik. */
  update(dt: number, di: THREE.Vector3 | null) { this.s.visible = !!di; if (!di) return; this.t += dt; const u = (this.t % 1.6) / 1.6, k = u < 0.5 ? Math.sin(u * 2 * Math.PI) : 0; this.s.position.set(di.x, di.y + 0.05, di.z); this.s.scale.setScalar(0.05 + k * 0.24); this.s.material.rotation = this.t * 0.6; this.s.material.opacity = 0.35 + k * 0.65; }
  buang() { this.s.removeFromParent(); this.s.material.dispose(); }
}
/** Tas punggung Dafa selama misinya: terbuka, karena itu bukunya jatuh. */
export const tasDafa = () => {
  const g = tasHalus('#8a4a3a'); g.children[1].visible = false;
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.07, 0.08, -0.03], [0.085, 0.14, -0.09], [0.088, 0.15, -0.19], [0.09, 0.06, -0.285], [0.1, -0.04, -0.285], [0.125, -0.1, -0.17], [0.1, -0.11, -0.04]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z))), 20, 0.013, 6), soft({ color: 0x6b382c })); m.castShadow = true; g.add(m); } return g;
};
