import * as THREE from 'three';
import { KANVAS } from '../core/materials';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { Rakit, type Cat } from '../core/rakit';
import { isiMobil } from './isiMobil';

// Bentuk kendaraan. Ukuran dalam meter, depan = +z, kiri (sisi trotoar) = +x.
// Badannya SATU geometri, dan kaca beningnya satu lagi yang hanya digambar dari dekat (lihat kacaKendaraan.ts). `bagian` menandai tulang mana yang menggerakkan titik itu, jadi badan, setang, dan roda bergerak sendiri-sendiri dalam satu perintah gambar.

export type Jenis = 'angkot' | 'keluarga' | 'sedan' | 'motor';
export type V3 = [number, number, number];
export type Sisi = [number, number][];
const halus = THREE.MathUtils.smoothstep, campur = THREE.MathUtils.lerp, jepit = THREE.MathUtils.clamp, PI = Math.PI;
const PELAPIS = new THREE.Color(0xa9a49a), DEBU = new THREE.Color(0xa58a66), KACA0 = new THREE.Color(0x2c434d), KACA1 = new THREE.Color(0x9cc4cf), KARAT0 = new THREE.Color(0x6b3a20), KARAT1 = new THREE.Color(0x9c5a30);
export const HITAM = 0x2a2c31, KROM = 0xccd2d7, KARET = 0x2a2b2f, BESI = 0x8d9298, GELAP = 0x1c1d20;
/** Cat bodi: sedikit lebih gelap ke bawah, dan berdebu tanah di dekat roda. */
const cat = (warna: number, tinggi = 1.3): Cat => { const w = new THREE.Color(warna); return (x, y, z, c) => { const d = 0.52 + 0.14 * Math.sin(z * 5.3 + x * 3) * Math.sin(z * 2.1 + 1); c.copy(w).multiplyScalar(0.88 + 0.12 * Math.min(1, y / tinggi)).lerp(DEBU, d * (1 - halus(y, 0.26, 0.26 + tinggi * 0.58))); }; };
export const tua = (warna: number, k: number) => new THREE.Color(warna).multiplyScalar(k).getHex();

// ---------- tulisan ----------
/** Satu tekstur kecil untuk semua kendaraan: pelat nomor, papan trayek, dan stiker. Sisanya putih, supaya warna titik yang berlaku. */
const LEBAR = 512, SEL = { putih: [470, 470, 30, 30], pelat0: [4, 4, 160, 62], pelat1: [172, 4, 160, 62], pelat2: [340, 4, 160, 62], pelat3: [4, 74, 160, 62], trayek: [172, 74, 330, 84], kaca: [4, 166, 500, 48], doa: [4, 222, 300, 70], lambung: [4, 300, 500, 52], bebek: [4, 360, 240, 60], pelat4: [312, 222, 160, 62], pelat5: [252, 360, 160, 62] } as const;
export type Sel = keyof typeof SEL;
let tekstur: THREE.Texture | null = null;
export function teksturKendaraan() {
  if (tekstur) return tekstur;
  const c = document.createElement('canvas'); c.width = c.height = LEBAR; const g = c.getContext('2d', KANVAS)!; g.fillStyle = '#fff'; g.fillRect(0, 0, LEBAR, LEBAR); g.textAlign = 'center'; g.textBaseline = 'middle';
  const sel = (n: Sel, alas: string, tinta: string, tulis: string, ukuran: number, dy = 0) => { const [x, y, w, h] = SEL[n]; g.fillStyle = alas; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = tinta; g.font = `800 ${ukuran}px "Baloo 2", sans-serif`; g.fillText(tulis, x + w / 2, y + h / 2 + 3 + dy, w - 14); };
  // pelat hitam huruf putih, masa berlakunya di baris bawah
  ['AA 2103 KB', 'AA 1987 SM', 'AA 4417 DK', 'AA 6032 BE', 'AA 3390 GN', 'AA 5508 TR'].forEach((t, i) => { const n = `pelat${i}` as Sel, [x, y, w, h] = SEL[n]; sel(n, '#17181c', '#f4f3ec', t, 37, -7); g.font = '800 17px "Baloo 2", sans-serif'; g.fillText('08 . 07', x + w / 2, y + h - 9); g.strokeStyle = '#f4f3ec'; g.lineWidth = 2; g.strokeRect(x + 3, y + 3, w - 6, h - 6); });
  sel('trayek', '#fbf7ea', '#1d3f86', '', 10); { const [x, y, w, h] = SEL.trayek; g.fillStyle = '#d8322c'; g.fillRect(x, y, 92, h); g.fillStyle = '#fff'; g.font = '800 72px "Baloo 2", sans-serif'; g.fillText('03', x + 46, y + h / 2 + 6); g.fillStyle = '#1d3f86'; g.font = '800 38px "Baloo 2", sans-serif'; g.fillText('KAMPUNG', x + 92 + (w - 92) / 2, y + 25); g.fillText('PASAR', x + 92 + (w - 92) / 2, y + 62); }
  sel('kaca', '#d8322c', '#fff6d8', 'SUKAMAJU  JAYA', 44); sel('doa', '#f0c63a', '#b3261e', 'Doa Ibu', 60); sel('lambung', '#f0c63a', '#1d3f86', 'KAMPUNG  -  PASAR SUKAMAJU', 40); sel('bebek', '#f4efe2', '#23262b', 'BEBEK 110', 46);
  tekstur = new THREE.CanvasTexture(c); tekstur.colorSpace = THREE.SRGBColorSpace; tekstur.anisotropy = 4; return tekstur;
}
const uvSel = (n: Sel, u: number, v: number): [number, number] => { const [x, y, w, h] = SEL[n]; return [(x + u * w) / LEBAR, 1 - (y + (1 - v) * h) / LEBAR]; };
const PUTIH = uvSel('putih', 0.5, 0.5);

// ---------- perakit ----------
/** Permukaan dari kisi (n + 1) x (m + 1) titik dengan normal halus. `luar` = arah hadapnya; tanpa itu dianggap benda pejal dan mukanya menghadap keluar. */
export function kisi(n: number, m: number, titik: (i: number, k: number) => V3, luar?: V3, lewati?: (i: number, k: number) => boolean, bolong?: { lubang: Lubang[]; /** Letak titiknya sebelum dibengkokkan. */ pra: (i: number, k: number) => V3 }) {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) pos.push(...titik(i, k));
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { if (lewati?.(i, k)) continue; const a = i * (m + 1) + k, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  if (bolong) { const pra: number[] = []; for (let i = 0; i <= n; i++) for (let k = 0; k <= m; k++) pra.push(...bolong.pra(i, k)); g = lubangi(pos, pra, idx, bolong.lubang); }
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, d = g.index!.array, isi: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3(), arah = new THREE.Vector3(); let tanda = 0;
  if (luar) arah.set(...luar); else { for (let i = 0; i < p.count; i++) q.add(a.fromBufferAttribute(p, i)); q.divideScalar(p.count); }
  for (let i = 0; i < d.length; i += 3) {
    if (d[i] === d[i + 1] || d[i + 1] === d[i + 2] || d[i] === d[i + 2]) continue; // segitiga gepeng di ujung yang meruncing
    a.fromBufferAttribute(p, d[i]).sub(q); b.fromBufferAttribute(p, d[i + 1]).sub(q); c.fromBufferAttribute(p, d[i + 2]).sub(q); isi.push(d[i], d[i + 1], d[i + 2]);
    tanda += luar ? b.sub(a).cross(c.sub(a)).dot(arah) : b.cross(c).dot(a);
  }
  if (tanda < 0) isi.reverse(); g.setIndex(isi); g.computeVertexNormals(); return g;
}
/** Lubang di sebuah permukaan: segi banyak cembung di bidang (z, y) sisi samping atau (x, y) ujung, sebelum dibengkokkan. `batas` = sejauh apa dari tengah permukaan yang dilubangi. */
export interface Lubang { poli: Sisi; sumbu: 'samping' | 'ujung'; s: number; batas: number }
/** Potong segitiga yang masuk ke lubang. Titik barunya dihitung di garis lurus antara dua titik lama, jadi tidak ada celah di sebelahnya. */
function lubangi(pos: number[], pra: number[], idx: number[], lubang: Lubang[]) {
  type T = [number, number, number, number, number, number]; const out: number[] = [], di = (i: number): T => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], pra[i * 3], pra[i * 3 + 1], pra[i * 3 + 2]];
  for (let i = 0; i < idx.length; i += 3) {
    let isi: T[][] = [[di(idx[i]), di(idx[i + 1]), di(idx[i + 2])]];
    for (const { poli, sumbu, s, batas } of lubang) {
      const a = sumbu === 'samping' ? 5 : 3, b = sumbu === 'samping' ? 3 : 5, luas = poli.reduce((j, p, k) => { const q = poli[(k + 1) % poli.length]; return j + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1, baru: T[][] = [];
      for (const t of isi) {
        if (Math.min(...t.map((v) => v[b] * s)) < batas) { baru.push(t); continue; }
        let sisa = t; const potongan: T[][] = [];
        for (let k = 0; k < poli.length && sisa.length; k++) {
          const p = poli[k], q = poli[(k + 1) % poli.length], jarak = (v: T) => luas * ((q[0] - p[0]) * (v[4] - p[1]) - (q[1] - p[1]) * (v[a] - p[0])), dalam: T[] = [], luar: T[] = [];
          sisa.forEach((v, j) => { const w = sisa[(j + 1) % sisa.length], d = jarak(v), e = jarak(w); if (d >= 0) dalam.push(v); if (d <= 0) luar.push(v); if (d * e < 0) { const c = d / (d - e), m = v.map((x, h) => x + (w[h] - x) * c) as T; dalam.push(m); luar.push(m); } });
          if (luar.length > 2) potongan.push(luar); sisa = dalam.length > 2 ? dalam : [];
        }
        if (sisa.length) baru.push(...potongan); else baru.push(t);
      }
      isi = baru;
    }
    for (const t of isi) for (let k = 1; k < t.length - 1; k++) out.push(...t[0].slice(0, 3), ...t[k].slice(0, 3), ...t[k + 1].slice(0, 3));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); g.setIndex(Array.from({ length: out.length / 3 }, (_, i) => i)); return g;
}
/** Garis keliling persegi bersudut bulat di bidang (a, b). `rusuk` = jumlah potongan sisi mendatar dan tegaknya, supaya bisa ikut melengkung. */
export function keliling(a0: number, a1: number, b0: number, b1: number, sudut: number, rusuk: [number, number] = [1, 1], nc = 4): Sisi {
  const out: Sisi = []; [[a1 - sudut, b0 + sudut], [a1 - sudut, b1 - sudut], [a0 + sudut, b1 - sudut], [a0 + sudut, b0 + sudut]].forEach(([x, y], i, p) => {
    const mulai = (i - 1) * (PI / 2), q = p[(i + 1) % 4], n = rusuk[i % 2 ? 0 : 1], akhir = i * (PI / 2), dari: [number, number] = [x + Math.cos(akhir) * sudut, y + Math.sin(akhir) * sudut], ke = [q[0] + Math.cos(akhir) * sudut, q[1] + Math.sin(akhir) * sudut];
    for (let k = 0; k <= nc; k++) { const a = mulai + ((PI / 2) * k) / nc; out.push([x + Math.cos(a) * sudut, y + Math.sin(a) * sudut]); } for (let k = 1; k < n; k++) out.push([campur(dari[0], ke[0], k / n), campur(dari[1], ke[1], k / n)]);
  }); return out;
}
/** Titik di tepi persegi tumpul: `n` 2 = lonjong, makin besar makin kotak. */
const tumpul = (a: number, n: number): [number, number] => { const c = Math.cos(a), s = Math.sin(a), e = 2 / n; return [Math.sign(c) * Math.abs(c) ** e, Math.sign(s) * Math.abs(s) ** e]; };
export type Muka = (a: number, b: number, h: number) => V3;

/** Hanya dari jauh, selalu, atau hanya dari dekat. */
export const LAPIS = { jauh: 0, tetap: 1, dekat: 2 } as const;
export class Bodi extends Rakit {
  bagian = 0; /** Lapisan yang sedang diisi. */ lapis: 0 | 1 | 2 = LAPIS.tetap; /** Beningnya kaca yang sedang diisi, 0 = hilang dari dekat. Kosong = bukan kaca. */ alfa: number | null = null; private potong: THREE.BufferGeometry[] = []; private per: number[] = [];
  override tambah(geo: THREE.BufferGeometry, warna: Cat, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
    const g = new THREE.BufferGeometry(), n = geo.attributes.position.count, e = this.alfa === null ? 3 : 4, w = new Float32Array(n * e).fill(this.alfa ?? 1), c = new THREE.Color(typeof warna === 'number' ? warna : 0);
    g.setAttribute('position', geo.attributes.position.clone()); g.setAttribute('normal', geo.attributes.normal.clone()); g.setIndex(geo.index ? geo.index.clone() : Array.from({ length: n }, (_, i) => i));
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    const q = g.attributes.position; for (let i = 0; i < n; i++) { if (typeof warna === 'function') warna(q.getX(i), q.getY(i), q.getZ(i), c); c.toArray(w, i * e); }
    g.setAttribute('color', new THREE.BufferAttribute(w, e)); g.setAttribute('uv', geo.name === 'tulisan' ? geo.attributes.uv.clone() : new THREE.BufferAttribute(new Float32Array(n * 2).map((_, i) => PUTIH[i % 2]), 2));
    g.setAttribute('bagian', new THREE.BufferAttribute(new Float32Array(n).fill(this.bagian), 1)); this.potong.push(g); this.per.push(this.lapis);
  }
  override bola(rad: number, x: number, y: number, z: number, warna: Cat, s: V3 = [1, 1, 1], r: V3 = [0, 0, 0], halusnya = 8) { this.tambah(new THREE.SphereGeometry(rad, halusnya, Math.ceil(halusnya * 0.7)), warna, [x, y, z], r, s); }
  override ruas(a: V3, c: V3, r: number, warna: Cat, seg = 6) { const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); this.tambah(new THREE.CapsuleGeometry(r, L, 1, seg), warna, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], [e.x, e.y, e.z]); }
  silinder(r1: number, r2: number, t: number, p: V3, warna: Cat, r: V3 = [0, 0, 0], seg = 12) { this.tambah(new THREE.CylinderGeometry(r1, r2, t, seg), warna, p, r); }
  pipa(titik: V3[], tebal: number, warna: Cat, n = 12, seg = 6) { this.tambah(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(titik.map((p) => new THREE.Vector3(...p))), n, tebal, seg), warna); }
  /** Bantal tumpul di atas sebuah muka: lampu, gagang, spion. Setengah lebar `la`, setengah tinggi `lb`, menonjol setebal `t`. */
  bantal(f: Muka, la: number, lb: number, t: number, warna: Cat, luar: V3, { n = 4, seg = 14, rata = 0.5, alas = 0.02 } = {}) {
    const cincin: [number, number][] = t < 0.002 ? [[1, 0], [0, 0]] : t < 0.013 ? [[1, -alas], [0.97, 0.6], [0.8, 1], [0, 1.04]] : [[1, -alas], [0.98, 0.4], [Math.max(0.86, rata), 0.78], [rata * 0.99, 1], [0, 1.04]];
    this.tambah(kisi(cincin.length - 1, seg, (i, k) => { const [q, h] = cincin[i], [a, b] = tumpul((k / seg) * PI * 2, n); return f(a * la * q, b * lb * q, h < 0 ? h : h * t); }, luar), warna);
  }
  /** Lembaran di atas sebuah muka, dari a0 ke a1 dan dari b0(a) ke b1(a), setebal `off` dengan tepi menutup ke dalam. */
  lembar(f: Muka, a0: number, a1: number, b0: number | ((a: number) => number), b1: number | ((a: number) => number), off: number, warna: Cat, luar: V3, n = 4, m = 2, tepi = off > 0.02, lubang?: Sisi) {
    const di = (b: number | ((a: number) => number), a: number) => (typeof b === 'number' ? b : b(a)), e = tepi ? 1 : 0;
    this.tambah(kisi(n + 2 * e, m + 2 * e, (i, k) => { const u = jepit((i - e) / n, 0, 1), v = jepit((k - e) / m, 0, 1), a = campur(a0, a1, u), dalam = e && (i === 0 || k === 0 || i === n + 2 || k === m + 2); return f(a, campur(di(b0, a), di(b1, a), v), dalam ? -0.01 : off); }, luar, undefined, lubang && { lubang: [{ poli: lubang, sumbu: 'samping', s: 1, batas: 0 }], pra: (i, k) => { const u = jepit((i - e) / n, 0, 1), v = jepit((k - e) / m, 0, 1), a = campur(a0, a1, u); return [0, campur(di(b0, a), di(b1, a), v), a]; } }), warna);
  }
  /** Kaca atau panel bersudut bulat. `serong` menggeser sisi atasnya. */
  panel(f: Muka, a0: number, a1: number, b0: number, b1: number, sudut: number, off: number, warna: Cat, luar: V3, { n = 6, m = 2, serong = 0 } = {}) {
    const t = [0, 0.1, 0.35, 1], b = [...t.map((q) => b0 + q * sudut), ...Array.from({ length: m - 1 }, (_, i) => campur(b0 + sudut, b1 - sudut, (i + 1) / m)), ...t.map((q) => b1 - q * sudut).reverse()];
    this.tambah(kisi(n, b.length - 1, (i, k) => { const d = Math.min(b[k] - b0, b1 - b[k], sudut), s = sudut - Math.sqrt(Math.max(0, sudut * sudut - (sudut - d) ** 2)), g = (serong * (b[k] - b0)) / (b1 - b0); return f(campur(a0 + s, a1 - s, i / n) + g, b[k], off); }, luar), warna);
  }
  /** Tulisan dari tekstur. `f(u, v)`: u ke kanan dan v ke atas dilihat dari luar. */
  tulisan(sel: Sel, f: (u: number, v: number) => V3, n = 1) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = []; for (let i = 0; i <= n; i++) for (let k = 0; k <= 1; k++) { pos.push(...f(i / n, k)); uv.push(...uvSel(sel, i / n, k)); }
    for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 2, i * 2 + 3, i * 2 + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.name = 'tulisan'; this.tambah(g, 0xffffff);
  }
  /** Lampu depan: pelek krom, pemantul cekung, bohlam, dan kaca. `dasar` = tinggi pemantul di atas mukanya, `H` = tinggi pelek. Kacanya di `bening`; dari jauh diganti kaca susu. */
  lampuKaca(bening: Bodi, f: Muka, la: number, lb: number, luar: V3, { dasar = 0.004, H = 0.034, n = 2.2, seg = 20 } = {}) {
    const ring = (isi: [number, number][], w: Cat) => this.tambah(kisi(isi.length - 1, seg, (i, k) => { const [q, h] = isi[i], [a, b] = tumpul((k / seg) * PI * 2, n); return f(a * la * q, b * lb * q, h); }, luar), w), R = 0.86, [cx, cy, cz] = f(0, 0, H), pantul: Cat = (x, y, z, q) => { q.set(0x8f9aa1).lerp(new THREE.Color(0xf2f5f4), halus(Math.hypot(x - cx, y - cy, z - cz) / Math.max(la, lb), 0.15, 0.85)); };
    ring([[1.02, dasar - 0.03], [1.02, H * 0.6], [0.97, H], [R + 0.02, H], [R, H - 0.004]], KROM); ring([[R, H - 0.004], [0.62, campur(dasar, H, 0.45)], [0.3, dasar + 0.002], [0, dasar]], pantul);
    this.bantal((x, y, h) => f(x, y, dasar + h), la * 0.2, la * 0.2, Math.max(0.012, (H - dasar) * 0.7), 0xffedb0, luar, { n: 2, seg: 8, rata: 0.6 });
    for (const b of [this, bening]) { b.lapis = b === this ? LAPIS.jauh : LAPIS.tetap; b.bagian = this.bagian; if (b === bening) b.alfa = 0.2; b.bantal((x, y, h) => f(x, y, H - 0.004 + h), la * (R + 0.01), lb * (R + 0.01), 0.018, 0xfbf6df, luar, { n, seg, rata: 0.45, alas: 0 }); if (b === bening) b.alfa = 0.75; b.lembar((x, y, h) => f(x, y, H + 0.017 + h), -la * 0.5, -la * 0.12, (x) => lb * (0.3 + 0.12 * (x / la)), (x) => lb * (0.42 + 0.2 * (x / la)), 0, 0xffffff, luar, 2, 1); }
    this.lapis = LAPIS.tetap;
  }
  /** Badan melonjong sepanjang garis [z, y, setengah lebar, setengah tinggi]; kedua ujungnya membulat. */
  lonjong(garis: [number, number, number, number][], warna: Cat, { x = 0, n = 2.6, ruas = 8, seg = 10, ujung = 0.7 } = {}) {
    const p = new THREE.CatmullRomCurve3(garis.map(([z, y]) => new THREE.Vector3(0, y, z))), q = new THREE.CatmullRomCurve3(garis.map(([, , a, b]) => new THREE.Vector3(a, b, 0))), v = new THREE.Vector3(), t = new THREE.Vector3(), w = new THREE.Vector3();
    const cincin: [number, number, number][] = [[0, 0, -1], [0, 0.74, -0.68], ...Array.from({ length: ruas + 1 }, (_, i): [number, number, number] => [i / ruas, 1, 0]), [1, 0.74, 0.68], [1, 0, 1]];
    this.tambah(kisi(cincin.length - 1, seg, (i, k) => { const [u, s, maju] = cincin[i]; p.getPoint(u, v); p.getTangent(u, t); q.getPoint(u, w); const [a, b] = tumpul((k / seg) * PI * 2, n), e = maju * Math.min(w.x, w.y) * ujung; return [x + a * w.x * s, v.y + t.z * b * w.y * s + t.y * e, v.z - t.y * b * w.y * s + t.z * e]; }), warna);
  }
  /** Bercak karat bertepi tak rata. */
  karat(f: Muka, a: number, b: number, jari: number, luar: V3) {
    const n = 9; this.tambah(kisi(2, n, (i, k) => { const q = ((k % n) / n) * PI * 2, r = (jari * i * (0.72 + 0.28 * Math.sin((k % n) * 2.7 + a * 31))) / 2; return f(a + Math.cos(q) * r * 1.5, b + Math.sin(q) * r, 0.006); }, luar), (x, y, z, c) => { c.lerpColors(KARAT0, KARAT1, 0.5 + 0.5 * Math.sin(x * 90 + y * 70 + z * 80)); });
  }
  /** Bingkai karet di antara dua garis keliling, berbibir ke dalam sampai `dalam` supaya tebal dindingnya tertutup. */
  bingkai(f: Muka, luarnya: Sisi, dalamnya: Sisi, luar: V3, { h = 0, dalam = 0.05 } = {}) {
    const n = luarnya.length, lapis: [Sisi, number][] = [[luarnya, -0.012], [luarnya, 0.008], [dalamnya, 0.012], [dalamnya, -dalam]];
    this.tambah(kisi(3, n, (i, k) => { const [g, t] = lapis[i], [a, b] = g[k % n]; return f(a, b, h + t); }, luar), HITAM);
  }
  /** Lapisan jauh ada di depan indeksnya dan lapisan dekat di belakang, jadi cukup menggeser rentang yang digambar. `rentang` = [awal, jumlah]. */
  override jadi() {
    const urut = this.potong.map((_, i) => i).sort((a, b) => this.per[a] - this.per[b]), g = mergeGeometries(urut.map((i) => this.potong[i])), n = [0, 0, 0]; this.potong.forEach((q, i) => (n[this.per[i]] += q.index!.count));
    g.userData.rentang = { jauh: [0, n[0] + n[1]], dekat: [n[0], n[1] + n[2]] } satisfies Rentang; return g;
  }
}

export interface Rentang { jauh: [number, number]; dekat: [number, number]; /** Diisi kacaKendaraan.ts. */ ringan?: [number, number][] }
/** Badan kendaraan dan kacanya. */
export interface Bentuk { geo: THREE.BufferGeometry; kaca: THREE.BufferGeometry }

// ---------- mobil ----------
/** Satu mobil. Badannya kotak bertepi bulat yang lalu dibengkokkan oleh bengkok(): atap meramping, kaca depan rebah, hidung melengkung. Semua tempelan ikut dibengkokkan, jadi selalu pas. */
export interface Mobil {
  /** Setengah lebar, ujung belakang dan depan, tinggi kolong, garis bawah kaca, dan atap. */
  w: number; z: [number, number]; dasar: number; sabuk: number; atap: number;
  /** Garis atas badan bawah: kap mesin dan bagasi. */
  kap: Sisi; kabin: [number, number]; rebah: [number, number]; ramping: number; roda: [number, number]; r: number;
  /** Kaca samping: [z belakang, z depan], dan letak celah pintu serta gagangnya. */
  kaca: [number, number][]; pintu: number[]; gagang: number[]; lampu: V3; ekor: V3; bemper: number; pelat: Sel;
}
export const MOBIL: Record<'angkot' | 'keluarga' | 'sedan', Mobil> = {
  angkot: { w: 0.8, z: [-1.93, 1.95], dasar: 0.36, sabuk: 1.06, atap: 1.93, kap: [[-2, 1.08], [1.38, 1.08], [1.98, 0.94]], kabin: [-1.89, 1.6], rebah: [0.09, 0.62], ramping: 0.12, roda: [1.18, -1.22], r: 0.31, kaca: [[0.56, 1.4], [-0.44, 0.44], [-1.72, -0.56]], pintu: [0.5, 1.42], gagang: [0.62], lampu: [0.56, 0.76, 0.13], ekor: [0.68, 0.84, 0.16], bemper: 0.45, pelat: 'pelat0' },
  keluarga: { w: 0.83, z: [-2.12, 2.14], dasar: 0.38, sabuk: 1.05, atap: 1.79, kap: [[-2.2, 1.07], [0.8, 1.07], [1.5, 1.02], [2.2, 0.9]], kabin: [-2.06, 1.04], rebah: [0.16, 0.74], ramping: 0.14, roda: [1.38, -1.28], r: 0.33, kaca: [[-0.16, 0.86], [-1.02, -0.26], [-1.9, -1.12]], pintu: [0.88, -0.21, -1.07], gagang: [-0.08, -0.94], lampu: [0.58, 0.79, 0.12], ekor: [0.7, 0.92, 0.17], bemper: 0.49, pelat: 'pelat1' },
  sedan: { w: 0.82, z: [-2.1, 2.1], dasar: 0.35, sabuk: 0.92, atap: 1.45, kap: [[-2.2, 0.9], [-1.4, 0.95], [0.7, 0.94], [1.5, 0.88], [2.2, 0.76]], kabin: [-1.56, 0.98], rebah: [0.56, 0.84], ramping: 0.17, roda: [1.3, -1.28], r: 0.31, kaca: [[-0.26, 0.8], [-1.36, -0.36]], pintu: [0.74, -0.31, -1.08], gagang: [-0.18, -0.96], lampu: [0.56, 0.68, 0.1], ekor: [0.6, 0.78, 0.1], bemper: 0.43, pelat: 'pelat2' },
};
/** Garis melandai lewat titik [z, y]. */
const landai = (p: Sisi, z: number) => { let i = 1; while (i < p.length - 1 && p[i][0] < z) i++; const t = jepit((z - p[i - 1][0]) / (p[i][0] - p[i - 1][0]), 0, 1); return campur(p[i - 1][1], p[i][1], t); };
const TEPI_RODA = 0.055;

export function bentukMobil(jenis: keyof typeof MOBIL, warna: number, sopir = true): Bentuk {
  const m = MOBIL[jenis], r = new Bodi(), bening = new Bodi(), c = cat(warna), angkot = jenis === 'angkot', [z0, z1] = m.z, [k0, k1] = m.kabin, tengah = (z0 + z1) / 2, L = (z1 - z0) / 2, T = m.atap - m.sabuk; r.bagian = 1;
  const bengkok = (x: number, y: number, z: number): V3 => { const q = jepit((z - tengah) / L, -1, 1); return [x * (1 - 0.07 * Math.abs(q) ** 3) * (1 - 0.32 * Math.max(0, 0.66 - y) ** 2 - 0.12 * Math.max(0, y - 0.7) ** 2), y, z - Math.sign(q) * halus(Math.abs(q), 0.5, 1) * 0.1 * (x / m.w) ** 2]; };
  const bengkokKabin = (x: number, y: number, z: number): V3 => { const h = Math.max(0, (y - m.sabuk) / T), f = jepit((z - k0) / (k1 - k0), 0, 1), n = f * 2 - 1, q = (z - tengah) / L; return [x * (1 - m.ramping * h ** 1.25) * (1 - 0.07 * Math.abs(q) ** 3), y, z + campur(m.rebah[0] * h ** 1.2, -m.rebah[1] * h ** 1.12, f) - Math.sign(n) * halus(Math.abs(n), 0.5, 1) * 0.09 * (x / m.w) ** 2]; };
  // lubang roda
  const R = m.r + TEPI_RODA, bawah = (z: number) => Math.max(m.dasar, ...m.roda.map((q) => (Math.abs(z - q) < R ? m.r + Math.sqrt(R * R - (z - q) ** 2) : 0))), a0 = Math.asin((m.dasar - m.r) / R), busur = m.roda.flatMap((q) => Array.from({ length: 13 }, (_, i) => q + Math.cos(a0 + ((PI - 2 * a0) * i) / 12) * R));
  const PINTU = [-0.46, 0.42], kosong = (za: number, zb: number) => angkot && (za + zb) / 2 > PINTU[0] && (za + zb) / 2 < PINTU[1];
  /** Kotak bertepi bulat dari ujung ke ujung, separuh kiri dan separuh kanan. */
  const cangkang = (w: number, za: number, zb: number, atas: (z: number) => number, alas: (z: number) => number, ujung: number, sudut: number, mahkota: number, isi: number[], f: (x: number, y: number, z: number) => V3, warnanya: Cat, lewati: (s: number, za: number, zb: number, k: number) => boolean, lubang: Lubang[] = [], balik = 1) => {
    const nS = 6, nC = 4, nT = 4, cincin: [number, number, number][] = [[za, ujung, 0], [za, ujung, 0.5]];
    for (let i = 4; i >= 0; i--) { const a = (i / 4) * (PI / 2); cincin.push([za + ujung * (1 - Math.sin(a)), ujung * (1 - Math.cos(a)), 1]); }
    for (const z of [...isi].sort((a, b) => a - b)) if (z > cincin[cincin.length - 1][0] + 0.012 && z < zb - ujung - 0.012) cincin.push([z, 0, 1]);
    for (let i = 0; i <= 4; i++) { const a = (i / 4) * (PI / 2); cincin.push([zb - ujung * (1 - Math.sin(a)), ujung * (1 - Math.cos(a)), 1]); } cincin.push([zb, ujung, 0.5], [zb, ujung, 0]);
    for (const s of [1, -1]) { const pra = (i: number, k: number): V3 => {
      const [z, e, kx] = cincin[i], lebar = w - e, y1 = atas(z) - e, y0 = Math.min(alas(z) + e * 0.5, y1 - 0.05), q = Math.min(sudut, (y1 - y0) * 0.45); let x = lebar, y = 0;
      if (k <= nS) y = campur(y0, y1 - mahkota - q, k / nS); else if (k <= nS + nC) { const a = ((k - nS) / nC) * (PI / 2); x = lebar - q + q * Math.cos(a); y = y1 - mahkota - q + q * Math.sin(a); } else { const t = 1 - (k - nS - nC) / nT; x = (lebar - q) * t; y = y1 - mahkota * t * t; }
      return [x * kx * s, y, z];
    }; r.tambah(kisi(cincin.length - 1, nS + nC + nT, (i, k) => f(...pra(i, k)), [s * balik, balik, 0], (i, k) => lewati(s, cincin[i][0], cincin[i + 1][0], k), lubang.length ? { lubang, pra } : undefined), warnanya); }
  };
  /** Ujung belakang dan depan ruang di dalam kabin; di luarnya tertutup dasbor dan papan belakang. */
  const RUANG: [number, number] = [k0 + 0.31, k1 - 0.33], rapat = (a: number, b: number, d: number) => Array.from({ length: Math.ceil((b - a) / d) }, (_, i) => a + i * d);
  const badan = (lewati: (s: number, a: number, b: number, k: number) => boolean) => cangkang(m.w, z0, z1, (z) => landai(m.kap, z) + 0.02, bawah, 0.2, 0.1, 0.05, [...busur, ...rapat(z0, z1, 0.34), ...PINTU, ...RUANG], bengkok, c, lewati);
  /** Tutup di bawah kabin. Dari dekat dibuka supaya ruangnya kelihatan. */ const tutup = (a: number, b: number, k: number) => k >= 10 && a > RUANG[0] - 0.01 && b < RUANG[1] + 0.01;
  badan((s, a, b, k) => tutup(a, b, k) || (kosong(a, b) && s > 0 && k >= 1)); if (!angkot) { r.lapis = LAPIS.jauh; badan((_s, a, b, k) => !tutup(a, b, k)); r.lapis = LAPIS.tetap; }
  /** Garis atap melengkung dari kaca depan ke belakang. */
  const puncak = (z: number) => m.atap + 0.02 - 0.075 * Math.abs((z - (k0 + k1) / 2 - 0.1) / ((k1 - k0) / 2)) ** 2.2, wk = m.w - 0.035, /** Tepi bawah kabin. Di depan dan belakang lebih rendah supaya masuk ke kap, tidak menyisakan celah. */ kaki = (z: number) => m.sabuk - 0.03 - 0.11 * halus(Math.max(z - k1, k0 - z), -0.17, 0);
  // muka untuk menempelkan sesuatu: samping badan, samping kabin, dan ujung-ujungnya
  const sisi = (s: number): Muka => (z, y, h) => bengkok(s * (m.w + h), y, z), sisiKabin = (s: number): Muka => (z, y, h) => bengkokKabin(s * (wk + h), y, z), ujung = (s: number): Muka => (x, y, h) => bengkok(x, y, (s > 0 ? z1 : z0) + s * h), ujungKabin = (s: number): Muka => (x, y, h) => bengkokKabin(x, y, (s > 0 ? k1 : k0) + s * h);

  // jendela: badannya berlubang, dibingkai karet hitam. Kacanya dua: gelap untuk dilihat dari jauh, dan bening untuk dari dekat
  const kaca: Cat = (_x, y, z, q) => { q.copy(KACA0).lerp(KACA1, halus(y + z * 0.05, m.sabuk - 0.1, m.atap + 0.05)); }, terang = new THREE.Color(0xe2f1f3), kilau: Cat = (_x, y, _z, q) => { q.copy(KACA1).lerp(terang, halus(y, m.sabuk, m.atap)); }, y0 = m.sabuk + 0.06, y1 = m.atap - 0.15, lubang: Lubang[] = [];
  const keduanya = (alfa: number, buat: (b: Bodi) => void) => { r.lapis = LAPIS.jauh; buat(r); r.lapis = LAPIS.tetap; bening.bagian = 1; bening.alfa = alfa; buat(bening); };
  /** `h` = menonjolnya bingkai dari badan, `tebal` = lebar karetnya. */
  const jendela = (f: Muka, sumbu: Lubang['sumbu'], s: number, a: number, b: number, bawahnya: number, atasnya: number, { garis = true, h = 0, tebal = 0.024, lain }: { garis?: boolean; h?: number; tebal?: number; lain?: () => void } = {}) => {
    const ujungnya = sumbu === 'ujung', luar: V3 = ujungnya ? [0, 0.4, s] : [s, 0.2, 0], rusuk: [number, number] = ujungnya ? [6, 2] : [2, 2], batas = ujungnya ? (s > 0 ? k1 : -k0) - 0.3 : m.w * 0.55, sudut = 0.075, t = tebal, muka: Muka = (p, q, d) => f(p, q, h + d);
    r.bingkai(muka, keliling(a, b, bawahnya, atasnya, sudut, rusuk), keliling(a + t, b - t, bawahnya + t, atasnya - t, sudut - 0.015, rusuk), luar, { dalam: 0.06 + h });
    lubang.push({ poli: keliling(a + t / 2, b - t / 2, bawahnya + t / 2, atasnya - t / 2, sudut - 0.008, [1, 1], 3), sumbu, s, batas });
    keduanya(0.24, (p) => p.panel(muka, a + t - 0.006, b - t + 0.006, bawahnya + t - 0.006, atasnya - t + 0.006, sudut - 0.013, 0, kaca, luar)); lain?.();
    if (garis && b - a > 0.4) keduanya(0.2, (p) => { const l = (b - a) * 0.09, g = (atasnya - bawahnya) * 0.4, u = a + (b - a) * 0.34; p.panel(muka, u, u + l * 1.6, bawahnya + 0.05, atasnya - 0.05, 0.02, 0.008, kilau, luar, { n: 1, m: 3, serong: g }); p.panel(muka, u + l * 2.2, u + l * 2.8, bawahnya + 0.05, atasnya - 0.05, 0.02, 0.008, kilau, luar, { n: 1, m: 3, serong: g }); });
  };
  // bayangan sopir dan sandaran kursi di balik kaca depan, hanya sampai yang sungguhan mulai terlihat
  const siluet = () => { const f = ujungKabin(1), redup = (w: number, k: number) => new THREE.Color(w).lerp(KACA0, k).getHex(), dasar = y0 + 0.03; for (const s of [-1, 1]) keduanya(0, (p) => p.panel((x, y, h) => f(x + s * 0.36, y, h), -0.13, 0.13, dasar, dasar + T * 0.42, 0.05, 0.002, redup(0x15242b, 0.4), [0, 0.4, 1], { n: 2 })); if (sopir) keduanya(0, (p) => { p.panel((x, y, h) => f(x - 0.36, y, h), -0.17, 0.17, dasar, dasar + T * 0.2, 0.07, 0.0035, redup(0x5f83b8, 0.45), [0, 0.4, 1], { n: 2 }); p.bantal((x, y, h) => f(x - 0.36, dasar + T * 0.33 + y, 0.004 + h), 0.09, T * 0.13, 0.001, redup(0xc98d63, 0.4), [0, 0.4, 1], { n: 2.3, seg: 14, alas: 0 }); p.bantal((x, y, h) => f(x - 0.36, dasar + T * 0.415 + y, 0.0055 + h), 0.092, T * 0.055, 0.001, redup(0x2c211d, 0.3), [0, 0.4, 1], { n: 2.6, seg: 14, alas: 0 }); }); };
  { const lx = wk - 0.1; jendela(ujungKabin(1), 'ujung', 1, -lx, lx, y0 - 0.02, y1 + 0.02, { tebal: 0.04, lain: siluet }); jendela(ujungKabin(-1), 'ujung', -1, -lx + 0.02, lx - 0.02, y0 + (jenis === 'sedan' ? 0 : 0.05), y1, { tebal: 0.035 }); }
  for (const s of [1, -1]) for (const [a, b] of m.kaca) if (!(angkot && s > 0 && a < 0.4)) jendela(sisiKabin(s), 'samping', s, a, b, y0, y1);
  // kaca di daun pintu geser yang terbuka, dan kaca kecil di belakangnya
  const d0 = PINTU[0] - 0.86, d1 = PINTU[0] - 0.02; if (angkot) { jendela(sisiKabin(1), 'samping', 1, d0 + 0.09, d1 - 0.09, y0 + 0.01, y1 - 0.01, { garis: false, h: 0.075 }); jendela(sisiKabin(1), 'samping', 1, -1.72, d0 - 0.03, y0, y1, { garis: false }); }
  const cincinKabin = [...rapat(k0, k1, 0.4), ...PINTU]; cangkang(wk, k0, k1, puncak, kaki, 0.17, 0.17, 0.06, cincinKabin, bengkokKabin, c, (s, a, b, k) => kosong(a, b) && s > 0 && k < 5, lubang);

  for (const s of [1, -1]) {
    const f = sisi(s), luar: V3 = [s, 0, 0], g = m.r + 0.02;
    // bibir spatbor yang menonjol, dan sisi dalam lubang roda
    for (const q of m.roda) {
      const n = 14; r.tambah(kisi(n, 5, (i, k) => { const a = campur(-0.12, PI + 0.12, i / n), [d, h] = ([[0, -0.02], [-0.004, 0.02], [0.016, 0.034], [0.042, 0.026], [0.058, 0.004], [0.062, -0.02]] as Sisi)[k], j = R + d; return f(q + Math.cos(a) * j, Math.max(m.dasar - 0.03, m.r + Math.sin(a) * j), h); }, [s, 0, 0]), jenis === 'sedan' ? c : cat(tua(warna, 0.94)));
      r.tambah(kisi(n, 1, (i, k) => { const a = campur(a0, PI - a0, i / n); return bengkok(s * (m.w - 0.03 - k * 0.33), m.r + Math.sin(a) * (R + 0.003), q + Math.cos(a) * (R + 0.003)); }, [0, -1, 0]), GELAP);
    }
    // celah pintu dan gagangnya
    for (const z of m.pintu) { if (angkot && s > 0 && z < 0.6) continue; r.lembar(f, z - 0.007, z + 0.007, (a) => Math.max(m.dasar + 0.06, bawah(a) + 0.07), m.sabuk - 0.02, 0.004, tua(warna, 0.42), luar, 1, 3); }
    for (const z of m.gagang) r.bantal((a, b, h) => f(z + 0.02 + a, m.sabuk - 0.12 + b, h), 0.075, 0.022, 0.024, jenis === 'keluarga' ? c : HITAM, luar, { seg: 10 });
    // karet atau garis di bawah kaca
    for (const [a, b] of angkot && s > 0 ? [[k0 + 0.17, PINTU[0] - 0.86], [PINTU[1], k1 - 0.17]] : [[k0 + 0.17, k1 - 0.17]]) r.lembar(sisiKabin(s), a, b, m.sabuk - 0.004, m.sabuk + 0.02, 0.008, HITAM, luar, 8, 1);
    // spion bertangkai
    const zs = k1 - 0.2, p = bengkokKabin(s * wk, m.sabuk + 0.09, zs); r.pipa([p, [p[0] + s * 0.09, p[1] + 0.03, p[2] + 0.03]], 0.018, HITAM, 3); const pusat: V3 = [p[0] + s * 0.16, p[1] + 0.08, p[2] + 0.02]; r.bola(1, ...pusat, angkot ? HITAM : c, [0.09, 0.085, 0.05]); r.bantal((a, b, h) => [pusat[0] + a, pusat[1] + b, pusat[2] - 0.043 - h], 0.068, 0.062, 0.012, 0xa9c3ca, [0, 0, -1], { n: 3, seg: 12 });
    // pijakan bawah dan karet lumpur
    r.lembar(f, m.roda[1] + R + 0.02, m.roda[0] - R - 0.02, m.dasar - 0.05, m.dasar + 0.02, 0.012, angkot ? HITAM : tua(warna, 0.5), luar, 4, 1, true); r.kotak(0.2, 0.2, 0.014, s * (m.w - 0.14), m.dasar - 0.06, m.roda[1] - g - 0.06, KARET, [0.08, 0, 0]);
  }
  // kolong gelap, gardan, dan knalpot
  for (const s of [1, -1]) for (const z of m.roda) r.lembar((q, y, h) => bengkok(s * (m.w - 0.085 + h), y, q), z - R, z + R, m.dasar, m.r + R + 0.02, 0, GELAP, [s, 0, 0], 3, 1); // dinding ruang roda
  r.kotak((m.w - 0.3) * 2, 0.17, z1 - z0 - 0.5, 0, m.dasar + 0.035, tengah, GELAP); r.kotak(m.w * 2 - 0.14, 0.05, m.roda[0] - m.roda[1] - 2 * R, 0, m.dasar + 0.015, (m.roda[0] + m.roda[1]) / 2, GELAP); for (const [a, b] of [[z0 + 0.12, m.roda[1] - R], [m.roda[0] + R, z1 - 0.12]]) r.kotak(m.w * 2 - 0.22, 0.05, b - a, 0, m.dasar + 0.03, (a + b) / 2, GELAP);
  r.ruas([-m.w + 0.25, m.r, m.roda[1]], [m.w - 0.25, m.r, m.roda[1]], 0.04, 0x3b3e43); r.bola(0.11, 0, m.r, m.roda[1], 0x3b3e43); r.pipa([[-0.42, m.dasar - 0.06, z0 + 0.5], [-0.44, m.dasar - 0.08, z0 + 0.1], [-0.44, m.dasar - 0.1, z0 - 0.05]], 0.032, BESI, 5, 8); r.silinder(0.024, 0.024, 0.01, [-0.44, m.dasar - 0.103, z0 - 0.064], 0x16171a, [PI / 2 - 0.1, 0, 0], 8);
  // bemper gemuk yang melingkari ujung
  for (const s of [1, -1]) {
    const n = 20, seg = 10, abu = angkot ? 0xe4e2d8 : jenis === 'keluarga' ? 0x8e939a : warna, panjang = 0.36, u = s > 0 ? z1 : z0;
    r.tambah(kisi(n, seg, (i, k) => { const [a, b] = tumpul((i / n) * PI, 5), [d, y] = tumpul((k / seg) * PI * 2, 3.2), e = i === 0 || i === n ? 0.02 : 1, q = 0.035 + 0.05 * d * e; return bengkok(a * (m.w + 0.0 + q * Math.abs(a) ** 4), m.bemper + y * 0.095 * (e < 1 ? 0.3 : 1), u - s * panjang + s * b * (panjang + q)); }), angkot ? cat(abu, 0.9) : cat(abu, 0.7));
    r.lembar((x, y, h) => bengkok(x, y, u + s * (0.083 + h)), -m.w * 0.82, m.w * 0.82, m.bemper - 0.018, m.bemper + 0.014, 0.006, HITAM, [0, 0, s], 8, 1);
    const yp = s > 0 ? m.bemper : m.bemper + (jenis === 'angkot' ? 0.21 : 0.24), zp = u + s * (s > 0 ? 0.102 : 0.022); r.kotak(0.4, 0.16, 0.016, 0, yp, zp - s * 0.008, GELAP); r.tulisan(m.pelat, (a, b) => [s * (a - 0.5) * 0.38, yp + (b - 0.5) * 0.147, zp + s * 0.003]);
  }
  // muka: kisi radiator, lampu besar, dan lampu sein
  {
    const f = ujung(1), luar: V3 = [0, 0, 1], [px, py, t] = m.lampu, gx = px - 0.17;
    r.bantal((x, y, h) => f(x, py + y, h), gx, t * 0.72, 0.02, GELAP, luar, { n: 6 }); for (let i = -1; i <= 1; i++) r.bantal((x, y, h) => f(x, py + i * t * 0.4 + y, 0.014 + h), gx - 0.02, 0.011, 0.014, angkot ? 0xe4e2d8 : KROM, luar, { n: 5, seg: 12 }); r.bantal((x, y, h) => f(x, py + y, 0.026 + h), 0.05, 0.036, 0.012, KROM, luar, { n: 2, seg: 12 });
    for (const s of [1, -1]) {
      const di = (dx: number): Muka => (x, y, h) => f(s * (px + dx) + x, py + y, h);
      if (angkot) r.lampuKaca(bening, di(0), t, t, luar); else { r.bantal(di(0), 0.17, t * 0.95, 0.006, GELAP, luar, { n: 5, seg: 20, rata: 0.95 }); r.lampuKaca(bening, di(0), 0.165, t * 0.92, luar, { dasar: 0.009, n: 4.5 }); }
      // sein di sudut, membungkus ke samping
      r.lembar(sisi(s), z1 - 0.36, z1 - 0.22, py - t * 0.32, py + t * 0.32, 0.02, 0xf0922e, [s, 0, 0.3], 2, 2, true);
    }
    // wiper rebah di kaca depan
    for (const x of [-0.42, 0.24]) { const w = ujungKabin(1); r.pipa([w(x + 0.24, y0 - 0.005, 0.03), w(x, y0 + 0.05, 0.03), w(x - 0.26, y0 + 0.075, 0.026)], 0.011, HITAM, 4, 4); }
  }
  // buritan: lampu bertumpuk merah, sein, dan putih
  {
    const f = ujung(-1), luar: V3 = [0, 0, -1], [ex, ey, t] = m.ekor;
    for (const s of [1, -1]) { r.bantal((x, y, h) => f(s * ex + x, ey + y, h), 0.092, t, 0.014, GELAP, luar, { n: 5, rata: 0.92 }); for (const [y, h2, w] of [[0.38, 0.5, 0xd32f26], [-0.36, 0.2, 0xf0922e], [-0.76, 0.13, 0xf4f1e6]]) r.bantal((x, b, h) => f(s * ex + x, ey + y * t + b, h + 0.008), 0.076, t * h2, 0.022, w, luar, { n: 4, seg: 14 }); }
    r.lembar(f, -m.ekor[0] + 0.16, m.ekor[0] - 0.16, m.sabuk - 0.06, m.sabuk - 0.05, 0.006, tua(warna, 0.42), luar, 6, 1); r.bantal((x, y, h) => f(x, m.sabuk - (jenis === 'sedan' ? 0.09 : 0.13) + y, h), 0.11, 0.022, 0.024, HITAM, luar, { seg: 12 });
  }

  // lapisan dalam kabin, ruangnya, dan isinya. Dalam angkot terlihat lewat pintunya, jadi selalu ada
  r.lapis = angkot ? LAPIS.tetap : LAPIS.dekat; const D = 0.028, pelapis: Cat = (_x, y, _z, q) => { q.set(0x5c5a56).lerp(PELAPIS, halus(y, m.sabuk, m.atap)); };
  cangkang(wk - D, k0 + D, k1 - D, (z) => puncak(z) - D, (z) => kaki(z) - 0.01, 0.17, 0.17, 0.06, [...rapat(k0, k1, 0.55), ...PINTU], bengkokKabin, pelapis, (s, a, b, k) => kosong(a, b) && s > 0 && k < 5, lubang, -1);
  isiMobil(r, jenis, m, { bengkok, bengkokKabin, ruang: RUANG, kabin: m.kabin, kap: (z) => landai(m.kap, z), pintu: angkot ? (PINTU as [number, number]) : null }); r.lapis = LAPIS.tetap; r.bagian = 1;
  if (angkot) hiasanAngkot(r, m, warna, { sisi, sisiKabin, ujungKabin, bengkok, bengkokKabin, bawah, pintu: PINTU as [number, number], y0, y1 });
  else if (jenis === 'keluarga') for (const s of [1, -1]) {
    // bodi bawah abu-abu, garis samping dua warna, dan rel atap
    const luar: V3 = [s, 0, 0]; for (const [a, b] of [[z0 + 0.2, m.roda[1] - R - 0.05], [m.roda[1] + R + 0.05, m.roda[0] - R - 0.05], [m.roda[0] + R + 0.05, z1 - 0.2]]) r.lembar(sisi(s), a, b, m.dasar + 0.005, 0.56, 0.01, cat(0x8e939a, 0.7), luar, 5, 1);
    r.lembar(sisi(s), m.roda[1] + R + 0.04, m.roda[0] - R - 0.02, 0.62, 0.67, 0.02, 0x54585f, luar, 5, 1, true); r.lembar(sisi(s), -1.95, 1.2, 0.86, (z) => 0.875 + 0.05 * halus(z, -1.9, 1.2), 0.005, 0x3f7a8c, luar, 10, 1); r.lembar(sisi(s), -1.95, 1.0, 0.835, 0.85, 0.005, 0xb0762f, luar, 10, 1);
    r.pipa(([[-1.62, -0.06], [-1.5, 0.02], [-0.95, 0.03], [-0.4, 0.02], [-0.26, -0.06]] as Sisi).map(([z, y]): V3 => [s * 0.48, puncak(z) + y - 0.035, z]), 0.017, HITAM, 14, 6);
  } else for (const s of [1, -1]) { r.lembar(sisi(s), m.roda[1] + R + 0.05, m.roda[0] - R - 0.05, 0.6, 0.645, 0.018, HITAM, [s, 0, 0], 5, 1, true); r.lembar((z, y, h) => bengkokKabin(s * (wk + h), y, z), -1.3, 0.76, y1 + 0.012, y1 + 0.026, 0.008, KROM, [s, 0.2, 0], 8, 1); }
  // karat kecil di tempat yang biasa keropos
  if (jenis !== 'sedan') { r.karat(sisi(1), m.roda[1] - R - 0.09, m.dasar + 0.13, 0.055, [1, 0, 0]); r.karat(sisi(-1), m.roda[0] - R - 0.1, m.dasar + 0.09, 0.05, [-1, 0, 0]); if (angkot) { r.karat(sisi(-1), -0.3, m.dasar + 0.07, 0.06, [-1, 0, 0]); r.karat(sisi(1), 0.56, m.dasar + 0.08, 0.045, [1, 0, 0]); } }

  // roda: bagian 2 dan 3 depan kiri-kanan, 4 dan 5 belakang
  letakRoda(jenis).forEach((p, i) => { r.bagian = 2 + i; rodaMobil(r, p, m.r, p[0] > 0 ? 1 : -1, jenis); });
  return { geo: r.jadi(), kaca: bening.jadi() };
}
/** Poros tiap roda: x, jari-jari (sekaligus tinggi), z. */
export const letakRoda = (jenis: Jenis): V3[] => (jenis === 'motor' ? [[0, MOTOR.r, MOTOR.depan], [0, MOTOR.r, MOTOR.belakang]] : MOBIL[jenis].roda.flatMap((z) => [1, -1].map((s): V3 => [s * (MOBIL[jenis].w - 0.115), MOBIL[jenis].r, z])));

interface Alat { sisi: (s: number) => Muka; sisiKabin: (s: number) => Muka; ujungKabin: (s: number) => Muka; bengkok: (x: number, y: number, z: number) => V3; bengkokKabin: (x: number, y: number, z: number) => V3; bawah: (z: number) => number; pintu: [number, number]; y0: number; y1: number }
/** Pintu geser terbuka dengan bangku penumpang di dalam, garis trayek, papan di atap, dan stiker. */
function hiasanAngkot(r: Bodi, m: Mobil, warna: number, a: Alat) {
  const c = cat(warna), [p0, p1] = a.pintu, langit = 1.7, f = (x: number, y: number, z: number): V3 => (y > m.sabuk ? a.bengkokKabin(x, y, z) : a.bengkok(x, y, z)), W = m.w - 0.02;
  // tebal dinding di kedua tepi pintu dan di atasnya
  for (const [q, s] of [[p0, 1], [p1, -1]]) r.tambah(kisi(1, 6, (i, k) => f(W + 0.015 - i * 0.11, campur(0.42, langit + 0.02, k / 6), q), [0, 0, s]), tua(warna, 0.6)); r.tambah(kisi(1, 3, (i, k) => f(W - i * 0.1, langit - 0.012, campur(p0, p1, k / 3)), [0, -1, 0]), tua(warna, 0.6));
  // pegangan, bibir pintu, dan pijakan
  r.pipa([f(W - 0.05, 0.86, p1 - 0.05), f(W + 0.02, 1.0, p1 - 0.06), f(W - 0.02, 1.38, p1 - 0.07), f(W - 0.07, 1.48, p1 - 0.06)], 0.013, KROM, 8, 6); r.bantal((q, t, h) => a.bengkok(m.w + h, 0.41 + t, (p0 + p1) / 2 + q), 0.42, 0.03, 0.09, 0x5a5e63, [1, 0, 0], { n: 6 });
  // daun pintu yang sudah digeser ke belakang
  const d0 = p0 - 0.86, d1 = p0 - 0.02; r.lembar(a.sisi(1), d0, d1, (q) => Math.max(0.42, a.bawah(q) + 0.07), m.sabuk - 0.015, 0.055, c, [1, 0, 0], 12, 3, true); r.lembar(a.sisiKabin(1), d0, d1, m.sabuk + 0.0, a.y1 + 0.05, 0.075, c, [1, 0.2, 0], 4, 3, true, keliling(d0 + 0.102, d1 - 0.102, a.y0 + 0.022, a.y1 - 0.022, 0.067, [1, 1], 3));
  r.bantal((q, t, h) => a.sisi(1)(d1 - 0.1 + q, 0.94 + t, 0.055 + h), 0.022, 0.05, 0.024, HITAM, [1, 0, 0], { seg: 10 });
  // garis kuning trayek: bertulisan di sisi kanan, polos di sisi kiri dan di daun pintu
  const g0 = 0.79, g1 = 0.93, kuning = 0xf0c63a, kanan = a.sisi(-1), kiri = a.sisi(1); r.tulisan('lambung', (u, v) => kanan(campur(-1.05, 1.02, u), campur(g0, g1, v), 0.007), 10); r.lembar(kanan, -1.72, -1.05, g0, g1, 0.006, kuning, [-1, 0, 0], 4, 1); r.lembar(kanan, 1.02, 1.6, g0, g1, 0.006, kuning, [-1, 0, 0], 4, 1);
  r.lembar(kiri, p1 + 0.02, 1.6, g0, g1, 0.006, kuning, [1, 0, 0], 6, 1); r.lembar(kiri, d0 + 0.02, d1 - 0.02, g0, g1, 0.06, kuning, [1, 0, 0], 6, 1, false); r.lembar(kiri, -1.72, d0, g0, g1, 0.006, kuning, [1, 0, 0], 3, 1);
  // papan trayek di atap, stiker di kaca depan dan belakang
  const pz = 0.62, py = m.atap + 0.13; r.lonjong([[pz - 0.05, py, 0.36, 0.115], [pz + 0.03, py, 0.36, 0.115]], 0xfbf7ea, { n: 9, ruas: 1, seg: 20, ujung: 0.3 }); for (const s of [-1, 1]) r.ruas([s * 0.22, m.atap - 0.03, pz], [s * 0.22, py - 0.08, pz], 0.014, HITAM, 5); r.tulisan('trayek', (u, v) => [(u - 0.5) * 0.66, py + (v - 0.5) * 0.18, pz + 0.066]);
  const depan = a.ujungKabin(1), belakang = a.ujungKabin(-1); r.tulisan('kaca', (u, v) => depan((u - 0.5) * 1.18, campur(a.y1 - 0.105, a.y1 - 0.005, v), 0.03), 6); r.tulisan('doa', (u, v) => belakang((0.5 - u) * 0.62, campur(a.y0 + 0.1, a.y0 + 0.25, v), 0.03), 4);
}

/** Ban gemuk dan peleknya. `s` = sisi luar. */
function rodaMobil(r: Bodi, [x, , z]: V3, R: number, s: number, jenis: Jenis) {
  const y = R, seg = 18, putar = (sisi: Sisi, w: Cat) => r.tambah(kisi(seg, sisi.length - 1, (i, k) => { const a = (i / seg) * PI * 2, [j, dx] = sisi[k]; return [x + s * dx, y + Math.cos(a) * j, z + Math.sin(a) * j]; }, undefined), w);
  putar([[R * 0.6, -0.085], [R * 0.86, -0.1], [R * 0.97, -0.075], [R, -0.03], [R, 0.03], [R * 0.97, 0.078], [R * 0.86, 0.104], [R * 0.6, 0.09]], (_a, b, d, q) => { const j = Math.hypot(b - y, d - z); q.set(j > R * 0.955 ? 0x3a3c41 : 0x2a2b30).lerp(DEBU, j > R * 0.9 ? 0.16 : 0.05); });
  const velg = jenis === 'angkot' ? 0xd9dad6 : 0xc3c8cd, luar: V3 = [s, 0, 0], piring = (sisi: Sisi, w: Cat, arah: V3) => r.tambah(kisi(seg, sisi.length - 1, (i, k) => { const a = (i / seg) * PI * 2, [j, dx] = sisi[k]; return [x + s * dx, y + Math.cos(a) * j, z + Math.sin(a) * j]; }, arah), w);
  piring([[R * 0.63, 0.09], [R * 0.59, 0.1], [R * 0.54, 0.072], [R * 0.4, 0.05], [R * 0.24, 0.074], [R * 0.17, 0.095], [0, 0.1]], velg, luar); piring([[R * 0.62, -0.08], [0, -0.06]], GELAP, [-s, 0, 0]);
  // lubang pelek dan dop tengah: baut roda atau jari-jari lebar
  const n = jenis === 'angkot' ? 8 : 5, muka = (a: number, j: number, h: number): V3 => [x + s * h, y + Math.cos(a) * j, z + Math.sin(a) * j];
  for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, l = jenis === 'angkot' ? 0.16 : 0.34; r.tambah(kisi(2, 2, (u, v) => muka(a + (u - 1) * l * (1 - v * 0.25), R * (v === 0 ? 0.52 : v === 1 ? 0.43 : 0.33), v === 0 ? 0.079 : v === 1 ? 0.063 : 0.066), luar), 0x26282d); }
  r.bola(R * 0.11, x + s * 0.095, y, z, jenis === 'angkot' ? 0x54585e : KROM, [0.5, 1, 1], [0, 0, 0], 8);
}

// ---------- motor bebek ----------
/** Poros roda, sumbu setang, dan titik-titik yang disentuh pengendara. */
export const MOTOR = {
  r: 0.29, depan: 0.62, belakang: -0.6, leher: [0, 0.82, 0.42] as V3, /** Kemiringan garpu. */ garpu: 0.37,
  /** Titik di jok tepat di bawah pinggul: pengemudi dan yang membonceng. */
  jok: { depan: [0, 0.8, -0.16] as V3, belakang: [0, 0.845, -0.58] as V3 },
  gagang: [0.308, 1.028, 0.233] as V3, /** Gagang kiri, dari ujung luar ke dalam. */ arahGagang: [-0.75, 0.1, 0.66] as V3, pijak: { depan: [0.175, 0.385, 0.12] as V3, belakang: [0.17, 0.43, -0.36] as V3 },
  /** Miring ke kiri saat bertumpu di standar samping. */
  miring: 0.15,
};
/** Motor bebek: sayap pelindung kaki, batok lampu bulat, bodi samping melancip, dan jok panjang. `standar` = standar samping diturunkan. */
export function bentukMotor(warna: number, { standar = false, ragam = 0 } = {}): Bentuk {
  const r = new Bodi(), bening = new Bodi(), M = MOTOR, R = M.r, zf = M.depan, zr = M.belakang, c = cat(warna, 0.95), sayap = cat(ragam % 2 ? 0x4a4e57 : 0xf3eee0, 0.95), gelap = tua(warna, 0.62);
  /** Spatbor: selongsong melengkung mengikuti ban, dari sudut a0 ke a1 (0 = depan, PI/2 = atas). */
  const spatbor = (z: number, a0: number, a1: number, w: number, warnanya: Cat) => { for (const [d, k] of [[0, 0], [-0.012, 1]]) r.tambah(kisi(12, 6, (i, n) => { const a = campur(a0, a1, i / 12), q = campur(-1.25, 1.25, n / 6), e = 1 - 0.35 * Math.abs(i / 6 - 1) ** 4, j = R + 0.022 + d + 0.05 * Math.cos(q) * e; return [Math.sin(q) * w * e * (1 - k * 0.06), R + Math.sin(a) * j, z + Math.cos(a) * j]; }, k ? [0, -1, 0] : [0, 1, 0]), k ? GELAP : warnanya); };

  // --- setang (bagian 2): garpu, spatbor depan, batok lampu, dan spion ---
  r.bagian = 2;
  // batangnya sedikit di depan sayap, jadi tidak menembus saat setang dibelokkan
  for (const s of [1, -1]) { r.ruas([s * 0.078, R, zf], [s * 0.076, 0.54, 0.542], 0.027, BESI, 10); r.ruas([s * 0.076, 0.54, 0.542], [s * 0.072, 0.785, 0.49], 0.019, KROM, 10); r.silinder(0.02, 0.02, 0.02, [s * 0.11, R, zf], KROM, [0, 0, PI / 2], 8); }
  spatbor(zf, 0.5, 2.75, 0.078, c); r.lonjong([[0.5, 0.79, 0.1, 0.03], [0.38, 0.82, 0.1, 0.03]], HITAM, { ruas: 3, seg: 12 });
  // batok: bulat telur melebar ke setang
  r.tambah(kisi(14, 8, (i, k) => { const a = (i / 14) * PI * 2, q = (k / 8) * PI, [u, v] = [Math.sin(q), Math.cos(q)], maju = Math.cos(a) * u; return [Math.sin(a) * u * 0.165 * (1 - 0.18 * maju), 0.985 + v * (0.102 - 0.02 * Math.max(0, -maju)) - 0.03 * maju, 0.385 + maju * (maju > 0 ? 0.13 : 0.1)]; }), c);
  r.lampuKaca(bening, (x, y, h) => [x, 0.95 + y * 0.97 + h * 0.2, 0.487 - y * 0.22 - (x / 0.1) ** 2 * 0.02 + h], 0.1, 0.072, [0, 0, 1], { dasar: 0.034, H: 0.056, n: 2.6 });
  { // spidometer menghadap pengendara: rumahnya, piringan, angka, jarum, dan dua lampu kecil
    const f: Muka = (x, y, h) => [x, 1.062 + h + y * 0.35, 0.325 - y * 0.94], atas: V3 = [0, 1, -0.3]; r.bantal(f, 0.09, 0.052, 0.02, HITAM, atas, { n: 2.6, seg: 18, rata: 0.85 }); r.bantal((x, y, h) => f(x, y, h + 0.02), 0.072, 0.039, 0.002, 0xf1efe4, atas, { n: 2.4, seg: 18, alas: 0 }); r.lapis = LAPIS.dekat;
    const di = (u: number, k: number, h = 0.0245): V3 => { const q = campur(PI + 0.25, -0.25, u); return f(-Math.cos(q) * 0.06 * k, 0.012 - Math.sin(q) * 0.036 * k, h); };
    for (let i = 0; i <= 8; i++) r.ruas(di(i / 8, i % 2 ? 0.86 : 0.76), di(i / 8, 0.97), i % 2 ? 0.0011 : 0.0017, i > 6 ? 0xd8402f : HITAM, 3); r.ruas(f(0, 0.012, 0.025), di(0.3, 0.8, 0.0255), 0.0018, 0xd8402f, 4); r.bola(0.006, ...f(0, 0.012, 0.024), HITAM, [1, 0.6, 1], [0, 0, 0], 6); for (const [x, w] of [[-0.028, 0x3fae5c], [0.028, 0xf0922e]]) r.bola(0.0045, ...f(x, 0.023, 0.0235), w, [1, 0.6, 1], [0, 0, 0], 6);
    // kabel rem, kabel spidometer, dan kabel gas; lalu kotak sakelar di pangkal gagang
    r.pipa([[-0.205, 1.028, 0.366], [-0.2, 0.99, 0.43], [-0.15, 0.9, 0.485], [-0.112, 0.78, 0.492], [-0.106, 0.56, 0.55], [-0.1, 0.33, 0.61]], 0.0048, HITAM, 16, 5); r.pipa([[0.06, 0.905, 0.42], [0.115, 0.84, 0.475], [0.108, 0.66, 0.51], [0.1, 0.42, 0.59], [0.085, 0.31, 0.618]], 0.0048, HITAM, 14, 5); r.pipa([[-0.235, 1.03, 0.3], [-0.2, 1.0, 0.335], [-0.14, 0.965, 0.37]], 0.0048, HITAM, 6, 5);
    r.lapis = LAPIS.tetap;
  }
  for (const s of [1, -1]) {
    // karet gagang mengikuti lengkung pipanya, jadi kromnya tidak menembus
    const stang: V3[] = [[s * 0.1, 1.0, 0.37], [s * 0.19, 1.035, 0.345], [s * 0.26, 1.035, 0.275], [s * 0.345, 1.022, 0.2]], lengkung = new THREE.CatmullRomCurve3(stang.map((p) => new THREE.Vector3(...p))), di = (u: number) => lengkung.getPoint(u).toArray() as V3;
    r.pipa(stang, 0.016, KROM, 9, 8); r.pipa([0.62, 0.72, 0.82, 0.92, 1].map(di), 0.025, KARET, 6, 10); r.bola(0.0275, ...di(0.62), KARET, [1, 1, 1], [0, 0, 0], 10); r.pipa([0.47, 0.54, 0.6].map(di), 0.022, HITAM, 3, 10); r.bola(0.0222, ...di(0.47), HITAM, [1, 1, 1], [0, 0, 0], 10); r.bola(0.028, s * 0.35, 1.0205, 0.196, KARET, [1, 1, 1], [0, 0, 0], 10);
    r.pipa([[s * 0.2, 1.03, 0.365], [s * 0.28, 1.02, 0.325], [s * 0.35, 1.01, 0.255]], 0.008, KROM, 5, 5); r.bantal((x, y, h) => [s * 0.128 + x, 0.955 + y, 0.455 + h], 0.036, 0.026, 0.026, 0xf0922e, [0, 0, 1], { n: 2.6, seg: 12, alas: 0.05 });
    r.pipa([[s * 0.2, 1.045, 0.335], [s * 0.225, 1.13, 0.345], [s * 0.28, 1.21, 0.325]], 0.0085, HITAM, 6, 5); r.bola(1, s * 0.3, 1.235, 0.322, HITAM, [0.072, 0.05, 0.026], [0, 0, 0], 12); r.bantal((x, y, h) => [s * 0.3 + x, 1.235 + y, 0.298 - h], 0.06, 0.04, 0.006, 0xb4cdd3, [0, 0, -1], { n: 2.4, seg: 12 });
  }

  // --- badan (bagian 1) ---
  r.bagian = 1;
  // sayap: lebar di tengah, melengkung ke belakang di tepinya, dengan muka berwarna di tengah
  const GARIS: [number, number, number][] = [[0.87, 0.43, 0.105], [0.76, 0.455, 0.19], [0.64, 0.45, 0.235], [0.52, 0.405, 0.235], [0.41, 0.32, 0.21], [0.33, 0.25, 0.16]], kurva = new THREE.CatmullRomCurve3(GARIS.map(([y, z, w]) => new THREE.Vector3(w, y, z))), v = new THREE.Vector3();
  const pelindung = (u: number, t: number, lebar: number, maju: number): V3 => { kurva.getPoint(t, v); return [u * v.x * lebar, v.y, v.z + maju - 0.13 * Math.abs(u * lebar) ** 2.4]; };
  const NK = 14; for (const [d, luar] of [[0, 1], [-0.016, -1]]) r.tambah(kisi(16, NK, (i, k) => pelindung(i / 8 - 1, k / NK, 1, d), [0, 0, luar]), sayap);
  // bibir tepinya memakai baris yang sama dengan lembarannya, jadi tidak ada gerigi
  for (const s of [1, -1]) r.tambah(kisi(NK, 6, (i, k) => { const [x, y, z] = pelindung(s, i / NK, 1, -0.008), q = (k / 6) * PI * 2; return [x + s * 0.003 + Math.cos(q) * 0.0115, y, z + Math.sin(q) * 0.0125]; }), sayap);
  // muka berwarna di tengah: menonjol dengan tepi tegak yang masuk ke lembarannya
  const tengah = (u: number, t: number, h = 0) => pelindung(u, t, 0.62 - 0.25 * (t - 0.02) / 0.8, h + 0.014 + 0.014 * (1 - Math.abs(u) ** 3) * Math.max(0, Math.sin(Math.min(1, (t - 0.02) / 0.7 + 0.15) * PI)) ** 0.4);
  r.tambah(kisi(14, NK + 4, (i, k) => { const u = jepit((i - 1) / 6 - 1, -1, 1), t = 0.02 + (jepit(k - 1, 0, NK + 2) / (NK + 2)) * 0.8; return tengah(u, t, i === 0 || i === 14 || k === 0 || k === NK + 4 ? -0.034 : 0); }, [0, 0, 1]), c);
  // lencana mengikuti lengkung mukanya
  r.bantal((x, y, h) => tengah(x / 0.12, 0.32 - y / 0.54, h + 0.001), 0.032, 0.022, 0.008, KROM, [0, 0, 1], { n: 2, seg: 16 });
  // punggung rangka yang melandai, lalu bodi samping yang melancip ke belakang
  r.lonjong([[0.38, 0.74, 0.06, 0.08], [0.28, 0.61, 0.065, 0.075], [0.12, 0.525, 0.075, 0.075], [-0.06, 0.56, 0.1, 0.09]], c, { n: 3, ruas: 8 });
  r.lonjong([[0.02, 0.56, 0.085, 0.09], [-0.16, 0.615, 0.132, 0.115], [-0.42, 0.665, 0.138, 0.1], [-0.68, 0.74, 0.105, 0.075], [-0.86, 0.8, 0.07, 0.05]], c, { n: 3, ruas: 9, seg: 12 });
  for (const s of [1, -1]) { // tutup aki lebih gelap dan stiker di bodi samping
    const samping = (z: number, y: number, h: number): V3 => { const t = jepit((-0.02 - z) / 0.84, 0, 1), w = campur(0.128, 0.09, t ** 2) + 0.012 * Math.sin(t * PI), yc = campur(0.6, 0.79, t ** 1.2), ty = (y - yc) / 0.11; return [s * ((w + 0.004) * (1 - 0.18 * Math.abs(ty) ** 3) + h), y, z]; };
    r.tulisan('bebek', (u, b) => samping(campur(-0.13, -0.41, s > 0 ? u : 1 - u), 0.625 + campur(-0.13, -0.41, s > 0 ? u : 1 - u) * -0.16 + (b - 0.5) * 0.07, 0.008), 6); r.lembar((z, y, h) => samping(z, y - z * 0.27, h), -0.76, -0.12, 0.532, (z) => 0.545 + 0.02 * halus(-z, 0.1, 0.7), 0.006, ragam % 2 ? 0xe8b23a : 0xf4efe2, [s, 0, 0], 8, 1);
    r.bola(1, s * 0.09, 0.515, -0.17, gelap, [0.04, 0.075, 0.12], [0.25, 0, 0]);
  }
  // jok panjang: cekung di pengemudi, naik sedikit di belakang, berlis terang
  const JOK: [number, number, number, number][] = [[0.03, 0.735, 0.065, 0.035], [-0.1, 0.752, 0.11, 0.05], [-0.26, 0.755, 0.132, 0.052], [-0.42, 0.79, 0.135, 0.056], [-0.62, 0.8, 0.125, 0.052], [-0.8, 0.822, 0.09, 0.042]];
  r.lonjong(JOK, 0x2f2a2b, { n: 3, ruas: 9, seg: 12 }); r.lonjong(JOK.map(([z, y, a, b]) => [z, y - b * 0.55, a + 0.006, b * 0.28]), 0xb9b2a4, { n: 4, ruas: 9, seg: 6 });
  // ekor: lampu, sein, behel, spatbor hitam, dan pelat
  spatbor(zr, 1.35, 3.0, 0.075, HITAM); r.bantal((x, y, h) => [x, 0.775 + y, -0.9 - h + y * 0.3], 0.062, 0.04, 0.035, 0xd32f26, [0, 0, -1], { n: 3, alas: 0.05 }); r.pipa([[0.115, 0.8, -0.56], [0.125, 0.85, -0.74], [0.085, 0.875, -0.93], [0, 0.88, -0.97], [-0.085, 0.875, -0.93], [-0.125, 0.85, -0.74], [-0.115, 0.8, -0.56]], 0.0125, KROM, 16, 5);
  for (const s of [1, -1]) { r.ruas([s * 0.05, 0.72, -0.85], [s * 0.12, 0.715, -0.87], 0.009, HITAM, 5); r.bola(1, s * 0.14, 0.715, -0.875, 0xf0922e, [0.036, 0.026, 0.026], [0, 0, 0], 10); }
  const pelat = (['pelat3', 'pelat4', 'pelat5'] as const)[Math.floor(ragam / 2) % 3]; r.kotak(0.215, 0.09, 0.012, 0, 0.62, -0.915, GELAP, [0.18, 0, 0]); r.tulisan(pelat, (a, b) => [(0.5 - a) * 0.205, 0.62 + (b - 0.5) * 0.08, -0.924 + (b - 0.5) * 0.0145]); r.kotak(0.11, 0.14, 0.01, 0, 0.29, -0.955, KARET, [0.12, 0, 0]);
  // mesin rebah bersirip, bak kopling, dan karburator
  r.lonjong([[0.13, 0.36, 0.1, 0.1], [-0.03, 0.345, 0.115, 0.115], [-0.18, 0.36, 0.09, 0.085]], 0x9aa0a6, { n: 3, ruas: 6 }); for (const s of [1, -1]) { r.bola(1, s * 0.105, 0.34, -0.03, 0xb4b9be, [0.035, 0.088, 0.1]); r.bola(1, s * 0.13, 0.34, -0.03, BESI, [0.016, 0.04, 0.045], [0, 0, 0], 8); }
  for (let i = 0; i < 4; i++) r.kotak(0.17 - i * 0.006, 0.125, 0.014, 0, 0.4 + i * 0.007, 0.165 + i * 0.03, 0x83888e); r.lonjong([[0.27, 0.425, 0.06, 0.05], [0.31, 0.432, 0.05, 0.042]], 0x9aa0a6, { ruas: 2, seg: 10 });
  // knalpot panjang di kanan dengan pelindung panas, tutup rantai di kiri
  r.pipa([[-0.03, 0.37, 0.26], [-0.1, 0.27, 0.2], [-0.13, 0.225, 0.02], [-0.145, 0.23, -0.22]], 0.02, (x, y, z, q) => { q.set(0xa98b62).lerp(new THREE.Color(KROM), halus(-z, -0.2, 0.05)); }, 12, 7); r.lonjong([[-0.2, 0.235, 0.032, 0.032], [-0.3, 0.255, 0.05, 0.05], [-0.6, 0.31, 0.054, 0.054], [-0.86, 0.365, 0.04, 0.04]], KROM, { x: -0.158, n: 2, ruas: 6, seg: 10, ujung: 0.3 }); r.lonjong([[-0.34, 0.275, 0.03, 0.036], [-0.62, 0.325, 0.03, 0.036]], HITAM, { x: -0.194, n: 3, ruas: 3, seg: 8 }); r.silinder(0.02, 0.02, 0.012, [-0.158, 0.377, -0.905], GELAP, [PI / 2 - 0.2, 0, 0], 8);
  r.karat((z, y, h) => [-0.206 - h, y, z], -0.74, 0.325, 0.03, [-1, 0, 0]); r.lonjong([[-0.06, 0.345, 0.018, 0.058], [-0.32, 0.32, 0.018, 0.052], [zr, R, 0.018, 0.075]], HITAM, { x: 0.088, n: 3, ruas: 5, seg: 8 });
  for (const s of [1, -1]) {
    // lengan ayun, sokbreker berulir, dan pijakan kaki
    r.ruas([s * 0.075, 0.35, -0.12], [s * 0.082, R, zr], 0.02, HITAM, 6); r.ruas([s * 0.118, R + 0.03, zr], [s * 0.118, 0.64, -0.5], 0.013, KROM, 6); for (let i = 0; i < 6; i++) { const t = 0.3 + i * 0.105; r.tambah(new THREE.TorusGeometry(0.027, 0.008, 4, 7), 0xc8362c, [s * 0.118, campur(R + 0.03, 0.64, t), campur(zr, -0.5, t)], [PI / 2 + 0.3, 0, 0]); } r.ruas([s * 0.118, R + 0.02, zr], [s * 0.118, R + 0.1, zr + 0.024], 0.026, HITAM, 7);
    for (const p of [M.pijak.depan, M.pijak.belakang]) { r.ruas([s * 0.07, p[1] - 0.045, p[2] - 0.03], [s * 0.13, p[1] - 0.025, p[2] - 0.02], 0.013, BESI, 5); r.lonjong([[p[2] - 0.055, p[1] - 0.018, 0.052, 0.015], [p[2] + 0.02, p[1] - 0.018, 0.052, 0.015]], KARET, { x: s * p[0], n: 4, ruas: 1, seg: 8 }); }
  }
  r.pipa([[0.09, 0.33, 0.1], [0.12, 0.33, 0.18], [0.16, 0.335, 0.24]], 0.009, KROM, 4, 5); r.pipa([[-0.125, 0.36, -0.1], [-0.16, 0.42, -0.16], [-0.2, 0.44, -0.17]], 0.009, KROM, 4, 5);
  // standar samping: turun saat parkir, terlipat ke belakang saat jalan
  const t = Math.tan(M.miring); if (standar) { r.pipa([[0.085, 0.27, 0.02], [0.17, 0.14, 0.03], [0.26, 0.26 * t + 0.012, 0.05]], 0.012, BESI, 5, 6); r.bola(1, 0.268, 0.268 * t + 0.008, 0.055, HITAM, [0.035, 0.01, 0.04], [0, 0, M.miring], 8); } else r.pipa([[0.1, 0.25, 0.0], [0.125, 0.225, -0.13], [0.13, 0.215, -0.25]], 0.012, BESI, 4, 5);
  r.pipa([[0.09, 0.25, -0.12], [0.1, 0.19, -0.3], [0, 0.19, -0.33], [-0.1, 0.19, -0.3], [-0.09, 0.25, -0.12]], 0.01, HITAM, 12, 5);

  // --- roda (bagian 3 depan, 4 belakang) ---
  for (const [z, b] of [[zf, 3], [zr, 4]]) {
    r.bagian = b; r.tambah(new THREE.TorusGeometry(R - 0.046, 0.046, 8, 24), (x, y, q, k) => { const j = Math.hypot(y - R, q - z); k.set(j > R - 0.02 ? 0x3a3c41 : 0x28292d).lerp(DEBU, 0.12); }, [0, R, z], [0, PI / 2, 0], [1, 1, b === 3 ? 0.95 : 1.1]);
    r.tambah(new THREE.TorusGeometry(R - 0.09, 0.013, 5, 24), KROM, [0, R, z], [0, PI / 2, 0], [1, 1, 1.9]); r.silinder(0.05, 0.05, 0.1, [0, R, z], 0xa4a9ae, [0, 0, PI / 2], 12); r.silinder(0.02, 0.02, 0.2, [0, R, z], BESI, [0, 0, PI / 2], 7);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2, s = i % 2 ? 1 : -1, e = a + (i % 4 < 2 ? 0.5 : -0.5), p: V3 = [s * 0.036, R + Math.cos(e) * 0.046, z + Math.sin(e) * 0.046], q: V3 = [0, R + Math.cos(a) * 0.197, z + Math.sin(a) * 0.197], d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), w = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); r.tambah(new THREE.CylinderGeometry(0.0038, 0.0038, l, 3, 1, true), 0xd2d7db, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [w.x, w.y, w.z]); }
  }
  const geo = r.jadi(); teduhMotor(geo); return { geo, kaca: bening.jadi() };
}
/** Gelap di lekukan badan motor: sisi bawah, balik sayap, mesin, dan celah di bawah jok. */
function teduhMotor(g: THREE.BufferGeometry) {
  const { position: p, normal: n, color: c, bagian: b } = g.attributes, turun = (v: number, a: number, b: number) => 1 - halus(v, a, b);
  for (let i = 0; i < p.count; i++) {
    if (b.getX(i) !== 1) continue; const x = Math.abs(p.getX(i)), y = p.getY(i), z = p.getZ(i);
    let k = 1 - 0.3 * Math.max(0, -n.getY(i)) * turun(y, 0.4, 0.95); k *= 1 - 0.28 * Math.max(0, -n.getZ(i)) * halus(z, 0.12, 0.25) * turun(y, 0.6, 0.85); k *= 1 - 0.35 * turun(x, 0.05, 0.13) * turun(y, 0.46, 0.56) * turun(Math.abs(z), 0.3, 0.62); k *= 1 - 0.3 * Math.exp(-(((y - 0.705 + 0.14 * (z + 0.3)) / 0.02) ** 2)) * halus(-z, 0.02, 0.15) * turun(x, 0.12, 0.155);
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
}

// ---------- helm ----------
/** Ukuran helm dari pusat kepala tokoh (lebar, tinggi, panjang). Cukup lebar untuk menutup telinga. */
const HELM = [0.264, 0.262, 0.24] as const;
/** Helm setengah muka: menutup ubun-ubun, telinga, dan tengkuk, terbuka di wajah; ada pet, list karet, dan tali dagu. `P` = pusat kepala. */
export function bentukHelm(P: V3, warna: number) {
  const r = new Bodi(), [ax, ay, az] = HELM, karet = 0x2c2d32, dasar = new THREE.Color(warna), garis = new THREE.Color(warna === 0xe9e2d0 ? 0x3f7a5f : 0xffffff); if (warna !== 0xe9e2d0) garis.lerp(dasar, 0.2);
  // tepi bawah menurut arah (0 = depan): setinggi alis di depan, turun di samping mata, sampai rahang dan tengkuk
  const tepi = (a: number) => { const q = Math.abs(a); return 0.1 - 0.25 * halus(q, 0.86, 1.3) - 0.015 * halus(q, 1.6, 3.1); };
  const di = (a: number, t: number, k = 1): V3 => { const f = t * Math.acos(tepi(a) / ay), s = Math.sin(f), l = (f > PI / 2 ? 1 - (1 - s) * 0.3 : s) * k; return [P[0] + Math.sin(a) * ax * l, P[1] + Math.cos(f) * ay * k, P[2] + Math.cos(a) * az * l]; };
  // arah kolomnya dirapatkan di pelipis, tempat tepinya turun tajam
  const SUDUT = [0, 0.25, 0.5, 0.72, 0.86, 0.96, 1.05, 1.14, 1.23, 1.33, 1.5, 1.75, 2.05, 2.35, 2.7, PI], arah = [...SUDUT.slice(1, -1).map((a) => -a).reverse(), ...SUDUT], semua = [...arah, arah[0] + PI * 2], putar = (a: number) => (a > PI ? a - PI * 2 : a), n = semua.length - 1;
  r.tambah(kisi(n, 11, (i, k) => di(putar(semua[i]), k / 11)), warna); r.tambah(kisi(n, 4, (i, k) => di(putar(semua[i]), 0.45 + (0.55 * k) / 4, 0.955), [0, -1, 0]), karet);
  // dua garis dari dahi ke belakang
  for (const s of [-1, 1]) r.tambah(kisi(1, 20, (i, k) => { const t = campur(-1.2, 1.5, k / 20), x = s * 0.03 + (i - 0.5) * 0.022; return [P[0] + x, P[1] + Math.cos(t) * ay * 1.006 - 0.002, P[2] - Math.sin(t) * az * 1.008]; }, [0, 1, 0]), garis.getHex());
  r.tambah(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arah.map((a) => new THREE.Vector3(...di(a, 1, 0.985))), true), 64, 0.0115, 7, true), karet);
  // pet pendek yang melengkung mengikuti dahi
  const pet = (u: number, v: number, y: number): V3 => { const a = (u - 0.5) * 1.9, q = di(a, 0.97), maju = 0.095 * Math.max(0, Math.cos((u - 0.5) * PI)) ** 0.7 * v; return [q[0] + Math.sin(a) * maju * 0.6, q[1] + 0.012 + y - maju * 0.22, q[2] + maju]; };
  r.tambah(kisi(16, 2, (i, k) => pet(i / 16, k / 2, 0.008), [0, 1, 0]), warna); r.tambah(kisi(16, 1, (i, k) => pet(i / 16, k, -0.006), [0, -1, 0]), karet); r.tambah(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, i) => new THREE.Vector3(...pet(i / 16, 1, 0.001)))), 22, 0.009, 7), warna);
  for (const s of [-1, 1]) { const q = di(s, 0.86); r.bola(0.017, ...q, KROM, [1, 1, 1], [0, 0, 0], 10); }
  r.pipa([-1, -0.75, -0.4, 0, 0.4, 0.75, 1].map((q): V3 => [P[0] + q * 0.232, P[1] - 0.13 - 0.085 * (1 - q * q), P[2] + 0.05 + 0.075 * (1 - q * q)]), 0.0095, karet, 14, 4);
  return r.jadi();
}
