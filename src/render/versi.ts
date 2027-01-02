import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { hemat } from './kualitas';

// Versi ringan dari bentuk yang sudah ada, dibuat saat dimuat. Titiknya tetap titik aslinya, jadi letak, tekstur, warna, dan tulangnya sama persis; hanya segitiganya yang berkurang.
await MeshoptSimplifier.ready;

/** Perubahan arah permukaan dan warna titik dihitung sebagai pergeseran: sebesar galat kali angka ini. Tanpa itu cat pot dan belang kucing hilang. */
const ARAH = 1.5;
/** Pisahkan bagian-bagian lepasnya menurut tebalnya: [galat yang aman, segitiganya]. Jari-jari batang = dua kali isi dibagi luas permukaannya. */
function menurutTebal(idx: Uint32Array, pos: Float32Array, galat: number): [number, Uint32Array][] {
  const n = pos.length / 3, induk = new Int32Array(n), akar = (x: number) => { while (induk[x] !== x) x = induk[x] = induk[induk[x]]; return x; };
  // titik yang letaknya sama dianggap satu. Tabel buatan sendiri, karena Map dengan kunci tulisan makan satu detik lebih saat memuat
  const penuh = (1 << (Math.ceil(Math.log2(n + 1)) + 1)) - 1, tabel = new Int32Array(penuh + 1).fill(-1), bulat = Int32Array.from(pos, (v) => Math.round(v * 1e4));
  for (let i = 0; i < n; i++) {
    const a = bulat[i * 3], b = bulat[i * 3 + 1], c = bulat[i * 3 + 2]; let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) & penuh;
    while (tabel[h] >= 0) { const j = tabel[h] * 3; if (bulat[j] === a && bulat[j + 1] === b && bulat[j + 2] === c) break; h = (h + 1) & penuh; } if (tabel[h] < 0) tabel[h] = i; induk[i] = tabel[h];
  }
  for (let i = 0; i < idx.length; i += 3) { const a = akar(idx[i]); induk[akar(idx[i + 1])] = a; induk[akar(idx[i + 2])] = a; }
  const isi = new Float64Array(n), luas = new Float64Array(n), q = (i: number, j: number) => pos[idx[i] * 3 + j], awal = new Int32Array(n).fill(-1);
  for (let i = 0; i < idx.length; i += 3) {
    const r = akar(idx[i]); if (awal[r] < 0) awal[r] = i; const o = awal[r], ax = q(i, 0), ay = q(i, 1), az = q(i, 2), bx = q(i + 1, 0) - ax, by = q(i + 1, 1) - ay, bz = q(i + 1, 2) - az, cx = q(i + 2, 0) - ax, cy = q(i + 2, 1) - ay, cz = q(i + 2, 2) - az;
    const nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx; luas[r] += Math.hypot(nx, ny, nz) / 2; isi[r] += ((ax - q(o, 0)) * nx + (ay - q(o, 1)) * ny + (az - q(o, 2)) * nz) / 6;
  }
  const per = new Map<number, number[]>();
  for (let i = 0; i < idx.length; i += 3) { const r = akar(idx[i]), t = luas[r] ? (2 * Math.abs(isi[r])) / luas[r] : 0, e = t < 1e-5 || t > galat * 1.5 ? galat : galat * 2 ** Math.floor(Math.log2((t * 0.45) / galat)); if (!per.has(e)) per.set(e, []); per.get(e)!.push(idx[i], idx[i + 1], idx[i + 2]); }
  return [...per].map(([e, s]) => [e, new Uint32Array(s)]);
}
/** Indeks yang lebih ringan. `galat` = pergeseran permukaan paling jauh, dalam satuan bentuknya. Arah permukaan dan warna titiknya ikut dijaga. `tepi` = pinggirnya tidak boleh bergeser, supaya tetap rapat dengan sebelahnya. `kasar` = untuk yang jauh sekali: rusuk kotak boleh menyatu. Jangan untuk yang bertekstur, gambarnya ikut tergeser. `batang` = jaga batang tipis, lihat menurutTebal. */
export function indeksRingan(g: THREE.BufferGeometry, galat: number, idx: ArrayLike<number> = g.index!.array, { warna = 30, tepi = false, kasar = false, batang = true } = {}): number[] {
  // hanya titik yang dipakai yang dikirim, jadi sepotong kecil dari bentuk besar tetap cepat
  const { position: P, normal: N, color: C } = g.attributes, ke = new Int32Array(P.count).fill(-1), asal: number[] = [], i2 = new Uint32Array(idx.length); for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (ke[v] < 0) { ke[v] = asal.length; asal.push(v); } i2[i] = ke[v]; }
  const n = asal.length, pos = new Float32Array(n * 3), a = new Float32Array(n * 6);
  for (let j = 0; j < n; j++) { const i = asal[j]; pos[j * 3] = P.getX(i); pos[j * 3 + 1] = P.getY(i); pos[j * 3 + 2] = P.getZ(i); if (N) { a[j * 6] = N.getX(i); a[j * 6 + 1] = N.getY(i); a[j * 6 + 2] = N.getZ(i); } if (C) { a[j * 6 + 3] = C.getX(i); a[j * 6 + 4] = C.getY(i); a[j * 6 + 5] = C.getZ(i); } }
  const out: number[] = [], bobot = kasar ? [0.3, 0.3, 0.3, 5, 5, 5] : [ARAH, ARAH, ARAH, warna, warna, warna], pagar = ['ErrorAbsolute' as const, ...(tepi ? ['LockBorder' as const] : []), ...(kasar ? ['Permissive' as const] : [])];
  // batang yang lebih tipis dari galatnya akan gepeng dan hilang (jeruji roda, keranjang, antena), jadi galatnya mengikuti tebalnya sendiri
  for (const [e, isi] of batang && !tepi && !kasar ? menurutTebal(i2, pos, galat) : [[galat, i2] as const]) for (const j of MeshoptSimplifier.simplifyWithAttributes(isi, pos, 3, a, 6, bobot.map((k) => k * e), null, 0, e, pagar)[0]) out.push(asal[j]);
  return out;
}
/** Bentuk baru yang lebih ringan, hanya berisi titik yang masih dipakai. Kalau hampir tidak berkurang, bentuk aslinya yang dikembalikan. */
export function kecilkan(g: THREE.BufferGeometry, galat: number, { kasar = false, batang = false } = {}) {
  const idx = indeksRingan(g, galat, undefined, { kasar, batang }); if (!idx.length || idx.length > g.index!.count * 0.88) return g;
  const ke = new Map<number, number>(), baru = Array.from(idx, (v) => { let j = ke.get(v); if (j === undefined) ke.set(v, (j = ke.size)); return j; }), h = new THREE.BufferGeometry();
  for (const [nama, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
    const l = a.itemSize, asal = (a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? null : a.array, jenis = (asal ?? (a as unknown as THREE.InterleavedBufferAttribute).data.array).constructor as new (n: number) => THREE.TypedArray, b = new THREE.BufferAttribute(new jenis(ke.size * l), l, a.normalized);
    for (const [dari, j] of ke) for (let k = 0; k < l; k++) asal ? (b.array[j * l + k] = asal[dari * l + k]) : b.setComponent(j, k, a.getComponent(dari, k));
    h.setAttribute(nama, b);
  }
  h.setIndex(baru); return h;
}

export type Rentang = [awal: number, jumlah: number];
/** Satu bentuk dengan beberapa versi di satu indeks. `rentang[0]` = penuh, lalu makin ringan, masing-masing dipakai mulai `jarak[i - 1]` meter dari kamera. */
export interface Versi { rentang: Rentang[]; jarak: number[]; bayang: Rentang; /** Versi sisanya yang masih menunggu dicicil. Panggil kalau dibutuhkan sekarang juga. */ sisa?: () => void }
/** Ganti indeksnya dengan semua versi yang disambung berurutan. Yang tergambar biasa tetap versi pertama. */
export function sambung(g: THREE.BufferGeometry, isi: ArrayLike<number>[]): Rentang[] {
  const n = isi.reduce((a, q) => a + q.length, 0), d = g.attributes.position.count > 65535 ? new Uint32Array(n) : new Uint16Array(n); let awal = 0;
  const r = isi.map((q): Rentang => { d.set(q, awal); awal += q.length; return [awal - q.length, q.length]; }); g.setIndex(new THREE.BufferAttribute(d, 1)); g.setDrawRange(...r[0]); return r;
}
/** Pekerjaan yang dicicil sesudah game terbuka, supaya memuatnya tidak bertambah lama. Selama belum selesai yang tergambar versi lengkapnya. */
const cicilan: (() => void)[] = [];
const cicil = () => { const t = performance.now(); while (cicilan.length && performance.now() - t < 5) cicilan.shift()!(); if (cicilan.length) setTimeout(cicil, 25); };
export function nanti(f: () => void) { if (cicilan.push(f) === 1) setTimeout(cicil, 25); }
const simpanan = new WeakMap<THREE.BufferGeometry, Versi>();
/** Buat versi ringan dari `tahap` ([jarak, galat] dalam meter) dan satu untuk bayangan. Bentuk yang dipakai bersama cukup dibuat sekali. */
export function buatVersi(g: THREE.BufferGeometry, tahap: [jarak: number, galat: number][], bayang: number, pilihan: { warna?: number; tepi?: boolean } = {}): Versi {
  const ada = simpanan.get(g); if (ada) return ada; const penuh: Rentang = [0, g.index!.count], v: Versi = { rentang: [penuh], jarak: [], bayang: penuh }; simpanan.set(g, v); nanti(() => lengkapi(g, v, tahap, bayang, pilihan)); return v;
}
function lengkapi(g: THREE.BufferGeometry, v: Versi, tahap: [jarak: number, galat: number][], bayang: number, pilihan: { warna?: number; tepi?: boolean }) {
  const asli = g.index!.array.slice(), isi: ArrayLike<number>[] = [asli]; for (const [, e] of tahap) isi.push(indeksRingan(g, e, isi[isi.length - 1], pilihan)); // dari versi sebelumnya, bukan dari yang penuh: jauh lebih cepat
  const dari = tahap.filter(([, e]) => e < bayang).length, r = sambung(g, [...isi, bayang ? indeksRingan(g, bayang, isi[dari], pilihan) : []]);
  Object.assign(v, { bayang: r.pop()!, rentang: r, jarak: tahap.map(([j]) => j) });
}
/** Jarak mundur sebelum kembali ke versi yang lebih lengkap, dibanding jarak gantinya. Selama adegan, yang sedekat ini (m) selalu lengkap. */
const SELA = 0.12, ADEGAN = 20, /** Dari sini (m) bayangannya cukup dari versi paling ringan. */ TEDUH_JAUH = 16;
const jarakMata = (m: THREE.Object3D, k: THREE.Camera) => { const a = m.matrixWorld.elements, b = k.matrixWorld.elements; return Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]); };
/** Versi ke berapa untuk jarak `d`, kalau sebelumnya versi `kini`. */
export function pilihTahap(jarak: number[], d: number, kini: number) { let n = 0; while (n < jarak.length && d > jarak[n] * hemat.dekat * (kini > n ? 1 - SELA : 1)) n++; return n; }
/** Pilih versinya tiap kali digambar. `sedikitnya` = versi paling lengkap yang masih boleh. Di pantulan air gambarnya kecil, jadi dianggap lebih jauh. */
export function pasangVersi(m: THREE.Mesh, v: Versi, sedikitnya?: () => number, jarak: (m: THREE.Mesh, k: THREE.Camera) => number = jarakMata) {
  if (import.meta.env?.DEV) for (const [n, a] of Object.entries(m.geometry.attributes)) if (a.count < m.geometry.attributes.position.count) console.error(`Data titik "${n}" kurang (${a.count} dari ${m.geometry.attributes.position.count}): di Safari benda ini tidak tergambar`);
  const g = m.geometry, jauh = () => { const akhir = v.rentang[v.rentang.length - 1]; return akhir[1] < v.bayang[1] ? akhir : v.bayang; }, utuh = () => g.setDrawRange(...v.rentang[0]); let kini = 0;
  m.onBeforeShadow = (_r, _o, k) => g.setDrawRange(...(jarakMata(m, k) > TEDUH_JAUH && !hemat.adegan ? jauh() : v.bayang)); m.onAfterShadow = m.onAfterRender = utuh;
  m.onBeforeRender = (_r, _s, k) => {
    const d = jarak(m, k), min = sedikitnya?.() ?? 0; if (hemat.cermin) { g.setDrawRange(...v.rentang[Math.max(min, pilihTahap(v.jarak, d / hemat.cermin, 0))]); return; }
    kini = hemat.adegan && d < ADEGAN ? 0 : pilihTahap(v.jarak, d, kini); g.setDrawRange(...v.rentang[Math.max(min, kini)]);
  };
}
const KE = new THREE.Vector3();
/** Untuk bentuk besar yang diam di koordinat dunia, misalnya sepetak tanah: jaraknya dihitung dari tepi kotaknya. */
export const jarakKotak = (m: THREE.Mesh, k: THREE.Camera) => m.geometry.boundingBox!.distanceToPoint(KE.setFromMatrixPosition(k.matrixWorld));
