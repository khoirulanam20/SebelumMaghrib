import * as THREE from 'three';
import { KANVAS, soft } from '../core/materials';
import { KAIN, type NamaKain } from './tejoAturan';

// Selembar jemuran: bidang kecil yang lekuknya dihitung sendiri, jadi bisa menggantung, terbang, jatuh, tersangkut, dan terlipat tanpa berganti benda.
export type Rupa = 'gantung' | 'terbang' | 'tanah' | 'sangkut' | 'kepala' | 'punggung' | 'lipat';
const N = 15, PETAK = 128, TAJAM = 2, BARIS = 4, KOLOM = 4;
/** Banyaknya lipatan tegak di selembar kain yang digantung (radian selebar kainnya). */
const LIPAT = 17;
const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

/** Semua kain di satu gambar. Di luar bentuk bajunya tembus pandang. */
function gambar() {
  const c = document.createElement('canvas'); c.width = PETAK * KOLOM * TAJAM; c.height = PETAK * BARIS * TAJAM; const g = c.getContext('2d', KANVAS)!; g.scale(TAJAM, TAJAM);
  const baju = (x: number, y: number, lengan: number, leher = 0.13) => { g.beginPath(); const p = (u: number, v: number) => g.lineTo(x + u * PETAK, y + v * PETAK); p(0.5 - leher - 0.04, 0.03); p(0.5 - leher, 0.03); p(0.5, 0.03 + leher * 0.7); p(0.5 + leher, 0.03); p(0.5 + leher + 0.04, 0.03); p(0.98, 0.2); p(0.98 - 0.03, 0.2 + lengan); p(0.79, 0.2 + lengan * 0.92); p(0.79, 0.97); p(0.21, 0.97); p(0.21, 0.2 + lengan * 0.92); p(0.05, 0.2 + lengan); p(0.02, 0.2); g.closePath(); g.fill(); g.save(); g.clip(); };
  const kotak = (x: number, y: number, a = 0.02, b = 0.02) => { g.beginPath(); g.rect(x + a * PETAK, y + b * PETAK, PETAK * (1 - 2 * a), PETAK * (1 - 2 * b)); g.fill(); g.save(); g.clip(); };
  KAIN.forEach(({ n }, i) => {
    const x = (i % KOLOM) * PETAK, y = Math.floor(i / KOLOM) * PETAK, P = PETAK;
    if (n === 'kaosBola') { g.fillStyle = '#b83a30'; baju(x, y, 0.2); g.fillStyle = '#f7f0dc'; g.fillRect(x, y + P * 0.93, P, P * 0.05); g.font = `bold ${P * 0.5}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('1', x + P / 2, y + P * 0.56); }
    if (n === 'kaosKecil') { g.fillStyle = '#8fc4d6'; baju(x, y, 0.18); g.fillStyle = '#eef6f4'; for (const v of [0.42, 0.62, 0.82]) g.fillRect(x, y + P * v, P, P * 0.07); }
    if (n === 'kemeja') { g.fillStyle = '#f4f1e8'; baju(x, y, 0.36, 0.1); g.fillStyle = '#cfc9ba'; g.fillRect(x + P * 0.49, y, P * 0.015, P); for (const v of [0.25, 0.42, 0.59, 0.76]) g.fillRect(x + P * 0.505, y + P * v, P * 0.022, P * 0.022); g.strokeStyle = '#cfc9ba'; g.lineWidth = 2; g.strokeRect(x + P * 0.58, y + P * 0.34, P * 0.13, P * 0.14); }
    if (n === 'daster') { g.fillStyle = '#c987a0'; g.beginPath(); for (const [u, v] of [[0.34, 0.02], [0.4, 0.1], [0.6, 0.1], [0.66, 0.02], [0.86, 0.14], [0.78, 0.26], [0.72, 0.24], [0.97, 0.98], [0.03, 0.98], [0.28, 0.24], [0.22, 0.26], [0.14, 0.14]]) g.lineTo(x + u * P, y + v * P); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = '#f3d9df'; for (let k = 0; k < 34; k++) { g.beginPath(); g.arc(x + ((k * 47) % 128), y + ((k * 29) % 128), 3.4, 0, 7); g.fill(); } }
    if (n === 'celana') { g.fillStyle = '#4a5a78'; g.beginPath(); for (const [u, v] of [[0.14, 0.02], [0.86, 0.02], [0.96, 0.98], [0.56, 0.98], [0.5, 0.36], [0.44, 0.98], [0.04, 0.98]]) g.lineTo(x + u * P, y + v * P); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = '#3a4760'; g.fillRect(x, y, P, P * 0.07); }
    if (n === 'sarung') { g.fillStyle = '#4f7a5c'; kotak(x, y); g.fillStyle = 'rgba(235,225,190,.55)'; for (let k = 0; k < 6; k++) { g.fillRect(x + P * (0.06 + k * 0.17), y, P * 0.03, P); g.fillRect(x, y + P * (0.06 + k * 0.17), P, P * 0.03); } }
    if (n === 'handuk') { g.fillStyle = '#e6c06a'; kotak(x, y, 0.03); g.fillStyle = '#c98f3a'; for (const v of [0.07, 0.14, 0.82, 0.89]) g.fillRect(x, y + P * v, P, P * 0.035); }
    if (n === 'batik') { g.fillStyle = '#7a4a32'; kotak(x, y); g.strokeStyle = '#e2b877'; g.lineWidth = 3; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { g.beginPath(); g.ellipse(x + P * (0.1 + a * 0.2), y + P * (0.1 + b * 0.2), 8, 4.5, (a + b) % 2 ? 0.8 : -0.8, 0, 7); g.stroke(); } }
    if (n === 'taplak') { g.fillStyle = '#e9dfc6'; kotak(x, y); g.fillStyle = 'rgba(200,74,60,.75)'; for (let k = 0; k < 4; k++) { g.fillRect(x + P * (0.02 + k * 0.25), y, P * 0.12, P); g.fillRect(x, y + P * (0.02 + k * 0.25), P, P * 0.12); } }
    if (n === 'jarik') { g.fillStyle = '#3d3a5c'; kotak(x, y); g.strokeStyle = '#d9b36a'; g.lineWidth = 2.5; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { const X = x + P * (0.08 + a * 0.17), Y = y + P * (0.08 + b * 0.17); g.beginPath(); g.moveTo(X, Y - 8); g.lineTo(X + 8, Y); g.lineTo(X, Y + 8); g.lineTo(X - 8, Y); g.closePath(); g.stroke(); } }
    if (n === 'sprei') { g.fillStyle = '#dfe9ee'; kotak(x, y); g.fillStyle = '#7fa9c9'; for (let k = 0; k < 7; k++) g.fillRect(x + P * (0.05 + k * 0.14), y, P * 0.05, P); }
    if (n === 'rok') { g.fillStyle = '#8f4a7a'; g.beginPath(); for (const [u, v] of [[0.26, 0.02], [0.74, 0.02], [0.98, 0.98], [0.02, 0.98]]) g.lineTo(x + u * P, y + v * P); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = '#e7c4dc'; g.fillRect(x, y + P * 0.82, P, P * 0.05); g.fillStyle = '#6b3459'; g.fillRect(x, y, P, P * 0.08); }
    if (n === 'bantal') { g.fillStyle = '#f2e3a8'; kotak(x, y); g.strokeStyle = '#d98a4a'; g.lineWidth = 5; g.strokeRect(x + P * 0.1, y + P * 0.08, P * 0.8, P * 0.84); }
    if (n === 'kerudung') { g.fillStyle = '#4f9a94'; kotak(x, y); g.fillStyle = '#d6ece6'; for (let k = 0; k < 25; k++) { g.beginPath(); g.arc(x + P * (0.1 + (k % 5) * 0.2), y + P * (0.1 + Math.floor(k / 5) * 0.2), 3, 0, 7); g.fill(); } }
    if (n === 'lap') { g.fillStyle = '#e39a5a'; kotak(x, y); g.fillStyle = '#fff2dc'; for (let k = 0; k < 5; k++) g.fillRect(x, y + P * (0.08 + k * 0.19), P, P * 0.05); }
    if (n === 'singlet') { g.fillStyle = '#f3f1ea'; g.beginPath(); for (const [u, v] of [[0.26, 0.02], [0.36, 0.02], [0.42, 0.24], [0.58, 0.24], [0.64, 0.02], [0.74, 0.02], [0.8, 0.32], [0.86, 0.38], [0.86, 0.98], [0.14, 0.98], [0.14, 0.38], [0.2, 0.32]]) g.lineTo(x + u * P, y + v * P); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = '#b9b5a8'; g.fillRect(x, y + P * 0.93, P, P * 0.05); }
    g.restore();
  });
  // serat tenun, jahitan tepi, dan bayangan lipatannya dilukis di atas warnanya, hanya di dalam bentuk kainnya
  g.globalCompositeOperation = 'source-atop';
  KAIN.forEach((_, i) => {
    const x = (i % KOLOM) * PETAK, y = Math.floor(i / KOLOM) * PETAK, P = PETAK; g.save(); g.beginPath(); g.rect(x, y, P, P); g.clip();
    for (let k = 0; k < P; k += 2) { g.fillStyle = k % 4 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.035)'; g.fillRect(x + k, y, 1, P); g.fillRect(x, y + k, P, 1); }
    const l = g.createLinearGradient(x, 0, x + P, 0); for (let k = 0; k <= 48; k++) { const a = k / 48 - 0.5, b = Math.sin(a * LIPAT + i * 1.7 + 0.9) * 0.75 + Math.sin(a * 31 + i) * 0.25; l.addColorStop(k / 48, b < 0 ? `rgba(20,14,30,${(-b * 0.3).toFixed(3)})` : `rgba(255,252,240,${(b * 0.2).toFixed(3)})`); } g.fillStyle = l; g.fillRect(x, y, P, P);
    for (const [v, t] of [[0.045, 0.5], [0.945, 1]]) { g.fillStyle = `rgba(0,0,0,${0.16 * t})`; g.fillRect(x, y + P * v, P, 1); g.fillStyle = 'rgba(255,255,255,.22)'; for (let k = 2; k < P; k += 5) g.fillRect(x + k, y + P * v + 1.5, 2.6, 0.8); } g.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let bahan: { warna: THREE.Material; bayang: THREE.Material } | null = null;
const bahanKain = () => { if (bahan) return bahan; const map = gambar(); return (bahan = { warna: soft({ map, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true }), bayang: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5, side: THREE.DoubleSide }) }); };

export class Kain {
  readonly mesh: THREE.Mesh; rupa: Rupa = 'gantung'; /** 0..1 menuju rupa yang sekarang. */ private k = 1; private lama = 0.35; private dari = new Float32Array(N * N * 3); private diam = 0; private cap = 0; readonly fase: number;
  constructor(readonly i: number) {
    const g = new THREE.PlaneGeometry(1, 1, N - 1, N - 1), uv = g.attributes.uv as THREE.BufferAttribute, a = i % KOLOM, b = Math.floor(i / KOLOM); this.fase = i * 1.7;
    for (let q = 0; q < uv.count; q++) uv.setXY(q, (a + uv.getX(q)) / KOLOM, 1 - (b + 1 - uv.getY(q)) / BARIS);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * N * 3).fill(1), 3)); this.mesh = new THREE.Mesh(g, bahanKain().warna); this.mesh.customDepthMaterial = bahanKain().bayang; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  get d() { return KAIN[this.i]; }
  /** Ganti rupa. `lama` 0 = langsung. */
  jadi(r: Rupa, lama = 0.35) { if (r === this.rupa && lama) return; this.rupa = r; this.dari.set(this.mesh.geometry.attributes.position.array as Float32Array); this.k = lama ? 0 : 1; this.lama = lama || 1; this.diam = 0; }
  /** Basah membuatnya lebih gelap, lumpur menempel berbercak. Dihitung lagi hanya kalau terlihat bedanya. */
  noda(basah: number, kotor: number) {
    const cap = Math.round(basah * 24) * 100 + Math.round(kotor * 24); if (cap === this.cap) return; this.cap = cap; const c = this.mesh.geometry.attributes.color as THREE.BufferAttribute, k = 1 - 0.5 * basah;
    for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q++) { const l = Math.max(0, Math.min(0.85, kotor * 1.5 * (0.5 + 0.5 * Math.sin(i * 1.9 + this.fase) * Math.cos(j * 1.6 + this.fase * 3)))); c.setXYZ(q, k * (1 - 0.62 * l), k * (1 - 0.74 * l), k * (1 - 0.86 * l)); }
    c.needsUpdate = true;
  }
  /** `angin` 0..1. Yang sudah diam di tanah atau terlipat tidak dihitung lagi. */
  update(dt: number, t: number, angin: number) {
    const { rupa: r, d } = this, tetap = r === 'lipat' || r === 'punggung' || r === 'kepala' || (r !== 'gantung' && r !== 'terbang' && angin < 0.05); if (this.k >= 1 && tetap && this.diam++ > 1) return;
    this.k = Math.min(1, this.k + dt / this.lama); const e = halus(this.k), p = this.mesh.geometry.attributes.position as THREE.BufferAttribute, o = p.array as Float32Array, f = t * 1.0 + this.fase;
    for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q += 3) {
      const a = i / (N - 1) - 0.5, b = j / (N - 1), kr = Math.sin(a * 9 + this.fase) * Math.cos(b * 7 + this.fase * 2); let x = a * d.w, y = 0, z = (b - 0.5) * d.h;
      if (r === 'gantung') { const g = (0.03 + angin * 0.28) * b; x *= 1 - 0.05 * b; y = -b * d.h * (1 - 0.18 * angin * b); z = Math.sin(f * (2 + angin * 5) + b * 2.4 + a * 3) * g + angin * 0.3 * b * b * d.h; const l = Math.sin(a * LIPAT + this.fase + b * 0.7) * (0.35 + 0.65 * b); z += l * 0.032; y += l * 0.008 * b; }
      else if (r === 'terbang') { y = Math.sin(f * 9 + a * 5 + b * 4) * 0.09 + Math.sin(f * 6.1 - a * 7) * 0.05; z *= 0.86; }
      else if (r === 'tanah') y = 0.02 + 0.03 * (1 + kr) + 0.012 * (1 + Math.sin(a * LIPAT + this.fase + b * 4)) + angin * 0.07 * Math.max(0, Math.sin(f * 6 + a * 4)) * b;
      else if (r === 'sangkut') { const j2 = Math.hypot(x, z); y = 0.03 + 0.02 * kr - Math.max(0, j2 - 0.12) * 0.95; x *= 0.82; z *= 0.82; }
      else if (r === 'kepala' || r === 'punggung') { const [ra, tu, besar] = r === 'kepala' ? [0.3, 1, 1.8] : [0.09, 0.95, 1]; x *= besar; z *= besar; const j2 = Math.hypot(x, z) || 1, l = Math.min(j2, ra * 1.15), s = l / j2; y = -Math.pow(l / (ra * 1.15), 3) * ra * 0.75 - Math.max(0, j2 - l) * tu; const m = 1 + Math.max(0, j2 - l) * 0.25 + 0.05 * kr; x *= s * m; z *= s * m; }
      else { const u = Math.abs(a * 2), v = Math.abs(b * 2 - 1); x = a * 0.29; z = (b - 0.5) * 0.23; y = 0.034 * (1 - u ** 5) * (1 - v ** 5) + 0.003 * kr; }
      o[q] = this.dari[q] + (x - this.dari[q]) * e; o[q + 1] = this.dari[q + 1] + (y - this.dari[q + 1]) * e; o[q + 2] = this.dari[q + 2] + (z - this.dari[q + 2]) * e;
    }
    p.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}
export const nomorKain = (n: NamaKain) => KAIN.findIndex((k) => k.n === n);
