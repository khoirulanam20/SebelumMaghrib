import * as THREE from 'three';
import { nightMat } from '../core/materials';
import { LAYER_BAYANGAN } from './bayangan';
import { hemat } from './kualitas';
import { kecilkan } from './versi';

/** Satu potong model: geometri aslinya dipakai bersama, letaknya sendiri-sendiri. */
export interface Potong { geo: THREE.BufferGeometry; mat: THREE.Material; m: THREE.Matrix4; warna?: THREE.Color; /** Alfa warnanya: nomor lapisan kulit (render/kulitBenda.ts). */ lapis?: number }
/** Mesh, nomor tempatnya, nomor bentuknya dari yang penuh sampai yang paling ringan, lalu letak aslinya. */
export type Letak = [THREE.BatchedMesh, number, number[], THREE.Matrix4];
/** `batas` = jarak pergantian ke `jauh` dalam meter. Tanpa versi jauh, benda disembunyikan. */
export interface Benda { nama: string; x: number; z: number; batas: number; hilang: number; dekat: Potong[]; jauh: Potong[]; bayang: Potong[]; kecil: boolean; box: THREE.Box3; bola: THREE.Sphere; terlihat: boolean; teduh: boolean; tampil: 'dekat' | 'jauh' | 'tidak'; /** Seberapa ringan bentuk yang dipakai: 0 = penuh. */ ringan: number; /** Ukurannya saat ini dalam perenambelasan: 16 = penuh. */ besar: number; tertutup: boolean; letak: { dekat: Letak[]; jauh: Letak[]; bayang: Letak[] } }

/** Semua benda yang digambar lewat BatchedMesh. render/culling.ts membaca daftar ini. */
export const benda: Benda[] = [];
/** Benda baru kembali ke versi dekat setelah kamera mendekat sejauh ini dari jarak pergantiannya, supaya tidak berkedip di batas. */
const SELA = 3, PUTIH = new THREE.Color(1, 1, 1);
/** Bentuk yang makin ringan dipakai mulai jarak ini (m) dari permukaan bendanya. Galatnya (m) selalu di bawah satu piksel di jarak itu, jadi pergantiannya tidak terlihat. */
const RINGAN: [jarak: number, galat: number][] = [[6, 0.0035], [12, 0.007], [22, 0.012], [40, 0.016], [70, 0.02], [90, 0.03], [150, 0.08]];
/** Garis baju di jemuran pecah kalau diringankan dari dekat, jadi tahap pertamanya dilewati. */
const UTUH = /^jemuran/; // gelombang atap seng juga: kalau diringankan jadi rata
/** Bentuk khusus untuk yang lebih jauh dari `SAMAR` meter, misalnya pohon: daunnya kartu lepas, jadi tidak bisa diringankan sendiri. */
export const samarDari = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
const SAMAR = 70, JAUH_SEKALI = 150;
/** Dari `JAUH_SEKALI` meter, rusuk bangunan boleh menyatu. Yang tipis seperti antena dan pagar tidak, karena akan hilang. */
const BANGUNAN = /^(rumah|musala|sekolah|balai)/;
/** Yang isinya batang-batang tipis. */
const JERUJI = /^(antena|pagar|jemuran)/;
/** Semak setinggi betis di kejauhan itu hanya beberapa piksel: gumpalan di balik daunnya tidak terlihat. */
const inti = (g: THREE.BufferGeometry, m: THREE.Material) => { if (!g.boundingBox) g.computeBoundingBox(); return !m.alphaTest && g.boundingBox!.max.y - g.boundingBox!.min.y < 1.2; };
const kosong = (g: THREE.BufferGeometry) => { const h = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) h.setAttribute(n, new THREE.BufferAttribute(a.array.slice(0, a.itemSize * 3), a.itemSize, a.normalized)); h.setIndex([0, 0, 0]); return h; };

/** `bayang` = potongan khusus bayangan; tanpa itu bayangannya dibuat bayangan.ts. `kecil` = tidak perlu diperiksa occlusion. `hilang` = jarak sejak benda tidak digambar sama sekali. */
export function daftar(nama: string, x: number, z: number, batas: number, dekat: Potong[], jauh: Potong[] = [], { bayang = [] as Potong[], kecil = false, hilang = Infinity } = {}) {
  const box = new THREE.Box3(), b = new THREE.Box3();
  for (const p of [...dekat, ...jauh]) { if (!p.geo.boundingBox) p.geo.computeBoundingBox(); box.union(b.copy(p.geo.boundingBox!).applyMatrix4(p.m)); }
  // sisa 0,3 m untuk goyangan angin
  const bola = box.getBoundingSphere(new THREE.Sphere()); bola.radius += 0.3;
  benda.push({ bola, terlihat: true, teduh: true, nama, x, z, batas, hilang, dekat, jauh, bayang, kecil, box, tampil: 'dekat', ringan: 0, besar: 16, tertutup: false, letak: { dekat: [], jauh: [], bayang: [] } });
}

/** Satu BatchedMesh per bahan. Tiap bentuk disimpan sekali, lalu kartu grafis menggambarnya di banyak tempat dalam satu perintah. */
export function susun(scene: THREE.Scene) {
  const per = new Map<string, { p: Potong; ke: Letak[] }[]>();
  const utuh = new Set<THREE.BufferGeometry>(); for (const b of benda) if (UTUH.test(b.nama)) for (const p of [...b.dekat, ...b.jauh]) utuh.add(p.geo);
  const ombak = new Set<THREE.BufferGeometry>(); for (const b of benda) for (const p of [...b.dekat, ...b.jauh]) if ((p.mat as THREE.MeshToonMaterial).map?.name === 'seng') ombak.add(p.geo);
  const kotak = new Set<THREE.BufferGeometry>(); for (const b of benda) if (BANGUNAN.test(b.nama)) for (const p of [...b.dekat, ...b.jauh]) kotak.add(p.geo);
  const jeruji = new Set<THREE.BufferGeometry>(); for (const b of benda) if (JERUJI.test(b.nama)) for (const p of [...b.dekat, ...b.jauh]) jeruji.add(p.geo);
  for (const b of benda) for (const v of ['dekat', 'jauh', 'bayang'] as const) for (const p of b[v]) { const k = `${v === 'bayang'},${p.mat.uuid}`; if (!per.has(k)) per.set(k, []); per.get(k)!.push({ p, ke: b.letak[v] }); }
  for (const [k, isi] of per) {
    const mat = isi[0].p.mat, asal = new Set(isi.map((q) => q.p.geo)), versi = new Map([...asal].map((g) => [g, k.startsWith('true') ? [g] : RINGAN.reduce((a, [jarak, e]) => { const s = samarDari.get(g); if (s) { a.push(jarak < SAMAR ? g : jarak < JAUH_SEKALI ? s : inti(s, mat) ? kosong(s) : kecilkan(s, e)); return a; } if ((jarak < 20 && utuh.has(g)) || (jarak < SAMAR && ombak.has(g))) { a.push(g); return a; } if (jarak === SAMAR || (jarak === JAUH_SEKALI && !kotak.has(g))) return [...a, a[a.length - 1]]; const lalu = a[a.length - 1], r = kecilkan(lalu, e, { kasar: jarak === JAUH_SEKALI && !(mat as THREE.MeshToonMaterial).map, batang: jeruji.has(g) }); a.push(r.index!.count < lalu.index!.count ? r : lalu); return a; }, [g])])), bentuk = new Set([...versi.values()].flat()); let titik = 0, indeks = 0;
    for (const g of bentuk) { titik += g.attributes.position.count; indeks += g.index!.count; }
    const mesh = new THREE.BatchedMesh(isi.length, titik, indeks, mat), id = new Map([...bentuk].map((g) => [g, mesh.addGeometry(g)]));
    for (const { p, ke } of isi) { const i = mesh.addInstance(id.get(p.geo)!); mesh.setMatrixAt(i, p.m); if (p.warna || p.lapis) mesh.setColorAt(i, p.warna ?? PUTIH); if (p.lapis) { const t = (mesh as unknown as { _colorsTexture: THREE.DataTexture })._colorsTexture; (t.image.data as Float32Array)[i * 4 + 3] = p.lapis; } ke.push([mesh, i, versi.get(p.geo)!.map((g) => id.get(g)!), p.m]); }
    // yang di luar pandangan sudah disaring sekali per frame oleh saring(); pemeriksaan bawaan BatchedMesh lebih mahal di CPU
    mesh.frustumCulled = mesh.perObjectFrustumCulled = mesh.sortObjects = false; mesh.receiveShadow = mat !== nightMat; mesh.name = 'kumpulan'; mesh.userData.bentuk = new Map([...id].map(([g, n]) => [n, g])); scene.add(mesh);
    if (k.startsWith('true')) { mesh.layers.set(LAYER_BAYANGAN); mesh.castShadow = true; }
  }
}

function terapkan(b: Benda) {
  for (const v of ['dekat', 'jauh'] as const) { const on = b.terlihat && b.tampil === v && !b.tertutup; for (const [m, i, v3] of b.letak[v]) { m.setVisibleAt(i, on); if (on) m.setGeometryIdAt(i, v3[Math.min(b.ringan, v3.length - 1)]); } }
}
/** Di meter-meter terakhir sebelum hilang, barang kecil mengecil sedikit demi sedikit ke alasnya, jadi tidak ada yang muncul atau lenyap sekaligus. */
const SURUT = 24;
const susut = new THREE.Matrix4(), skala = new THREE.Vector3();
function ukur(b: Benda, n: number) {
  b.besar = n; for (const v of ['dekat', 'jauh'] as const) for (const [m, i, , asal] of b.letak[v]) m.setMatrixAt(i, n === 16 ? asal : susut.copy(asal).scale(skala.setScalar(n / 16)));
}
/** Pilih versi dekat atau jauh menurut posisi kamera. */
export function pilihVersi(p: THREE.Vector3) {
  for (const b of benda) {
    const d = Math.hypot(p.x - b.x, p.z - b.z), hilang = Math.min(b.hilang * Math.min(1, hemat.benda), hemat.pandang + b.bola.radius) - (b.tampil === 'tidak' ? SELA : 0); // yang lewat jarak pandang sudah tertutup kabut
    const t = d < hilang && d < b.batas * hemat.benda - (b.tampil === 'dekat' ? 0 : SELA) ? 'dekat' : b.jauh.length && d < hilang ? 'jauh' : 'tidak';
    const muka = Math.max(0, d - b.bola.radius) / hemat.benda; let n = 0; while (n < RINGAN.length && muka > RINGAN[n][0] - (b.ringan > n ? SELA : 0)) n++;
    const besar = b.hilang < Infinity && t !== 'tidak' ? Math.min(16, Math.max(1, Math.ceil(((hilang - d) / SURUT) * 16))) : 16; if (besar !== b.besar && t !== 'tidak') ukur(b, besar);
    if (t !== b.tampil || n !== b.ringan) { b.tampil = t; b.ringan = n; terapkan(b); }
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
