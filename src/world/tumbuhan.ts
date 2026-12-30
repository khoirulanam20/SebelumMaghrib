import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder, rng, toon } from './builder';
import { colliders } from './collision';
import { keSaluran, paddyCell } from './layout';

/**
 * Tumbuhan kampung. Tiap pohon dibentuk dari tiga bahan dasar: tabung (batang), gumpal (tajuk), dan pelepah (daun panjang).
 * Warnanya bergradasi dari gelap di bawah ke terang di atas, dan daunnya bergoyang kena angin.
 * Semua digabung per petak 60 m menjadi satu mesh supaya draw call sedikit.
 */
type V3 = [number, number, number];
const C = (h: number): V3 => new THREE.Color(h).toArray() as V3;
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const angin = { value: 0 };
const PETAK = 60, petak = new Map<string, THREE.BufferGeometry[]>();
const ICO = [0, 1].map((d) => new THREE.IcosahedronGeometry(1, d).attributes.position.array as Float32Array);

class Jala {
  p: number[] = []; n: number[] = []; c: number[] = []; g: number[] = [];
  tri(a: V3, b: V3, c: V3, ca: V3, cb: V3, cc: V3, ga = 0, gb = ga, gc = ga, na?: V3, nb?: V3, nc?: V3) {
    const f = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
    if (!na || !nb || !nc) na = nb = nc = f;
    // sisi depan harus menghadap keluar supaya terang-gelapnya benar
    else if (f[0] * na[0] + f[1] * na[1] + f[2] * na[2] < 0) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; [gb, gc] = [gc, gb]; [nb, nc] = [nc, nb]; }
    this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); this.c.push(...ca, ...cb, ...cc); this.g.push(ga, gb, gc);
  }
  quad(a: V3, b: V3, c: V3, d: V3, c0: V3, c1: V3, g0 = 0, g1 = g0) { this.tri(a, b, c, c0, c0, c1, g0, g0, g1); this.tri(a, c, d, c0, c1, c1, g0, g1, g1); }
  /** Batang mengikuti deretan titik. Warna dan goyangnya berubah dari pangkal ke ujung. */
  tabung(pts: V3[], r0: number, r1: number, seg: number, c0: V3, c1: V3, g0 = 0, g1 = 0, belang?: V3) {
    const ring: { p: V3; n: V3 }[][] = [];
    pts.forEach((q, i) => {
      const t = norm([pts[Math.min(i + 1, pts.length - 1)][0] - pts[Math.max(i - 1, 0)][0], pts[Math.min(i + 1, pts.length - 1)][1] - pts[Math.max(i - 1, 0)][1], pts[Math.min(i + 1, pts.length - 1)][2] - pts[Math.max(i - 1, 0)][2]]);
      const u = norm(cross(t, Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(t, u), r = r0 + ((r1 - r0) * i) / (pts.length - 1);
      ring.push(Array.from({ length: seg }, (_, k) => { const a = (k / seg) * 6.2832, n: V3 = [u[0] * Math.cos(a) + v[0] * Math.sin(a), u[1] * Math.cos(a) + v[1] * Math.sin(a), u[2] * Math.cos(a) + v[2] * Math.sin(a)]; return { p: add(q, n, r), n }; }));
    });
    for (let i = 0; i + 1 < pts.length; i++) {
      const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1), ca = belang && i % 2 ? belang : mix(c0, c1, t0), cb = belang && i % 2 ? belang : mix(c0, c1, t1), ga = g0 + (g1 - g0) * t0 * t0, gb = g0 + (g1 - g0) * t1 * t1;
      for (let k = 0; k < seg; k++) {
        const a = ring[i][k], b = ring[i][(k + 1) % seg], c = ring[i + 1][(k + 1) % seg], d = ring[i + 1][k];
        this.tri(a.p, b.p, c.p, ca, ca, cb, ga, ga, gb, a.n, b.n, c.n); this.tri(a.p, c.p, d.p, ca, cb, cb, ga, gb, gb, a.n, c.n, d.n);
      }
    }
  }
  /** Gumpalan daun yang tidak bulat sempurna. `setengah` membuang bagian bawah yang tidak terlihat. */
  gumpal(x: number, y: number, z: number, rad: number, sy: number, bawah: V3, atas: V3, seed: number, g = 0.5, detail = 1, setengah = false) {
    const s = ICO[detail], v = (i: number) => {
      const d: V3 = [s[i], s[i + 1], s[i + 2]], f = 1 + 0.2 * Math.sin(d[0] * 3.1 + seed) * Math.sin(d[1] * 2.7 + seed * 1.3) + 0.12 * Math.sin(d[2] * 4.3 + seed * 0.7);
      return { p: [x + d[0] * rad * f, y + d[1] * rad * f * sy, z + d[2] * rad * f] as V3, n: norm([d[0], d[1] / sy, d[2]]), c: mix(bawah, atas, Math.max(0, Math.min(1, d[1] * 0.62 + 0.5 + 0.12 * Math.sin(d[0] * 5 + seed)))), g: g * (0.6 + 0.4 * d[1]) };
    };
    for (let i = 0; i < s.length; i += 9) {
      if (setengah && s[i + 1] < -0.25 && s[i + 4] < -0.25 && s[i + 7] < -0.25) continue;
      const a = v(i), b = v(i + 3), c = v(i + 6);
      this.tri(a.p, b.p, c.p, a.c, b.c, c.c, a.g, b.g, c.g, a.n, b.n, c.n);
    }
  }
  /** Daun panjang yang melengkung turun dan terlipat di tulangnya: pelepah kelapa, daun pisang. */
  pelepah(P: V3, az: number, elev: number, L: number, lebar: number, turun: number, c0: V3, c1: V3, g0 = 0.3, lipat = 0.45, seg = 5, tulang?: V3) {
    const dh: V3 = [Math.sin(az), 0, Math.cos(az)], sd: V3 = [Math.cos(az), 0, -Math.sin(az)], rib: V3[] = [], kiri: V3[] = [], kanan: V3[] = [];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, r = add(add(P, dh, L * t * Math.cos(elev)), [0, 1, 0], L * t * Math.sin(elev) - turun * t * t), w = lebar * Math.sin(Math.PI * (0.08 + 0.87 * t));
      rib.push(r); kiri.push(add(add(r, sd, -w), [0, 1, 0], -w * lipat)); kanan.push(add(add(r, sd, w), [0, 1, 0], -w * lipat));
    }
    for (let k = 0; k < seg; k++) {
      const ca = mix(c0, c1, k / seg), cb = mix(c0, c1, (k + 1) / seg), ga = g0 + (1 - g0) * (k / seg), gb = g0 + (1 - g0) * ((k + 1) / seg), ra = tulang ?? ca, rb = tulang ?? cb;
      this.tri(rib[k], kanan[k], kanan[k + 1], ra, ca, cb, ga, ga, gb); this.tri(rib[k], kanan[k + 1], rib[k + 1], ra, cb, rb, ga, gb, gb);
      this.tri(rib[k], rib[k + 1], kiri[k + 1], ra, rb, cb, ga, gb, gb); this.tri(rib[k], kiri[k + 1], kiri[k], ra, cb, ca, ga, gb, ga);
    }
  }
  /** Bidang kecil: helai daun bambu, kelopak bunga. */
  lembar(a: V3, b: V3, c: V3, d: V3, c0: V3, c1: V3, g = 1) { this.quad(a, b, c, d, c0, c1, g * 0.6, g); }
}

/** Tanam bentuk di dunia, mengikuti putaran Builder saat ini. */
function tanam(b: Builder, j: Jala, x: number, z: number, rot = 0, skala = 1) {
  const m = (b as unknown as { m: THREE.Matrix4 }).m.clone().multiply(new THREE.Matrix4().makeRotationY(rot).scale(new THREE.Vector3(skala, skala, skala)).setPosition(x, 0, z));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(j.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(j.n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(j.c, 3)); g.setAttribute('goyang', new THREE.Float32BufferAttribute(j.g, 1));
  g.applyMatrix4(m);
  const k = `${Math.floor(m.elements[12] / PETAK)},${Math.floor(m.elements[14] / PETAK)}`;
  if (!petak.has(k)) petak.set(k, []);
  petak.get(k)!.push(g);
  return m;
}
/** Pohon tidak tumbuh di dalam sawah atau saluran, di mana pun pemanggilnya menaruhnya. */
function basah(b: Builder, x: number, z: number) {
  const p = new THREE.Vector3(x, 0, z).applyMatrix4((b as unknown as { m: THREE.Matrix4 }).m);
  return !!paddyCell(p.x, p.z) || keSaluran(p.x, p.z) < 1.9;
}
const tabrak = (m: THREE.Matrix4, r: number, h: number) => colliders.push({ x: m.elements[12], z: m.elements[14], hw: r, hd: r, rot: 0, h, y0: 0 });

/** Gabungkan semua tumbuhan yang sudah ditanam. Dipanggil sekali setelah dunia selesai disusun. */
export function selesaiTumbuhan(scene: THREE.Scene) {
  const mat = toon({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uAngin = angin;
    s.vertexShader = 'attribute float goyang;\nuniform float uAngin;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float fase = position.x * 0.31 + position.z * 0.23;
      transformed.x += (sin(uAngin * 1.5 + fase) + 0.4 * sin(uAngin * 3.7 + fase * 2.3)) * goyang * 0.11;
      transformed.z += cos(uAngin * 1.2 + fase * 1.4) * goyang * 0.07;`);
  };
  for (const list of petak.values()) {
    const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = m.receiveShadow = true; m.name = 'tumbuhan'; scene.add(m);
  }
  petak.clear();
}

// ---------- warna ----------
const TUA = C(0x2c7a3d), SEDANG = C(0x4da54a), MUDA = C(0x93d15a), PUCUK = C(0xc9e070), KAYU = C(0x7a5536), KAYU_GELAP = C(0x5a3d28);

export function palm(b: Builder, x: number, z: number, seed: number) {
  if (basah(b, x, z)) return;
  const r = rng(seed), H = 6.5 + r() * 3.5, bend = 0.5 + r() * 1.6, j = new Jala(), pts: V3[] = [];
  for (let i = 0; i <= 7; i++) { const t = i / 7; pts.push([bend * t * t, H * t, 0]); }
  j.tabung(pts, 0.27, 0.15, 6, C(0x8a6a48), C(0xb1926a), 0, 0.22, C(0x9c7c57));
  j.gumpal(0, 0.12, 0, 0.42, 0.5, KAYU, C(0x9a7850), seed, 0, 0, true);
  const P: V3 = [bend, H - 0.05, 0], n = 12;
  for (let i = 0; i < n; i++) {
    // tiga tingkat: pucuk tegak, tengah mendatar, bawah menggantung dan mulai menguning
    const tk = i % 3, az = (i / n) * 6.2832 + r() * 0.35, L = 3.1 + r() * 0.9;
    j.pelepah(P, az, [0.95, 0.4, -0.15][tk] + r() * 0.15, L * [0.8, 1, 0.95][tk], 0.5, [1.2, 1.9, 2.3][tk], [SEDANG, TUA, C(0x4f8f3c)][tk], [MUDA, SEDANG, C(0xb5c356)][tk], 0.25, 0.5, 5, C(0x7fae4a));
  }
  for (let i = 0; i < 4; i++) j.gumpal(bend + Math.cos(i * 1.7) * 0.27, H - 0.38, Math.sin(i * 1.7) * 0.27, 0.19, 1.1, C(0x6f8f2f), C(0xa9bd45), seed + i, 0.2, 0);
  tabrak(tanam(b, j, x, z, r() * 6.28), 0.28, 5);
}

export function banana(b: Builder, x: number, z: number, seed: number) {
  if (basah(b, x, z)) return;
  const r = rng(seed), j = new Jala(), n = 2 + Math.floor(r() * 2);
  for (let k = 0; k < n; k++) {
    const ox = r() * 1.5 - 0.75, oz = r() * 1.5 - 0.75, H = 1.5 + r() * 1.3, miring = r() * 0.3 - 0.15;
    j.tabung([[ox, 0, oz], [ox + miring * 0.5, H * 0.5, oz], [ox + miring, H, oz]], 0.17, 0.1, 6, C(0x8fae50), C(0xb9cf6a), 0, 0.15);
    const P: V3 = [ox + miring, H - 0.05, oz];
    for (let i = 0; i < 7; i++) j.pelepah(P, (i / 7) * 6.2832 + r() * 0.5, 1.15 - (i % 3) * 0.45 + r() * 0.1, 1.7 + r() * 0.6, 0.42, 0.9 + (i % 3) * 0.35, SEDANG, i % 3 === 2 ? C(0xa8c654) : MUDA, 0.3, 0.22, 4, PUCUK);
    if (k === 0 && seed % 3 === 0) {
      // tandan pisang dengan jantungnya
      for (let i = 0; i < 4; i++) j.gumpal(ox + miring + 0.32, H - 0.3 - i * 0.14, oz + 0.05, 0.14 - i * 0.012, 0.8, C(0x8fa83a), C(0xd7cf52), seed + i, 0.2, 0);
      j.gumpal(ox + miring + 0.33, H - 0.95, oz + 0.05, 0.09, 1.6, C(0x6b2f4a), C(0x8f3f5c), seed, 0.2, 0);
    }
  }
  tabrak(tanam(b, j, x, z, r() * 6.28), 0.75, 2);
}

/** Pohon rindang. Jenisnya bergantian menurut benih: mangga, ketapang, dan flamboyan. */
export function tree(b: Builder, x: number, z: number, seed: number, s = 1) {
  if (basah(b, x, z)) return;
  const r = rng(seed), j = new Jala(), jenis = seed % 4, hue = r() * 0.14 - 0.07, geser = (c: V3): V3 => [c[0] * (1 + hue), c[1], c[2] * (1 - hue)];
  const lean = r() * 0.5 - 0.25, h0 = 2.1 + r() * 0.7;
  j.tabung([[0, 0, 0], [lean * 0.3, h0 * 0.5, 0], [lean, h0, 0], [lean * 1.3, h0 + 0.9, 0]], 0.36, 0.2, 6, KAYU_GELAP, KAYU);
  j.gumpal(0, 0.1, 0, 0.55, 0.45, KAYU_GELAP, KAYU, seed, 0, 0, true);
  if (jenis === 2) {
    // ketapang: tajuk bertingkat seperti payung
    for (let k = 0; k < 3; k++) {
      const y = h0 + 0.5 + k * 1.25, rad = 2.5 - k * 0.6;
      for (let i = 0; i < 3; i++) { const a = i * 2.09 + k + r(); j.gumpal(lean + Math.cos(a) * rad * 0.45, y + r() * 0.2, Math.sin(a) * rad * 0.45, rad * 0.62, 0.34, geser(TUA), geser(k === 2 ? MUDA : SEDANG), seed + i + k * 3, 0.5); }
    }
  } else if (jenis === 3) {
    // flamboyan: tajuk lebar dan datar, bunganya jingga di atas
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(), p: V3 = [lean + Math.cos(a) * 1.5, h0 + 1.1, Math.sin(a) * 1.5]; j.tabung([[lean, h0 * 0.85, 0], [(lean + p[0]) / 2, h0 + 0.5, p[2] / 2], p], 0.13, 0.06, 4, KAYU, KAYU); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.5, d = i ? 1.9 : 0; j.gumpal(lean + Math.cos(a) * d, h0 + 1.5 + r() * 0.4, Math.sin(a) * d, 1.45 + r() * 0.3, 0.42, geser(SEDANG), i % 2 ? C(0xf0703a) : geser(MUDA), seed + i, 0.55); }
  } else {
    // mangga: tajuk bulat padat
    for (let i = 0; i < 3; i++) { const a = i * 2.09 + r(), p: V3 = [lean + Math.cos(a) * 1.1, h0 + 0.9, Math.sin(a) * 1.1]; j.tabung([[lean, h0 * 0.8, 0], p], 0.14, 0.07, 4, KAYU, KAYU); }
    j.gumpal(lean, h0 + 1.9, 0, 1.75, 0.82, geser(TUA), geser(SEDANG), seed, 0.5);
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + r() * 0.6, d = 1.25 + r() * 0.3; j.gumpal(lean + Math.cos(a) * d, h0 + 1.0 + r() * 1.5, Math.sin(a) * d, 1.05 + r() * 0.4, 0.78, geser(TUA), geser(i % 2 ? MUDA : SEDANG), seed + i * 7, 0.55); }
  }
  tabrak(tanam(b, j, x, z, r() * 6.28, s), 0.45 * s, 2.4 * s);
}

export function bamboo(b: Builder, x: number, z: number, seed: number, tabrakan = true) {
  if (basah(b, x, z)) return;
  const r = rng(seed), j = new Jala(), hijau = C(0x93ad4c), kuning = C(0xc9cf70), d0 = C(0x5f9f42), d1 = C(0xa6d25c);
  for (let i = 0; i < 7; i++) {
    const a = r() * 6.28, d = r() * 0.7, H = 6 + r() * 3.5, out = 1.2 + r() * 1.6, bx = Math.cos(a) * d, bz = Math.sin(a) * d, ux = Math.cos(a), uz = Math.sin(a);
    const at = (t: number): V3 => [bx + ux * out * t * t, H * t - 0.6 * t * t * t, bz + uz * out * t * t];
    j.tabung([at(0), at(0.5), at(0.8), at(1)], 0.07, 0.025, 4, hijau, kuning, 0, 0.7);
    for (let k = 0; k < 5; k++) {
      // rumpun daun: helai runcing yang menjuntai ke segala arah
      const p = at(0.45 + k * 0.135), g = 0.5 + k * 0.12;
      for (let q = 0; q < 6; q++) {
        const az = q * 1.05 + r() * 0.6, l = 0.75 + r() * 0.5, e = -0.2 - r() * 0.7, dx = Math.sin(az) * Math.cos(e), dz = Math.cos(az) * Math.cos(e), w = 0.075;
        const ujung: V3 = [p[0] + dx * l, p[1] + Math.sin(e) * l, p[2] + dz * l], tengah: V3 = [p[0] + dx * l * 0.4, p[1] + Math.sin(e) * l * 0.4 + 0.05, p[2] + dz * l * 0.4];
        j.tri(p, [tengah[0] - dz * w, tengah[1], tengah[2] + dx * w], ujung, d0, d1, d1, g * 0.6, g * 0.8, g); j.tri(p, ujung, [tengah[0] + dz * w, tengah[1], tengah[2] - dx * w], d0, d1, d1, g * 0.6, g, g * 0.8);
      }
    }
  }
  const m = tanam(b, j, x, z, r() * 6.28);
  if (tabrakan) tabrak(m, 0.7, 4);
}

const BUNGA = [0xe8483f, 0xf6c83c, 0xf08fb0, 0xffffff, 0xb46fd6].map(C);
export function bush(b: Builder, x: number, z: number, seed: number) {
  const r = rng(seed), j = new Jala(), gelap = [TUA, C(0x3a8a45), C(0x487f33)][seed % 3], terang = [MUDA, C(0x7fc552), C(0xa6c95a)][seed % 3];
  for (let i = 0; i < 3; i++) {
    const px = r() * 1.1 - 0.55, pz = r() * 1.1 - 0.55, rad = 0.36 + r() * 0.34;
    j.gumpal(px, rad * 0.45, pz, rad, 0.8, gelap, terang, seed + i, 0.35, i ? 0 : 1, true);
    if (seed % 4 === 0) for (let k = 0; k < 3; k++) { const a = r() * 6.28, e = 0.4 + r() * 0.9; j.gumpal(px + Math.cos(a) * Math.sin(e) * rad, rad * 0.45 + Math.cos(e) * rad * 0.8, pz + Math.sin(a) * Math.sin(e) * rad, 0.075, 0.8, BUNGA[(seed >> 2) % 5], BUNGA[(seed >> 2) % 5], k, 0.35, 0); }
  }
  tanam(b, j, x, z);
}

export function pepaya(b: Builder, x: number, z: number, seed: number) {
  if (basah(b, x, z)) return;
  const r = rng(seed), j = new Jala(), H = 2.8 + r() * 1.6, lean = r() * 0.3 - 0.15;
  j.tabung([[0, 0, 0], [lean * 0.4, H * 0.5, 0], [lean, H, 0]], 0.13, 0.08, 6, C(0x8f8a70), C(0xb3b08f), 0, 0.2);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.2832 + r() * 0.3, e = 0.7 - (i % 3) * 0.45, L = 0.9 + r() * 0.3, t: V3 = [lean + Math.cos(a) * Math.cos(e) * L, H + Math.sin(e) * L, Math.sin(a) * Math.cos(e) * L];
    j.tabung([[lean, H - 0.05, 0], t], 0.025, 0.02, 3, C(0xa9c063), C(0xa9c063), 0.2, 0.6);
    // daun menjari: kipas enam sisi
    for (let k = 0; k < 6; k++) { const q0 = (k / 6) * 6.2832, q1 = ((k + 0.8) / 6) * 6.2832, R = 0.42; j.tri(t, [t[0] + Math.cos(q0) * R, t[1] - 0.06, t[2] + Math.sin(q0) * R], [t[0] + Math.cos(q1) * R, t[1] - 0.06, t[2] + Math.sin(q1) * R], MUDA, SEDANG, TUA, 0.7, 1, 1); }
  }
  for (let i = 0; i < 4; i++) j.gumpal(lean + Math.cos(i * 1.6) * 0.14, H - 0.3 - (i % 2) * 0.16, Math.sin(i * 1.6) * 0.14, 0.11, 1.5, C(0x5d9a3a), i === 0 ? C(0xe9a23a) : C(0x8fbf4a), seed + i, 0.1, 0);
  tabrak(tanam(b, j, x, z, r() * 6.28), 0.2, 3);
}

/** Talas di tepi air: daun lebar berbentuk hati di ujung tangkai. */
export function talas(b: Builder, x: number, z: number, seed: number) {
  const r = rng(seed), j = new Jala();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.2832 + r(), h = 0.45 + r() * 0.45, d = 0.18 + r() * 0.2, t: V3 = [Math.cos(a) * d, h, Math.sin(a) * d], ux = Math.cos(a), uz = Math.sin(a), w = 0.26 + r() * 0.1;
    j.tabung([[0, 0, 0], t], 0.018, 0.014, 3, C(0x7fa348), C(0x9cbf57), 0, 0.5);
    const kiri: V3 = [t[0] - uz * w, h + 0.02, t[2] + ux * w], kanan: V3 = [t[0] + uz * w, h + 0.02, t[2] - ux * w], ujung: V3 = [t[0] + ux * w * 2.1, h - 0.22, t[2] + uz * w * 2.1], pangkal: V3 = [t[0] - ux * w * 0.5, h + 0.06, t[2] - uz * w * 0.5];
    j.tri(pangkal, kanan, ujung, SEDANG, MUDA, TUA, 0.6, 0.8, 1); j.tri(pangkal, ujung, kiri, SEDANG, TUA, MUDA, 0.6, 1, 0.8);
  }
  tanam(b, j, x, z);
}

/** Kamboja di makam: dahan gundul bercabang, daun dan bunga putih hanya di ujungnya. */
export function kamboja(b: Builder, x: number, z: number, seed: number) {
  const r = rng(seed), j = new Jala(), abu = C(0x9a8f80), abu2 = C(0xb5ab9a);
  j.tabung([[0, 0, 0], [0.1, 1.1, 0]], 0.2, 0.15, 6, C(0x7d7366), abu);
  const cabang = (p: V3, a: number, L: number, n: number) => {
    const e = 0.75 + r() * 0.3, q: V3 = [p[0] + Math.cos(a) * Math.cos(e) * L, p[1] + Math.sin(e) * L, p[2] + Math.sin(a) * Math.cos(e) * L];
    j.tabung([p, q], 0.07 + n * 0.035, 0.05 + n * 0.02, 5, abu, abu2, 0, 0.1);
    if (n > 0) { cabang(q, a + 0.7 + r() * 0.4, L * 0.78, n - 1); cabang(q, a - 0.7 - r() * 0.4, L * 0.78, n - 1); return; }
    for (let k = 0; k < 6; k++) j.pelepah(q, k * 1.05 + r(), 0.5, 0.55, 0.13, 0.2, TUA, SEDANG, 0.4, 0.2, 2);
    for (let k = 0; k < 3; k++) j.gumpal(q[0] + r() * 0.3 - 0.15, q[1] + 0.12, q[2] + r() * 0.3 - 0.15, 0.07, 0.6, C(0xf6e27a), C(0xffffff), k, 0.4, 0);
  };
  for (let i = 0; i < 3; i++) cabang([0.1, 1.05, 0], i * 2.09 + r(), 0.95, 2);
  tabrak(tanam(b, j, x, z, r() * 6.28), 0.25, 2);
}

/** Beringin tua di pusat desa: batang berpilin, akar gantung, dan tajuk yang menaungi halaman. */
export function beringin(b: Builder, x: number, z: number, seed = 1) {
  const r = rng(seed), j = new Jala(), kulit = C(0x6a5644), kulit2 = C(0x8d7861), gelap = C(0x245f33);
  for (let i = 0; i < 6; i++) { const a = i * 1.05, d = i ? 0.7 : 0; j.tabung([[Math.cos(a) * d * 1.5, 0, Math.sin(a) * d * 1.5], [Math.cos(a) * d, 1.6, Math.sin(a) * d], [Math.cos(a + 0.5) * d * 0.8, 3.4, Math.sin(a + 0.5) * d * 0.8], [Math.cos(a + 0.9) * d * 1.6, 5, Math.sin(a + 0.9) * d * 1.6]], i ? 0.55 : 0.8, i ? 0.3 : 0.6, 6, kulit, kulit2); }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4, p: V3 = [Math.cos(a) * 4.6, 6.3 + r(), Math.sin(a) * 4.6]; j.tabung([[Math.cos(a) * 0.8, 4.2, Math.sin(a) * 0.8], [Math.cos(a) * 2.6, 5.6, Math.sin(a) * 2.6], p], 0.32, 0.12, 5, kulit2, kulit2, 0, 0.15); }
  j.gumpal(0, 8.6, 0, 4.4, 0.62, gelap, SEDANG, seed, 0.35);
  for (let i = 0; i < 11; i++) { const a = i * 0.571 + r() * 0.3, d = 3.4 + r() * 2.6; j.gumpal(Math.cos(a) * d, 6.6 + r() * 2.2, Math.sin(a) * d, 2.5 + r() * 0.9, 0.62, gelap, i % 3 ? SEDANG : MUDA, seed + i * 5, 0.45); }
  // akar gantung
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 1.6 + r() * 4.2, top = 5.4 + r() * 0.8, ujung = d < 3 ? 0 : 1.9 + r() * 1.6; j.tabung([[Math.cos(a) * d, top, Math.sin(a) * d], [Math.cos(a) * d + 0.05, (top + ujung) / 2, Math.sin(a) * d], [Math.cos(a) * d, ujung, Math.sin(a) * d]], 0.035, 0.02, 3, kulit2, C(0xa3907a), 0, ujung ? 0.6 : 0); }
  tabrak(tanam(b, j, x, z), 1.5, 5);
}

/** Serumpun bunga liar di padang. */
export function bunga(b: Builder, x: number, z: number, seed: number) {
  const r = rng(seed), j = new Jala(), c = BUNGA[seed % 5], tengah = C(0xf6c83c);
  for (let i = 0; i < 4; i++) {
    const px = r() * 0.9 - 0.45, pz = r() * 0.9 - 0.45, h = 0.16 + r() * 0.16;
    j.tabung([[px, 0, pz], [px + 0.02, h, pz]], 0.012, 0.01, 3, SEDANG, MUDA, 0, 0.7);
    j.gumpal(px + 0.02, h + 0.02, pz, 0.065, 0.45, c, c, i, 0.8, 0); j.gumpal(px + 0.02, h + 0.045, pz, 0.028, 0.6, tengah, tengah, i, 0.8, 0);
  }
  tanam(b, j, x, z);
}
