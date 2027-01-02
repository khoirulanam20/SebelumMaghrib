import * as THREE from 'three';
import { KANVAS, soft } from '../core/materials';
import { Rakit } from '../core/rakit';
import { tempatDuduk } from './benda';
import { kainBendera } from './bendera';
import type { Builder } from './builder';
import * as L from './layout';
import { batang, sandal } from './pusat';
import * as V from './tumbuhan';

const F = L.FIELD, halus = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const riak = (x: number, z: number) => Math.sin(x * 0.61 + Math.sin(z * 0.43) * 1.7) * Math.cos(z * 0.53 + Math.sin(x * 0.37) * 1.3);
/** Pohon mangga berayunan di utara lapangan, dan area kelereng di keteduhannya. */
const MANGGA = { x: -33.5, z: 25.6 }, KELERENG = { x: -38.6, z: 26.4 };

/** Seberapa gundul tanah di lapangan dan sekitarnya: 1 = tanah terinjak, 0 = rumput. */
export function gundul(x: number, z: number) {
  const u = Math.abs(x - F.x), v = Math.abs(z - F.z), n = riak(x, z);
  const tengah = 1 - halus(0.45, 1.02, Math.hypot(u / (F.hw * 0.92), v / (F.hd * 0.8)) + n * 0.16), gawang = 1 - halus(2.8, 7.5, Math.hypot((u - F.hw) * 0.85, v * 0.8) + n * 1.2);
  const main = 1 - halus(1.7, 3.2, Math.hypot(x - KELERENG.x, z - KELERENG.z) + n * 0.3), ayunan = 1 - halus(1, 2.6, Math.hypot(x - MANGGA.x - 2.3, z - MANGGA.z) + n * 0.3);
  return Math.max(tengah * 0.92, gawang, main, ayunan);
}
export const diLapangan = (x: number, z: number) => Math.abs(x - F.x) < F.hw + 7 && z > F.z - F.hd - 9 && z < F.z + F.hd + 5;

/** Lembar tipis di atas tanah yang digambar di kanvas. `px` = piksel per meter. */
export function lembar(w: number, d: number, px: number, x: number, z: number, gambar: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w * px; c.height = d * px; const g = c.getContext('2d', KANVAS)!; g.scale(px, px); g.translate(w / 2, d / 2); gambar(g);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), soft({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.position.set(x, 0.015, z); m.updateMatrixWorld(); m.receiveShadow = true; return m;
}
const acak = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/** Garis kapur yang ditabur tangan: tebal-tipis, terputus, dan hampir hilang di tempat yang sering diinjak. */
function garisKapur() {
  return lembar(F.hw * 2 + 2, F.hd * 2 + 2, 30, F.x, F.z, (g) => {
    let n = 0;
    const tabur = (x: number, z: number) => {
      const pudar = 0.75 - 0.5 * gundul(F.x + x, F.z + z) * (0.6 + 0.4 * riak(x * 2.3, z * 2.1)); n++;
      if (riak(x * 1.9 + 7, z * 1.7) > 0.72) return;
      for (let k = 0; k < 3; k++) { const a = acak(n * 3 + k) - 0.5, b = acak(n * 5 + k + 0.5) - 0.5, r = 0.03 + acak(n * 7 + k) * 0.035; g.fillStyle = `rgba(246,242,230,${(pudar * (0.35 + acak(n + k * 11) * 0.5)).toFixed(3)})`; g.beginPath(); g.arc(x + a * 0.12, z + b * 0.12, r, 0, 6.2832); g.fill(); }
    };
    const garis = (x0: number, z0: number, x1: number, z1: number) => { const p = Math.hypot(x1 - x0, z1 - z0); for (let s = 0; s < p; s += 0.05) { const t = s / p, g0 = Math.sin(s * 0.7 + x0) * 0.04; tabur(x0 + (x1 - x0) * t + (z1 !== z0 ? g0 : 0), z0 + (z1 - z0) * t + (x1 !== x0 ? g0 : 0)); } };
    for (const s of [-1, 1]) {
      garis(-F.hw, s * F.hd, F.hw, s * F.hd); garis(s * F.hw, -F.hd, s * F.hw, F.hd);
      garis(s * F.hw, -6, s * (F.hw - 5.5), -6); garis(s * F.hw, 6, s * (F.hw - 5.5), 6); garis(s * (F.hw - 5.5), -6, s * (F.hw - 5.5), 6);
    }
    garis(0, -F.hd, 0, F.hd); for (let a = 0; a < 6.2832; a += 0.0125) tabur(Math.cos(a) * 4, Math.sin(a) * 4);
  });
}

/** Ukuran gawang: `lebar` = dari tengah ke tiang, `dalam` = ujung bawah jaringnya di belakang garis. */
export const GAWANG = { lebar: 2.6, tinggi: 2.2, dalam: 1.25 };
/** Jaring yang sedang bergoyang karena kena bola. */
let goyang: { s: number; y: number; w: number; keras: number; t: number } | null = null;
/** Bola mengenai jaring gawang `s` di tinggi `y` dan `w` meter dari tengahnya. `keras` negatif = dari luar. */
export const guncangJaring = (s: number, y: number, w: number, keras: number) => { goyang = { s, y, w, keras: Math.max(-6, Math.min(16, keras)), t: 0 }; };
/** Gawang bambu: dua tiang beruas, palang yang diikat tali, penyangga belakang, dan jaring yang kendur. */
function gawang(b: Builder, s: number, jaring: number[], uv: number[]) {
  const bambu = 0xb79a4e, buku = 0x8d7436, gx = F.x + s * F.hw, H = GAWANG.tinggi, dalam = GAWANG.dalam;
  for (const q of [-2.6, 2.6]) b.pakai('kayu', () => { // bambu tua: berserat, warnanya tidak rata, kakinya kotor tanah
    const z = F.z + q; b.cyl(0.07, 0.06, H + 0.16, gx, 0, z, q < 0 ? bambu : 0xa98d48, 9); for (let y = 0.3; y < H; y += 0.42) b.cyl(0.076, 0.076, 0.03, gx, y, z, buku, 9);
    batang(b, [gx, H - 0.05, z], [gx + s * dalam, 0, z + Math.sign(q) * 0.1], 0.035, bambu); b.box(0.17, 0.12, 0.17, gx, H - 0.1, z, 0x6e5a3c);
    b.at(gx, 0, z, 0, () => b.collide(0.2, 0.2, 0, 0, H));
  });
  // jaringnya miring: di dalam gawang, badan sudah tertahan sebelum sampai ke ujung bawahnya
  for (const [w, d, u, v] of [[dalam - 0.8 + 0.04, 5.3, (dalam + 0.84) / 2, 0], [dalam, 0.1, dalam / 2, -2.65], [dalam, 0.1, dalam / 2, 2.65]]) b.at(gx + s * u, 0, F.z + v, 0, () => b.collide(w, d, 0, 0, 1.6, 0, undefined, true));
  batang(b, [gx, H - 0.02, F.z - 2.85], [gx, H + 0.02, F.z + 2.85], 0.055, bambu, 9); for (let q = -2.3; q < 2.5; q += 0.46) batang(b, [gx, H, F.z + q], [gx, H, F.z + q + 0.03], 0.062, buku, 9);
  batang(b, [gx + s * dalam, 0.05, F.z - 2.75], [gx + s * dalam, 0.05, F.z + 2.75], 0.03, bambu);
  // jaring: turun miring dari palang ke belakang, melendut di tengah; kedua sampingnya segitiga
  const titik = (u: number, t: number): [number, number, number] => { const l = Math.sin(t * 3.1416) * Math.sin(((u + 2.6) / 5.2) * 3.1416) * 0.28; return [gx + s * (dalam * t + l * 0.6), (H - 0.05) * (1 - t) - l * 0.5 + 0.03, F.z + u]; };
  const segi = (a: number[], c: number[], d: number[], e: number[], ua: number[], uc: number[], ud: number[], ue: number[]) => { jaring.push(...a, ...c, ...d, ...a, ...d, ...e); uv.push(...ua, ...uc, ...ud, ...ua, ...ud, ...ue); };
  for (let i = 0; i < 10; i++) for (let k = 0; k < 6; k++) { const u0 = -2.6 + i * 0.52, u1 = u0 + 0.52, t0 = k / 6, t1 = (k + 1) / 6, p = 2.5 / 0.9; segi(titik(u0, t0), titik(u1, t0), titik(u1, t1), titik(u0, t1), [u0 / 0.9, t0 * p], [u1 / 0.9, t0 * p], [u1 / 0.9, t1 * p], [u0 / 0.9, t1 * p]); }
  for (const q of [-2.6, 2.6]) { const z = F.z + q; jaring.push(gx, H - 0.05, z, gx, 0, z, gx + s * dalam, 0, z); uv.push(0, H / 0.9, 0, 0, dalam / 0.9, 0); }
}
function meshJaring(pos: number[], uv: number[]) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d', KANVAS)!; x.strokeStyle = 'rgba(240,238,226,1)'; x.lineWidth = 3.2;
  for (let i = 0; i < 6; i++) { const q = (i + 0.5) * (128 / 6); x.beginPath(); x.moveTo(q, 0); x.lineTo(q, 128); x.moveTo(0, q); x.lineTo(128, q); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return new THREE.Mesh(g, soft({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
}

/** Ban bekas digantung dua tali di dahan. Titik putarnya di dahan, 3,3 m dari tanah. */
function ayunanBan() {
  const r = new Rakit(), tali = 0xb59a6a;
  r.tambah(new THREE.TorusGeometry(0.33, 0.115, 10, 28), 0x26272a, [0, -2.42, 0], [0, 0, 0], [1, 1, 1.1]); for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832; r.kotak(0.03, 0.012, 0.2, Math.cos(a) * 0.442, -2.42 + Math.sin(a) * 0.442, 0, 0x17181a, [0, 0, a + 1.5708]); }
  for (const s of [-1, 1]) r.ruas([s * 0.05, 0.1, 0], [s * 0.14, -2.02, 0], 0.017, tali, 6);
  r.tambah(new THREE.TorusGeometry(0.15, 0.03, 6, 14), tali, [0, 0.03, 0], [0, 0, 0]); r.tambah(new THREE.TorusGeometry(0.13, 0.022, 6, 12), tali, [0, -2.07, 0], [0, Math.PI / 2, 0]);
  const m = new THREE.Mesh(r.jadi(), soft({ vertexColors: true })); m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m); g.position.set(MANGGA.x + 2.3, 3.3, MANGGA.z); return g;
}

/** Bangku bilah bambu. */
function dipan(b: Builder, x: number, z: number, rot: number, w = 1.8) {
  b.at(x, 0, z, rot, () => {
    for (let i = 0; i < 5; i++) batang(b, [-w / 2, 0.45, -0.18 + i * 0.09], [w / 2, 0.45, -0.18 + i * 0.09], 0.038, i % 2 ? 0xb79a4e : 0xa88b43);
    for (const s of [-1, 1]) { for (const q of [-0.15, 0.15]) b.cyl(0.04, 0.04, 0.42, s * (w / 2 - 0.2), 0, q, 0x9a7f3e, 7); batang(b, [s * (w / 2 - 0.2), 0.39, -0.2], [s * (w / 2 - 0.2), 0.39, 0.2], 0.035, 0x8d7436); }
    tempatDuduk(b, w, 0.45, 0, 0, 0.488);
  });
}

/** Lapangan kampung: tempat main bola, ayunan ban di pohon mangga, dan main kelereng. */
export function lapangan(b: Builder, scene: THREE.Scene) {
  const pos: number[] = [], uv: number[] = []; for (const s of [-1, 1]) gawang(b, s, pos, uv);
  const jaring = meshJaring(pos, uv), titikJaring = jaring.geometry.attributes.position as THREE.BufferAttribute; scene.add(garisKapur(), jaring); let lalu = 0;
  /** Jaring menonjol di tempat bolanya mengenai, lalu berayun sampai diam. */
  const ayunJaring = (dt: number) => {
    const g = goyang; if (!g) return; g.t += dt; const habis = g.t > 1.6, A = habis ? 0 : g.keras * 0.032 * Math.exp(-g.t * 2.8) * Math.cos(g.t * 13), gx = F.x + g.s * F.hw;
    for (let i = 0; i < titikJaring.count; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], w = pos[i * 3 + 2] - F.z; if ((x - F.x) * g.s < 0) continue; const tepi = Math.min(1, Math.abs(y - GAWANG.tinggi) * 2.5, y * 3 + 0.25), samping = Math.abs(w) > GAWANG.lebar - 0.01, k = A * tepi * (samping ? 0.25 : 1) * Math.exp(-((w - g.w) ** 2 + (y - g.y) ** 2) / 0.9), u = (x - gx) * g.s;
      titikJaring.setXYZ(i, x + (samping ? 0 : g.s * k * 0.87), y + (samping || u < 0.01 ? 0 : k * 0.45), F.z + w + (samping ? Math.sign(w) * k : 0));
    }
    titikJaring.needsUpdate = true; if (habis) goyang = null;
  };
  // tiang sudut dari bilah bambu dan sobekan kain
  for (const s of [-1, 1]) for (const q of [-1, 1]) { const x = F.x + s * F.hw, z = F.z + q * F.hd; b.cyl(0.02, 0.016, 1.15, x, 0, z, 0xb79a4e, 6); kainBendera(b, { x: x + 0.015, y: 1.13, z, w: 0.36, h: 0.24, warna: s === q ? 0xd9453c : 0xe8b93a, kibar: 0.06, arah: 0.15 * q }); b.at(x, 0, z, 0, () => b.collide(0.06, 0.06, 0, 0, 1.1, 0, undefined, true)); }

  V.mangga(b, MANGGA.x, MANGGA.z, 0); const ayun = ayunanBan(); scene.add(ayun); b.at(MANGGA.x + 2.3, 0, MANGGA.z, 0, () => b.collide(0.8, 0.24, 0, 0, 1.3));
  for (const [x, z, n] of [[3.5, 57, 1], [-63, 61, 2]]) V.mangga(b, x, z, n);
  dipan(b, -30.6, 23.6, 0.25); dipan(b, 1.2, 49, -Math.PI / 2, 2.2); dipan(b, 1.2, 59.5, -Math.PI / 2 + 0.1); dipan(b, -60.5, 55, Math.PI / 2, 2.2);
  // tong sampah dari ban bekas
  for (const [x, z] of [[1.3, 46], [-28.6, 24.2]]) { for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.29, 0.105, 8, 20), [0x2b2c30, 0x3f8a5b, 0x2b2c30, 0xd8a932][i], x + (i % 2) * 0.02, 0.1 + i * 0.19, z, [Math.PI / 2, 0, 0]); b.cyl(0.25, 0.25, 0.05, x, 0.35, z, 0x4a3a2a, 12); b.at(x, 0, z, 0, () => b.collide(0.75, 0.75, 0, 0, 0.8)); }

  // kelereng: lingkaran dan garis lempar digores di tanah, gacoan di dalam dan di luarnya
  const K = KELERENG;
  scene.add(lembar(4.4, 4.4, 110, K.x, K.z, (g) => {
    const gores = (w: number, c: string, jalur: () => void) => { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.beginPath(); jalur(); g.stroke(); };
    for (const [w, c, o] of [[0.075, 'rgba(238,214,170,.55)', 0.018], [0.045, 'rgba(92,62,36,.75)', 0]] as [number, string, number][]) {
      gores(w, c, () => { for (let i = 0; i <= 60; i++) { const a = (i / 60) * 6.2832, r = 0.72 + Math.sin(a * 3) * 0.015 + o; g.lineTo(Math.cos(a) * r, Math.sin(a) * r - 0.4); } });
      gores(w, c, () => { for (let i = 0; i <= 20; i++) g.lineTo(-1.1 + i * 0.11, 1.55 + Math.sin(i * 0.8) * 0.015 + o); });
    }
    for (const [x, z] of [[0, -0.4], [-0.95, 0.75], [1.05, 0.6]]) { const q = g.createRadialGradient(x, z, 0.01, x, z, 0.09); q.addColorStop(0, 'rgba(60,40,24,.85)'); q.addColorStop(1, 'rgba(60,40,24,0)'); g.fillStyle = q; g.fillRect(x - 0.1, z - 0.1, 0.2, 0.2); }
  }));
  const warna = [0x2f7fd0, 0xd8433a, 0x3a9a58, 0xf0c63a, 0xe9f1f2, 0x7a4bb0, 0xe88434];
  for (let i = 0; i < 15; i++) { const luar = i > 10, a = i * 2.4, d = luar ? 0.95 + acak(i) * 0.5 : 0.12 + acak(i) * 0.45; b.blob(0.032, K.x + Math.cos(a) * d, 0.036, K.z - 0.4 + Math.sin(a) * d, warna[i % 7]); }
  // sandal jepit yang dilepas saat main
  for (const [x, z, rot, c] of [[1.75, 1.2, 0.4, 0x2f6fb5], [-1.7, 0.9, -0.6, 0xc8463c]]) sandal(b, K.x + x, 0.005, K.z + z, rot, c);
  return { update(t: number) { ayunJaring(Math.min(0.1, t - lalu)); lalu = t; ayun.rotation.set(Math.sin(t * 1.1) * 0.035, Math.sin(t * 0.37) * 0.3, Math.sin(t * 1.38) * 0.1); } };
}
