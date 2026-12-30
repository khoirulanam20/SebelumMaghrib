import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { colliders } from './collision';
import { material, model, partOf, type ModelName } from '../core/assets';
import { cahaya, nightMat, soft, softFrom, type Cahaya } from '../core/materials';
import { bayanganDiam } from '../render/bayangan';
import { occluders } from '../render/occlusion';

export const toon = soft;

export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const CHUNK = 60, DETAIL_CHUNK = 24, DETAIL_FAR = 36, LOD_FAR = 30;
/** Perabot kecil: disembunyikan kalau jauh dari kamera. */
const DETAIL = /^(rumput|pot\d|semak|sepeda|ban$|pompa|telepon|gerobak|jemuran)/;
/** Alas yang tidak perlu membuat bayangan. */
const FLAT = /^(gang|jalan|rumput)/;
type Bucket = Map<string, { mat: THREE.Material; cast: boolean; list: THREE.BufferGeometry[] }>;
/** Mengumpulkan ribuan bentuk kecil lalu menggabungkannya per petak supaya draw call sedikit. */
export class Builder {
  private solid = new Map<string, THREE.BufferGeometry[]>();
  private glow = new Map<string, THREE.BufferGeometry[]>();
  private textured: Bucket = new Map();
  private detail: Bucket = new Map();
  private lods: { x: number; z: number; near: Bucket; far: Bucket }[] = [];
  private switches: { x: number; z: number; far: number; near: THREE.Object3D[]; other: THREE.Object3D[] }[] = [];
  private m = new THREE.Matrix4();
  private rot = 0;
  private signs: THREE.Object3D[] = [];

  at(x: number, y: number, z: number, rotY: number, fn: () => void) {
    const pm = this.m.clone(), pr = this.rot;
    this.m.multiply(new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z));
    this.rot += rotY;
    fn();
    this.m = pm; this.rot = pr;
  }

  add(geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1], glow?: Cahaya) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)).premultiply(this.m);
    g.applyMatrix4(m);
    const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const key = `${glow ? glow + ',' : ''}${Math.floor(m.elements[12] / CHUNK)},${Math.floor(m.elements[14] / CHUNK)}`;
    const map = glow ? this.glow : this.solid;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(g);
  }

  private collect(into: Bucket, chunk: number, name: ModelName, x: number, y: number, z: number, rotY: number, scale: number, part?: string) {
    const top = model(name, part); top.position.set(x, y, z); top.rotation.y = rotY; top.scale.setScalar(scale); top.updateMatrixWorld(true);
    top.traverse((o) => {
      const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
      const m = this.m.clone().multiply(mesh.matrixWorld), g = mesh.geometry.clone().applyMatrix4(m);
      const src = mesh.material as THREE.MeshStandardMaterial, mat = softFrom(src, !!g.attributes.color);
      // daun: bayangannya diwakili inti tajuk. genteng: diwakili papan di bawahnya
      const cast = mat !== nightMat && mat.side !== THREE.DoubleSide && src.name !== 'genteng' && !(part && FLAT.test(part));
      const key = `${mat.uuid},${cast},${Math.floor(m.elements[12] / chunk)},${Math.floor(m.elements[14] / chunk)}`;
      if (!into.has(key)) into.set(key, { mat, cast, list: [] });
      into.get(key)!.list.push(g);
    });
  }
  /** Model GLB lengkap dengan teksturnya, digabung per petak dan per bahan. */
  model(name: ModelName, x: number, y: number, z: number, rotY = 0, scale = 1, part?: string) { this.collect(this.textured, CHUNK, name, x, y, z, rotY, scale, part); }

  /** Benda kampung menurut namanya. Yang punya kembaran "_jauh" berganti sendiri menurut jarak kamera. */
  prop(part: string, x: number, y: number, z: number, rotY = 0, scale = 1) {
    const far = part + '_jauh', add = (into: Bucket, chunk: number, p: string) => this.collect(into, chunk, partOf(p)!, x, y, z, rotY, scale, p);
    if (partOf(far)) {
      const c = new THREE.Vector3(x, 0, z).applyMatrix4(this.m), lod = { x: c.x, z: c.z, near: new Map() as Bucket, far: new Map() as Bucket };
      add(lod.near, 1e6, part); add(lod.far, 1e6, far); this.lods.push(lod);
    } else if (DETAIL.test(part)) add(this.detail, DETAIL_CHUNK, part);
    else add(this.textured, CHUNK, part);
  }
  /** Bentuk buatan game dengan bahan bertekstur dari kampung.glb. Geometri tanpa indeks, dalam koordinat dunia, dengan position, normal, uv, dan color. */
  shape(geo: THREE.BufferGeometry, bahan: string, x: number, z: number) {
    const mat = softFrom(material(bahan), true), key = `bentuk,${mat.uuid},${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;
    if (!this.textured.has(key)) this.textured.set(key, { mat, cast: false, list: [] });
    this.textured.get(key)!.list.push(geo);
  }
  private build(scene: THREE.Scene, bucket: Bucket, jenis: string) {
    return [...bucket.values()].map(({ mat, cast, list }) => {
      const mesh = new THREE.Mesh(mergeGeometries(list), mat); mesh.receiveShadow = true; mesh.name = jenis;
      scene.add(mesh); return mesh;
    });
  }
  /** Tampilkan versi dekat atau jauh menurut posisi kamera. */
  updateDetail(p: THREE.Vector3) {
    for (const s of this.switches) {
      const near = Math.hypot(p.x - s.x, p.z - s.z) < s.far;
      if (s.near[0]?.visible === near) continue;
      for (const o of s.near) o.visible = near;
      for (const o of s.other) o.visible = !near;
    }
  }

  /** Balok, y = sisi bawah. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: number, r: [number, number, number] = [0, 0, 0]) {
    this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, r);
  }
  /** Balok bercahaya, y = sisi bawah. */
  light(w: number, h: number, d: number, x: number, y: number, z: number, color: number, jenis: Cahaya) {
    this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, undefined, undefined, jenis);
  }
  cyl(r0: number, r1: number, h: number, x: number, y: number, z: number, color: number, seg = 8, r: [number, number, number] = [0, 0, 0]) {
    this.add(new THREE.CylinderGeometry(r1, r0, h, seg), color, x, y + h / 2, z, r);
  }
  blob(rad: number, x: number, y: number, z: number, color: number, sy = 1) {
    this.add(new THREE.IcosahedronGeometry(rad, 1), color, x, y, z, [x, z, 0], [1, sy, 1]);
  }
  /** Atap limas (ridge kecil) atau pelana (ridge = w). */
  roof(w: number, d: number, h: number, ridge: number, x: number, y: number, z: number, color: number) {
    const a = w / 2, b = d / 2, r = ridge / 2;
    const A = [-a, 0, b], B = [a, 0, b], E = [a, 0, -b], F = [-a, 0, -b], C = [r, h, 0], D = [-r, h, 0];
    const tri = [A, B, C, A, C, D, B, E, C, E, F, D, E, D, C, F, A, D, A, F, E, A, E, B].flat();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
    g.computeVertexNormals();
    this.add(g, color, x, y, z);
  }
  collide(w: number, d: number, x: number, z: number, h: number, y0 = 0) {
    const v = new THREE.Vector3(x, 0, z).applyMatrix4(this.m);
    colliders.push({ x: v.x, z: v.z, hw: w / 2, hd: d / 2, rot: this.rot, h: h + v.y, y0 });
  }
  /** Balok padat yang menutupi pandangan (render/occlusion.ts). Tulis sedikit lebih kecil dari dindingnya, dan jangan dipakai untuk bagian yang terbuka. */
  occlude(w: number, d: number, x: number, z: number, h: number, y0 = 0) {
    const v = new THREE.Vector3(x, 0, z).applyMatrix4(this.m);
    occluders.push({ x: v.x, z: v.z, hw: w / 2, hd: d / 2, rot: this.rot, h: h + v.y, y0: y0 + v.y });
  }
  sign(text: string, w: number, h: number, x: number, y: number, z: number, bg: string, fg: string, rotY = 0) {
    const c = document.createElement('canvas');
    c.height = 128; c.width = Math.round((128 * w) / h);
    const g = c.getContext('2d')!;
    g.fillStyle = bg; g.fillRect(0, 0, c.width, 128);
    g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(7, 7, c.width - 14, 114);
    let size = 84;
    do g.font = `800 ${size}px "Baloo 2", sans-serif`; while (g.measureText(text).width > c.width - 40 && --size > 10);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, c.width / 2, 70);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
    mesh.applyMatrix4(new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z).premultiply(this.m));
    this.signs.push(mesh);
  }

  /** `kayu` = geometri diam dari luar Builder yang ikut membuat bayangan. */
  finish(scene: THREE.Scene, kayu: THREE.BufferGeometry[]) {
    // bayangan punya mesh sendiri; rumah memakai model jauhnya
    const cast = (q: Bucket) => [...q.values()].flatMap((v) => (v.cast ? v.list : []));
    bayanganDiam(scene, [...this.solid.values()].flat(), [...kayu, ...cast(this.textured), ...cast(this.detail), ...this.lods.flatMap((l) => cast(l.far))]);
    const mat = toon({ vertexColors: true });
    for (const [map, shadow] of [[this.solid, true], [this.glow, false]] as const)
      for (const [key, list] of map) {
        const mesh = new THREE.Mesh(mergeGeometries(list), shadow ? mat : cahaya[key.split(',')[0] as Cahaya]);
        mesh.receiveShadow = shadow;
        scene.add(mesh);
      }
    this.build(scene, this.textured, 'tekstur');
    for (const mesh of this.build(scene, this.detail, 'perabot')) {
      mesh.geometry.computeBoundingSphere(); const c = mesh.geometry.boundingSphere!.center;
      this.switches.push({ x: c.x, z: c.z, far: DETAIL_FAR, near: [mesh], other: [] });
    }
    for (const l of this.lods) {
      const other = this.build(scene, l.far, 'jauh'); other.forEach((o) => (o.visible = false));
      this.switches.push({ x: l.x, z: l.z, far: LOD_FAR, near: this.build(scene, l.near, 'dekat'), other });
    }
    scene.add(...this.signs);
  }
}
