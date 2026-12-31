import * as THREE from 'three';
import { soft } from '../core/materials';
import { hemat } from '../render/kualitas';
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
/** Pasang kaca bening ke badan kendaraan dan atur versi mana yang digambar. `ganti` dipanggil dengan jarak kamera tiap kali badannya digambar; yang disembunyikan di situ berlaku mulai gambar berikutnya. */
export function pasangKaca(m: THREE.Mesh, bentuk: Bentuk, ganti?: (jarak: number, dekat: boolean) => void) {
  const { geo } = bentuk, r = geo.userData.rentang as Rentang, k = (m as THREE.SkinnedMesh).isSkinnedMesh ? new THREE.SkinnedMesh(bentuk.kaca, kaca(0)) : new THREE.Mesh(bentuk.kaca, kaca(1));
  if (k instanceof THREE.SkinnedMesh) { k.bind((m as THREE.SkinnedMesh).skeleton, new THREE.Matrix4()); k.boundingSphere = (m as THREE.SkinnedMesh).boundingSphere; } k.receiveShadow = true; k.visible = false; k.name = 'kaca'; m.add(k);
  m.onBeforeShadow = () => geo.setDrawRange(...r.jauh);
  m.onAfterShadow = () => geo.setDrawRange(...(k.visible ? r.dekat : r.jauh));
  m.onBeforeRender = (_r, _s, cam) => { geo.setDrawRange(...(k.visible ? r.dekat : r.jauh)); uBening.value.set(BENING, BURAM).multiplyScalar(hemat.dekat); const d = A.set(0, 1, 0).applyMatrix4(m.matrixWorld).distanceTo(cam.getWorldPosition(B)); k.visible = d < BURAM * hemat.dekat; ganti?.(d, k.visible); };
  return k;
}
const B = new THREE.Vector3();
