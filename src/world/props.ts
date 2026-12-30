import * as THREE from 'three';
import { Builder, rng } from './builder';
import type { HouseDef } from './layout';

const WOOD = 0x8a5a35, DARK = 0x5b3b26, CREAM = 0xfff4dc, GLASS = 0x8fd0e8;

export function house(b: Builder, h: HouseDef) {
  const r = rng(h.seed + 11);
  b.at(h.x, 0, h.z, h.rot, () => {
    // badan rumah 9 x 6, teras 9 x 2.2 di depan (+z)
    b.box(9.6, 0.18, 8.8, 0, 0, 0, 0xcfc5b4);
    b.box(9, 3, 6, 0, 0.1, -1.2, h.wall);
    b.box(9.06, 0.75, 6.06, 0, 0.12, -1.2, [0x9c4f3d, 0x4f7f77, 0x6d6a8c][h.seed % 3]);
    b.collide(9, 6, 0, -1.2, 3.6);
    b.box(9, 0.03, 2.2, 0, 0.18, 2.9, 0xb5563f);
    for (let i = -3; i <= 3; i++) b.box(0.04, 0.035, 2.2, i * 1.28, 0.18, 2.9, 0xd98a6c);
    // pintu dan jendela kayu
    b.box(1.25, 2.15, 0.1, -1.2, 0.18, 1.83, CREAM);
    b.box(1, 2, 0.14, -1.2, 0.18, 1.85, WOOD);
    b.box(0.09, 0.09, 0.12, -0.84, 1.1, 1.94, 0xf2c64b);
    for (const x of [1.6, 3.2, -3.4]) {
      b.box(1.25, 1.25, 0.1, x, 1.2, 1.83, CREAM);
      b.light(1.02, 1.02, 0.12, x, 1.31, 1.84, 0xffdf95);
      b.box(0.07, 1.05, 0.16, x, 1.3, 1.85, WOOD);
      b.box(1.05, 0.07, 0.16, x, 1.8, 1.85, WOOD);
    }
    for (const s of [-1, 1]) { b.box(0.1, 1.1, 1.1, s * 4.5, 1.2, -1.5, CREAM); b.box(0.14, 0.9, 0.9, s * 4.5, 1.3, -1.5, GLASS); }
    for (const x of [-4.3, 4.3]) { b.box(0.24, 2.9, 0.24, x, 0.1, 3.75, CREAM); b.collide(0.24, 0.24, x, 3.75, 3); }
    // genteng
    if (h.seed % 2) b.roof(10.6, 9.6, 2.3, 4.2, 0, 3.02, 0, h.roof);
    else {
      b.roof(10.4, 9.6, 2.3, 10.4, 0, 3.02, 0, h.roof);
      b.box(10.5, 0.16, 0.3, 0, 5.24, 0, 0x8a3d28);
    }
    for (let i = 1; i < 5; i++) for (const s of [-1, 1]) {
      const t = i / 5, w = h.seed % 2 ? 10.6 - 6.4 * t : 10.4;
      b.box(w, 0.07, 0.12, 0, 3.02 + 2.3 * t, s * 4.8 * (1 - t), 0x9e452c);
    }
    // antena TV di tiang bambu
    const ax = r() > 0.5 ? 3.6 : -3.6;
    b.cyl(0.05, 0.04, 7, ax, 0, -4.4, 0xb9a45c, 5);
    b.box(1.6, 0.04, 0.04, ax, 6.8, -4.4, 0xc7ccd1);
    for (let i = -3; i <= 3; i++) b.box(0.03, 0.03, 0.9 - Math.abs(i) * 0.08, ax + i * 0.24, 6.82, -4.4, 0xc7ccd1);
    // perabot teras
    b.box(1.5, 0.12, 0.5, 2.6, 0.6, 2.4, 0xc98d4e); b.box(1.5, 0.55, 0.08, 2.6, 0.75, 2.16, 0xc98d4e);
    for (const x of [2, 3.2]) b.box(0.1, 0.45, 0.45, x, 0.18, 2.4, DARK);
    for (const x of [-4, -3.3, 4]) {
      b.cyl(0.16, 0.24, 0.36, x, 0.18, 3.6, 0xc65f3c, 7);
      b.blob(0.32, x, 0.8, 3.6, r() > 0.4 ? 0x3f9b4a : 0xe2587a);
    }
    // jemuran
    if (h.seed % 3 !== 1) {
      const jx = 5.9;
      for (const z of [-3, 1]) b.cyl(0.05, 0.05, 1.8, jx, 0, z, 0xb9a45c, 5);
      b.box(0.03, 0.03, 4, jx, 1.72, -1, 0x4d6fae);
      const c = [0xe8534f, 0x3f8fd9, 0xffffff, 0xf4c542, 0x58b368];
      for (let i = 0; i < 4; i++) b.box(0.04, 0.6 + r() * 0.4, 0.65, jx, 0.85, -2.4 + i * 0.95, c[Math.floor(r() * 5)]);
    }
  });
}

export function fence(b: Builder, x0: number, z0: number, x1: number, z1: number, color = 0xf3ead6) {
  const L = Math.hypot(x1 - x0, z1 - z0);
  b.at((x0 + x1) / 2, 0, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0), () => {
    b.box(L, 0.08, 0.06, 0, 0.3, 0, color); b.box(L, 0.08, 0.06, 0, 0.72, 0, color);
    for (let x = -L / 2 + 0.2; x < L / 2; x += 0.42) b.box(0.13, 0.95, 0.07, x, 0, 0.04, color);
    b.collide(L, 0.2, 0, 0, 1);
  });
}

const leaf = (w: number, l: number, droop: number) => {
  const g = new THREE.PlaneGeometry(w, l, 2, 5);
  g.rotateX(-Math.PI / 2); g.translate(0, 0, l / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getZ(i) / l, side = p.getX(i);
    p.setX(i, side * Math.sin(Math.PI * Math.min(0.98, t * 0.85 + 0.12)));
    p.setY(i, Math.sin(t * 1.4) * l * 0.22 - t * t * droop - Math.abs(side) * 0.55);
  }
  g.computeVertexNormals();
  // sisi bawah supaya terlihat dari kedua arah
  const back = g.toNonIndexed(), q = back.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < q.count; i += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(q, i), c = new THREE.Vector3().fromBufferAttribute(q, i + 2);
    q.setXYZ(i, c.x, c.y, c.z); q.setXYZ(i + 2, a.x, a.y, a.z);
  }
  back.computeVertexNormals();
  return [g, back];
};
const PALM = leaf(1.1, 3.4, 2), BANANA = leaf(0.9, 2.1, 0.9);

export function palm(b: Builder, x: number, z: number, seed: number) {
  const r = rng(seed), H = 6 + r() * 3.5, bend = 0.5 + r() * 1.4;
  b.at(x, 0, z, r() * 6.28, () => {
    const N = 7;
    for (let i = 0; i < N; i++) {
      const t = i / N;
      b.cyl(0.26 - t * 0.1, 0.23 - t * 0.1, H / N + 0.08, bend * t * t, t * H, 0, i % 2 ? 0x9b7a54 : 0x8c6c49, 7, [0, 0, -(bend / H) * 2 * t]);
    }
    for (let i = 0; i < 9; i++) for (const g of PALM) b.add(g, i % 2 ? 0x4aa84a : 0x3b9346, bend, H, 0, [0, (i / 9) * 6.28 + r() * 0.3, 0]);
    for (let i = 0; i < 4; i++) b.blob(0.22, bend + Math.cos(i * 1.6) * 0.32, H - 0.25, Math.sin(i * 1.6) * 0.32, 0x8fae3c);
    b.collide(0.5, 0.5, 0, 0, 5);
  });
}
export function banana(b: Builder, x: number, z: number, seed: number) {
  const r = rng(seed);
  for (let k = 0; k < 3; k++) b.at(x + r() * 1.6 - 0.8, 0, z + r() * 1.6 - 0.8, r() * 6, () => {
    const H = 1.6 + r() * 1.2;
    b.cyl(0.18, 0.12, H, 0, 0, 0, 0x9dbb5a, 7);
    for (let i = 0; i < 6; i++) for (const g of BANANA) b.add(g, i % 2 ? 0x6cc24a : 0x58ad42, 0, H - 0.05, 0, [-0.35, (i / 6) * 6.28, 0]);
  });
  b.at(x, 0, z, 0, () => b.collide(0.8, 0.8, 0, 0, 2));
}
export function tree(b: Builder, x: number, z: number, seed: number, s = 1) {
  const r = rng(seed), g = [0x3f9447, 0x4fa64a, 0x5cb553];
  b.at(x, 0, z, r() * 6, () => {
    b.cyl(0.34 * s, 0.22 * s, 2.6 * s, 0, 0, 0, 0x7d5636, 7);
    b.blob(1.7 * s, 0, 3.9 * s, 0, g[0], 0.85);
    for (let i = 0; i < 4; i++) b.blob((1 + r() * 0.5) * s, Math.cos(i * 1.57 + r()) * 1.3 * s, (3.3 + r() * 1.5) * s, Math.sin(i * 1.57) * 1.3 * s, g[i % 3], 0.85);
    b.collide(0.6 * s, 0.6 * s, 0, 0, 2.4 * s);
  });
}
export function bamboo(b: Builder, x: number, z: number, seed: number) {
  const r = rng(seed);
  b.at(x, 0, z, 0, () => {
    for (let i = 0; i < 9; i++) {
      const a = r() * 6.28, d = r() * 0.8, H = 5 + r() * 3, tx = Math.cos(a) * 0.16, tz = Math.sin(a) * 0.16;
      b.cyl(0.08, 0.05, H, Math.cos(a) * d + (tx * H) / 2, 0, Math.sin(a) * d + (tz * H) / 2, i % 2 ? 0xa9bf55 : 0x8cab4a, 5, [tz, 0, -tx]);
      b.blob(0.8, Math.cos(a) * d + tx * H, H * 0.92, Math.sin(a) * d + tz * H, i % 2 ? 0x7dbb4b : 0x69a844, 0.7);
    }
    b.collide(1.4, 1.4, 0, 0, 4);
  });
}
export const bush = (b: Builder, x: number, z: number, seed: number) => {
  const r = rng(seed), c = [0x4fa64a, 0x67b84f, 0x3f9447][seed % 3];
  for (let i = 0; i < 3; i++) b.blob(0.35 + r() * 0.35, x + r() - 0.5, 0.25, z + r() - 0.5, c, 0.8);
};

export function pole(b: Builder, x: number, z: number) {
  b.cyl(0.14, 0.1, 7.5, x, 0, z, 0x8d9299, 7);
  b.box(0.12, 0.12, 2, x, 6.9, z, 0x6f747b);
  b.at(x, 0, z, 0, () => b.collide(0.3, 0.3, 0, 0, 3));
}

export function warung(b: Builder, x: number, z: number) {
  b.at(x, 0, z, 0, () => {
    b.box(7, 0.18, 6.4, 0, 0, 0, 0xcfc5b4);
    b.box(7, 2.8, 0.2, 0, 0.1, -3, 0x7fc7b2);
    for (const s of [-1, 1]) { b.box(0.2, 2.8, 4.4, s * 3.4, 0.1, -0.9, 0x7fc7b2); b.box(0.16, 2.5, 0.16, s * 3.4, 0.1, 3, WOOD); }
    b.collide(7, 4.6, 0, -0.8, 3);
    b.box(6.4, 1, 0.8, 0, 0.15, 1.1, 0xc98d4e); b.box(6.7, 0.1, 1, 0, 1.12, 1.1, DARK);
    b.roof(8.2, 8, 1.3, 8.2, 0, 2.9, 0, 0x9aa3ab);
    const c = [0xe8534f, 0xf4c542, 0x3f8fd9, 0x58b368, 0xff8a3c, 0xd66bd0];
    for (let r = 0; r < 3; r++) {
      b.box(6.2, 0.07, 0.6, 0, 0.8 + r * 0.7, -2.6, WOOD);
      for (let i = 0; i < 14; i++) b.box(0.3, 0.3 + ((i * 7) % 3) * 0.08, 0.3, -2.8 + i * 0.43, 0.87 + r * 0.7, -2.55, c[(i + r * 2) % 6]);
    }
    // renceng jajanan gantung, toples, kaleng kerupuk
    for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) b.box(0.22, 0.2, 0.03, -2.7 + i * 0.68, 2.55 - k * 0.23, 1.5, c[(i * 2) % 6]);
    for (let i = 0; i < 5; i++) { b.cyl(0.17, 0.17, 0.35, -2.4 + i * 0.5, 1.22, 1.1, [0xf7d9a0, 0xe88f9e, 0xcfe8a0][i % 3], 9); b.cyl(0.18, 0.18, 0.07, -2.4 + i * 0.5, 1.57, 1.1, 0xd9433b, 9); }
    b.box(0.6, 0.7, 0.5, 2.2, 1.22, 1.1, 0x4f7fc0); b.box(0.45, 0.45, 0.04, 2.2, 1.36, 1.36, 0xf6dfb0);
    b.box(2.4, 0.1, 0.45, -1.6, 0.6, 2.7, 0xc98d4e); for (const q of [-2.6, -0.6]) b.box(0.1, 0.5, 0.4, q, 0.1, 2.7, DARK);
    b.sign('WARUNG BU TINI', 5.2, 0.85, 0, 3.05, 4.05, '#f7d046', '#b3261e');
    b.sign('Jual Es Lilin · Garam · Pulsa', 3, 0.4, 0, 0.7, 1.52, '#ffffff', '#1d5fa8');
  });
}

export function rental(b: Builder, x: number, z: number) {
  b.at(x, 0, z, 0, () => {
    b.box(8, 0.18, 7, 0, 0, 0, 0xcfc5b4);
    b.box(7.6, 3.1, 5, 0, 0.1, -0.8, 0x6f8fd6); b.collide(7.6, 5, 0, -0.8, 3.4);
    b.roof(8.8, 8, 1.4, 8.8, 0, 3.15, 0, 0x8c4a3a);
    b.box(1.1, 2.1, 0.1, 2.4, 0.18, 1.72, 0x3e3a55);
    b.light(3.6, 1.5, 0.1, -1.2, 1, 1.72, 0x9fe8ff);
    for (let i = 0; i < 3; i++) { b.box(0.8, 0.62, 0.14, -2.4 + i * 1.2, 1.05, 1.76, 0x33343c); b.light(0.6, 0.42, 0.16, -2.4 + i * 1.2, 1.15, 1.78, [0x69e07a, 0xff9a5a, 0xf56fb1][i]); }
    b.sign('RENTAL PS 1 & 2', 4.8, 0.8, 0, 2.95, 4.05, '#24245c', '#ffe14d');
  });
}

export function musala(b: Builder, x: number, z: number, rot: number) {
  b.at(x, 0, z, rot, () => {
    b.box(12, 0.4, 12, 0, 0, 0, 0xe9e4d6);
    b.box(9, 3.6, 8.5, 0, 0.4, -0.8, 0xf8fbf4); b.collide(9, 8.5, 0, -0.8, 6);
    b.box(9.1, 0.35, 8.6, 0, 3.3, -0.8, 0x2f9e6b);
    b.roof(11, 11, 1.8, 0, 0, 4, 0, 0x2f9e6b);
    b.add(new THREE.SphereGeometry(1.5, 14, 9, 0, 6.3, 0, 1.9), 0xf0c64c, 0, 6.3, 0);
    b.cyl(0.05, 0.02, 1, 0, 7.7, 0, 0xf0c64c, 5);
    for (const q of [-3, 0, 3]) { b.box(1.4, 2.2, 0.12, q, 0.45, 3.5, 0x2f9e6b); b.light(1.1, 1.9, 0.14, q, 0.5, 3.52, 0xffe6a8); }
    b.box(1.6, 9, 1.6, 5.2, 0, -4, 0xf8fbf4); b.roof(2.2, 2.2, 1.6, 0, 5.2, 9, -4, 0x2f9e6b); b.collide(1.6, 1.6, 5.2, -4, 9);
    for (const s of [-1, 1]) b.cyl(0.1, 0.42, 0.5, 5.2 + s, 7.8, -4, 0xaeb6bd, 9, [0, 0, -s * 1.57]);
    b.sign('MUSALA AL-IKHLAS', 4, 0.55, 0, 3.05, 3.58, '#1f7a50', '#ffffff');
  });
}

export function school(b: Builder, x: number, z: number, rot: number) {
  b.at(x, 0, z, rot, () => {
    b.box(28, 0.25, 9, 0, 0, 0, 0xcfc5b4);
    b.box(27, 3.3, 6, 0, 0.2, -1, 0xfdf3d0); b.collide(27, 6, 0, -1, 4);
    b.box(27.1, 0.9, 6.1, 0, 0.2, -1, 0xb8443a);
    b.roof(29, 10, 2.4, 25, 0, 3.4, 0, 0xc4552f);
    for (let i = -2; i <= 2; i++) {
      b.box(1.1, 2.1, 0.12, i * 5.2 - 1.6, 0.25, 2.02, 0xb8443a);
      b.box(2.4, 1.2, 0.12, i * 5.2 + 0.7, 1.4, 2.02, 0xffffff); b.box(2.1, 0.95, 0.16, i * 5.2 + 0.7, 1.52, 2.02, GLASS);
      b.box(0.22, 3.2, 0.22, i * 5.2 + 2.5, 0.2, 4.1, 0xffffff);
    }
    b.cyl(0.06, 0.05, 8, 0, 0, 9, 0xe5e8eb, 6); b.box(1.8, 0.55, 0.04, 0.95, 7.4, 9, 0xe5322d); b.box(1.8, 0.55, 0.04, 0.95, 6.85, 9, 0xffffff);
    b.sign('SD NEGERI 01 SUKAMAJU', 8, 0.8, 0, 3.6, 5.1, '#b8443a', '#ffffff');
  });
}

export function posRonda(b: Builder, x: number, z: number, rot: number) {
  b.at(x, 0, z, rot, () => {
    for (const p of [-1.4, 1.4]) for (const q of [-1.1, 1.1]) b.box(0.15, 2.6, 0.15, p, 0, q, DARK);
    b.box(3.1, 0.14, 2.5, 0, 0.55, 0, 0xc98d4e); b.box(3, 0.8, 0.08, 0, 0.7, -1.15, 0xb9a45c); b.collide(3, 2.4, 0, 0, 2.8);
    b.roof(4, 3.4, 1.2, 1.4, 0, 2.6, 0, 0xc4552f);
    b.cyl(0.16, 0.16, 0.8, 1.1, 1.5, 1.2, 0x7a4b2a, 8);
    b.sign('POS RONDA', 1.9, 0.36, 0, 2.3, 1.3, '#f3ead6', '#8a3d28');
  });
}

export function halte(b: Builder, x: number, z: number, rot: number, label: string) {
  b.at(x, 0, z, rot, () => {
    b.box(5, 0.15, 2.2, 0, 0, 0, 0xc4c4c0);
    for (const s of [-1, 1]) b.box(0.14, 2.6, 0.14, s * 2.2, 0, -0.8, 0x3a78b5);
    b.box(4.4, 0.1, 0.5, 0, 0.55, -0.6, 0xc98d4e); b.collide(4.6, 0.5, 0, -0.75, 1);
    b.box(5.2, 0.14, 2.4, 0, 2.6, 0, 0x3a78b5);
    b.sign(label, 3.6, 0.5, 0, 2.2, 1.0, '#ffffff', '#1d5fa8');
  });
}

export function building(b: Builder, x: number, z: number, w: number, h: number, d: number, color: number, seed: number) {
  const r = rng(seed);
  b.at(x, 0, z, 0, () => {
    b.box(w, h, d, 0, 0, 0, color); b.collide(w, d, 0, 0, h);
    b.box(w + 0.5, 0.6, d + 0.5, 0, h, 0, 0xe8e4da); b.box(2.5, 1.8, 2.5, w * 0.2, h, 0, 0xb9bec4);
    for (let y = 2; y < h - 2; y += 3.2) {
      for (let q = -w / 2 + 1.7; q < w / 2 - 1; q += 2.6) for (const s of [-1, 1])
        r() > 0.45 ? b.light(1.6, 1.7, 0.12, q, y, s * (d / 2), 0xffe3a0) : b.box(1.6, 1.7, 0.12, q, y, s * (d / 2), 0x6fa9cc);
      for (let q = -d / 2 + 1.7; q < d / 2 - 1; q += 2.6) for (const s of [-1, 1]) b.box(0.12, 1.7, 1.6, s * (w / 2), y, q, 0x6fa9cc);
    }
  });
}

export function ruko(b: Builder, x: number, z: number, rot: number, name: string, color: number, i: number) {
  b.at(x, 0, z, rot, () => {
    const h = 7 + (i % 3) * 1.4;
    b.box(7, h, 9, 0, 0, 0, color); b.collide(7, 9, 0, 0, h);
    b.box(7.3, 0.5, 9.3, 0, h, 0, 0xf3ead6);
    if (i % 2) { b.box(5.8, 2.7, 0.1, 0, 0.1, 4.5, 0x9aa7b1); for (let k = 0; k < 6; k++) b.box(5.8, 0.05, 0.14, 0, 0.5 + k * 0.4, 4.52, 0x75828d); }
    else { b.light(5.8, 2.6, 0.1, 0, 0.2, 4.5, 0xfff0c2); for (let k = 0; k < 6; k++) b.box(0.6, 1 + (k % 3) * 0.3, 0.12, -2.4 + k * 0.95, 0.2, 4.54, [0xe8534f, 0x3f8fd9, 0x58b368][k % 3]); }
    b.box(7, 0.12, 1.6, 0, 3.1, 5.2, [0xe8534f, 0x3f8fd9, 0x58b368, 0xf4a53c][i % 4], [0.16, 0, 0]);
    for (const q of [-1.9, 1.9]) { b.box(1.8, 1.7, 0.1, q, 5, 4.5, 0xffffff); b.light(1.5, 1.4, 0.13, q, 5.15, 4.5, 0xbfe6f7); }
    b.sign(name, 6, 0.95, 0, 4.05, 4.6, ['#d6332c', '#1d5fa8', '#1f7a50', '#f7d046'][i % 4], i % 4 === 3 ? '#b3261e' : '#ffffff');
  });
}

export function mall(b: Builder, x: number, z: number) {
  b.at(x, 0, z, 0, () => {
    const C = 0xf7e6cf, P = 0xe9698a, T = 0x35a7a5;
    b.box(60, 0.08, 36, 0, 0, 0, 0xf1ece0);
    for (let i = -14; i <= 14; i++) for (let j = -8; j <= 8; j++) if ((i + j) % 2 === 0) b.box(2, 0.02, 2, i * 2, 0.075, j * 2, 0xe0c9a8);
    const wall = (w: number, d: number, px: number, pz: number) => { b.box(w, 9, d, px, 0, pz, C); b.collide(w, d, px, pz, 9); };
    wall(60, 0.6, 0, -18); wall(0.6, 36, -30, 0); wall(0.6, 36, 30, 0);
    wall(23, 0.6, -18.5, 18); wall(23, 0.6, 18.5, 18);
    b.box(14, 3.6, 0.6, 0, 5.4, 18, T);
    b.box(60.8, 7, 36.8, 0, 9, 0, C);
    b.box(61, 0.8, 37, 0, 9, 0, P); b.box(61.4, 0.9, 37.4, 0, 16, 0, T);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      b.light(4.2, 5, 0.2, s * (10 + i * 5.3), 1.2, 18.3, 0xbfeaf5);
      b.box(4.4, 3.4, 0.2, s * (10 + i * 5.3), 11, 18.45, [P, T, 0xf4c542, 0x7d77d1][i]);
    }
    b.box(18, 0.7, 6, 0, 5.2, 21, P); b.box(18.3, 0.2, 6.3, 0, 5.9, 21, 0xffffff);
    for (const s of [-1, 1]) { b.cyl(0.45, 0.45, 5.2, s * 7.8, 0, 23, 0xffffff, 12); b.at(s * 7.8, 0, 23, 0, () => b.collide(0.8, 0.8, 0, 0, 5)); }
    b.sign('MALL CERIA', 15, 3.4, 0, 12.7, 18.6, '#e9698a', '#fff7c9');
    // bagian dalam
    for (const p of [-14, 14]) for (const q of [-6, 7]) { b.box(1.1, 9, 1.1, p, 0, q, 0xffffff); b.box(1.3, 0.8, 1.3, p, 0, q, T); b.collide(1.1, 1.1, p, q, 9); }
    for (const p of [-20, -7, 7, 20]) for (const q of [-11, 0, 11]) b.light(5, 0.1, 0.6, p, 8.85, q, 0xffffff);
    b.box(60, 0.1, 36, 0, 8.95, 0, 0xfff9ec);
    // air mancur
    b.cyl(3, 3, 0.7, 0, 0, 0, 0xffffff, 18); b.cyl(2.7, 2.7, 0.05, 0, 0.68, 0, 0x63c9ea, 18); b.cyl(0.35, 0.2, 1.9, 0, 0.6, 0, 0xffffff, 10); b.cyl(0.3, 1.1, 0.35, 0, 2.1, 0, P, 14);
    b.collide(5, 5, 0, 0, 2);
    // toko mainan
    b.box(17, 0.6, 0.4, -19, 4.7, -6, 0xe8433f); b.sign('TOKO MAINAN JAYA', 11, 1.5, -19, 5.8, -5.7, '#e8433f', '#ffe14d');
    b.box(8, 1.05, 1.1, -18, 0.08, -9, 0xf4c542); b.box(8.2, 0.12, 1.3, -18, 1.1, -9, 0xffffff); b.collide(8.2, 1.3, -18, -9, 1.3);
    const c = [0xe8534f, 0x3f8fd9, 0x58b368, 0xf4c542, 0xa86bd6, 0xff8a3c];
    for (let r = 0; r < 4; r++) {
      b.box(17, 0.1, 1.1, -20, 0.7 + r * 1.05, -17, 0xffffff);
      for (let i = 0; i < 17; i++) (i + r) % 3 ? b.box(0.7, 0.6, 0.5, -27.8 + i, 0.8 + r * 1.05, -16.9, c[(i * 5 + r) % 6]) : b.blob(0.32, -27.8 + i, 1.1 + r * 1.05, -16.9, c[(i + r * 2) % 6]);
    }
    b.collide(18, 1.2, -20, -17, 5);
    for (let i = 0; i < 3; i++) { b.box(0.5, 0.18, 0.9, -20 + i * 2, 1.3, -9, c[i]); for (const s of [-1, 1]) for (const q of [-0.3, 0.3]) b.cyl(0.13, 0.13, 0.12, -20 + i * 2 + s * 0.3, 1.23, -9 + q, 0x222222, 9, [0, 0, 1.57]); }
    // ding-dong
    b.sign('DING DONG', 8, 1.4, 20, 5.6, -5.7, '#2b2a63', '#7ef0ff'); b.box(16, 0.5, 0.4, 20, 4.6, -6, 0x7d77d1);
    for (let i = 0; i < 6; i++) b.at(13.5 + i * 2.4, 0, -14, 0, () => {
      b.box(1.2, 1.1, 1.2, 0, 0.08, 0, c[i]); b.box(1.2, 1.3, 0.6, 0, 1.1, -0.3, c[i]); b.light(0.9, 0.75, 0.1, 0, 1.35, 0.02, [0x7ef0ff, 0xff9ad0, 0xb8ff7a][i % 3]);
      b.box(1.2, 0.35, 0.9, 0, 2.3, -0.15, 0x2b2a63); b.collide(1.2, 1.2, 0, 0, 2.6);
    });
    // stan es krim
    b.at(17, 0, 10, -Math.PI / 2, () => {
      b.box(5, 1.1, 1.2, 0, 0.08, 0, 0xffb3cf); b.box(5.2, 0.12, 1.4, 0, 1.15, 0, 0xffffff); b.collide(5, 1.2, 0, 0, 1.3);
      for (const s of [-1, 1]) b.box(0.12, 2, 0.12, s * 2.4, 1.2, 0, 0xffffff);
      for (let i = 0; i < 6; i++) b.box(0.87, 0.1, 1.8, -2.17 + i * 0.87, 3.1, 0, i % 2 ? 0xffffff : 0xe9698a);
      b.cyl(0.05, 0.3, 0.8, 0, 3.2, 0, 0xe0a254, 9); b.blob(0.42, 0, 4.2, 0, 0xffc7dd);
    });
  });
}

/** Gubuk istirahat petani, dipakai di posisi lokal builder. */
export function gubuk(b: Builder) {
  for (const p of [-1.2, 1.2]) for (const q of [-1, 1]) b.box(0.12, 3, 0.12, p, -0.4, q, DARK);
  b.box(2.7, 0.12, 2.2, 0, 0.6, 0, 0xc2a35a); b.collide(2.6, 2.1, 0, 0, 2.6);
  b.roof(3.6, 3.2, 1.2, 1.6, 0, 2.5, 0, 0xc9a45a);
}
