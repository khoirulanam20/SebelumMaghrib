import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { outlineMat, part } from './character';
import { soft } from '../core/materials';
import { DESA } from '../world/layout';
import { dekatDi, titikPada, type Jalur } from '../world/jalur.ts';

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

export function makeBike() {
  const g = new THREE.Group(), spin: THREE.Object3D[] = [];
  const bar = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: number, r = 0.022) => {
    const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), L = a.distanceTo(b);
    const m = part(g, new THREE.CylinderGeometry(r, r, L, 8), c); m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  };
  const red = 0xe23b36, steel = 0xc9d0d6;
  for (const z of [-0.45, 0.48]) {
    const w = new THREE.Group(); w.position.set(0, 0.25, z); g.add(w); spin.push(w);
    part(w, new THREE.TorusGeometry(0.22, 0.03, 8, 22).rotateY(Math.PI / 2), 0x26262b);
    for (let i = 0; i < 4; i++) { const s = part(w, new THREE.CylinderGeometry(0.006, 0.006, 0.42, 4), steel, 0, 0, 0, false); s.rotation.x = (i * Math.PI) / 4; }
  }
  bar(0, 0.25, -0.45, 0, 0.27, -0.05, red); bar(0, 0.27, -0.05, 0, 0.6, 0.32, red); bar(0, 0.55, -0.18, 0, 0.6, 0.32, red);
  bar(0, 0.27, -0.05, 0, 0.62, -0.2, red); bar(0, 0.25, -0.45, 0, 0.55, -0.18, red);
  bar(0, 0.25, 0.48, 0, 0.8, 0.3, steel); bar(-0.23, 0.82, 0.24, 0.23, 0.82, 0.24, steel);
  for (const s of [-1, 1]) part(g, new THREE.CylinderGeometry(0.028, 0.028, 0.1, 8).rotateZ(Math.PI / 2), 0x222222, s * 0.23, 0.82, 0.24);
  const seat = part(g, new THREE.SphereGeometry(0.1, 12, 8), 0x222222, 0, 0.64, -0.2); seat.scale.set(0.8, 0.4, 1.3);
  const basket = part(g, box(0.3, 0.18, 0.2), 0xf0d9a4, 0, 0.72, 0.46); basket.castShadow = true;
  return { root: g, roll(d: number) { for (const w of spin) w.rotation.x += d / 0.25; } };
}

type Kind = 'angkot' | 'mobil' | 'motor';
function makeVehicle(kind: Kind, color: number) {
  const g = new THREE.Group(), glass = 0x9ed6e8;
  const wheel = (x: number, z: number, r: number) => { part(g, new THREE.CylinderGeometry(r, r, 0.22, 14).rotateZ(Math.PI / 2), 0x25262a, x, r, z); };
  if (kind === 'motor') {
    wheel(0, 0.6, 0.28); wheel(0, -0.6, 0.28);
    part(g, box(0.26, 0.4, 1.1), color, 0, 0.62, -0.05); part(g, box(0.3, 0.12, 0.7), 0x222222, 0, 0.88, -0.3);
    part(g, box(0.3, 0.6, 0.18), color, 0, 0.85, 0.5); part(g, box(0.7, 0.06, 0.06), 0x444444, 0, 1.15, 0.42);
    part(g, box(0.42, 0.62, 0.3), 0x3f8f6b, 0, 1.25, -0.25); part(g, new THREE.SphereGeometry(0.22, 14, 10), 0xf4f4f4, 0, 1.78, -0.22);
    for (const s of [-1, 1]) { const a = part(g, box(0.12, 0.12, 0.65), 0x3f8f6b, s * 0.27, 1.3, 0.08); a.rotation.x = 0.2; part(g, box(0.15, 0.5, 0.2), 0x39405c, s * 0.2, 0.7, 0.05); }
  } else {
    const van = kind === 'angkot', L = van ? 4 : 3.9;
    for (const s of [-1, 1]) for (const z of [-1.2, 1.2]) wheel(s * 0.78, z, 0.34);
    part(g, box(1.75, van ? 0.95 : 0.65, L), color, 0, van ? 0.85 : 0.7, 0);
    part(g, box(1.6, van ? 0.75 : 0.62, van ? 3.5 : 2), color, 0, van ? 1.68 : 1.3, van ? -0.22 : -0.2);
    part(g, box(1.45, 0.5, 0.06), glass, 0, van ? 1.7 : 1.32, van ? 1.54 : 0.82, false); part(g, box(1.4, 0.45, 0.06), glass, 0, van ? 1.7 : 1.32, van ? -1.98 : -1.22, false);
    for (const s of [-1, 1]) for (let i = 0; i < (van ? 3 : 2); i++) part(g, box(0.06, 0.48, 0.82), glass, s * 0.8, van ? 1.7 : 1.32, (van ? -1.3 : -0.65) + i * (van ? 1.02 : 0.95), false);
    for (const s of [-1, 1]) { part(g, box(0.32, 0.2, 0.08), 0xfff3c0, s * 0.6, 0.8, L / 2 + 0.02, false); part(g, box(0.28, 0.18, 0.08), 0xd8322c, s * 0.62, 0.8, -L / 2 - 0.02, false); }
    part(g, box(1.8, 0.16, 0.2), 0x4a4d52, 0, 0.45, L / 2); 
    if (van) { part(g, box(1.78, 0.2, 3.4), 0xf7d046, 0, 0.98, -0.1, false); part(g, box(0.9, 0.24, 0.3), 0xffffff, 0, 2.18, 1); }
  }
  return gabung(g);
}
const catKendaraan = soft({ vertexColors: true });
/** Semua bagian kendaraan dilebur jadi satu bentuk (dan satu garis tepi), supaya tiap kendaraan cukup digambar dua kali, bukan puluhan kali. */
function gabung(g: THREE.Group) {
  const isi: THREE.BufferGeometry[] = [], garis: THREE.BufferGeometry[] = [];
  for (const o of g.children) {
    const m = o as THREE.Mesh; m.updateMatrix();
    const q = m.geometry.toNonIndexed().applyMatrix4(m.matrix); q.deleteAttribute('uv');
    if (m.children.length) garis.push(q.clone());
    const c = (m.material as THREE.MeshToonMaterial).color, n = q.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    q.setAttribute('color', new THREE.BufferAttribute(a, 3)); isi.push(q);
  }
  const out = new THREE.Group(), badan = new THREE.Mesh(mergeGeometries(isi), catKendaraan); badan.castShadow = true; out.add(badan);
  if (garis.length) out.add(new THREE.Mesh(mergeGeometries(garis), outlineMat));
  return out;
}

// Lintasan kendaraan: lengkung jalan desa, lalu lurus lewat jembatan sampai ujung kota.
const LINTASAN: Jalur = (() => {
  const x = [...DESA.x], z = [...DESA.z], s = [...DESA.s], ax = [...DESA.ax], az = [...DESA.az];
  for (let q = Math.ceil(x[x.length - 1]) + 1; q <= 345; q++) { s.push(s[s.length - 1] + q - x[x.length - 1]); x.push(q); z.push(0); ax.push(1); az.push(0); }
  return { nama: 'lintasan', lebar: DESA.lebar, jenis: 'aspal', x, z, s, ax, az, panjang: s[s.length - 1] };
})();
const LAJUR = 1.4;

export class Traffic {
  private cars: { g: THREE.Group; dir: number; u: number; v: number; max: number; len: number }[] = [];
  constructor(scene: THREE.Scene) {
    const list: [Kind, number, number, number][] = [['angkot', 0x2f9e6b, -60, 1], ['motor', 0xd8322c, -10, 1], ['mobil', 0xf2f2ee, 90, 1], ['angkot', 0x3f7fd0, 210, 1], ['motor', 0x2d5fb5, 290, 1], ['motor', 0x333333, 20, -1], ['angkot', 0x2f9e6b, 130, -1], ['mobil', 0xc0392b, 230, -1], ['motor', 0xe88b2c, 300, -1]];
    for (const [k, c, x, dir] of list) {
      const g = makeVehicle(k, c); scene.add(g);
      const max = k === 'motor' ? 9 : k === 'mobil' ? 8 : 7;
      this.cars.push({ g, dir, u: dekatDi(LINTASAN, x, 0).s, v: max, max, len: k === 'motor' ? 1.2 : 2.3 });
    }
    this.update(0, { x: 0, z: 1e3 });
  }
  /** Mengembalikan true saat ada yang harus mengerem karena pemain (untuk klakson). */
  update(dt: number, p: { x: number; z: number }) {
    let honk = false;
    // posisi pemain dilihat dari jalan: jarak sepanjang lintasan dan seberapa jauh ke kanannya
    const pp = dekatDi(LINTASAN, p.x, p.z), pt = titikPada(LINTASAN, pp.s), sisi = (p.x - pp.x) * -pt.az + (p.z - pp.z) * pt.ax, dekat = pp.jarak < 8;
    for (const c of this.cars) {
      const lajur = -c.dir * LAJUR, ahead = (pp.s - c.u) * c.dir;
      let blocked = dekat && Math.abs(sisi - lajur) < 1.7 && ahead > -1 && ahead < 9;
      if (blocked && c.v > 4) honk = true;
      for (const o of this.cars) if (o !== c && o.dir === c.dir) { const a = (o.u - c.u) * c.dir; if (a > 0 && a < c.len + o.len + 3) blocked = true; }
      c.v += ((blocked ? 0 : c.max) - c.v) * Math.min(1, dt * (blocked ? 6 : 1.2));
      c.u += c.v * c.dir * dt;
      if (c.u > LINTASAN.panjang) c.u = 0; if (c.u < 0) c.u = LINTASAN.panjang;
      const t = titikPada(LINTASAN, c.u), nx = -t.az, nz = t.ax;
      c.g.position.set(t.x + nx * lajur, 0.09, t.z + nz * lajur); c.g.visible = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z) < 170 || p.z > 900; c.g.rotation.y = Math.atan2(t.ax * c.dir, t.az * c.dir);
      // pemain tidak bisa menembus badan kendaraan: didorong ke samping
      const dx = pp.s - c.u, dz = sisi - lajur, hw = c.len + 0.3, hd = c.len > 2 ? 1.2 : 0.6;
      if (dekat && Math.abs(dx) < hw && Math.abs(dz) < hd) { const geser = lajur + (Math.sign(dz) || 1) * hd - sisi; p.x += pt.az * -geser; p.z += pt.ax * geser; }
    }
    return honk;
  }
}
