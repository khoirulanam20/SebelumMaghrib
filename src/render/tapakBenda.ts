import * as THREE from 'three';
import type { Benda } from './kumpulan';
import { hemat } from './kualitas';
import { tanpaPantul } from './air';

/** Bayangan sentuh: gelap lembut di tanah tepat di sekeliling pangkal benda. Bayangan matahari saja tidak cukup, karena sore dan malam jatuhnya jauh dari bendanya. */
/** Cokelat gelap, bukan hitam, supaya terasa sebagai tanah yang teduh. */
export const TEDUH = [0.034, 0.02, 0.016] as const;
const PETAK = 60, KULIT = 0.07, NAIK = 0.014;
/** Pangkal sebuah benda: tengahnya, arah hadapnya, separuh lebar dan dalamnya, dan tinggi bendanya. */
export interface Pangkal { x: number; z: number; rot: number; hw: number; hd: number; t: number; /** Tinggi tanah di sekelilingnya. */ y: number }

/** Lingkaran gelap yang memudar ke tepi. Dipakai juga oleh bayangan kaki. */
let peta: THREE.DataTexture | null = null;
export function petaTapak() {
  if (peta) return peta; const N = 64, d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { const a = Math.max(0, 1 - Math.hypot((i % N) - 31.5, Math.floor(i / N) - 31.5) / 31); d[i * 4 + 3] = 255 * a * a * (3 - 2 * a); }
  peta = new THREE.DataTexture(d, N, N); peta.magFilter = peta.minFilter = THREE.LinearFilter; peta.needsUpdate = true; return peta;
}
export const bahanTapak = () => new THREE.MeshBasicMaterial({ map: petaTapak(), vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

/** Titik-titik di dasar benda, dibungkus kotak yang searah `rot`. null = bendanya tidak menyentuh tanah, atau cuma alas tipis. */
export function pangkal(potong: { geo: THREE.BufferGeometry; m?: THREE.Matrix4 }[], rot: number, tanah: (x: number, z: number) => number): Pangkal | null {
  const v = new THREE.Vector3(), s = Math.sin(rot), c = Math.cos(rot); let y0 = Infinity, y1 = -Infinity, X = 0, Z = 0;
  const tiap = (f: () => void) => { for (const { geo, m } of potong) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); f(); } } };
  tiap(() => { if (v.y < y0) { y0 = v.y; X = v.x; Z = v.z; } y1 = Math.max(y1, v.y); });
  const g = tanah(X, Z); if (y0 > g + 0.05 || y1 < g + 0.035) return null; const tipis = y1 < g + 0.14; // lempeng lebar seperti lantai tidak perlu
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; const batas = Math.max(g, y0) + KULIT;
  tiap(() => { if (v.y > batas) return; const a = c * v.x - s * v.z, b = s * v.x + c * v.z; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); });
  if (a1 < a0) return null; const a = (a0 + a1) / 2, b = (b0 + b1) / 2;
  const hw = (a1 - a0) / 2, hd = (b1 - b0) / 2, x = c * a + s * b, z = -s * a + c * b; let y = Infinity;
  for (const i of [-1, 1]) for (const j of [-1, 1]) y = Math.min(y, tanah(x + c * i * (hw + 0.12) + s * j * (hd + 0.12), z - s * i * (hw + 0.12) + c * j * (hd + 0.12)));
  return y0 > y + 0.05 || (tipis && Math.max(hw, hd) > 1.3) ? null : { x, z, rot, hw, hd, t: y1 - y, y };
}

const semuaTapak: THREE.Mesh[] = [], TERLIHAT = 62;
/** Dari sejauh itu (m) gelapnya sudah lebih tipis dari satu piksel, jadi petaknya tidak digambar. */
export function pilihTapak(p: THREE.Vector3) { for (const m of semuaTapak) m.visible = m.geometry.boundingBox!.distanceToPoint(p) < TERLIHAT * hemat.benda + (m.visible ? 3 : 0); }
/** Satu mesh per petak. Tiap pangkal menjadi sembilan bidang, jadi sudutnya membulat berapa pun ukurannya. */
export function tapakBenda(scene: THREE.Scene, isi: Pangkal[], tanah: (x: number, z: number) => number) {
  const petak = new Map<string, { p: number[]; u: number[]; c: number[]; i: number[] }>(), mat = bahanTapak(); let n = 0;
  // yang seluruhnya di dalam pangkal lain tidak perlu digambar lagi, supaya gelapnya tidak menumpuk
  const kisi = new Map<string, Pangkal[]>(), kunci = (q: Pangkal) => `${Math.floor(q.x / 4)},${Math.floor(q.z / 4)}`;
  for (const q of [...isi].sort((a, b) => b.hw * b.hd - a.hw * a.hd)) {
    if (Math.max(q.hw, q.hd) > 16 || Math.max(q.hw, q.hd) < 0.012) continue;
    const i0 = Math.floor(q.x / 4), j0 = Math.floor(q.z / 4); let dalam = false;
    for (let i = -1; i < 2 && !dalam; i++) for (let j = -1; j < 2 && !dalam; j++) for (const w of kisi.get(`${i0 + i},${j0 + j}`) ?? []) {
      if (Math.abs(q.y - w.y) > 0.03) continue; // benda di atas teras tetap dapat, walau terasnya sendiri sudah
      const dx = q.x - w.x, dz = q.z - w.z, s = Math.sin(w.rot), c = Math.cos(w.rot), r = Math.max(q.hw, q.hd) * 0.8;
      if (Math.abs(c * dx - s * dz) + r < w.hw + 0.05 && Math.abs(s * dx + c * dz) + r < w.hd + 0.05) { dalam = true; break; }
    }
    if (dalam) continue; const kk = kunci(q); if (!kisi.has(kk)) kisi.set(kk, []); kisi.get(kk)!.push(q);
    const lebar = Math.min(0.55, 0.08 + q.t * 0.17), kuat = Math.min(0.58, 0.36 + q.t * 0.2), masuk = Math.min(Math.min(q.hw, q.hd) * 0.14, 0.03), dw = q.hw - masuk, dd = q.hd - masuk, /* paling gelap tepat di garis sentuhnya, lalu memudar ke luar */ k = `${Math.floor(q.x / PETAK)},${Math.floor(q.z / PETAK)}`;
    if (!petak.has(k)) petak.set(k, { p: [], u: [], c: [], i: [] });
    const o = petak.get(k)!, awal = o.p.length / 3, s = Math.sin(q.rot), c = Math.cos(q.rot), A = [-q.hw - lebar, -dw, dw, q.hw + lebar], B = [-q.hd - lebar, -dd, dd, q.hd + lebar], U = [0, 0.5, 0.5, 1], y = q.y;
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) {
      const x = q.x + c * A[a] + s * B[b], z = q.z - s * A[a] + c * B[b], h = tanah(x, z);
      o.p.push(x, (Math.abs(h - y) < 0.12 ? h : y) + NAIK, z); o.u.push(U[a], U[b]); o.c.push(...TEDUH, kuat);
    }
    for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) { const e = awal + b * 4 + a; o.i.push(e, e + 4, e + 1, e + 1, e + 4, e + 5); } n++;
  }
  for (const o of petak.values()) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 4)); g.setIndex(o.i);
    const m = new THREE.Mesh(g, mat); m.name = 'tapak'; m.renderOrder = -0.5; g.computeBoundingBox(); g.computeBoundingSphere(); semuaTapak.push(m); tanpaPantul.push(m); scene.add(m); // di riak air tidak terlihat
  }
  return n;
}
/** Model yang alasnya memang tanah atau jalan, jadi tidak punya pangkal. */
const ALAS = /^(gang|jalan|rumput)/;
export const pangkalModel = (daftar: Benda[], tanah: (x: number, z: number) => number) => daftar.flatMap((b) => {
  if (ALAS.test(b.nama)) return []; const p = b.jauh.length ? b.jauh : b.dekat, e = p[0]?.m.elements; if (!e) return [];
  const q = pangkal(p, Math.atan2(e[8], e[10]), tanah); return q ? [q] : [];
});
