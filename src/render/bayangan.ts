import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

/** Layer 0 = kamera, layer 1 = kamera bayangan. Benda yang hanya di layer 1 tidak terlihat, tapi bayangannya ada. */
export const LAYER_BAYANGAN = 1;
/** Petak mesh bayangan dalam meter. Area bayangan 80 m, jadi petak kecil membuat yang di luar area tidak ikut digambar. */
const PETAK = 16;
/** Galat penyederhanaan model dalam meter. Satu piksel peta bayangan sekitar 0,04 m. */
const GALAT = 0.02;
await MeshoptSimplifier.ready;

/**
 * Indeks segitiga yang disederhanakan. Titik yang posisinya sama disatukan supaya sambungan tekstur tidak menahan penyederhanaan.
 * Hanya titik unik yang dikirim: kembaran yang tidak terpakai pun membuat meshopt mengunci tepinya.
 */
export function ringkas(pos: Float32Array, idx: ArrayLike<number>, galat = GALAT) {
  const kembar = MeshoptSimplifier.generatePositionRemap(pos, 3), ke = new Uint32Array(kembar.length), asal: number[] = [], out = new Uint32Array(idx.length); let n = 0;
  for (let i = 0; i < ke.length; i++) if (kembar[i] === i) { ke[i] = asal.length; asal.push(i); }
  for (let i = 0; i < ke.length; i++) ke[i] = ke[kembar[i]];
  for (let i = 0; i < idx.length; i += 3) {
    const a = ke[idx[i]], b = ke[idx[i + 1]], c = ke[idx[i + 2]];
    if (a !== b && b !== c && a !== c) { out[n++] = a; out[n++] = b; out[n++] = c; }
  }
  const unik = new Float32Array(asal.length * 3); asal.forEach((i, j) => unik.set(pos.subarray(i * 3, i * 3 + 3), j * 3));
  return MeshoptSimplifier.simplify(out.slice(0, n), unik, 3, 0, galat, ['ErrorAbsolute'])[0].map((j) => asal[j]);
}

/** Posisi biasa (bukan terkuantisasi) dari sebuah geometri. */
export function posisi(g: THREE.BufferGeometry) {
  const p = g.attributes.position, out = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { out[i * 3] = p.getX(i); out[i * 3 + 1] = p.getY(i); out[i * 3 + 2] = p.getZ(i); }
  return out;
}

const kunci = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); const b = g.boundingBox!; return `${Math.floor((b.min.x + b.max.x) / 2 / PETAK)},${Math.floor((b.min.z + b.max.z) / 2 / PETAK)}`; };
function pasang(scene: THREE.Scene, g: THREE.BufferGeometry, mat: THREE.Material) {
  const m = new THREE.Mesh(g, mat); m.name = 'bayangan'; m.castShadow = true; m.layers.set(LAYER_BAYANGAN); scene.add(m);
}

/** Bayangan daun bertopeng: hanya posisi dan uv, digabung per petak. */
export function bayanganDaun(scene: THREE.Scene, list: THREE.BufferGeometry[], mat: THREE.Material) {
  const petak = new Map<string, THREE.BufferGeometry[]>();
  for (const g of list) {
    const k = kunci(g), q = new THREE.BufferGeometry(); for (const n of ['position', 'uv']) q.setAttribute(n, g.attributes[n]); q.setIndex(g.index);
    if (!petak.has(k)) petak.set(k, []); petak.get(k)!.push(q);
  }
  for (const isi of petak.values()) pasang(scene, mergeGeometries(isi), mat);
}

/**
 * Bayangan semua benda diam: hanya posisi, digabung per petak lintas bahan. Geometri harus dalam koordinat dunia dan bersisi satu.
 * `bentuk` = satu geometri per bentuk sederhana (balok, bola daun, batang). Galatnya mengikuti ukurannya supaya kabel tipis tidak hilang.
 */
export function bayanganDiam(scene: THREE.Scene, bentuk: THREE.BufferGeometry[], model: THREE.BufferGeometry[]) {
  type Isi = { pos: number[]; idx: number[] };
  const petak = new Map<string, { bentuk: Isi; model: Isi }>(), mat = new THREE.MeshBasicMaterial(), kosong = (): Isi => ({ pos: [], idx: [] });
  /** Tambahkan segitiga beserta titik yang dipakainya saja. */
  const salin = (ke: Isi, pos: ArrayLike<number>, idx: ArrayLike<number>) => {
    const baru = new Map<number, number>();
    for (let i = 0; i < idx.length; i++) {
      const v = idx[i]; let j = baru.get(v);
      if (j === undefined) { baru.set(v, (j = ke.pos.length / 3)); ke.pos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); }
      ke.idx.push(j);
    }
  };
  for (const jenis of ['bentuk', 'model'] as const) for (const g of jenis === 'bentuk' ? bentuk : model) {
    const k = kunci(g), b = g.boundingBox!;
    if (!petak.has(k)) petak.set(k, { bentuk: kosong(), model: kosong() });
    const pos = posisi(g), idx = g.index?.array ?? Uint32Array.from({ length: pos.length / 3 }, (_, i) => i), s = b.getSize(new THREE.Vector3());
    salin(petak.get(k)![jenis], pos, jenis === 'bentuk' ? ringkas(pos, idx, idx.length > 36 ? 0.06 * Math.min(s.x, s.y, s.z, 1.5) : 0) : idx);
  }
  for (const { bentuk: out, model: m } of petak.values()) {
    const pos = new Float32Array(m.pos); if (m.idx.length) salin(out, pos, ringkas(pos, m.idx));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3)); g.setIndex(out.idx);
    pasang(scene, g, mat);
  }
}

/** Pakai versi sederhana dari mesh yang sama (indeksnya disambung di belakang) khusus saat menggambar bayangan. */
export function bayanganRingan(m: THREE.Mesh, galat: number) {
  const g = (m.geometry = m.geometry.clone()), asli = g.index!, low = ringkas(posisi(g), asli.array, galat);
  const idx = g.attributes.position.count > 65535 ? new Uint32Array(asli.count + low.length) : new Uint16Array(asli.count + low.length);
  idx.set(asli.array); idx.set(low, asli.count); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, asli.count);
  m.onBeforeShadow = () => g.setDrawRange(asli.count, low.length); m.onAfterShadow = () => g.setDrawRange(0, asli.count);
}
