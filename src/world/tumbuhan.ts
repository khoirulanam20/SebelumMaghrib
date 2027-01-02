import * as THREE from 'three';
import { KANVAS } from '../core/materials';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder, rng, toon } from './builder';
import { daftar, samarDari } from '../render/kumpulan';
import { colliders } from './collision';
import { HOUSES, PUSAT, TEMPAT, keSaluran, keTapak, paddyCell, terrainHeight, tepiJalan, walkHeight } from './layout';

/**
 * Tumbuhan kampung. Tiap pohon dibentuk dari tiga bahan dasar: tabung (batang), gumpal (tajuk), dan pelepah (daun panjang).
 * Warnanya bergradasi dari gelap di bawah ke terang di atas, dan daunnya bergoyang kena angin.
 * Tiap jenis hanya punya beberapa pola, lalu digandakan lewat render/kumpulan.ts dengan putaran dan ukuran berbeda.
 */
type V3 = [number, number, number];
const C = (h: number): V3 => new THREE.Color(h).toArray() as V3;
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Lumut di kaki batang kayu. */
const LUMUT = C(0x6f8748);
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const angin = { value: 0 };
/** Tambahan lebar goyangnya saat angin kencang sebelum hujan: 0 = hari tenang. Diisi game/imersi.ts dari cuacanya. */
export const kuatAngin = { value: 0 };
/** Pola yang sudah dibentuk, dan keadaan saat sebuah pola sedang dibentuk. */
const bentuk = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.Material }[]>(), POHON = new Set(['palm', 'banana', 'tree', 'bamboo', 'pepaya', 'kamboja', 'beringin', 'mangga']);
let pola = '', ringan = false, /** Versi untuk yang jauh sekali: batangnya segitiga, daunnya lebih sedikit tapi lebih lebar. */ samar = false, sudah = false, letak: THREE.Matrix4 | null = null;
const ICO = [0, 1].map((d) => new THREE.IcosahedronGeometry(1, d).attributes.position.array as Float32Array);

// ---------- tekstur ----------
/** Petak di atlas daun, dalam piksel: [x, y, lebar, tinggi]. Pangkal daun selalu di sisi bawah petaknya. */
const A = 1024;
const SEL = {
  kelapa: [0, 0, 256, 512], pisang: [256, 0, 256, 512], gerombol: [512, 0, 256, 256], gerombol2: [512, 256, 256, 256], bambu: [768, 0, 256, 256], pepaya: [768, 256, 256, 256],
  talas: [0, 512, 256, 256], rumput: [256, 512, 256, 256], bunga: [512, 512, 256, 256], helai: [768, 512, 256, 256],
} satisfies Record<string, number[]>;
type Sel = keyof typeof SEL;
const uvSel = (k: Sel, s: number, t: number): [number, number] => { const [x, y, w, h] = SEL[k]; return [(x + s * w) / A, 1 - (y + h - t * h) / A]; };
/** Pita di tekstur kulit: 0 kelapa, 1 kulit kayu, 2 bambu, 3 tajuk. `t` 0..1 dicerminkan supaya sambungannya tidak terlihat. */
const vPita = (pita: number, t: number) => 1 - (pita + 0.1 + 0.8 * (1 - Math.abs(1 - 2 * (t - Math.floor(t))))) / 4;

function kanvas(n: number) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
function teksturKulit() {
  const N = 512, c = kanvas(N), g = c.getContext('2d', KANVAS)!, r = rng(5);
  const lebar = (fn: (dx: number) => void) => { for (const dx of [-N, 0, N]) fn(dx); };
  // 0: kelapa, bekas pelepah melingkar dan serat halus
  g.fillStyle = '#d6cdbf'; g.fillRect(0, 0, N, 128);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,78,66' : '255,250,240'},${0.05 + r() * 0.1})`; const x = r() * N, y = r() * 128, w = 2 + r() * 10; lebar((dx) => g.fillRect(x + dx, y, w, 1 + r() * 2)); }
  for (let x = 0; x < N; x += 14 + r() * 10) { const w = 2 + r() * 2.5; lebar((dx) => { g.fillStyle = 'rgba(70,58,48,0.32)'; g.fillRect(x + dx, 0, w, 128); g.fillStyle = 'rgba(255,248,235,0.3)'; g.fillRect(x + dx + w, 0, 2, 128); }); }
  // 1: kulit kayu, alur memanjang dan retakan
  // u searah batang, jadi alurnya digambar mendatar di sini dan tampil tegak di pohon
  g.save(); g.beginPath(); g.rect(0, 128, N, 128); g.clip(); g.fillStyle = '#d9cfbf'; g.fillRect(0, 128, N, 128);
  const alur = (x: number, y: number, w: number, h: number, warna: string) => { g.fillStyle = warna; lebar((dx) => { g.beginPath(); g.ellipse(x + dx, y, w / 2, h, (r() - 0.5) * 0.05, 0, 6.3); g.fill(); }); };
  for (let i = 0; i < 26; i++) alur(r() * N, 128 + r() * 128, 160 + r() * 260, 7 + r() * 9, `rgba(${r() < 0.5 ? '176,160,140' : '240,230,212'},${0.28 + r() * 0.22})`); // bidang besar terang-gelap
  for (let i = 0; i < 52; i++) { const x = r() * N, y = 130 + r() * 124, w = 110 + r() * 260, h = 1.3 + r() * 2.2; alur(x, y, w, h, `rgba(84,66,50,${0.36 + r() * 0.26})`); alur(x + 4, y - h - 1.2, w * 0.8, 0.9, 'rgba(255,246,228,0.32)'); } // celah kulit dan tepi terangnya
  for (let i = 0; i < 110; i++) alur(r() * N, 128 + r() * 128, 30 + r() * 80, 0.7 + r() * 0.8, `rgba(${r() < 0.55 ? '96,78,60' : '250,240,222'},${0.14 + r() * 0.16})`);
  for (let i = 0; i < 7; i++) { const x = r() * N, y = 144 + r() * 96, w = 16 + r() * 12; alur(x, y, w, 2.6 + r() * 1.4, 'rgba(70,54,42,0.5)'); alur(x, y, w * 0.45, 1.1, 'rgba(40,30,24,0.55)'); } // mata kayu, pipih searah batang
  g.restore();
  // 2: bambu, ruas dan serat tipis
  g.fillStyle = '#e6e8d6'; g.fillRect(0, 256, N, 128);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '110,120,80' : '255,255,235'},${0.08 + r() * 0.12})`; const x = r() * N, y = 256 + r() * 128, w = 30 + r() * 120; lebar((dx) => g.fillRect(x + dx, y, w, 1.5)); }
  for (let x = 0; x < N; x += 128) lebar((dx) => { g.fillStyle = 'rgba(80,84,56,0.75)'; g.fillRect(x + dx, 256, 4, 128); g.fillStyle = 'rgba(255,255,240,0.6)'; g.fillRect(x + dx + 4, 256, 5, 128); g.fillStyle = 'rgba(120,124,90,0.3)'; g.fillRect(x + dx - 8, 256, 8, 128); });
  // 3: tajuk, tumpukan daun kecil
  g.fillStyle = '#6f7a6c'; g.fillRect(0, 384, N, 128);
  for (let i = 0; i < 1300; i++) { const x = r() * N, y = 384 + r() * 128, l = 90 + Math.floor(r() * 150), a = r() * 6.3; g.fillStyle = `rgb(${Math.round(l * 0.95)},${l},${Math.round(l * 0.88)})`; lebar((dx) => { g.beginPath(); g.ellipse(x + dx, y, 7 + r() * 5, 3 + r() * 2, a, 0, 6.3); g.fill(); }); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function teksturDaun() {
  const warna = kanvas(A), topeng = kanvas(A), g = warna.getContext('2d', KANVAS)!, m = topeng.getContext('2d', KANVAS)!, r = rng(17);
  g.fillStyle = '#c9d4bd'; g.fillRect(0, 0, A, A); m.fillStyle = '#000'; m.fillRect(0, 0, A, A);
  const hijau = (l: number, kuning = 0) => `rgb(${Math.round(l * (0.9 + kuning * 0.1))},${Math.round(l)},${Math.round(l * (0.82 - kuning * 0.2))})`;
  /** Gambar bentuk di kedua kanvas; `garis` hanya di kanvas warna. */
  const isi = (jalur: (c: CanvasRenderingContext2D) => void, fill: string) => { g.fillStyle = fill; g.beginPath(); jalur(g); g.fill(); m.fillStyle = '#fff'; m.beginPath(); jalur(m); m.fill(); };
  const garis = (jalur: (c: CanvasRenderingContext2D) => void, stroke: string, w = 1.5) => { g.strokeStyle = stroke; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); jalur(g); g.stroke(); };
  const di = (k: Sel, fn: (w: number, h: number) => void) => { const [x, y, w, h] = SEL[k]; for (const c of [g, m]) { c.save(); c.beginPath(); c.rect(x + 2, y + 2, w - 4, h - 4); c.clip(); c.translate(x, y); } fn(w, h); g.restore(); m.restore(); };
  /** Helai lancip dari (x, y) ke arah `a`, panjang l, lebar w. */
  const helai = (x: number, y: number, a: number, l: number, w: number, fill: string, urat = true, lengkung = 0) => {
    const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, tx = x + dx * l + nx * lengkung, ty = y + dy * l + ny * lengkung;
    isi((c) => { c.moveTo(x, y); c.quadraticCurveTo(x + dx * l * 0.4 + nx * (w + lengkung * 0.5), y + dy * l * 0.4 + ny * (w + lengkung * 0.5), tx, ty); c.quadraticCurveTo(x + dx * l * 0.4 - nx * (w - lengkung * 0.5), y + dy * l * 0.4 - ny * (w - lengkung * 0.5), x, y); }, fill);
    if (urat) garis((c) => { c.moveTo(x, y); c.quadraticCurveTo(x + dx * l * 0.5 + nx * lengkung * 0.6, y + dy * l * 0.5 + ny * lengkung * 0.6, tx, ty); }, 'rgba(255,255,230,0.45)', 1);
  };
  di('kelapa', (w, h) => {
    for (let i = 0; i < 44; i++) for (const s of [-1, 1]) {
      const t = i / 43, y = h - 8 - t * (h - 30), l = 26 + 100 * Math.sin(Math.PI * (0.06 + 0.86 * t)) * (0.9 + r() * 0.15), a = -Math.PI / 2 + s * (1.05 - t * 0.35 + r() * 0.08);
      helai(w / 2, y, a, l, 4.5 + r() * 1.5, hijau(175 + r() * 70, r() * 0.5), true, s * 5);
    }
    isi((c) => c.rect(w / 2 - 3.5, 6, 7, h - 8), hijau(225, 0.8)); garis((c) => { c.moveTo(w / 2, 8); c.lineTo(w / 2, h - 4); }, 'rgba(120,130,70,0.6)', 1.5);
  });
  di('pisang', (w, h) => {
    const tepi = (t: number) => 104 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + 0.96 * t)), 0.55) * (1 - 0.35 * t);
    isi((c) => { c.moveTo(w / 2, h - 6); for (let i = 0; i <= 40; i++) c.lineTo(w / 2 + tepi(i / 40), h - 6 - (i / 40) * (h - 16)); for (let i = 40; i >= 0; i--) c.lineTo(w / 2 - tepi(i / 40), h - 6 - (i / 40) * (h - 16)); }, hijau(205));
    for (let i = 0; i < 70; i++) { const t = (i + r()) / 70, y = h - 6 - t * (h - 16), s = i % 2 ? 1 : -1, e = tepi(t); garis((c) => { c.moveTo(w / 2, y); c.quadraticCurveTo(w / 2 + s * e * 0.5, y - 10, w / 2 + s * e, y - 22); }, r() < 0.5 ? 'rgba(60,90,50,0.28)' : 'rgba(255,255,220,0.3)', 1.2 + r() * 2); }
    // sobekan di tepi daun
    for (let i = 0; i < 9; i++) { const t = 0.15 + r() * 0.75, y = h - 6 - t * (h - 16), s = i % 2 ? 1 : -1, e = tepi(t), d = e * (0.3 + r() * 0.35); for (const c of [g, m]) { c.fillStyle = c === g ? '#c9d4bd' : '#000'; c.beginPath(); c.moveTo(w / 2 + s * (e + 3), y - 24); c.lineTo(w / 2 + s * (e - d), y - 10); c.lineTo(w / 2 + s * (e + 3), y - 15); c.fill(); } }
    isi((c) => c.rect(w / 2 - 4, 8, 8, h - 10), hijau(240, 0.6));
  });
  const gerombol = (k: Sel, n: number, pj: number, lb: number) => di(k, (w, h) => {
    for (let i = 0; i < 14; i++) { const a = r() * 6.3, d = r() * 60; garis((c) => { c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(a) * (d + 40), h / 2 + Math.sin(a) * (d + 40)); }, 'rgba(90,80,60,0.8)', 2); m.strokeStyle = '#fff'; m.lineWidth = 2; m.beginPath(); m.moveTo(w / 2, h / 2); m.lineTo(w / 2 + Math.cos(a) * (d + 40), h / 2 + Math.sin(a) * (d + 40)); m.stroke(); }
    for (let i = 0; i < n; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * (w / 2 - pj * 0.55), l = 120 + (i / n) * 110 + r() * 25; helai(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, a + r() * 1.6 - 0.8, pj * (0.8 + r() * 0.4), lb, hijau(l, r() * 0.4)); }
  });
  gerombol('gerombol', 85, 42, 11); gerombol('gerombol2', 48, 50, 13);
  di('bambu', (w) => { for (let i = 0; i < 13; i++) { const a = Math.PI / 2 + (i / 12 - 0.5) * 2.3 + r() * 0.15; helai(w / 2, 10, a, 150 + r() * 80, 7 + r() * 3, hijau(170 + r() * 80, r() * 0.5), true, (r() - 0.5) * 18); } });
  di('pepaya', (w, h) => {
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.78; helai(w / 2, h / 2 + 10, a, 112, 22, hijau(185 + (i % 2) * 30)); for (const s of [-1, 1]) helai(w / 2 + Math.cos(a) * 50, h / 2 + 10 + Math.sin(a) * 50, a + s * 0.7, 42, 9, hijau(200), false); }
    isi((c) => c.arc(w / 2, h / 2 + 10, 12, 0, 6.3), hijau(230, 0.5));
  });
  di('talas', (w, h) => {
    isi((c) => { c.moveTo(w / 2, h - 60); c.bezierCurveTo(w / 2 - 30, h + 10, 8, h - 40, 14, h - 120); c.bezierCurveTo(20, 60, w / 2 - 20, 30, w / 2, 8); c.bezierCurveTo(w / 2 + 20, 30, w - 20, 60, w - 14, h - 120); c.bezierCurveTo(w - 8, h - 40, w / 2 + 30, h + 10, w / 2, h - 60); }, hijau(200));
    for (let i = -4; i <= 4; i++) garis((c) => { c.moveTo(w / 2, h - 62); c.quadraticCurveTo(w / 2 + i * 14, h - 120, w / 2 + i * 26, i ? 70 + Math.abs(i) * 22 : 12); }, 'rgba(250,255,225,0.5)', i ? 1.5 : 3);
  });
  di('rumput', (w, h) => {
    for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 1.5; helai(w / 2 + (r() - 0.5) * 50, h - 4, a, 110 + r() * 130, 5 + r() * 5, hijau(150 + r() * 100, r() * 0.7), i % 3 === 0, (r() - 0.5) * 60); }
    for (let i = 0; i < 5; i++) helai(w / 2 + (r() - 0.5) * 40, h - 4, -Math.PI / 2 + (r() - 0.5) * 1.8, 70 + r() * 40, 20, hijau(190, 0.2));
  });
  di('bunga', (w, h) => {
    for (let i = 0; i < 7; i++) { const x = 45 + r() * (w - 90), y = 45 + r() * (h - 90), rad = 24 + r() * 14; for (let k = 0; k < 5; k++) helai(x, y, k * 1.257 + i, rad, rad * 0.42, 'rgb(255,255,255)', false); isi((c) => c.arc(x, y, rad * 0.24, 0, 6.3), 'rgb(255,214,90)'); }
  });
  di('helai', (w, h) => { helai(w / 2, h - 6, -Math.PI / 2, h - 16, 62, hijau(205)); for (let i = 0; i < 12; i++) { const y = h - 30 - i * 17, s = i % 2 ? 1 : -1; garis((c) => { c.moveTo(w / 2, y); c.lineTo(w / 2 + s * 45, y - 22); }, 'rgba(255,255,225,0.35)', 1.2); } });
  const t = new THREE.CanvasTexture(warna), a = new THREE.CanvasTexture(topeng);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = a.anisotropy = 4;
  return { map: t, alphaMap: a };
}

class Jala {
  p: number[] = []; n: number[] = []; c: number[] = []; g: number[] = []; uv: number[] = [];
  /** Bagian berdaun: digambar dengan atlas daun yang berlubang. */
  daun?: Jala;
  constructor(induk = true) { if (induk) this.daun = new Jala(false); }
  tri(a: V3, b: V3, c: V3, ca: V3, cb: V3, cc: V3, ga = 0, gb = ga, gc = ga, na?: V3, nb?: V3, nc?: V3, ua: number[] = [0.5, 0.1], ub = ua, uc = ua) {
    const f = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
    if (!na || !nb || !nc) na = nb = nc = f;
    // sisi depan harus menghadap keluar supaya terang-gelapnya benar
    else if (f[0] * na[0] + f[1] * na[1] + f[2] * na[2] < 0) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; [gb, gc] = [gc, gb]; [nb, nc] = [nc, nb]; [ub, uc] = [uc, ub]; }
    this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); this.c.push(...ca, ...cb, ...cc); this.g.push(ga, gb, gc); this.uv.push(...ua, ...ub, ...uc);
  }
  /** Batang mengikuti deretan titik. `pita` memilih kulitnya: 0 kelapa, 1 kayu, 2 bambu. */
  tabung(pts: V3[], r0: number, r1: number, seg: number, c0: V3, c1: V3, g0 = 0, g1 = 0, pita = 1, skala = 1.6) {
    if (sudah) return; if (ringan) seg = samar ? 3 : Math.max(3, Math.ceil(seg / 2));
    const ruas = pts.length - 1, ambil = samar && ruas > 2 ? [0, Math.round(ruas / 2), ruas] : pts.map((_, i) => i); pts = ambil.map((i) => pts[i]);
    const ring: { p: V3; n: V3 }[][] = [], jarak: number[] = [0];
    pts.forEach((q, i) => {
      const a = pts[Math.max(i - 1, 0)], z = pts[Math.min(i + 1, pts.length - 1)], t = norm([z[0] - a[0], z[1] - a[1], z[2] - a[2]]);
      const u = norm(cross(t, Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(t, u), r = r0 + ((r1 - r0) * ambil[i]) / ruas;
      if (i) jarak.push(jarak[i - 1] + Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]));
      ring.push(Array.from({ length: seg + 1 }, (_, k) => { const s = (k / seg) * 6.2832, n: V3 = [u[0] * Math.cos(s) + v[0] * Math.sin(s), u[1] * Math.cos(s) + v[1] * Math.sin(s), u[2] * Math.cos(s) + v[2] * Math.sin(s)]; return { p: add(q, n, r), n }; }));
    });
    // kulit kayu: tiap sisi memakai setengah pita bolak-balik. Kalau dibentang sekali keliling, alurnya melar jadi belang melintang di batang besar
    const keliling = (k: number) => (pita !== 1 ? k / seg : seg % 2 && k >= seg - 1 ? (seg - k) / 4 : (k % 2) / 2);
    const lumut = (c: V3, y: number): V3 => (pita === 1 && r0 >= 0.1 && y < 1.1 ? mix(c, LUMUT, Math.min(1, (1.1 - y) / 1.2) * 0.55) : c);
    for (let i = 0; i + 1 < pts.length; i++) {
      const t0 = ambil[i] / ruas, t1 = ambil[i + 1] / ruas, ca = lumut(mix(c0, c1, t0), pts[i][1]), cb = lumut(mix(c0, c1, t1), pts[i + 1][1]), ga = g0 + (g1 - g0) * t0 * t0, gb = g0 + (g1 - g0) * t1 * t1, u0 = jarak[i] / skala, u1 = jarak[i + 1] / skala;
      for (let k = 0; k < seg; k++) {
        const a = ring[i][k], b = ring[i][k + 1], c = ring[i + 1][k + 1], d = ring[i + 1][k], v0 = vPita(pita, keliling(k)), v1 = vPita(pita, keliling(k + 1));
        this.tri(a.p, b.p, c.p, ca, ca, cb, ga, ga, gb, a.n, b.n, c.n, [u0, v0], [u0, v1], [u1, v1]); this.tri(a.p, c.p, d.p, ca, cb, cb, ga, gb, gb, a.n, c.n, d.n, [u0, v0], [u1, v1], [u1, v0]);
      }
    }
  }
  /** Gumpalan tak beraturan. Dengan `sel`, permukaannya ditumbuhi lembar daun sehingga tepinya tidak mulus. */
  gumpal(x: number, y: number, z: number, rad: number, sy: number, bawah: V3, atas: V3, seed: number, g = 0.5, detail = 1, setengah = false, sel?: Sel, rapat = 1) {
    if (sudah || (samar && rad < 0.22)) return; if (ringan) detail = 0;
    const s = ICO[detail], inti = sel ? 0.72 : 1, redup = sel ? 0.62 : 1, keliling = Math.max(1, Math.round(rad * 1.5)), v = (i: number) => {
      const d: V3 = [s[i], s[i + 1], s[i + 2]], f = inti * (1 + 0.2 * Math.sin(d[0] * 3.1 + seed) * Math.sin(d[1] * 2.7 + seed * 1.3) + 0.12 * Math.sin(d[2] * 4.3 + seed * 0.7));
      return { p: [x + d[0] * rad * f, y + d[1] * rad * f * sy, z + d[2] * rad * f] as V3, n: norm([d[0], d[1] / sy, d[2]]), c: terang(mix(bawah, atas, redup * Math.max(0, Math.min(1, d[1] * 0.62 + 0.5 + 0.12 * Math.sin(d[0] * 5 + seed)))), 0.55 + 0.45 * redup), g: g * (0.6 + 0.4 * d[1]), kutub: Math.hypot(d[0], d[2]) < 0.01, uv: [(Math.atan2(d[2], d[0]) / 6.2832) * keliling + seed * 0.37, /* tidak dicerminkan: di bentuk kasar, titik atas dan bawahnya jadi bertemu di baris yang sama */ 1 - (3.1 + 0.8 * (d[1] * 0.5 + 0.5)) / 4] };
    };
    for (let i = 0; i < s.length; i += 9) {
      if (setengah && s[i + 1] < -0.25 && s[i + 4] < -0.25 && s[i + 7] < -0.25) continue;
      const a = v(i), b = v(i + 3), c = v(i + 6), tiga = [a, b, c], acu = tiga.find((q) => !q.kutub)!;
      // segitiga yang melewati garis putar penuh (+180 ke -180 derajat) jangan sampai memeras satu keliling gambar jadi garis-garis tegak
      for (const q of tiga) { const beda = q.uv[0] - acu.uv[0]; if (Math.abs(beda) > keliling / 2) q.uv[0] -= Math.sign(beda) * keliling; }
      for (const q of tiga) if (q.kutub) q.uv[0] = tiga.reduce((n, o) => n + (o === q ? 0 : o.uv[0]), 0) / 2;
      this.tri(a.p, b.p, c.p, a.c, b.c, c.c, a.g, b.g, c.g, a.n, b.n, c.n, a.uv, b.uv, c.uv);
    }
    if (!sel || !this.daun) return;
    const n = Math.round((7 + rad * 7) * rapat * (samar ? 0.28 : ringan ? 0.6 : 1)), r = rng(Math.round(seed * 31) + 7);
    for (let i = 0; i < n; i++) {
      // lembar daun menyebar merata di permukaan, lebih jarang di sisi bawah
      const yy = 1 - ((i + 0.5) / n) * (setengah ? 1.25 : 1.75), rr = Math.sqrt(Math.max(0, 1 - yy * yy)), az = i * 2.39996 + seed, d: V3 = [Math.cos(az) * rr, yy, Math.sin(az) * rr];
      const ukuran = rad * (0.62 + r() * 0.3) * (samar ? 1.75 : ringan ? 1.25 : 1), t = Math.max(0, Math.min(1, yy * 0.62 + 0.5));
      this.daun.kartu([x + d[0] * rad * 0.92, y + d[1] * rad * 0.92 * sy, z + d[2] * rad * 0.92], norm([d[0], d[1] + 0.35, d[2]]), ukuran, ukuran, sel, mix(bawah, atas, Math.max(0, t - 0.2)), mix(bawah, atas, Math.min(1, t + 0.25)), g, r() * 6.28);
    }
  }
  /** Lembar menghadap `n`, berpusat di P. Normalnya ikut `n` supaya terang-gelapnya lembut seperti gumpalan. */
  kartu(P: V3, n: V3, w: number, h: number, sel: Sel, c0: V3, c1: V3, g = 0.6, putar = 0) {
    const a = norm(cross(Math.abs(n[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], n)), b = cross(n, a), cs = Math.cos(putar), sn = Math.sin(putar);
    const kanan: V3 = [a[0] * cs + b[0] * sn, a[1] * cs + b[1] * sn, a[2] * cs + b[2] * sn], atas: V3 = [b[0] * cs - a[0] * sn, b[1] * cs - a[1] * sn, b[2] * cs - a[2] * sn];
    this.bidang(add(add(P, kanan, -w / 2), atas, -h / 2), add(add(P, kanan, w / 2), atas, -h / 2), add(add(P, kanan, w / 2), atas, h / 2), add(add(P, kanan, -w / 2), atas, h / 2), sel, c0, c1, g * 0.7, g, n);
  }
  /** Segi empat bertekstur: a dan b di pangkal, c dan d di ujung. */
  bidang(a: V3, b: V3, c: V3, d: V3, sel: Sel, c0: V3, c1: V3, g0 = 0.5, g1 = 1, n?: V3, s0 = 0, s1 = 1, t0 = 0, t1 = 1) {
    if (sudah) return;
    const A0 = uvSel(sel, s0, t0), B0 = uvSel(sel, s1, t0), C0 = uvSel(sel, s1, t1), D0 = uvSel(sel, s0, t1);
    this.p.push(...a, ...b, ...c, ...a, ...c, ...d);
    const f = n ?? norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]]));
    for (let i = 0; i < 6; i++) this.n.push(...f);
    this.c.push(...c0, ...c0, ...c1, ...c0, ...c1, ...c1); this.g.push(g0, g0, g1, g0, g1, g1); this.uv.push(...A0, ...B0, ...C0, ...A0, ...C0, ...D0);
  }
  /** Daun panjang yang melengkung turun dan terlipat di tulangnya: pelepah kelapa, daun pisang. Bentuknya dari atlas. */
  pelepah(P: V3, az: number, elev: number, L: number, lebar: number, turun: number, c0: V3, c1: V3, g0 = 0.3, lipat = 0.45, seg = 5, sel: Sel = 'kelapa') {
    if (sudah) return; if (ringan) seg = samar ? 2 : Math.max(2, Math.ceil(seg / 2));
    const J = this.daun ?? this, dh: V3 = [Math.sin(az), 0, Math.cos(az)], sd: V3 = [Math.cos(az), 0, -Math.sin(az)], rib: V3[] = [], kiri: V3[] = [], kanan: V3[] = [];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, r = add(add(P, dh, L * t * Math.cos(elev)), [0, 1, 0], L * t * Math.sin(elev) - turun * t * t);
      rib.push(r); kiri.push(add(add(r, sd, -lebar), [0, 1, 0], -lebar * lipat)); kanan.push(add(add(r, sd, lebar), [0, 1, 0], -lebar * lipat));
    }
    for (let k = 0; k < seg; k++) {
      const ca = mix(c0, c1, k / seg), cb = mix(c0, c1, (k + 1) / seg), ga = g0 + (1 - g0) * (k / seg), gb = g0 + (1 - g0) * ((k + 1) / seg), t0 = k / seg, t1 = (k + 1) / seg;
      J.bidang(kiri[k], rib[k], rib[k + 1], kiri[k + 1], sel, ca, cb, ga, gb, undefined, 0, 0.5, t0, t1);
      J.bidang(rib[k], kanan[k], kanan[k + 1], rib[k + 1], sel, ca, cb, ga, gb, undefined, 0.5, 1, t0, t1);
    }
  }
}

function geo(j: Jala) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(j.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(j.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(j.uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(j.c, 3)); g.setAttribute('goyang', new THREE.Float32BufferAttribute(j.g, 1));
  return mergeVertices(g);
}
/** Tanam bentuk di dunia, mengikuti putaran Builder saat ini. Pola yang sama dibedakan oleh putaran dan ukurannya. */
function tanam(b: Builder, j: Jala, x: number, z: number, rot = 0, skala = 1) {
  const acak = pola.startsWith('mangga') ? NaN : pola.startsWith('beringin') ? 0.5 : Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, tetap = Number.isNaN(acak), s = tetap ? skala : skala * (0.91 + acak * 0.18);
  const m = (b as unknown as { m: THREE.Matrix4 }).m.clone().multiply(new THREE.Matrix4().makeRotationY(tetap ? rot : rot + acak * 6.2832).scale(new THREE.Vector3(s, s, s)).setPosition(x, 0, z));
  if (!bentuk.has(pola)) bentuk.set(pola, ([[j, 'kayu'], [j.daun, 'daun']] as const).flatMap(([jala, jenis]) => (jala?.p.length ? [{ geo: geo(jala), mat: bahan()[jenis] }] : [])));
  letak = m; return m;
}
/** Tumbuhan hanya punya `n` pola per jenis. Tiap pola dibentuk tiga kali: lengkap, ringan untuk jarak jauh dan bayangan, dan samar untuk yang jauh sekali. */
function berpola<A extends unknown[]>(jenis: string, n: number, fn: (b: Builder, x: number, z: number, seed: number, ...a: A) => void) {
  return (b: Builder, x: number, z: number, seed = 1, ...a: A) => {
    const v = seed % n, isi = (r: boolean, s = false) => { ringan = r; samar = s; pola = `${jenis}${v}${s ? '_samar' : r ? '_ringan' : ''}`; sudah = bentuk.has(pola); letak = null; fn(b, x, z, v, ...a); ringan = samar = sudah = false; const m = letak as THREE.Matrix4 | null; return m && bentuk.get(pola)!.map((q) => ({ ...q, m })); };
    const dekat = isi(false); if (!dekat?.length) return;
    const jauh = isi(true)!, sama = isi(true, true)!, e = dekat[0].m.elements;
    if (sama.length === jauh.length) jauh.forEach((q, i) => samarDari.set(q.geo, sama[i].geo));
    daftar('tumbuhan', e[12], e[14], POHON.has(jenis) ? 42 : 24, dekat, jauh, { bayang: jauh, kecil: !POHON.has(jenis) });
  };
}
/** Pohon tidak tumbuh di dalam sawah, saluran, atau lereng kali, di mana pun pemanggilnya menaruhnya. `lebar` = jarak batang terluarnya dari tengah: semuanya harus menapak tanah. */
function basah(b: Builder, x: number, z: number, lebar = 0.15) {
  const p = new THREE.Vector3(x, 0, z).applyMatrix4((b as unknown as { m: THREE.Matrix4 }).m);
  if (paddyCell(p.x, p.z) || keSaluran(p.x, p.z) < 1.9) return true;
  for (let i = 0; i < 8; i++) if (terrainHeight(p.x + Math.cos(i * 0.785) * lebar, p.z + Math.sin(i * 0.785) * lebar) < -0.1) return true; return false;
}
/** Semak dan rumpun tidak boleh menutupi jalan masuk: jalur dari pintu ke pagar, anak tangga, penutup selokan, teras, dan tepi jalan. */
function menghalangi(b: Builder, x: number, z: number, r: number) {
  const p = new THREE.Vector3(x, 0, z).applyMatrix4((b as unknown as { m: THREE.Matrix4 }).m);
  for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (Math.abs(walkHeight(p.x + dx, p.z + dz)) > 0.04 || tepiJalan(p.x + dx, p.z + dz) < 0.15) return true;
  return [...HOUSES, ...Object.values(TEMPAT), ...Object.values(PUSAT)].some((t) => { const { u, v } = keTapak(t, p.x, p.z); return Math.abs(u) < 1.25 + r && v > t.d / 2 - 0.3 && v < t.d / 2 + 6.5; });
}
const tabrak = (m: THREE.Matrix4, r: number, h: number) => ringan || colliders.push({ x: m.elements[12], z: m.elements[14], hw: r, hd: r, rot: 0, h, y0: 0 });

let bahanDaun: THREE.MeshToonMaterial | undefined;
/** Daun lebih terang dan agak kuning, seperti ditembus cahaya. `k` 0 = warna aslinya, `siang` 0 sampai 1. */
export function terangiDaun(k: number, siang: number) { const m = bahanDaun; if (!m) return; m.color.setRGB(1 + 0.5 * k, 1 + 0.42 * k, 1 + 0.05 * k); m.emissive.setRGB(0.035, 0.045, 0.004).multiplyScalar(k * siang); }
let isiBahan: { kayu: THREE.Material; daun: THREE.Material } | undefined;
function bahan() {
  if (isiBahan) return isiBahan;
  const goyang = (s: THREE.WebGLProgramParametersWithUniforms) => {
    s.uniforms.uAngin = angin; s.uniforms.uKuat = kuatAngin;
    // arah angin sama di seluruh desa, jadi geserannya diputar balik ke arah tiap tanaman
    s.vertexShader = 'attribute float goyang;\nuniform float uAngin, uKuat;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      mat3 putar = mat3(batchingMatrix); vec3 dunia = (batchingMatrix * vec4(position, 1.)).xyz;
      float fase = dunia.x * 0.31 + dunia.z * 0.23;
      vec3 geser = vec3((sin(uAngin * 1.5 + fase) + 0.4 * sin(uAngin * 3.7 + fase * 2.3)) * 0.11, 0., cos(uAngin * 1.2 + fase * 1.4) * 0.07) * goyang * (1. + uKuat);
      transformed += (geser * putar) / dot(putar[0], putar[0]);`);
  };
  const kayu = toon({ vertexColors: true, map: teksturKulit() }), daun = toon({ vertexColors: true, ...teksturDaun(), alphaTest: 0.42, side: THREE.DoubleSide });
  bahanDaun = daun as THREE.MeshToonMaterial; kayu.onBeforeCompile = daun.onBeforeCompile = goyang;
  return (isiBahan = { kayu, daun });
}

// ---------- warna: hijau yang lebih kalem, seperti daun sungguhan ----------
const TUA = C(0x2e5a2c), SEDANG = C(0x4b8438), MUDA = C(0x7dab47), PUCUK = C(0xb2c765), KAYU = C(0x927656), KAYU_GELAP = C(0x6e5741);
const terang = (c: V3, k: number): V3 => [c[0] * k, c[1] * k, c[2] * k];
/** Pangkal rumput: hijaunya sudah bercampur warna tanah, supaya rumpunnya tidak seperti ditancapkan. */
const PANGKAL = mix(terang(SEDANG, 0.85), C(0xa8875c), 0.55);

export const palm = berpola('palm', 6, (b: Builder, x: number, z: number, seed: number) => {
  if (basah(b, x, z)) return;
  const r = rng(seed), H = 6.5 + r() * 3.5, bend = 0.5 + r() * 1.6, j = new Jala(), pts: V3[] = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([bend * t * t, H * t, 0]); }
  j.tabung(pts, 0.26, 0.15, 8, C(0x74624f), C(0xa5957f), 0, 0.22, 0, 1.3);
  j.tabung([[0, -0.1, 0], [0, 0.45, 0]], 0.4, 0.27, 8, C(0x5d4b3b), C(0x74624f), 0, 0, 0, 1.3);
  const P: V3 = [bend, H - 0.05, 0], n = 15;
  j.gumpal(bend, H - 0.1, 0, 0.3, 1.1, C(0x6d5a3c), C(0x8a7a4c), seed, 0.2, 0);
  for (let i = 0; i < n; i++) {
    // tiga tingkat: pucuk tegak, tengah mendatar, bawah menggantung dan mulai menguning
    const tk = i % 3, az = (i / n) * 6.2832 + r() * 0.35, L = 3.3 + r() * 0.9;
    j.pelepah(P, az, [1.0, 0.45, -0.1][tk] + r() * 0.15, L * [0.8, 1, 0.95][tk], 0.62, [1.3, 2.1, 2.6][tk], [SEDANG, TUA, C(0x5a7a34)][tk], [MUDA, SEDANG, C(0xa8a850)][tk], 0.25, 0.55, 6);
  }
  for (let i = 0; i < 5; i++) j.gumpal(bend + Math.cos(i * 1.4) * 0.27, H - 0.42, Math.sin(i * 1.4) * 0.27, 0.17, 1.15, C(0x5f7a2c), C(0x9aa845), seed + i, 0.2, 0);
  tabrak(tanam(b, j, x, z, r() * 6.28), 0.28, 5);
});

export const banana = berpola('banana', 6, (b: Builder, x: number, z: number, seed: number) => {
  if (basah(b, x, z)) return;
  const r = rng(seed), j = new Jala(), n = 2 + Math.floor(r() * 2);
  for (let k = 0; k < n; k++) {
    const ox = r() * 1.5 - 0.75, oz = r() * 1.5 - 0.75, H = 1.5 + r() * 1.3, miring = r() * 0.3 - 0.15;
    j.tabung([[ox, 0, oz], [ox + miring * 0.5, H * 0.5, oz], [ox + miring, H, oz]], 0.17, 0.1, 7, C(0x6f7f45), C(0xa9b96a), 0, 0.15, 2, 3);
    const P: V3 = [ox + miring, H - 0.05, oz];
    for (let i = 0; i < 7; i++) j.pelepah(P, (i / 7) * 6.2832 + r() * 0.5, 1.15 - (i % 3) * 0.45 + r() * 0.1, 1.8 + r() * 0.6, 0.4, 0.9 + (i % 3) * 0.35, SEDANG, i % 3 === 2 ? C(0x9aa850) : MUDA, 0.3, 0.2, 5, 'pisang');
    if (k === 0 && seed % 3 === 0) {
      // tandan pisang dengan jantungnya
      for (let i = 0; i < 4; i++) j.gumpal(ox + miring + 0.32, H - 0.3 - i * 0.14, oz + 0.05, 0.14 - i * 0.012, 0.8, C(0x7f9a3a), C(0xc9c552), seed + i, 0.2, 0);
      j.gumpal(ox + miring + 0.33, H - 0.95, oz + 0.05, 0.09, 1.6, C(0x6b2f4a), C(0x8f3f5c), seed, 0.2, 0);
    }
  }
  tabrak(tanam(b, j, x, z, r() * 6.28), 0.75, 2);
});

/** Pohon rindang. Jenisnya bergantian menurut benih: mangga, ketapang, dan flamboyan. */
export const tree = berpola('tree', 12, (b: Builder, x: number, z: number, seed: number, s: number = 1) => {
  if (basah(b, x, z)) return;
  const r = rng(seed), j = new Jala(), jenis = seed % 4, hue = r() * 0.14 - 0.07, geser = (c: V3): V3 => [c[0] * (1 + hue), c[1], c[2] * (1 - hue)];
  const lean = r() * 0.5 - 0.25, h0 = 2.1 + r() * 0.7;
  j.tabung([[0, -0.1, 0], [0, 0.35, 0], [lean * 0.3, h0 * 0.5, 0], [lean, h0, 0], [lean * 1.3, h0 + 0.9, 0]], 0.46, 0.2, 8, KAYU_GELAP, KAYU);
  /** Dahan dari batang ke pusat sebuah gumpalan tajuk, supaya tidak ada tajuk yang melayang. */
  const dahan = (a: number, d: number, y: number, y0 = h0 * 0.82, tebal = 0.15) => j.tabung([[lean, y0, 0], [lean + Math.cos(a) * d * 0.5, y0 + (y - y0) * 0.55, Math.sin(a) * d * 0.5], [lean + Math.cos(a) * d, y, Math.sin(a) * d]], tebal, tebal * 0.4, 5, KAYU, KAYU);
  if (jenis === 2) {
    // ketapang: tajuk bertingkat seperti payung, batangnya menerus sampai tingkat teratas
    j.tabung([[lean * 1.3, h0 + 0.8, 0], [lean * 1.15, h0 + 2, 0], [lean, h0 + 3.2, 0]], 0.2, 0.07, 6, KAYU, KAYU);
    for (let k = 0; k < 3; k++) {
      const y = h0 + 0.5 + k * 1.25, rad = 2.5 - k * 0.6;
      for (let i = 0; i < 3; i++) { const a = i * 2.09 + k + r(), yy = y + r() * 0.2; dahan(a, rad * 0.45, yy, y - 0.45, 0.11 - k * 0.02); j.gumpal(lean + Math.cos(a) * rad * 0.45, yy, Math.sin(a) * rad * 0.45, rad * 0.62, 0.36, geser(TUA), geser(k === 2 ? MUDA : SEDANG), seed + i + k * 3, 0.5, 1, false, 'gerombol2', 1.3); }
    }
  } else if (jenis === 3) {
    // flamboyan: tajuk lebar dan datar, bunganya jingga di atas
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.5, d = i ? 1.9 : 0, y = h0 + 1.5 + r() * 0.4; if (i) dahan(a, d * 0.85, y - 0.15); j.gumpal(lean + Math.cos(a) * d, y, Math.sin(a) * d, 1.45 + r() * 0.3, 0.44, geser(SEDANG), i % 2 ? C(0xd9622f) : geser(MUDA), seed + i, 0.55, 1, false, 'gerombol2', 1.2); }
  } else {
    // mangga: tajuk bulat padat
    j.gumpal(lean, h0 + 1.9, 0, 1.75, 0.82, geser(TUA), geser(SEDANG), seed, 0.5, 1, false, 'gerombol', 1.15);
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + r() * 0.6, d = 1.25 + r() * 0.3, y = h0 + 1.0 + r() * 1.5; dahan(a, d * 0.8, y - 0.2); j.gumpal(lean + Math.cos(a) * d, y, Math.sin(a) * d, 1.05 + r() * 0.4, 0.78, geser(TUA), geser(i % 2 ? MUDA : SEDANG), seed + i * 7, 0.55, 1, false, 'gerombol', 1.15); }
  }
  tabrak(tanam(b, j, x, z, r() * 6.28, s), 0.45 * s, 2.4 * s);
});

/** Pohon mangga tua di lapangan: tajuk lebar berbuah, dengan satu dahan mendatar ke arah +x (setinggi 3,3 m) untuk menggantung ayunan. Tidak diputar acak. */
export const mangga = berpola('mangga', 3, (b: Builder, x: number, z: number, seed: number) => {
  const r = rng(seed + 5), j = new Jala(), gelap = C(0x2c5a2c), terangi = C(0x6d9440), buah = C(0xe0a52e), buahHijau = C(0x9fae45);
  j.tabung([[0, -0.1, 0], [0.02, 0.4, 0], [-0.08, 1.4, 0.05], [0.05, 2.5, 0], [0, 3.4, 0]], 0.62, 0.34, 10, KAYU_GELAP, KAYU);
  for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.3; j.tabung([[Math.cos(a) * 0.95, -0.12, Math.sin(a) * 0.95], [Math.cos(a) * 0.4, 0.22, Math.sin(a) * 0.4], [0, 0.75, 0]], 0.13, 0.12, 5, KAYU_GELAP, KAYU); }
  j.tabung([[0.05, 2.5, 0], [0.9, 3.12, 0], [2.3, 3.36, 0], [3.3, 3.75, 0.15]], 0.24, 0.09, 7, KAYU, KAYU);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.898 + 0.2, d = 2.2 + r() * 0.5, y = 4.5 + r() * 0.9, cx = Math.cos(a) * d, cz = Math.sin(a) * d;
    j.tabung([[0, 2.7, 0], [cx * 0.45, 3.7, cz * 0.45], [cx * 0.9, y - 0.2, cz * 0.9]], 0.19, 0.06, 5, KAYU, KAYU);
    j.gumpal(cx, y, cz, 1.45 + r() * 0.35, 0.74, gelap, i % 2 ? terangi : SEDANG, seed + i * 3, 0.5, 1, false, 'gerombol', 1.2);
    // buah bergantung di tepi bawah tajuk
    for (let k = 0; k < 4; k++) { const q = a + (r() - 0.5) * 0.9, e = d + 0.3 + r() * 0.8, px = Math.cos(q) * e, pz = Math.sin(q) * e, py = y - 0.95 - r() * 0.3; j.tabung([[px, py + 0.35, pz], [px, py + 0.1, pz]], 0.008, 0.008, 3, KAYU, KAYU, 0.5, 0.5); j.tabung([[px, py + 0.12, pz], [px + 0.01, py + 0.04, pz], [px + 0.02, py - 0.05, pz], [px + 0.03, py - 0.12, pz]], 0.07, 0.035, 6, k % 3 ? buah : buahHijau, k % 3 ? buah : buahHijau, 0.5, 0.5); }
  }
  j.gumpal(0, 5.7, 0, 2, 0.75, gelap, terangi, seed + 40, 0.5, 1, false, 'gerombol', 1.2);
  tabrak(tanam(b, j, x, z), 0.6, 3);
});

export const bamboo = berpola('bamboo', 4, (b: Builder, x: number, z: number, seed: number, tabrakan: boolean = true) => {
  if (basah(b, x, z, 0.85)) return;
  const r = rng(seed), j = new Jala(), hijau = C(0x7f9a45), kuning = C(0xbcc070);
  for (let i = 0; i < 8; i++) {
    const a = r() * 6.28, d = r() * 0.7, H = 6 + r() * 3.5, out = 1.2 + r() * 1.6, bx = Math.cos(a) * d, bz = Math.sin(a) * d, ux = Math.cos(a), uz = Math.sin(a);
    const at = (t: number): V3 => [bx + ux * out * t * t, H * t - 0.6 * t * t * t, bz + uz * out * t * t];
    j.tabung([at(0), at(0.3), at(0.55), at(0.8), at(1)], 0.065, 0.02, 5, hijau, kuning, 0, 0.7, 2, 0.9);
    for (let k = 0; k < 6; k++) {
      // rumpun daun menjuntai dari ruas atas
      const p = at(0.42 + k * 0.11), q = r() * 6.28, w = 0.95 + r() * 0.4, g = 0.5 + k * 0.1;
      for (const o of [0, 1.9]) { const cx = Math.cos(q + o) * w * 0.5, cz = Math.sin(q + o) * w * 0.5, ox = -cz * 0.35, oz = cx * 0.35; j.daun!.bidang([p[0] - cx + ox, p[1] - w, p[2] - cz + oz], [p[0] + cx + ox, p[1] - w, p[2] + cz + oz], [p[0] + cx, p[1] + 0.05, p[2] + cz], [p[0] - cx, p[1] + 0.05, p[2] - cz], 'bambu', MUDA, SEDANG, g, g * 0.6); }
    }
  }
  const m = tanam(b, j, x, z, r() * 6.28);
  if (tabrakan) tabrak(m, 0.7, 4);
});

const BUNGA = [0xe8483f, 0xf6c83c, 0xf08fb0, 0xffffff, 0xb46fd6].map(C);
export const bush = berpola('bush', 60, (b: Builder, x: number, z: number, seed: number) => {
  const r = rng(seed), j = new Jala(), gelap = [TUA, C(0x35602f), C(0x45642c)][seed % 3], muda = [MUDA, C(0x6f9f45), C(0x93a850)][seed % 3];
  if (menghalangi(b, x, z, 0.55)) return;
  for (let i = 0; i < 3; i++) {
    // rumpunnya rapat supaya tidak meluber melewati pagar di sebelahnya
    const px = r() * 0.7 - 0.35, pz = r() * 0.7 - 0.35, rad = 0.3 + r() * 0.26;
    j.gumpal(px, rad * 0.45, pz, rad, 0.8, gelap, muda, seed + i, 0.35, 0, true, 'gerombol', 1.3);
    if (seed % 4 === 0) for (let k = 0; k < 3; k++) { const a = r() * 6.28, e = 0.3 + r() * 0.8, n: V3 = [Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e)]; j.daun!.kartu([px + n[0] * rad, rad * 0.45 + n[1] * rad * 0.85, pz + n[2] * rad], n, 0.5, 0.5, 'bunga', BUNGA[(seed >> 2) % 5], terang(BUNGA[(seed >> 2) % 5], 1.15), 0.4, r() * 6); }
  }
  tanam(b, j, x, z);
});

export const pepaya = berpola('pepaya', 4, (b: Builder, x: number, z: number, seed: number) => {
  if (basah(b, x, z)) return;
  const r = rng(seed), j = new Jala(), H = 2.8 + r() * 1.6, lean = r() * 0.3 - 0.15;
  j.tabung([[0, 0, 0], [lean * 0.4, H * 0.5, 0], [lean, H, 0]], 0.13, 0.08, 7, C(0x7f7a66), C(0xa9a68a), 0, 0.2, 0, 0.5);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.2832 + r() * 0.3, e = 0.7 - (i % 3) * 0.45, L = 0.9 + r() * 0.3, t: V3 = [lean + Math.cos(a) * Math.cos(e) * L, H + Math.sin(e) * L, Math.sin(a) * Math.cos(e) * L];
    j.tabung([[lean, H - 0.05, 0], t], 0.025, 0.018, 4, C(0x93a85c), C(0x93a85c), 0.2, 0.6, 2, 3);
    j.daun!.kartu(t, norm([Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35]), 1.05, 1.05, 'pepaya', SEDANG, MUDA, 0.9, a);
  }
  for (let i = 0; i < 4; i++) j.gumpal(lean + Math.cos(i * 1.6) * 0.14, H - 0.3 - (i % 2) * 0.16, Math.sin(i * 1.6) * 0.14, 0.11, 1.5, C(0x56853a), i === 0 ? C(0xd9963a) : C(0x7fa84a), seed + i, 0.1, 0);
  tabrak(tanam(b, j, x, z, r() * 6.28), 0.2, 3);
});

/** Talas di tepi air: daun lebar berbentuk hati di ujung tangkai. */
export const talas = berpola('talas', 4, (b: Builder, x: number, z: number, seed: number) => {
  const r = rng(seed), j = new Jala();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.2832 + r(), h = 0.4 + r() * 0.5, d = 0.18 + r() * 0.22, t: V3 = [Math.cos(a) * d, h, Math.sin(a) * d], ux = Math.cos(a), uz = Math.sin(a), w = 0.3 + r() * 0.12, l = w * 2.3;
    j.tabung([[0, 0, 0], [t[0] * 0.5, h * 0.6, t[2] * 0.5], t], 0.018, 0.013, 4, C(0x6f8f45), C(0x8fae57), 0, 0.5, 2, 3);
    // daunnya miring ke luar dan sedikit menunduk
    j.daun!.bidang([t[0] - uz * w - ux * 0.08, h + 0.05, t[2] + ux * w - uz * 0.08], [t[0] + uz * w - ux * 0.08, h + 0.05, t[2] - ux * w - uz * 0.08], [t[0] + uz * w + ux * l, h - 0.28, t[2] - ux * w + uz * l], [t[0] - uz * w + ux * l, h - 0.28, t[2] + ux * w + uz * l], 'talas', SEDANG, MUDA, 0.6, 1);
  }
  tanam(b, j, x, z, 0, 0.9 + r() * 0.5);
});

/** Rumpun rumput liar: lembar-lembar tegak yang bersilangan. */
export const rumpun = berpola('rumpun', 6, (b: Builder, x: number, z: number, seed: number, s: number = 1) => {
  if (menghalangi(b, x, z, 0.2)) return;
  const r = rng(seed), j = new Jala();
  for (let i = 0; i < 3; i++) {
    const a = i * 1.05 + r() * 0.5, w = 0.55 + r() * 0.25, h = 0.38 + r() * 0.3, cx = Math.cos(a) * w * 0.5, cz = Math.sin(a) * w * 0.5, lx = -cz * 0.3 * (r() - 0.5), lz = cx * 0.3 * (r() - 0.5);
    j.daun!.bidang([-cx, 0, -cz], [cx, 0, cz], [cx + lx, h, cz + lz], [-cx + lx, h, -cz + lz], 'rumput', PANGKAL, seed % 3 ? MUDA : PUCUK, 0, 0.8);
  }
  tanam(b, j, x, z, r() * 6.28, s);
});

/** Kamboja di makam: dahan gundul bercabang, daun dan bunga putih hanya di ujungnya. */
export const kamboja = berpola('kamboja', 3, (b: Builder, x: number, z: number, seed: number) => {
  const r = rng(seed), j = new Jala(), abu = C(0x8f8577), abu2 = C(0xaca291);
  j.tabung([[0, -0.1, 0], [0.1, 1.1, 0]], 0.2, 0.15, 7, C(0x736a5e), abu);
  const cabang = (p: V3, a: number, L: number, n: number) => {
    const e = 0.75 + r() * 0.3, q: V3 = [p[0] + Math.cos(a) * Math.cos(e) * L, p[1] + Math.sin(e) * L, p[2] + Math.sin(a) * Math.cos(e) * L];
    j.tabung([p, q], 0.07 + n * 0.035, 0.05 + n * 0.02, 5, abu, abu2, 0, 0.1);
    if (n > 0) { cabang(q, a + 0.7 + r() * 0.4, L * 0.78, n - 1); cabang(q, a - 0.7 - r() * 0.4, L * 0.78, n - 1); return; }
    for (let k = 0; k < 6; k++) j.pelepah(q, k * 1.05 + r(), 0.5, 0.6, 0.12, 0.2, TUA, SEDANG, 0.4, 0.15, 2, 'helai');
    j.daun!.kartu([q[0], q[1] + 0.16, q[2]], [0, 1, 0], 0.55, 0.55, 'bunga', C(0xfff6d8), C(0xffffff), 0.4, r() * 6);
  };
  for (let i = 0; i < 3; i++) cabang([0.1, 1.05, 0], i * 2.09 + r(), 0.95, 2);
  tabrak(tanam(b, j, x, z, r() * 6.28), 0.25, 2);
});

/** Beringin tua di pusat desa: batang berpilin, akar gantung, dan tajuk yang menaungi halaman. */
export const beringin = berpola('beringin', 4, (b: Builder, x: number, z: number, seed) => {
  const r = rng(seed), j = new Jala(), kulit = C(0x8c7862), kulit2 = C(0xa3907a), gelap = C(0x244f2b);
  for (let i = 0; i < 6; i++) { const a = i * 1.05, d = i ? 0.7 : 0; j.tabung([[Math.cos(a) * d * 1.7, -0.1, Math.sin(a) * d * 1.7], [Math.cos(a) * d, 1.6, Math.sin(a) * d], [Math.cos(a + 0.5) * d * 0.8, 3.4, Math.sin(a + 0.5) * d * 0.8], [Math.cos(a + 0.9) * d * 1.6, 5, Math.sin(a + 0.9) * d * 1.6]], i ? 0.55 : 0.8, i ? 0.3 : 0.6, 7, kulit, kulit2); }
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4, p: V3 = [Math.cos(a) * 4.6, 6.3 + r(), Math.sin(a) * 4.6]; j.tabung([[Math.cos(a) * 0.8, 4.2, Math.sin(a) * 0.8], [Math.cos(a) * 2.6, 5.6, Math.sin(a) * 2.6], p], 0.32, 0.12, 6, kulit2, kulit2, 0, 0.15); }
  j.gumpal(0, 8.6, 0, 4.4, 0.62, gelap, SEDANG, seed, 0.35, 1, false, 'gerombol', 0.9);
  for (let i = 0; i < 11; i++) { const a = i * 0.571 + r() * 0.3, d = 3.4 + r() * 2.6; j.gumpal(Math.cos(a) * d, 6.6 + r() * 2.2, Math.sin(a) * d, 2.5 + r() * 0.9, 0.62, gelap, i % 3 ? SEDANG : MUDA, seed + i * 5, 0.45, 1, false, 'gerombol', 0.9); }
  // akar gantung
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 1.6 + r() * 4.2, top = 5.4 + r() * 0.8, ujung = d < 3 ? 0 : 1.9 + r() * 1.6; j.tabung([[Math.cos(a) * d, top, Math.sin(a) * d], [Math.cos(a) * d + 0.05, (top + ujung) / 2, Math.sin(a) * d], [Math.cos(a) * d, ujung, Math.sin(a) * d]], 0.035, 0.02, 3, kulit2, C(0x9a8873), 0, ujung ? 0.6 : 0); }
  tabrak(tanam(b, j, x, z), 1.7, 5);
});

/** Serumpun bunga liar di padang. */
export const bunga = berpola('bunga', 10, (b: Builder, x: number, z: number, seed: number) => {
  const r = rng(seed), j = new Jala(), c = BUNGA[seed % 5];
  for (let i = 0; i < 2; i++) { const a = i * 1.57 + r(), cx = Math.cos(a) * 0.3, cz = Math.sin(a) * 0.3; j.daun!.bidang([-cx, 0, -cz], [cx, 0, cz], [cx, 0.3, cz], [-cx, 0.3, -cz], 'rumput', PANGKAL, MUDA, 0, 0.8); }
  for (let i = 0; i < 3; i++) j.daun!.kartu([r() * 0.5 - 0.25, 0.26 + r() * 0.1, r() * 0.5 - 0.25], norm([r() - 0.5, 1.2, r() - 0.5]), 0.3, 0.3, 'bunga', c, terang(c, 1.15), 0.8, r() * 6);
  tanam(b, j, x, z);
});
