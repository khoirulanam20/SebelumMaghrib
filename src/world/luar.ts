import * as THREE from 'three';
import { nightMat } from '../core/materials';
import { hemat } from '../render/kualitas';
import { rng, toon, type Builder } from './builder';
import { dekatDi } from './jalur.ts';
import * as L from './layout';
import * as V from './tumbuhan';
import { halus, noise } from './world';

// Dunia di luar batas peta, dan alasan yang terlihat di tiap ujungnya. Di barat kali ada saluran induk yang lebar, di timur rumpun bambu berpagar, di kali batu-batu besar.
// Sesudahnya sawah, bukit, kampung, dan jalan terus sampai tenggelam di kabut. Semuanya hanya untuk dilihat: tidak ada tabrakan, dan digabung per sisi.
interface Tanah { warna: (x: number, z: number, y: number) => THREE.Color; kuas: THREE.IUniform; air: THREE.Material; airSawah: THREE.MeshToonMaterial }
const T = L.TERRAIN, TEPI = 335;
/** Jauhnya sebuah titik dari tepi tanah utama. */
const keluar = (x: number, z: number) => Math.hypot(Math.max(0, T.minX - x, x - T.maxX), Math.max(0, T.minZ - z, z - T.maxZ));
const keKali = (x: number, z: number) => Math.abs(x - L.riverX(z));
const keAspal = (x: number, z: number) => (x < -100 ? dekatDi(L.JALAN_BARAT, x, z).jarak : x > 320 ? dekatDi(L.JALAN_TIMUR, x, z).jarak : 99);
/** Kampung tetangga: letak dan lebarnya. */
const KAMPUNG = [[-212, -12, 34, 11], [-318, 60, 40, 10], [-60, -238, 38, 10], [176, -226, 34, 9], [-30, 236, 38, 10], [226, 232, 36, 9], [474, -46, 40, 11], [512, 96, 34, 7]] as const;
const keKampung = (x: number, z: number) => Math.min(...KAMPUNG.map(([a, b, r]) => Math.hypot(x - a, z - b) / r));
const gelombang = (x: number, z: number) => 0.5 + 0.28 * Math.sin(x * 0.021 + 1.3 * Math.sin(z * 0.013)) * Math.cos(z * 0.019 + 0.7) + 0.22 * Math.sin(x * 0.043 - z * 0.031 + 2);
/** Tinggi tanah di luar: datar di dekat batas, jalan, kali, dan kampung, lalu naik jadi bukit. */
function tinggiLuar(x: number, z: number) {
  const o = keluar(x, z), d = keKali(x, z); let h = halus(40, 170, o) * (2 + 17 * gelombang(x, z) ** 1.6) + halus(210, TEPI, o) * 9;
  h *= halus(10, 46, keAspal(x, z)) * halus(13, 50, d) * (0.35 + 0.65 * halus(0.6, 1.5, keKampung(x, z)));
  if (d < 9) { const t = Math.min(1, (9 - d) / 4); h += L.RIVER_BED * t * t * (3 - 2 * t); }
  return h;
}
const sawahDi = (x: number, z: number, h: number) => halus(2, 5, keluar(x, z)) * (1 - halus(2.5, 6.5, h)) * halus(5.5, 9, keAspal(x, z)) * halus(12, 16, keKali(x, z)) * halus(0.75, 1.05, keKampung(x, z)) * (1 - halus(0.45, 0.7, noise(x * 0.42 + 7, z * 0.42 - 3)));

function bahanTanah(kuas: THREE.IUniform) {
  const m = toon({ vertexColors: true }), v = (h: number) => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
  m.onBeforeCompile = (s) => {
    s.uniforms.uKuas = kuas;
    s.vertexShader = 'attribute float sawah; varying float vSawah; varying vec3 vDunia;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDunia = position; vSawah = sawah;');
    // petak sawah dihitung per piksel dengan garis bengkok yang sama seperti layout.paddyCell
    s.fragmentShader = 'varying vec3 vDunia; varying float vSawah; uniform sampler2D uKuas;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 w = vDunia.xz, q = vec2(w.x + 3.2 * sin(w.y * .071) + 1.3 * sin(w.y * .19), w.y + 3. * sin(w.x * .063) + 1.2 * sin(w.x * .17)) / vec2(13., 11.), sel = floor(q), f = (q - sel) * vec2(13., 11.);
      float d = min(min(f.x, 13. - f.x), min(f.y, 11. - f.y)), aa = fwidth(q.x) * 13. + fwidth(q.y) * 11., n = fract(sin(dot(sel, vec2(12.9898, 78.233))) * 43758.5453), isi = smoothstep(.55, 1.2 + aa, d);
      vec3 padi = n < .2 ? ${v(0xc9ac4c)} : n < .34 ? ${v(0x6f8a78)} : mix(${v(0x4f9a3c)}, ${v(0x74b84a)}, fract(n * 7.));
      diffuseColor.rgb = mix(diffuseColor.rgb, padi, isi * smoothstep(.3, .7, vSawah) * (1. - smoothstep(4., 12., aa) * .6));
      vec2 kd = texture2D(uKuas, w * 0.31).rg, kj = texture2D(uKuas, vDunia.zx * 0.037 + 0.37).rg; float hijau = smoothstep(0.0, 0.12, diffuseColor.g - diffuseColor.r);
      diffuseColor.rgb *= 1.0 + (mix(kd.g, kd.r, hijau) - .5) * mix(0.75, 0.95, hijau) + (mix(kj.g, kj.r, hijau) - .5) * mix(0.5, 0.7, hijau);`);
  };
  return m;
}
/** Tanah melingkar di luar tanah utama, empat potong. */
function cincin(scene: THREE.Scene, tanah: Tanah) {
  type Kolom = { x: number; z: number; dx: number; dz: number }; const mat = bahanTanah(tanah.kuas), baris = [-0.6, 0, 4, 10, 18, 28, 40, 55, 72, 92, 115, 142, 172, 205, 242, 285, TEPI];
  const deret = (a: number, b: number) => { const out = [a], kali = [58, 88]; for (let v = a; v !== b; ) { const m = Math.min(v, b) >= kali[0] - 10 && v <= kali[1] + 10 && v >= kali[0]; v = b > a ? Math.min(b, v + (v >= kali[0] && v < kali[1] ? 1.5 : 10)) : Math.max(b, v - (m && v > kali[0] ? 1.5 : 10)); out.push(v); } return out; };
  const x0 = T.minX, x1 = T.maxX, z0 = T.minZ, z1 = T.maxZ, rata = (a: number, b: number) => Array.from({ length: 27 }, (_, i) => a + ((b - a) * i) / 26);
  const sudut = (x: number, z: number, a: number): Kolom[] => Array.from({ length: 7 }, (_, i) => { const q = ((a + (i / 6) * 90) * Math.PI) / 180; return { x, z, dx: Math.cos(q), dz: Math.sin(q) }; });
  const sisi: Kolom[][] = [
    [...sudut(x0, z0, 180), ...deret(x0, x1).map((x) => ({ x, z: z0, dx: 0, dz: -1 }))], [...sudut(x1, z0, 270), ...rata(z0, z1).map((z) => ({ x: x1, z, dx: 1, dz: 0 }))],
    [...sudut(x1, z1, 0), ...deret(x0, x1).reverse().map((x) => ({ x, z: z1, dx: 0, dz: 1 }))], [...sudut(x0, z1, 90), ...rata(z1, z0).map((z) => ({ x: x0, z, dx: -1, dz: 0 }))],
  ];
  const bukit = new THREE.Color(0x587f42);
  for (const kolom of sisi) {
    const pos: number[] = [], col: number[] = [], sw: number[] = [], idx: number[] = [], n = baris.length;
    kolom.forEach((k, i) => baris.forEach((o, j) => {
      let x = k.x + k.dx * o; const z = k.z + k.dz * o; if (k.dx === 0) x += (L.riverX(z) - L.riverX(k.z)) * (1 - halus(25, 70, Math.abs(k.x - L.riverX(k.z))));
      const h = tinggiLuar(x, z), y = j ? h : h - 0.05, c = tanah.warna(x, z, h).lerp(bukit, halus(2, 13, h) * 0.75); pos.push(x, y, z); col.push(c.r, c.g, c.b); sw.push(sawahDi(x, z, h));
      if (i && j) { const q = i * n + j, p = q - n; idx.push(p - 1, q - 1, p, q - 1, q, p); }
    }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('sawah', new THREE.Float32BufferAttribute(sw, 1)); g.setIndex(idx); g.computeVertexNormals();
    // muka harus menghadap ke atas, dan tepi dalamnya rata dengan tanah utama
    const N = g.attributes.normal; if (N.getY(n * 8 + 6) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); }
    for (let i = 0; i < N.count; i += n) if (keKali(pos[i * 3], pos[i * 3 + 2]) > 9) for (const j of [0, 1]) g.attributes.normal.setXYZ(i + j, 0, 1, 0);
    const m = new THREE.Mesh(g, mat); m.name = 'tanahLuar'; m.receiveShadow = true; scene.add(m);
  }
}
/** Lembar air yang mengikuti deretan titik, selebar `lebar` ke tiap sisi. */
function lembarAir(titik: L.P2[], lebar: number, y: number) {
  const pos: number[] = [], idx: number[] = []; titik.forEach((p, i) => { const a = titik[Math.max(0, i - 1)], b = titik[Math.min(titik.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l; pos.push(p.x + nx * lebar, y, p.z + nz * lebar, p.x - nx * lebar, y, p.z - nz * lebar); if (i) { const q = i * 2; idx.push(q - 2, q, q - 1, q, q + 1, q - 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3)); g.setIndex(idx); return g;
}
function air(b: Builder, scene: THREE.Scene, tanah: Tanah) {
  for (const s of [-1, 1]) scene.add(new THREE.Mesh(lembarAir(Array.from({ length: 42 }, (_, i) => { const z = s * (129.9 + i * 8); return { x: L.riverX(z), z }; }), 9.6, L.RIVER_WATER), Object.assign(tanah.air, { side: THREE.DoubleSide })));
  // saluran induk: garis tengahnya mengikuti layout.keInduk
  const { sisi, timur, sudut, air: y } = L.INDUK, k = sisi - sudut, jalur: L.P2[] = [], taruh = (x: number, z: number, nx: number, nz: number) => { const g = -0.45 * Math.sin((x + z) * 0.09); jalur.push({ x: x + nx * g, z: z + nz * g }); };
  for (let x = timur; x > -k; x -= 3) taruh(x, sisi, 0, 1); for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI * 0.5; taruh(-k - Math.sin(a) * sudut, k + Math.cos(a) * sudut, -Math.sin(a), Math.cos(a)); }
  for (let z = k - 3; z > -k; z -= 3) taruh(-sisi, z, -1, 0); for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI * 0.5; taruh(-k - Math.cos(a) * sudut, -k - Math.sin(a) * sudut, -Math.cos(a), -Math.sin(a)); }
  for (let x = -k + 3; x < timur; x += 3) taruh(x, -sisi, 0, -1); jalur.push({ x: timur, z: -sisi });
  const mat = tanah.airSawah.clone(); mat.onBeforeCompile = tanah.airSawah.onBeforeCompile; mat.color.set(0x4d8584); mat.opacity = 0.85; mat.side = THREE.DoubleSide;
  for (let i = 0; i < jalur.length - 1; i += 30) { const m = new THREE.Mesh(lembarAir(jalur.slice(i, i + 31), 1.95, y), mat); m.renderOrder = 1; scene.add(m); }
  // pintu air di kedua ujungnya, di tebing kali
  for (const s of [-1, 1]) b.at(timur, 0, s * sisi, 0, () => { b.box(1, 1.75, 9, 0, -1.2, 0, 0xb4b0a5); for (const o of [-1.7, 1.7]) b.box(0.5, 2.1, 0.5, 0, 0.5, o, 0xc2beb3); b.box(0.6, 0.35, 4.2, 0, 2.5, 0, 0xa9a69d); b.box(0.14, 1.5, 3, -0.5, 0.5, 0, 0x4f6f8a); });
  // jembatan kecil di jalan desa: sandaran, dinding, dan mulut gorong-gorong
  let sj = 0; for (let s = 0; s < 30; s += 0.25) { const q = L.padaJalan(L.DESA, s); if (Math.abs(q.x + sisi) < Math.abs(L.padaJalan(L.DESA, sj).x + sisi)) sj = s; }
  const j = L.padaJalan(L.DESA, sj); b.at(j.x, 0, j.z, j.rot, () => b.pakai('tembok', () => { for (const s of [-1, 1]) { b.box(0.22, 0.75, 8, s * 3.55, 0, 0, 0xe4dfd2); b.box(0.3, 0.1, 8.1, s * 3.55, 0.75, 0, 0xd8534a); b.pakai('semen', () => b.box(0.5, 1.1, 7.2, s * 4.1, -1.05, 0, 0xaaa69b)); b.pakai(null, () => b.box(0.52, 0.62, 2.2, s * 4.1, -0.9, 0, 0x25282b)); } }));
}
/** Batu kali, pagar, dan rumpun bambu di batas timur kali. */
function penghalang(b: Builder) {
  const r = rng(4101);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) for (let o = -9.5 + (k % 2) * 0.9; o < 10; o += 1.9) { const z = s * (113.6 + k * 1.7 + r() * 0.7), x = L.riverX(z) + o + r() * 0.5, u = 1 + r() * 0.65; b.blob(u, x, L.terrainHeight(x, z) + u * (0.32 + r() * 0.25), z, [0x8f8c84, 0x7d7a73, 0x9b968a, 0x86897f][Math.floor(r() * 4)], 0.72 + r() * 0.2); }
  const pagar = (x0: number, z0: number, x1: number, z1: number) => {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 2.4), rot = Math.atan2(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l;
    for (let i = 0; i <= n; i++) { const x = x0 + ux * i * (l / n), z = z0 + uz * i * (l / n), h = 1.15 + r() * 0.2; b.cyl(0.055, 0.045, h, x, -0.05, z, i % 3 ? 0xb79a55 : 0x8d6b42, 5); }
    for (let i = 0; i < n; i += 2) { const p = Math.min(2, n - i) * (l / n), x = x0 + ux * (i * (l / n) + p / 2), z = z0 + uz * (i * (l / n) + p / 2); for (const y of [0.42, 0.88]) b.at(x, 0, z, rot, () => b.box(0.05, 0.055, p + 0.25, (i % 4 ? 1 : -1) * 0.05, y + (r() - 0.5) * 0.05, 0, 0xc4a962, [(r() - 0.5) * 0.02, 0, 0])); }
    // rumpun bambu rapat di balik pagar, dengan semak di kakinya. `s` menjauhi peta
    const s = Math.abs(z1 - z0) < 1 ? Math.sign(z0) : -1, nx = Math.abs(z1 - z0) < 1 ? 0 : 1, nz = nx ? 0 : s;
    for (let d = 1.5, i = 0; d < l; d += 5.6 + r() * 1.6, i++) { const g = 2.6 + (i % 2) * 2.2 + r(); V.bamboo(b, x0 + ux * d + nx * g, z0 + uz * d + nz * g, i, false); }
    for (let d = 2; d < l; d += 3.4 + r()) lapis.push([x0 + ux * d + nx * (8 + r() * 3.5), z0 + uz * d + nz * (8 + r() * 3.5)]);
    for (let d = 1, i = 0; d < l; d += 2.3 + r() * 1.6, i++) V.bush(b, x0 + ux * d + nx * 1.1, z0 + uz * d + nz * 1.1, i);
  };
  pagar(81, -114.8, 337.6, -114.8); pagar(81, 113.2, 337.6, 113.2); pagar(337.6, -114.8, 337.6, -6.4); pagar(337.6, 6.4, 337.6, 113.2);
}

// ---------- pepohonan dan rumah yang jauh ----------
/** Bentuk sederhana berwarna titik: posisi, normal, warna per segitiga. */
class Bentuk {
  p: number[] = []; n: number[] = []; c: number[] = [];
  private w = new THREE.Color();
  tri(a: number[], b: number[], c: number[], warna: number[], pusat?: number[]) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(m[0], m[1], m[2]) || 1;
    [a, b, c].forEach((q, i) => { this.p.push(...q); if (pusat) { const d = [q[0] - pusat[0], q[1] - pusat[1], q[2] - pusat[2]], e = Math.hypot(d[0], d[1], d[2]) || 1; this.n.push(d[0] / e, d[1] / e, d[2] / e); } else this.n.push(m[0] / l, m[1] / l, m[2] / l); this.w.set(warna[i % warna.length]).toArray(this.c, this.c.length); });
  }
  batang(a: number[], b: number[], r0: number, r1: number, w0: number, w1: number) { const t = [0, 1, 2].map((i) => [Math.cos(i * 2.094), Math.sin(i * 2.094)]); for (let i = 0; i < 3; i++) { const [c, s] = t[i], [e, f] = t[(i + 1) % 3], A = [a[0] + c * r0, a[1], a[2] + s * r0], B = [a[0] + e * r0, a[1], a[2] + f * r0], C = [b[0] + c * r1, b[1], b[2] + s * r1], D = [b[0] + e * r1, b[1], b[2] + f * r1]; this.tri(A, C, B, [w0, w1, w0]); this.tri(B, C, D, [w0, w1, w1]); } }
  gumpal(x: number, y: number, z: number, r: number, sy: number, bawah: number, atas: number, acak: () => number, rinci = 1) { const g = new THREE.IcosahedronGeometry(1, rinci), P = g.attributes.position, k = new Map<string, number>(), di = (i: number) => { const s = `${P.getX(i).toFixed(2)},${P.getY(i).toFixed(2)},${P.getZ(i).toFixed(2)}`; if (!k.has(s)) k.set(s, 0.84 + acak() * 0.3); const m = r * k.get(s)!; return [x + P.getX(i) * m, y + P.getY(i) * m * sy, z + P.getZ(i) * m]; }; for (let i = 0; i < P.count; i += 3) this.tri(di(i), di(i + 1), di(i + 2), [0, 1, 2].map((q) => (P.getY(i + q) > 0.15 ? atas : bawah)), [x, y - r * 0.2, z]); g.dispose(); }
}
const buat = (fn: (q: Bentuk, r: () => number) => void, benih: number) => { const q = new Bentuk(); fn(q, rng(benih)); return q; };
const bambu = (s: number, rumpun: number, besar: number, tipis = false) => buat((q, r) => { for (let i = 0; i < 7; i++) { // batang melengkung ke luar, daunnya berumpun menjuntai dari ruas atas
      const a = i * 0.9 + r() * 0.5, d = 0.3 + r() * 0.6, H = 6.5 + r() * 3, o = 1.4 + r() * 1.7, x = Math.cos(a), z = Math.sin(a), at = (t: number) => [x * (d + o * t * t), H * t - 0.7 * t ** 4, z * (d + o * t * t)]; if (tipis) { const a0 = at(0), b0 = at(0.6), c0 = at(1); q.tri([a0[0] - z * 0.1, a0[1], a0[2] + x * 0.1], b0, [a0[0] + z * 0.1, a0[1], a0[2] - x * 0.1], [0x7f9a45, 0x93a94e, 0x7f9a45]); q.tri([b0[0] - z * 0.07, b0[1], b0[2] + x * 0.07], c0, [b0[0] + z * 0.07, b0[1], b0[2] - x * 0.07], [0x93a94e, 0xa9b95e, 0x93a94e]); } else { q.batang(at(0), at(0.6), 0.1, 0.07, 0x7f9a45, 0x93a94e); q.batang(at(0.6), at(1), 0.07, 0.03, 0x93a94e, 0xa9b95e); }
      for (let k = 0; k < rumpun; k++) { const p0 = at(0.36 + (k / (rumpun - 1)) * 0.63), e = r() * 6.28, w = (0.75 + r() * 0.45) * besar, g = (0.9 + r() * 0.5) * (0.4 + besar * 0.6), geser = (1 - besar) * 1.1,  cx = Math.cos(e) * w, cz = Math.sin(e) * w, p = [p0[0] + (r() - 0.5) * geser, p0[1], p0[2] + (r() - 0.5) * geser]; q.tri([p[0] - cx, p[1] - g * 0.35, p[2] - cz], [p[0] + cz * 0.25, p[1] + 0.35, p[2] - cx * 0.25], [p[0] + cx, p[1] - g * 0.35, p[2] + cz], [0x5f9140, 0x86b152, 0x5f9140], [p[0], p[1] - 1.5, p[2]]); q.tri([p[0] - cx, p[1] - g * 0.35, p[2] - cz], [p[0] + cx, p[1] - g * 0.35, p[2] + cz], [p[0], p[1] - g * 1.25, p[2]], [0x5f9140, 0x5f9140, 0x46752f], [p[0], p[1] - 2.2, p[2]]); }
    } }, s + 20);
const POLA = {
  kelapa: [1, 2, 3].map((s) => buat((q, r) => { const H = 6.5 + r() * 2.5, lx = (r() - 0.5) * 1.6, lz = (r() - 0.5) * 1.6; q.batang([0, 0, 0], [lx * 0.35, H * 0.5, lz * 0.35], 0.2, 0.14, 0x7b6547, 0x8d7655); q.batang([lx * 0.35, H * 0.5, lz * 0.35], [lx, H, lz], 0.14, 0.1, 0x8d7655, 0x8d7655);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28 + r() * 0.5, l = 2.3 + r() * 0.7, c = Math.cos(a), e = Math.sin(a), w = 0.42, at = (t: number, k: number) => [lx + c * l * t - e * k * w, H + 0.75 * Math.sin(t * 2.5) * (1 - t * 0.4) - t * t * 1.5, lz + e * l * t + c * k * w]; q.tri(at(0, 0), at(0.55, 1), at(0.55, -1), [0x5b8f3c, 0x74a94a, 0x4f8436]); q.tri(at(0.55, 1), at(1, 0), at(0.55, -1), [0x74a94a, 0x8fbd58, 0x4f8436]); } }, s)),
  bulat: [1, 2, 3].map((s) => buat((q, r) => { q.batang([0, 0, 0], [0, 2.6, 0], 0.26, 0.18, 0x6d5136, 0x6d5136); q.gumpal(0, 4.1, 0, 2.3, 0.85, 0x3d7232, 0x6aa045, r); q.gumpal((r() - 0.5) * 2.2, 3.4 + r(), (r() - 0.5) * 2.2, 1.6, 0.85, 0x3d7232, 0x79ab4b, r); }, s + 10)),
  bambu: [1, 2].map((s) => bambu(s, 7, 1)), /** Untuk yang dekat pagar: daunnya lebih kecil dan rapat. */ bambuRapat: [3, 4, 5].map((s) => bambu(s, 11, 0.6)),
  /** Dilihat dari jauh saja: segitiganya seperempat. */ bulatJauh: [1, 2, 3].map((s) => buat((q, r) => { q.batang([0, 0, 0], [0, 2.6, 0], 0.26, 0.18, 0x6d5136, 0x6d5136); q.gumpal(0, 4.1, 0, 2.6, 0.85, 0x3d7232, 0x6aa045, r, 0); q.gumpal((r() - 0.5) * 2.4, 3.4 + r(), (r() - 0.5) * 2.4, 1.9, 0.85, 0x3d7232, 0x79ab4b, r, 0); }, s + 10)), bambuJauh: [1, 2].map((s) => bambu(s, 4, 1.25, true)),
  semak: [1, 2].map((s) => buat((q, r) => { q.gumpal(0, 0.7, 0, 1.5, 0.8, 0x4c7f37, 0x82ad4f, r); }, s + 30)),
  // warnanya mengikuti rumah warga: tembok krem kekuningan yang kakinya kotor, genteng tanah liat yang lebih tua di tepinya
  rumah: [0xb25638, 0xa24a30, 0xba6040, 0x934a33].map((bubung, s) => buat((q) => {
    const w = 3.8, d = 3.1, h = 2.9, tembok = [0xe2d3a2, 0xd9d0ae, 0xe6d8ae, 0xcdb98a][s], kaki = [0xa98a5c, 0x9f8f6e, 0xb29462, 0x917852][s], genteng = [0x9a4129, 0x8c3a26, 0xa24e33, 0x7f3d29][s], S = [[-w, -d], [w, -d], [w, d], [-w, d]]; for (let i = 0; i < 4; i++) { const [a, b] = S[i], [c, e] = S[(i + 1) % 4]; q.tri([a, 0, b], [a, h, b], [c, 0, e], [kaki, tembok, kaki]); q.tri([c, 0, e], [a, h, b], [c, h, e], [kaki, tembok, tembok]); }
    const o = 0.8, A = [-w - o, h - 0.15, -d - o], B = [w + o, h - 0.15, -d - o], C = [w + o, h - 0.15, d + o], D = [-w - o, h - 0.15, d + o], E = [-w * 0.5, h + 2.1, 0], F = [w * 0.5, h + 2.1, 0]; for (const [x, y, z] of [[A, E, B], [B, E, F], [C, F, D], [D, F, E], [B, F, C], [D, E, A]]) q.tri(x, y, z, [x, y, z].map((v) => (v === E || v === F ? bubung : genteng)));
    for (const [x, z, m] of [[-1.9, d + 0.02, 1], [1.9, d + 0.02, 1], [0, d + 0.03, 1.6], [-1.6, -d - 0.02, 1]] as const) { const y0 = m > 1 ? 0 : 1; for (const t of [[[x - 0.5, y0, z], [x + 0.5, y0, z], [x + 0.5, 2.1, z]], [[x - 0.5, y0, z], [x + 0.5, 2.1, z], [x - 0.5, 2.1, z]]]) q.tri(t[0], t[1], t[2], [m > 1 ? 0x6b4a32 : 0x4f6470]); }
  }, s)),
};
/** Rumpun bambu yang menyembunyikan ujung jalan: `arah` = sisi jalan tempat peta berada. */
function pepohonan(scene: THREE.Scene) {
  const r = rng(977), petak = new Map<string, { q: Bentuk; x: number; z: number; r: number }>(), M = new THREE.Matrix4(), P = new THREE.Vector3(), malam: number[] = [];
  const taruh = (jenis: keyof typeof POLA, x: number, z: number, s = 1, rot = r() * 6.28) => {
    if (keluar(x, z) > 42) jenis = jenis === 'bulat' ? 'bulatJauh' : jenis === 'bambu' ? 'bambuJauh' : jenis;
    const bentuk = POLA[jenis][Math.floor(r() * POLA[jenis].length)], y = tinggiLuar(x, z), a = Math.atan2(z, x - 110), k = `${Math.floor(((a + Math.PI) / (Math.PI * 2)) * 10) % 10}${keluar(x, z) > 85 ? 2 : keluar(x, z) > 26 ? 1 : 0}`; if (!petak.has(k)) petak.set(k, { q: new Bentuk(), x, z, r: 0 });
    const o = petak.get(k)!.q; M.makeRotationY(rot).scale(P.set(s, s * (0.92 + r() * 0.16), s)).setPosition(x, y - 0.1, z);
    for (let i = 0; i < bentuk.p.length; i += 3) { P.set(bentuk.p[i], bentuk.p[i + 1], bentuk.p[i + 2]).applyMatrix4(M); o.p.push(P.x, P.y, P.z); P.set(bentuk.n[i], bentuk.n[i + 1], bentuk.n[i + 2]).transformDirection(M); o.n.push(P.x, P.y, P.z); } o.c.push(...bentuk.c);
    // jendela yang menyala saat malam
    if (jenis === 'rumah') for (const [u, v, d] of [[-1.9, 3.16, 1], [1.9, 3.16, 1], [-1.6, -3.16, -1]]) if (r() < 0.75) for (const [i, j] of [[-0.5, 1], [0.5, 1], [0.5, 2.1], [-0.5, 1], [0.5, 2.1], [-0.5, 2.1]]) { P.set(u + i * d, j, v).applyMatrix4(M); malam.push(P.x, P.y, P.z); }
  };
  const bebas = (x: number, z: number, m: number) => keAspal(x, z) > 4.5 + m && keKali(x, z) > 11 + m && keKampung(x, z) > 0.4;
  // ujung jalan di kedua sisi: rumpun dua baris di antara jalan dan peta
  for (const [j, mulai, sisi] of [[L.JALAN_BARAT, 98, 1], [L.JALAN_TIMUR, 62, 1]] as const) for (let s = mulai; s < j.panjang + 22; s += 3.6) for (const [o, k] of [[9, 1.15], [13.5, 1.3]]) { const p = L.padaJalan(j, Math.min(s, j.panjang)), lebih = Math.max(0, s - j.panjang), q = sisi * (j === L.JALAN_BARAT ? -1 : 1); taruh('bambu', p.x + p.nx * o * q + p.ax * lebih + r(), p.z + p.nz * o * q + p.az * lebih + r(), k + r() * 0.15); }
  for (const [x, z] of lapis) taruh(r() < 0.8 ? 'bambuRapat' : 'semak', x, z, 0.85 + r() * 0.35);
  for (const [x, z, rad, n] of KAMPUNG) {
    for (let i = 0, k = 0; i < 200 && k < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rad * 0.8, u = x + Math.cos(a) * d, v = z + Math.sin(a) * d; if (keAspal(u, v) < 10 || rumah.some(([p, q]) => Math.hypot(p - u, q - v) < 11)) continue; rumah.push([u, v]); taruh('rumah', u, v, 1, Math.round(r() * 4) * 1.5708 + r() * 0.3); k++; }
    for (let i = 0; i < n * 2.4; i++) { const a = r() * 6.28, d = (0.35 + r() * 0.85) * rad, u = x + Math.cos(a) * d, v = z + Math.sin(a) * d; if (keAspal(u, v) > 7 && rumah.every(([p, q]) => Math.hypot(p - u, q - v) > 6)) taruh(r() < 0.45 ? 'kelapa' : r() < 0.75 ? 'bulat' : 'semak', u, v, 0.9 + r() * 0.4); }
  }
  // makin jauh dari batas makin rapat: kelapa dan semak di pematang, hutan kecil di bukit
  for (let i = 0; i < 760; i++) {
    const o = 9 + r() ** 0.8 * (TEPI - 22), kel = 2 * (T.maxX - T.minX + T.maxZ - T.minZ) + 6.28 * o; let s = r() * kel, x = 0, z = 0; const X = T.maxX - T.minX, Z = T.maxZ - T.minZ, q = 1.5708 * o, sudut = (cx: number, cz: number, a: number) => { const t = a + s / o; x = cx + Math.cos(t) * o; z = cz + Math.sin(t) * o; };
    if (s < X) { x = T.minX + s; z = T.minZ - o; } else if ((s -= X) < q) sudut(T.maxX, T.minZ, -1.5708); else if ((s -= q) < Z) { x = T.maxX + o; z = T.minZ + s; } else if ((s -= Z) < q) sudut(T.maxX, T.maxZ, 0); else if ((s -= q) < X) { x = T.maxX - s; z = T.maxZ + o; } else if ((s -= X) < q) sudut(T.minX, T.maxZ, 1.5708); else if ((s -= q) < Z) { x = T.minX - o; z = T.maxZ - s; } else { s -= Z; sudut(T.minX, T.minZ, 3.1416); }
    if (!bebas(x, z, 1.5)) continue; const h = tinggiLuar(x, z), hutan = halus(3, 9, h), k = r();
    if (hutan < 0.4) { if (k < 0.42) continue; taruh(k < 0.7 ? 'kelapa' : k < 0.8 ? 'bambu' : k < 0.9 ? 'bulat' : 'semak', x, z, 0.85 + r() * 0.35); }
    else { const n = 1 + Math.floor(r() * 3); for (let m = 0; m < n; m++) { const u = x + (m ? (r() - 0.5) * 11 : 0), v = z + (m ? (r() - 0.5) * 11 : 0); if (bebas(u, v, 1.5)) taruh(k < 0.72 ? 'bulat' : k < 0.87 ? 'bambu' : 'kelapa', u, v, 1 + r() * 0.6); } }
  }
  const mat = toon({ vertexColors: true, side: THREE.DoubleSide }), buatGeo = (p: number[], n: number[] | null, c: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeBoundingBox(); return g; };
  const list = [...petak].map(([k, { q }]) => { const m = new THREE.Mesh(buatGeo(q.p, q.n, q.c), mat); m.name = 'pohonLuar'; m.matrixAutoUpdate = false; scene.add(m); return { m, jauh: Number(k.at(-1)), kotak: m.geometry.boundingBox! }; });
  const kuning = new THREE.Color(0xffc46a).toArray(), lampu = new THREE.Mesh(buatGeo(malam, null, malam.flatMap((_, i) => (i % 3 ? [] : kuning))), nightMat); lampu.name = 'jendelaLuar'; scene.add(lampu);
  return { list, lampu };
}
const rumah: [number, number][] = [], /** Lapis kedua di balik rumpun bambu pagar, diisi penghalang(). */ lapis: [number, number][] = [];

export function duniaLuar(b: Builder, scene: THREE.Scene, tanah: Tanah) {
  cincin(scene, tanah); air(b, scene, tanah); penghalang(b); const { list, lampu } = pepohonan(scene);
  return {
    /** Di grafis hemat, yang jauh di luar batas atau sudah tertelan kabut tidak digambar. */
    update(mata: THREE.Vector3) { const n = hemat.pandang; for (const { m, jauh, kotak } of list) m.visible = jauh <= hemat.luar && (n === Infinity || Math.hypot(Math.max(0, kotak.min.x - mata.x, mata.x - kotak.max.x), Math.max(0, kotak.min.z - mata.z, mata.z - kotak.max.z)) < n); lampu.visible = n === Infinity; },
  };
}
