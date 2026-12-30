import * as THREE from 'three';
import type { Builder } from './builder';
import { BUDI, GANGS, GANG_Z, HOUSES, LANES, type HouseDef } from './layout';

/** Kabel melengkung di antara dua titik. */
function cable(a: THREE.Vector3, b: THREE.Vector3, sag: number) {
  const pts = Array.from({ length: 13 }, (_, i) => { const t = i / 12, p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); return p; });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.014, 4);
}
/** Deretan pagar dari satu titik ke titik lain, beserta tabrakannya. */
function fence(b: Builder, parts: string[], x0: number, z0: number, x1: number, z1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 2.4), rot = -Math.atan2(z1 - z0, x1 - x0);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.prop(parts[i % parts.length], x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, rot); }
  b.at((x0 + x1) / 2, 0, (z0 + z1) / 2, rot, () => b.collide(len, 0.16, 0, 0, 1));
}
const BAMBU = ['pagar', 'pagar2'], KAYU = ['pagar_kayu'];

function house(b: Builder, h: HouseDef, i: number) {
  b.prop(h.kind, h.x, 0, h.z, h.rot);
  b.at(h.x, 0, h.z, h.rot, () => {
    const c = h.kind === 'rumah_c', B = h.kind.startsWith('rumah_b');
    b.collide(c ? 6.3 : 6.9, 4.25, 0, -0.93, c ? 5.6 : 3.6);
    for (const s of [-1, 1]) b.collide(0.3, 0.3, s * 3.3, 2.98, 2.6);
    b.collide(c ? 7 : 8, c ? 2.2 : 2.7, 0, 2.4, c ? 5.2 : 3.4, 2.5); // atap teras atau balkon: hanya menghalangi kamera
    if (c) { b.collide(0.95, 4.6, 3.66, 0.2, 2.7); b.collide(1.3, 0.4, -1.6, 1.65, 0.8); }
    else b.collide(1.35, 0.5, -1.85, 1.62, 0.85);
    if (B) b.collide(1.3, 0.4, 1.85, 1.6, 0.8);
    if (B) b.collide(0.75, 0.3, 2.85, 3.48, 0.6); else b.collide(1.1, 0.3, -2.96, 3.48, 0.6);
    if (!c) b.collide(0.35, 0.75, 3.87, 0.55, 0.7);
    if (h.kind === 'rumah') return;
    // isi halaman, berbeda-beda menurut urutan rumah
    b.prop('antena', i % 2 ? 2.6 : -2.6, 0, -3.6, i); b.collide(0.12, 0.12, i % 2 ? 2.6 : -2.6, -3.6, 5);
    if (i % 3 === 0) { b.prop('jemuran', -5.4, 0, -1, Math.PI / 2); for (const s of [-1.3, 1.3]) b.collide(0.2, 0.2, -5.4, -1 + s, 1.8); }
    if (i % 3 === 1) { b.prop('pompa', -5.2, 0, -1.6, 0.4); b.collide(1.3, 1.3, -5.2, -1.6, 0.9); }
    if (i % 4 === 2) { b.prop('toren', -5.2, 0, -2.4); b.collide(1.3, 1.3, -5.2, -2.4, 4.6); }
    if (i % 3 === 2) b.prop('sepeda', -4.3, 0, 1.2, 0.3);
    b.prop('semak', -4.4, 0, 3.2, i, 1.1); b.prop(i % 2 ? 'semak_bunga' : 'semak', 4.7, 0, 2.9, i * 2, 1.05); b.prop('semak', 4.3, 0, -2.6, i * 3, 1.2);
  });
}

/** Tepi gang di depan tiap rumah: pagar di utara, tembok atau pagar di selatan, terbuka di depan pintunya. */
function yards(b: Builder) {
  HOUSES.forEach((h, i) => {
    if (h.kind === 'rumah' || h.z > -20) return;
    const north = h.rot === 0, z = north ? -37.3 : -31.35, kind = i % 3;
    for (const s of [-1, 1]) {
      if (h.x === -22 && !north) continue; // seberang rumah Budi diatur sendiri
      // tembok kedua di barat rumah (-5) dihilangkan: tempatnya sudah diisi tembok seberang rumah Budi, dan dua tembok bertumpuk berkedip
      const segs = h.x === -5 && s < 0 ? [3.5] : [3.5, 6.5];
      if (!north && kind !== 1) { for (const d of segs) {
        b.prop(d > 4 ? 'tembok2' : 'tembok', h.x + s * d, 0, z); b.at(h.x + s * d, 0, z, 0, () => b.collide(3, 0.26, 0, 0, 1.05));
      } b.prop('tembok_ujung', h.x + (s > 0 ? segs[segs.length - 1] + 1.5 : -2), 0, z);
      } else { const a = h.x + s * 1.9, c = h.x + s * 6.7; fence(b, kind === 2 ? BAMBU : KAYU, Math.min(a, c), z, Math.max(a, c), z); }
      b.prop(i % 2 ? 'pot2' : 'pot1', h.x + s * 2.3, 0, z + (north ? 0.36 : -0.36), i, 1.05); b.prop('pot3', h.x + s * 5, 0, z + (north ? 0.36 : -0.36), i * 2);
    }
  });
}

function yardBudi(b: Builder) {
  fence(b, BAMBU, -28.6, -37.3, -23.8, -37.3); fence(b, BAMBU, -20.2, -37.3, -15.4, -37.3);
  fence(b, BAMBU, -28.7, -46.9, -28.7, -37.3); fence(b, BAMBU, -15.3, -37.3, -15.3, -44.5);
  for (const x of [-34.4, -31.4, -28.4, -25.4, -18.6, -15.6, -12.6]) {
    b.prop(Math.round(x) % 2 ? 'tembok' : 'tembok2', x, 0, -31.35);
    b.at(x, 0, -31.35, 0, () => b.collide(3, 0.26, 0, 0, 1.05));
  }
  for (const x of [-23.9, -11.1]) b.prop('tembok_ujung', x, 0, -31.35);
  const pots: [string, number, number, number][] = [
    ['pot1', -30.4, -31.03, 1], ['pot2', -30.0, -31.0, 1], ['pot3', -26.6, -31.72, 1], ['pot2', -26.15, -31.74, 1.05], ['pot1', -17.4, -31.74, 1],
    ['pot2', -17.0, -31.72, 0.9], ['pot3', -13.8, -31.72, 0.95], ['pot2', -24.2, -36.9, 1], ['pot3', -19.75, -36.9, 0.9], ['pot1', -33.0, -31.72, 1.1],
  ];
  pots.forEach(([n, x, z, s], i) => b.prop(n, x, 0.02, z, i * 1.7, s));
  b.prop('jemuran', -16.9, 0, -42.4, Math.PI / 2); b.at(-16.9, 0, -42.4, 0, () => { b.collide(0.2, 0.2, 0, -1.3, 1.8); b.collide(0.2, 0.2, 0, 1.3, 1.8); });
  const plants: [number, number, number][] = [[-28.2, -38, 1], [-27.7, -37.7, 0.8], [-16, -37.9, 1], [-28.2, -41.5, 1.2], [-28.1, -44, 1], [-15.9, -45, 1.1], [-34.8, -37.6, 1.1], [-33.6, -37.8, 0.9], [-31.2, -37.7, 1], [-13.4, -37.7, 1], [-24.4, -30.7, 0.9], [-19.7, -30.6, 1], [-33, -30.4, 1.1], [-14.6, -30.5, 1]];
  plants.forEach(([x, z, s], i) => b.prop(i % 3 === 1 ? 'semak_bunga' : 'semak', x, 0, z, i * 2.1, s));
}

/** Rumput liar, pohon, tiang listrik, dan perabot di sepanjang gang. */
function street(b: Builder) {
  for (let i = 0; i < 230; i++) {
    const x = -86.5 + ((i * 7.31) % 145), side = i % 4, z = [-31.08, -31.62, -37.12, -37.5][side] + Math.sin(i * 3.7) * 0.06;
    if (HOUSES.some((h) => Math.abs(x - h.x) < 2) || Math.abs(x + 40) < 3 || Math.abs(x - 10) < 3) continue;
    b.prop('rumput', x, 0, z, i, 0.75 + (i % 4) * 0.18);
  }
  const trees: [number, number, number][] = [[-28.2, -29.6, 1], [-16.2, -39.3, 0.85], [-31.6, -40.2, 1.05], [-67, -39.5, 1.05], [-49, -29, 1], [-84, -28.5, 0.95], [2.6, -28.6, 0.95], [-12.6, -40.6, 0.8], [18, -39.8, 1.05], [36, -39.6, 0.95], [20, -28.4, 0.9], [52, -29, 1.05], [-33.5, -14, 1], [3.8, -16.5, 0.9]];
  trees.forEach(([x, z, s], i) => { b.prop('pohon', x, 0, z, i * 1.7, s); b.at(x, 0, z, 0, () => b.collide(0.55 * s, 0.55 * s, 0, 0, 2)); });

  const poles = [-83, -56, -34.6, -12.4, 7, 34, 57], wires: THREE.BufferGeometry[] = [], at = (x: number, z: number) => new THREE.Vector3(x, 6.78, -31.85 + z);
  for (const x of poles) { b.prop('tiang', x, 0, -31.85); b.at(x, 0, -31.85, 0, () => b.collide(0.3, 0.3, 0, 0, 3)); }
  for (let i = 1; i < poles.length; i++) for (const z of [-0.65, -0.3, 0.3, 0.65]) wires.push(cable(at(poles[i - 1], z), at(poles[i], z), 0.45 + Math.abs(z) * 0.35));
  wires.push(cable(at(-12.4, -0.65), new THREE.Vector3(BUDI.x + 2.85, 3.3, BUDI.z + 1.3), 0.35));
  for (const g of wires) b.add(g, 0x33373c);

  const thing = (part: string, x: number, z: number, rot: number, w: number, d: number, h: number) => { b.prop(part, x, 0.02, z, rot); b.at(x, 0, z, rot, () => b.collide(w, d, 0, 0, h)); };
  thing('gerobak', 1.5, -6.4, -Math.PI / 2, 1.1, 2, 2.1);
  thing('telepon', -14.6, -8.2, 0, 0.7, 0.55, 1.95);
  for (const [x, z] of [[-9.4, -8.6], [-43, -30.8], [13.2, -37.8]]) thing('ban', x, z, 0, 0.8, 0.8, 0.6);
  thing('sepeda', -17.4, -8.6, 0.5, 0.5, 1.2, 0.8);
}

function places(b: Builder) {
  b.prop('warung', -5, 0, -12);
  b.at(-5, 0, -12, 0, () => {
    b.collide(5.6, 3.6, 0, -0.65, 3.6); b.collide(5.9, 1.7, 0, 1.95, 3.4, 2.5);
    b.collide(1.8, 0.4, -1.4, 2.2, 0.6); b.collide(1.3, 0.9, 2.2, 1.85, 0.9); b.collide(0.5, 1.2, 3.05, 0.25, 0.9);
    b.sign('WARUNG BU TINI', 2.8, 0.54, 0, 3.08, 1.19, '#f3e4c0', '#6b3f22');
  });
  b.prop('rental', -22, 0, -12);
  b.at(-22, 0, -12, 0, () => {
    b.collide(6.4, 0.3, 0, -2.75, 4.2); for (const s of [-1, 1]) { b.collide(1.1, 4.4, s * 2.65, -0.7, 4.2); }
    b.collide(5, 0.9, 0, -2.3, 1.3); b.collide(7.1, 5.8, 0, -0.55, 4.6, 3);
    b.collide(1.7, 0.4, -2, 2.5, 0.7); b.collide(0.7, 0.4, 2.45, 2.45, 1); b.collide(0.4, 1.7, 3.55, 0.3, 0.7);
    b.sign('RENTAL PS JAYA', 4.3, 0.78, 0, 3.95, 2.08, '#f6edd2', '#24548a');
    b.at(2.45, 0.2, 2.45, -0.25, () => b.sign('PS 1000/JAM', 0.5, 0.2, 0, 0.7, 0.03, '#33413a', '#f4ecd2'));
  });
  b.prop('pos_ronda', -28, 0, 9, Math.PI);
  b.at(-28, 0, 9, Math.PI, () => { b.collide(3.2, 2.5, 0, 0, 1.2); b.collide(4, 3.5, 0, 0, 3.4, 2.4); b.sign('POS RONDA', 1.5, 0.34, 0, 2.36, 1.24, '#f3e4c0', '#6b3f22'); });
  b.prop('musala', -58, 0, 15, Math.PI);
  b.at(-58, 0, 15, Math.PI, () => {
    b.collide(7.4, 5.8, 0, -1, 5); b.collide(9.8, 9.8, 0, 0, 4.6, 3.1); b.collide(4, 4, 0, 0, 8, 4.6);
    for (const x of [-4.1, -1.45, 1.45, 4.1]) b.collide(0.3, 0.3, x, 4.1, 3);
    for (const s of [-1, 1]) { b.collide(2.5, 0.16, s * 2.78, 4.1, 1.2); b.collide(0.16, 2.2, s * 4.1, 3, 1.2); }
    b.collide(1.8, 1.8, 5.35, -3.3, 8); b.collide(1, 3.5, -5, -0.9, 1.5); b.collide(1.1, 0.35, -2.7, 4.75, 0.6); b.collide(1.3, 1.6, 3.1, 5.15, 2);
    b.sign('MUSALA AL-IKHLAS', 2.5, 0.34, 0, 3.12, 4.22, '#f3e4c0', '#2f6b45');
  });
}

export function kampung(b: Builder) {
  for (const g of GANGS) b.prop(g.nama, (g.x0 + g.x1) / 2, 0, GANG_Z);
  for (const g of LANES) for (const x of g.x) b.prop(g.nama, x, 0, (g.z0 + g.z1) / 2);
  HOUSES.forEach((h, i) => house(b, h, i));
  yards(b); yardBudi(b); street(b); places(b);
}
