import * as THREE from 'three';
import { soft } from '../core/materials';
import { hemat } from '../render/kualitas';
import { indeksRingan, nanti, pilihTahap } from '../render/versi';
import type { Bentuk, Rentang } from './bentukKendaraan';

// Kaca kendaraan. Dari jauh kacanya buram dan menyatu dengan badannya. Dari dekat digambar kaca bening di tempat yang persis sama, lengkap dengan isi di baliknya.
// Tepat di jarak pergantiannya kaca bening itu masih buram dan warnanya sama, lalu makin bening selagi mendekat, jadi pergantiannya tidak terlihat.

/** Jarak kamera (m) saat kacanya sudah bening, dan saat masih buram. */
const BENING = 11, BURAM = 17;
const uBening = { value: new THREE.Vector2(BENING, BURAM) };
/** Yang bertulang dan yang diam memakai bahan sendiri, supaya shadernya tidak berganti-ganti dalam satu gambar. */
const simpanan: THREE.MeshToonMaterial[] = [];
const kaca = (diam: 0 | 1) => {
  if (simpanan[diam]) return simpanan[diam]; const bahan = (simpanan[diam] = soft({ vertexColors: true, transparent: true, depthWrite: false }));
  bahan.onBeforeCompile = (s) => {
    s.uniforms.uBening = uBening; s.vertexShader = 'uniform vec2 uBening; varying float vBening;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvBening = 1. - smoothstep(uBening.x, uBening.y, length((modelViewMatrix * vec4(0., 1., 0., 1.)).xyz) + .1);');
    s.fragmentShader = 'varying float vBening;\n' + s.fragmentShader.replace('#include <color_fragment>', 'diffuseColor *= vec4(vColor.rgb, mix(1., vColor.a, vBening));');
  };
  bahan.customProgramCacheKey = () => 'kacaKendaraan'; return bahan;
};
const A = new THREE.Vector3();
/** Badannya dari jauh: [jarak dari kamera, galat] dalam meter. Bayangannya memakai versi pertama. */
const TAHAP: [number, number][] = [[24, 0.008], [60, 0.03]], JARAK = TAHAP.map(([j]) => j);
/** Versi ringan dari lapisan jauhnya, disambung di belakang indeks. Dibuat sekali untuk tiap bentuk. */
function ringankan(g: THREE.BufferGeometry, r: Rentang): [number, number][] {
  const out: [number, number][] = TAHAP.map(() => r.jauh as [number, number]); nanti(() => {
  const asli = g.index!.array, [a, j] = r.jauh, isi: number[][] = []; for (const [, e] of TAHAP) isi.push(indeksRingan(g, e, isi[isi.length - 1] ?? asli.slice(a, a + j))); const d = new (asli.constructor as Uint32ArrayConstructor)(asli.length + isi.reduce((n, q) => n + q.length, 0)); d.set(asli);
  let awal = asli.length; isi.forEach((q, i) => { d.set(q, awal); awal += q.length; out[i] = [awal - q.length, q.length]; }); g.setIndex(new THREE.BufferAttribute(d, 1)); }); return out;
}
/** Pasang kaca bening ke badan kendaraan dan atur versi mana yang digambar. `ganti` dipanggil dengan jarak kamera tiap kali badannya digambar; yang disembunyikan di situ berlaku mulai gambar berikutnya. */
export function pasangKaca(m: THREE.Mesh, bentuk: Bentuk, ganti?: (jarak: number, dekat: boolean) => void) {
  const { geo } = bentuk, r = geo.userData.rentang as Rentang, k = (m as THREE.SkinnedMesh).isSkinnedMesh ? new THREE.SkinnedMesh(bentuk.kaca, kaca(0)) : new THREE.Mesh(bentuk.kaca, kaca(1));
  if (k instanceof THREE.SkinnedMesh) { k.bind((m as THREE.SkinnedMesh).skeleton, new THREE.Matrix4()); k.boundingSphere = (m as THREE.SkinnedMesh).boundingSphere; } k.receiveShadow = true; k.visible = false; k.name = 'kaca'; m.add(k);
  const ringan = (r.ringan ??= ringankan(geo, r)); let kini = 0;
  m.onBeforeShadow = () => geo.setDrawRange(...ringan[0]);
  m.onAfterShadow = () => geo.setDrawRange(...(k.visible ? r.dekat : r.jauh));
  m.onBeforeRender = (_r, _s, cam) => { if (hemat.cermin) { geo.setDrawRange(...(k.visible ? r.dekat : ringan[0])); return; } geo.setDrawRange(...(k.visible ? r.dekat : kini ? ringan[kini - 1] : r.jauh)); uBening.value.set(BENING, BURAM).multiplyScalar(hemat.dekat); const d = A.set(0, 1, 0).applyMatrix4(m.matrixWorld).distanceTo(cam.getWorldPosition(B)); k.visible = d < BURAM * hemat.dekat; kini = pilihTahap(JARAK, d, kini); ganti?.(d, k.visible); };
  return k;
}
const B = new THREE.Vector3();
