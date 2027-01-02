import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder, toon } from './builder';
import { angin, kuatAngin } from './tumbuhan';

/**
 * Semua kain bendera yang berkibar: Merah Putih, bendera sudut lapangan, bendera segitiga di tali, dan sarung di benteng.
 * Kainnya bidang datar yang digerakkan di kartu grafis, jadi tidak ada hitungan per bingkai. Bendera yang berdekatan digabung satu gambar.
 */
type Warna = number | ((i: number, j: number) => number);
const KELOMPOK = 60, kumpul = new Map<string, THREE.BufferGeometry[]>();

/** Satu kain. Titik (x, y, z) = sudut atas yang terikat, `arah` = arah kainnya menjauh dari tiang (radian, 0 = +x). segitiga = digantung di tali lewat tepi atasnya. */
export function kainBendera(b: Builder, o: { x: number; y: number; z: number; w: number; h: number; warna: Warna; arah?: number; miring?: number; kibar?: number; segitiga?: boolean; fase?: number }) {
  const { w, h, segitiga = false } = o, n = segitiga ? 2 : 14, m = segitiga ? 4 : 5, kibar = o.kibar ?? (segitiga ? 0.07 : w * 0.085), gel = segitiga ? 2.2 : 6.8;
  const pos: number[] = [], col: number[] = [], kb: number[] = [], lr: number[] = [], c = new THREE.Color(), fase = o.fase ?? o.x * 1.7 + o.z * 0.9;
  const titik = (i: number, j: number) => {
    const u = i / n, v = j / m;
    if (segitiga) { pos.push((u - 0.5) * w * (1 - v), -v * h, 0); kb.push(v, v * gel + fase, kibar, gel); lr.push(0, -1 / h, 0); } // tergantung: makin ke bawah makin bebas
    else { pos.push(u * w * (1 - 0.05 * v), -v * h - 0.13 * h * u ** 1.6, 0); kb.push(u, u * gel + v * 1.1 + fase, kibar, gel); lr.push(1 / w, 0, 0); } // ujungnya sedikit terkulai
    c.toArray(col, col.length);
  };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { c.set(typeof o.warna === 'number' ? o.warna : o.warna(i / n, j / m)); for (const [p, q] of [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]]) titik(i + p, j + q); }
  const g = new THREE.BufferGeometry(), isi = (k: string, a: number[], s: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
  isi('position', pos, 3); isi('color', col, 3); isi('kibar', kb, 4); isi('lurus', lr, 3); isi('normal', pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3);
  const M = new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.y, o.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, o.arah ?? 0, o.miring ?? 0, 'YXZ')), new THREE.Vector3(1, 1, 1)).premultiply(b.letakKini);
  g.applyMatrix4(M); const L = g.attributes.lurus as THREE.BufferAttribute, R = new THREE.Matrix3().setFromMatrix4(M), a = new THREE.Vector3();
  for (let i = 0; i < L.count; i++) { a.fromBufferAttribute(L, i).applyMatrix3(R); L.setXYZ(i, a.x, a.y, a.z); }
  const kunci = `${Math.round(M.elements[12] / KELOMPOK)},${Math.round(M.elements[14] / KELOMPOK)}`; if (!kumpul.has(kunci)) kumpul.set(kunci, []); kumpul.get(kunci)!.push(g);
}

const GERAK = /* glsl */ `
  float bt = uAngin * 5.2, bk = (0.78 + 0.22 * sin(uAngin * 0.7 + kibar.y * 0.13)) * (1. + 0.45 * uKuat), bs = sin(kibar.y - bt), bc = cos(kibar.y - bt);
  float bg = kibar.z * bk * kibar.x * (bs + 0.25 * sin(kibar.y * 1.9 - bt * 1.6));
  float bl = kibar.z * bk * (bs + kibar.x * kibar.w * bc);`;
/** Dipanggil sekali sesudah seluruh dunia dibangun. */
export function pasangBendera(scene: THREE.Scene) {
  const mat = toon({ vertexColors: true, side: THREE.DoubleSide }), bayang = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  const kepala = 'attribute vec4 kibar;\nattribute vec3 lurus;\nuniform float uAngin, uKuat;\n';
  mat.onBeforeCompile = (s) => { s.uniforms.uAngin = angin; s.uniforms.uKuat = kuatAngin; s.vertexShader = kepala + s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${GERAK}\n  vec3 datar = objectNormal; objectNormal = normalize(datar - lurus * bl);`).replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += datar * bg;\n  vColor.rgb *= mix(1., mix(.66, 1.1, .5 + .5 * bc), min(1., kibar.x * 2.5)); // gelap terang lipatannya'); };
  bayang.onBeforeCompile = (s) => { s.uniforms.uAngin = angin; s.uniforms.uKuat = kuatAngin; s.vertexShader = kepala + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${GERAK}\n  transformed += normal * bg;`); };
  mat.customProgramCacheKey = () => 'bendera'; bayang.customProgramCacheKey = () => 'bendera-bayang';
  for (const isi of kumpul.values()) { const g = mergeGeometries(isi), q = new THREE.Mesh(g, mat); g.computeBoundingSphere(); g.boundingSphere!.radius += 0.2; q.customDepthMaterial = bayang; q.castShadow = q.receiveShadow = true; q.name = 'bendera'; scene.add(q); }
  kumpul.clear();
}
