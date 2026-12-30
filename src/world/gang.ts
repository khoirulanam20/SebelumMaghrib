import * as THREE from 'three';
import type { Builder } from './builder';
import { BUDI, GANG } from './layout';

/** Kabel melengkung di antara dua titik. */
function cable(a: THREE.Vector3, b: THREE.Vector3, sag: number) {
  const pts = Array.from({ length: 13 }, (_, i) => { const t = i / 12, p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); return p; });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.014, 4);
}

/** Rumah Budi dan 26 meter gang di depannya, bergaya lembar desain. */
export function gangMelati(b: Builder) {
  // rumah: badan, tiang teras, dan atap teras (hanya menghalangi kamera)
  b.prop('rumah', BUDI.x, 0, BUDI.z);
  b.at(BUDI.x, 0, BUDI.z, 0, () => {
    b.collide(6.9, 4.25, 0, -0.93, 3.6);
    for (const s of [-1, 1]) b.collide(0.3, 0.3, s * 3.32, 2.98, 2.6);
    b.collide(8, 2.7, 0, 2.5, 3.4, 2.5);
    b.collide(1.35, 0.5, -1.85, 1.62, 0.85);
    b.collide(1.1, 0.3, -2.96, 3.48, 0.6); b.collide(0.35, 0.75, 3.87, 0.55, 0.7);
  });

  b.prop('gang', GANG.x, 0, GANG.z);

  // pagar bambu halaman, terbuka di depan jembatan
  const fence = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 2.4), rot = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; b.prop(i % 2 ? 'pagar2' : 'pagar', x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, rot); }
    b.at((x0 + x1) / 2, 0, (z0 + z1) / 2, rot, () => b.collide(len, 0.16, 0, 0, 1));
  };
  fence(-28.6, -37.3, -23.8, -37.3); fence(-20.2, -37.3, -15.4, -37.3);
  fence(-28.7, -46.9, -28.7, -37.3); fence(-15.3, -37.3, -15.3, -44.5);

  // tembok rendah di seberang, terbuka di depan rumah tetangga
  for (const x of [-34.4, -31.4, -28.4, -25.4, -18.6, -15.6, -12.6]) {
    b.prop(Math.round(x) % 2 ? 'tembok' : 'tembok2', x, 0, -31.35);
    b.at(x, 0, -31.35, 0, () => b.collide(3, 0.26, 0, 0, 1.05));
  }
  const pots: [string, number, number, number][] = [
    ['pot1', -30.4, -31.03, 1], ['pot2', -30.0, -31.0, 1], ['pot3', -26.6, -31.72, 1], ['pot2', -26.15, -31.74, 1.05], ['pot1', -17.4, -31.74, 1],
    ['pot2', -17.0, -31.72, 0.9], ['pot3', -13.8, -31.72, 0.95], ['pot2', -24.2, -36.9, 1], ['pot3', -19.75, -36.9, 0.9], ['pot1', -33.0, -31.72, 1.1],
  ];
  pots.forEach(([n, x, z, s], i) => b.prop(n, x, 0.02, z, i * 1.7, s));

  // halaman samping
  b.prop('jemuran', -16.9, 0, -42.4, Math.PI / 2); b.at(-16.9, 0, -42.4, 0, () => { b.collide(0.2, 0.2, 0, -1.3, 1.8); b.collide(0.2, 0.2, 0, 1.3, 1.8); });
  const trees: [number, number, number, number][] = [[-28.2, -29.6, 1, 0.4], [-16.2, -39.3, 0.85, 2.1], [-31.6, -40.2, 1.05, 4]];
  for (const [x, z, s, r] of trees) { b.prop('pohon', x, 0, z, r, s); b.at(x, 0, z, 0, () => b.collide(0.55 * s, 0.55 * s, 0, 0, 2)); }
  const plants: [number, number, number][] = [[-28.2, -38, 1], [-27.7, -37.7, 0.8], [-16, -37.9, 1], [-28.2, -41.5, 1.2], [-28.1, -44, 1], [-15.9, -45, 1.1], [-34.8, -37.6, 1.1], [-33.6, -37.8, 0.9], [-31.2, -37.7, 1], [-13.4, -37.7, 1], [-12, -37.6, 1.2], [-10.8, -37.8, 0.9], [-24.4, -30.7, 0.9], [-19.7, -30.6, 1], [-33, -30.4, 1.1], [-14.6, -30.5, 1]];
  plants.forEach(([x, z, s], i) => b.prop(i % 3 === 1 ? 'semak_bunga' : 'semak', x, 0, z, i * 2.1, s));
  for (let i = 0; i < 70; i++) {
    const x = -35.5 + ((i * 7.31) % 25), side = i % 5;
    const z = side === 0 ? -31.08 : side === 1 ? -31.62 : side === 2 ? -37.12 : side === 3 ? -37.5 : -46.2 + (i % 4) * 0.3;
    if (Math.abs(x + 22) < 2 && side < 4) continue;
    b.prop('rumput', x, 0, z + Math.sin(i * 3.7) * 0.06, i, 0.75 + (i % 4) * 0.18);
  }

  // tiang listrik dan kabel
  const poles = [-56, -34.6, -12.4, 7], wires: THREE.BufferGeometry[] = [], at = (x: number, z: number) => new THREE.Vector3(x, 6.78, -31.85 + z);
  for (const x of poles) { b.prop('tiang', x, 0, -31.85); b.at(x, 0, -31.85, 0, () => b.collide(0.3, 0.3, 0, 0, 3)); }
  for (let i = 1; i < poles.length; i++) for (const z of [-0.65, -0.3, 0.3, 0.65]) wires.push(cable(at(poles[i - 1], z), at(poles[i], z), 0.45 + Math.abs(z) * 0.35));
  wires.push(cable(at(-12.4, -0.65), new THREE.Vector3(BUDI.x + 2.85, 3.3, BUDI.z + 1.3), 0.35));
  for (const g of wires) b.add(g, 0x33373c);
}
