import * as THREE from 'three';
import { nightMat } from '../core/materials';
import { LAYER_BAYANGAN } from './bayangan';
import { hemat } from './kualitas';

/** Satu potong model: geometri aslinya dipakai bersama, letaknya sendiri-sendiri. */
export interface Potong { geo: THREE.BufferGeometry; mat: THREE.Material; m: THREE.Matrix4; warna?: THREE.Color }
type Letak = [THREE.BatchedMesh, number];
/** `batas` = jarak pergantian ke `jauh` dalam meter. Tanpa versi jauh, benda disembunyikan. */
export interface Benda { nama: string; x: number; z: number; batas: number; hilang: number; dekat: Potong[]; jauh: Potong[]; bayang: Potong[]; kecil: boolean; box: THREE.Box3; bola: THREE.Sphere; terlihat: boolean; teduh: boolean; tampil: 'dekat' | 'jauh' | 'tidak'; tertutup: boolean; letak: { dekat: Letak[]; jauh: Letak[]; bayang: Letak[] } }

/** Semua benda yang digambar lewat BatchedMesh. render/culling.ts membaca daftar ini. */
export const benda: Benda[] = [];
/** Benda baru kembali ke versi dekat setelah kamera mendekat sejauh ini dari jarak pergantiannya, supaya tidak berkedip di batas. */
const SELA = 3;

/** `bayang` = potongan khusus bayangan; tanpa itu bayangannya dibuat bayangan.ts. `kecil` = tidak perlu diperiksa occlusion. `hilang` = jarak sejak benda tidak digambar sama sekali. */
export function daftar(nama: string, x: number, z: number, batas: number, dekat: Potong[], jauh: Potong[] = [], { bayang = [] as Potong[], kecil = false, hilang = Infinity } = {}) {
  const box = new THREE.Box3(), b = new THREE.Box3();
  for (const p of [...dekat, ...jauh]) { if (!p.geo.boundingBox) p.geo.computeBoundingBox(); box.union(b.copy(p.geo.boundingBox!).applyMatrix4(p.m)); }
  // sisa 0,3 m untuk goyangan angin
  const bola = box.getBoundingSphere(new THREE.Sphere()); bola.radius += 0.3;
  benda.push({ bola, terlihat: true, teduh: true, nama, x, z, batas, hilang, dekat, jauh, bayang, kecil, box, tampil: 'dekat', tertutup: false, letak: { dekat: [], jauh: [], bayang: [] } });
}

/** Satu BatchedMesh per bahan. Tiap bentuk disimpan sekali, lalu kartu grafis menggambarnya di banyak tempat dalam satu perintah. */
export function susun(scene: THREE.Scene) {
  const per = new Map<string, { p: Potong; ke: Letak[] }[]>();
  for (const b of benda) for (const v of ['dekat', 'jauh', 'bayang'] as const) for (const p of b[v]) { const k = `${v === 'bayang'},${p.mat.uuid}`; if (!per.has(k)) per.set(k, []); per.get(k)!.push({ p, ke: b.letak[v] }); }
  for (const [k, isi] of per) {
    const mat = isi[0].p.mat, bentuk = new Set(isi.map((q) => q.p.geo)); let titik = 0, indeks = 0;
    for (const g of bentuk) { titik += g.attributes.position.count; indeks += g.index!.count; }
    const mesh = new THREE.BatchedMesh(isi.length, titik, indeks, mat), id = new Map([...bentuk].map((g) => [g, mesh.addGeometry(g)]));
    for (const { p, ke } of isi) { const i = mesh.addInstance(id.get(p.geo)!); mesh.setMatrixAt(i, p.m); if (p.warna) mesh.setColorAt(i, p.warna); ke.push([mesh, i]); }
    // yang di luar pandangan sudah disaring sekali per frame oleh saring(); pemeriksaan bawaan BatchedMesh lebih mahal di CPU
    mesh.frustumCulled = mesh.perObjectFrustumCulled = mesh.sortObjects = false; mesh.receiveShadow = mat !== nightMat; mesh.name = 'kumpulan'; scene.add(mesh);
    if (k.startsWith('true')) { mesh.layers.set(LAYER_BAYANGAN); mesh.castShadow = true; }
  }
}

function terapkan(b: Benda) {
  for (const v of ['dekat', 'jauh'] as const) { const on = b.terlihat && b.tampil === v && !b.tertutup; for (const [m, i] of b.letak[v]) m.setVisibleAt(i, on); }
}
/** Pilih versi dekat atau jauh menurut posisi kamera. */
export function pilihVersi(p: THREE.Vector3) {
  for (const b of benda) {
    if (b.batas === Infinity && b.hilang === Infinity && !hemat.aktif && b.tampil === 'dekat') continue;
    const d = Math.hypot(p.x - b.x, p.z - b.z), hilang = Math.min(b.hilang, hemat.pandang + b.bola.radius) - (b.tampil === 'tidak' ? SELA : 0); // yang lewat jarak pandang sudah tertutup kabut
    const t = d < hilang && d < b.batas * hemat.dekat - (b.tampil === 'dekat' ? 0 : SELA) ? 'dekat' : b.jauh.length && d < hilang ? 'jauh' : 'tidak';
    if (t !== b.tampil) { b.tampil = t; terapkan(b); }
  }
}
const arah = new THREE.Vector3(), jarak = new THREE.Vector3();
/** Lepas benda di luar pandangan kamera, dan bayangan yang jatuh di luar area bayangan. Panggil sekali sebelum menggambar. */
export function saring(pandangan: THREE.Frustum, sun: THREE.DirectionalLight) {
  const k = sun.shadow.camera, luas = Math.hypot(k.right, k.top); arah.copy(sun.position).sub(sun.target.position).normalize();
  for (const b of benda) {
    const lihat = pandangan.intersectsSphere(b.bola); if (lihat !== b.terlihat) { b.terlihat = lihat; terapkan(b); }
    if (!b.bayang.length) continue;
    jarak.copy(b.bola.center).sub(sun.target.position); jarak.addScaledVector(arah, -jarak.dot(arah));
    const teduh = jarak.length() < luas + b.bola.radius; if (teduh !== b.teduh) { b.teduh = teduh; for (const [m, i] of b.letak.bayang) m.setVisibleAt(i, teduh); }
  }
}
export function tutupi(b: Benda, tertutup: boolean) { if (b.tertutup !== tertutup) { b.tertutup = tertutup; terapkan(b); } }
/** Mesh biasa dari satu versi, untuk pemeriksa di dev/ukur.ts. */
export const meshUji = (b: Benda, v: 'dekat' | 'jauh') => b[v].filter((p) => !p.mat.transparent).map((p) => { const m = new THREE.Mesh(p.geo, p.mat); m.matrixAutoUpdate = false; m.matrix.copy(p.m); m.matrixWorld.copy(p.m); return m; });
