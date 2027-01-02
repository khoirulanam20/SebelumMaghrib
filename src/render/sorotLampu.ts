import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { walkHeight } from '../world/layout';
import { hemat } from './kualitas';
import { tanpaPantul } from './air';

/** Kerucut cahaya di bawah lampu jalan dan lingkaran terangnya di tanah. Keduanya gambar biasa, bukan sumber cahaya, jadi jumlah lampunya tidak menambah beban bahan lain. */
interface Lampu { x: number; y: number; z: number; /** Jari-jari terangnya di tanah. */ r: number; kerucut: boolean; /** Ikut padam waktu warung Mbah tutup. */ warung: boolean }
const daftar: Lampu[] = [];
/** Semua lampu yang tercatat, untuk yang perlu tahu letaknya (laron di render/udara.ts). */
export const LAMPU_JALAN: readonly Readonly<Lampu>[] = daftar;
export const catatLampu = (x: number, y: number, z: number, r: number, { kerucut = true, warung = false } = {}) => { daftar.push({ x, y, z, r, kerucut, warung }); };

/** Cahaya dari jendela atau layar yang jatuh ke bidang datar: lantai teras, tanah, atau dindingnya sendiri. Empat sudutnya di dunia, `pusat` = titik paling terang (0 sampai 1 di kedua arah), `cat` = warnanya. */
interface Bidang { sudut: [number, number, number][]; pusat: [number, number]; cat: number; kuat: number }
const bidang: Bidang[] = [];
export const catatBidang = (q: Bidang) => { bidang.push(q); };
const u = { nyala: { value: 0 }, warung: { value: 1 }, warna: { value: new THREE.Color(0xffc878) } }, semua: THREE.Mesh[] = [];
/** Alfa layar dipakai pendar, jadi tidak disentuh. */
const campur = (src: THREE.BlendingSrcFactor): THREE.ShaderMaterialParameters => ({ uniforms: u, transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: src, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
const KEPALA = 'uniform float nyala; uniform float warung; uniform vec3 warna; varying vec3 vP;';
const bahanKerucut = () => new THREE.ShaderMaterial({ ...campur(THREE.OneFactor), side: THREE.DoubleSide,
  vertexShader: 'attribute vec2 isi; varying vec2 vIsi; varying vec3 vP; varying vec3 vN; void main(){ vIsi = isi; vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
  // tepinya melebur, habis sebelum menyentuh tanah, dan memudar kalau kamera mendekat, jadi tidak pernah ada garis potong
  fragmentShader: `${KEPALA} varying vec2 vIsi; varying vec3 vN; void main(){ vec3 v = cameraPosition - vP; float d = length(v), tepi = abs(dot(normalize(vN.xz), normalize(v.xz)));
    float k = tepi * tepi * vIsi.x * vIsi.x * smoothstep(1., .9, vIsi.x) * smoothstep(1.5, 6., d) * (1. - smoothstep(70., 130., d)); gl_FragColor = vec4(warna * k * .2 * nyala * mix(1., warung, vIsi.y), 0.); }` });
/** Mengalikan warna tanah yang sudah tergambar, jadi corak paving dan aspalnya tetap terlihat. */
const bahanBidang = () => new THREE.ShaderMaterial({ ...campur(THREE.DstColorFactor), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: 'attribute vec3 cat; attribute vec2 isi; varying vec2 vIsi; varying vec3 vCat; varying vec3 vP; void main(){ vIsi = isi; vCat = cat; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform float nyala; varying vec2 vIsi; varying vec3 vCat; varying vec3 vP; void main(){ float a = max(0., 1. - length(vIsi)), k = a * a * (3. - 2. * a) * (1. - smoothstep(70., 120., length(cameraPosition - vP))); gl_FragColor = vec4(vCat * k * nyala, 0.); }' });
function jadiBidang(q: Bidang) {
  const [a, b, c, d] = q.sudut, [px, py] = q.pusat, pos = [a, b, c, a, c, d].flat(), isi = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].flatMap(([s, t]) => [(s - px) / Math.max(px, 1 - px), (t - py) / Math.max(py, 1 - py)]), w = new THREE.Color(q.cat).multiplyScalar(q.kuat), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('isi', new THREE.Float32BufferAttribute(isi, 2)); g.setAttribute('cat', new THREE.Float32BufferAttribute(Array.from({ length: 6 }, () => w.toArray()).flat(), 3)); return g;
}
const bahanTanah = () => new THREE.ShaderMaterial({ ...campur(THREE.DstColorFactor), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  vertexShader: 'attribute vec2 isi; varying vec2 vIsi; varying vec3 vP; void main(){ vIsi = isi; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
  fragmentShader: `${KEPALA} varying vec2 vIsi; void main(){ float a = 1. - vIsi.x, k = a * a * (3. - 2. * a) * (1. - smoothstep(90., 150., length(cameraPosition - vP))); gl_FragColor = vec4(warna * k * 3. * nyala * mix(1., warung, vIsi.y), 0.); }` });

const CINCIN = 9, RUAS = 22;
function genangan(q: Lampu) {
  const pos: number[] = [], isi: number[] = [], idx: number[] = [];
  for (let i = 0; i <= CINCIN; i++) for (let j = 0; j < RUAS; j++) { const a = (j / RUAS) * Math.PI * 2, r = (q.r * i) / CINCIN, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; pos.push(x, walkHeight(x, z) + 0.022, z); isi.push(i / CINCIN, +q.warung); if (i) { const p = (i - 1) * RUAS + j, k = (i - 1) * RUAS + ((j + 1) % RUAS); idx.push(p, k, p + RUAS, k, k + RUAS, p + RUAS); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('isi', new THREE.Float32BufferAttribute(isi, 2)); g.setIndex(idx); return g;
}
function kerucut(q: Lampu) {
  const g = new THREE.CylinderGeometry(0.1, q.r * 0.72, q.y, 20, 6, true).translate(q.x, q.y / 2, q.z), p = g.attributes.position, isi = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { isi[i * 2] = Math.max(0, p.getY(i) / q.y); isi[i * 2 + 1] = +q.warung; } g.deleteAttribute('uv'); g.setAttribute('isi', new THREE.BufferAttribute(isi, 2)); return g;
}
/** Kampung dan pasar dipisah, supaya yang tidak terlihat dilewati. */
export function pasangSorot(scene: THREE.Scene) {
  const k = bahanKerucut(), t = bahanTanah();
  if (bidang.length) { const m = new THREE.Mesh(mergeGeometries(bidang.map(jadiBidang)), bahanBidang()); m.name = 'sorot layar'; m.renderOrder = -0.3; m.visible = false; m.matrixAutoUpdate = false; semua.push(m); tanpaPantul.push(m); scene.add(m); }
  for (const sisi of [daftar.filter((q) => q.x < 150), daftar.filter((q) => q.x >= 150)]) for (const [isi, mat, urut] of [[sisi.map(genangan), t, -0.3], [sisi.filter((q) => q.kerucut).map(kerucut), k, 5]] as const) {
    if (!isi.length) continue; const m = new THREE.Mesh(mergeGeometries([...isi]), mat); m.name = 'sorot lampu'; m.renderOrder = urut; m.visible = false; m.matrixAutoUpdate = false; semua.push(m); tanpaPantul.push(m); scene.add(m);
  }
}
/** `malam` 0 sampai 1, `warung` = terangnya lampu warung. */
export function aturSorotLampu(malam: number, warung: number) { u.nyala.value = malam * malam; u.warung.value = warung; const ya = hemat.udara > 0 && malam > 0.03; for (const m of semua) m.visible = ya; }
