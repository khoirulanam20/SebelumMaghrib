import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { colliders } from './collision';
import { material, model, partOf, type ModelName } from '../core/assets';
import { KANVAS, cahaya, nightMat, soft, softFrom, type Cahaya } from '../core/materials';
import { bayanganDiam } from '../render/bayangan';
import { pangkal, pangkalModel, tapakBenda, type Pangkal } from '../render/tapakBenda';
import { walkHeight } from './layout';
import { benda, daftar, susun, type Potong } from '../render/kumpulan';
import { occluders } from '../render/occlusion';
import { buatVersi, jarakKotak, pasangVersi } from '../render/versi';

export const toon = soft;

export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const CHUNK = 60, DETAIL_FAR = 40, LOD_FAR = 30;
/** Perabot kecil: disembunyikan kalau jauh dari kamera. */
/** Setengah lebar, setengah panjang, dan tinggi benda yang selalu padat di mana pun ditaruh. */
const PADAT: Record<string, [number, number, number]> = { pot1: [0.13, 0.13, 0.75], pot2: [0.14, 0.14, 0.6], pot3: [0.17, 0.17, 0.9], jemuran: [1.3, 0.06, 1.7] };
const DETAIL = /^(rumput|pot\d|semak|sepeda|ban$|pompa|telepon|jemuran)/;
/** Alas yang tidak perlu membuat bayangan. */
const FLAT = /^(gang|jalan|rumput)/;
/** Warna cat menurut nama bahan, dikalikan dengan teksturnya. */
export type Warna = Record<string, THREE.Color>;
/** Bentuk sederhana dan jalan digabung per petak. Model GLB digandakan lewat render/kumpulan.ts. */
export class Builder {
  private solid = new Map<string, THREE.BufferGeometry[]>();
  private glow = new Map<string, THREE.BufferGeometry[]>();
  private textured = new Map<string, { mat: THREE.Material; list: THREE.BufferGeometry[] }>();
  private bayang: THREE.BufferGeometry[] = [];
  /** Bagian bawah benda yang menyentuh tanah, untuk bayangan sentuhnya. */
  private kaki: Pangkal[] = [];
  private pijak(geo: THREE.BufferGeometry, rot: number) { const q = pangkal([{ geo }], rot, walkHeight); if (q) this.kaki.push(q); }
  /** Pangkal tambahan di atas lantai setinggi `y`, untuk tembok dan bangku yang menyatu dengan model rumahnya. */
  teduh(w: number, d: number, x: number, z: number, y: number, t: number) { const p = this.letak(x, z); this.kaki.push({ ...p, hw: w / 2, hd: d / 2, t, y }); }
  private m = new THREE.Matrix4();
  private rot = 0;
  private signs: THREE.Object3D[] = [];

  /** Letak dan putaran yang sedang berlaku. */
  get letakKini() { return this.m; }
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
    map.get(key)!.push(g); if (!glow) this.pijak(g, this.rot + r[1]);
  }

  /** Potongan sebuah model di letaknya. Geometrinya tetap milik bersama. `warna` = cat menurut nama bahan. */
  private potong(name: ModelName, x: number, y: number, z: number, rotY: number, scale: number, part?: string, warna?: Warna) {
    const top = model(name, part), out: { p: Potong; cast: boolean }[] = []; top.position.set(x, y, z); top.rotation.y = rotY; top.scale.setScalar(scale); top.updateMatrixWorld(true);
    top.traverse((o) => {
      const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
      const src = mesh.material as THREE.MeshStandardMaterial, mat = softFrom(src, !!mesh.geometry.attributes.color);
      // daun: bayangannya diwakili inti tajuk. genteng: diwakili papan di bawahnya
      const cast = mat !== nightMat && mat.side !== THREE.DoubleSide && src.name !== 'genteng' && !(part && FLAT.test(part));
      out.push({ p: { geo: mesh.geometry, mat, m: this.m.clone().multiply(mesh.matrixWorld), warna: warna?.[src.name] }, cast });
    });
    return out;
  }
  private taruh(nama: string, x: number, z: number, batas: number, dekat: { p: Potong; cast: boolean }[], jauh?: { p: Potong; cast: boolean }[]) {
    const c = new THREE.Vector3(x, 0, z).applyMatrix4(this.m);
    daftar(nama, c.x, c.z, batas, dekat.map((q) => q.p), jauh?.map((q) => q.p));
    // bayangan rumah memakai model jauhnya
    for (const { p, cast } of jauh ?? dekat) if (cast) this.bayang.push(p.geo.clone().applyMatrix4(p.m));
  }
  /** Model GLB lengkap dengan teksturnya. */
  model(name: ModelName, x: number, y: number, z: number, rotY = 0, scale = 1, part?: string) { this.taruh(part ?? name, x, z, Infinity, this.potong(name, x, y, z, rotY, scale, part)); }

  /** Benda kampung menurut namanya. Yang punya kembaran "_jauh" berganti sendiri menurut jarak kamera. */
  prop(part: string, x: number, y: number, z: number, rotY = 0, scale = 1, warna?: Warna) {
    this.padat(part, x, z, rotY, scale); const far = part + '_jauh', ambil = (p: string) => this.potong(partOf(p)!, x, y, z, rotY, scale, p, warna);
    if (partOf(far)) this.taruh(part, x, z, LOD_FAR, ambil(part), ambil(far));
    else this.taruh(part, x, z, DETAIL.test(part) ? DETAIL_FAR : Infinity, ambil(part));
  }
  /** Pot dan jemuran tidak bisa ditembus. */
  private padat(part: string, x: number, z: number, rotY: number, scale: number) {
    const q = PADAT[part]; if (!q) return; const v = new THREE.Vector3(x, 0, z).applyMatrix4(this.m); colliders.push({ x: v.x, z: v.z, hw: q[0] * scale, hd: q[1] * scale, rot: this.rot + rotY, h: q[2] * scale + v.y, y0: 0 });
  }
  /** Bentuk buatan game dengan bahan bertekstur dari kampung.glb. Geometri tanpa indeks, dalam koordinat dunia, dengan position, normal, uv, dan color. */
  shape(geo: THREE.BufferGeometry, bahan: string, x: number, z: number) {
    const mat = softFrom(material(bahan), true), key = `bentuk,${mat.uuid},${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;
    if (!this.textured.has(key)) this.textured.set(key, { mat, list: [] });
    this.textured.get(key)!.list.push(geo); this.pijak(geo, this.rot);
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
  /** Letak dan arah sebuah titik di dunia. */
  letak(x: number, z: number) { const v = new THREE.Vector3(x, 0, z).applyMatrix4(this.m); return { x: v.x, z: v.z, rot: this.rot }; }
  /** `atas` = tinggi permukaan yang bisa dinaiki, misalnya dudukan bangku. */
  collide(w: number, d: number, x: number, z: number, h: number, y0 = 0, atas?: number, jaring?: boolean) {
    const v = new THREE.Vector3(x, 0, z).applyMatrix4(this.m);
    colliders.push({ x: v.x, z: v.z, hw: w / 2, hd: d / 2, rot: this.rot, h: h + v.y, y0, atas, jaring });
  }
  /** Balok padat yang menutupi pandangan (render/occlusion.ts). Tulis sedikit lebih kecil dari dindingnya, dan jangan dipakai untuk bagian yang terbuka. */
  occlude(w: number, d: number, x: number, z: number, h: number, y0 = 0) {
    const v = new THREE.Vector3(x, 0, z).applyMatrix4(this.m);
    occluders.push({ x: v.x, z: v.z, hw: w / 2, hd: d / 2, rot: this.rot, h: h + v.y, y0: y0 + v.y });
  }
  sign(text: string, w: number, h: number, x: number, y: number, z: number, bg: string, fg: string, rotY = 0) {
    const c = document.createElement('canvas');
    c.height = 128; c.width = Math.round((128 * w) / h);
    const g = c.getContext('2d', KANVAS)!;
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

  finish(scene: THREE.Scene) {
    tapakBenda(scene, [...this.kaki, ...pangkalModel(benda, walkHeight)], walkHeight); this.kaki = [];
    bayanganDiam(scene, [...this.solid.values()].flat(), this.bayang);
    const mat = toon({ vertexColors: true });
    for (const [map, shadow] of [[this.solid, true], [this.glow, false]] as const)
      for (const [key, list] of map) {
        const geo = shadow ? mergeVertices(mergeGeometries(list)) : mergeGeometries(list), mesh = new THREE.Mesh(geo, shadow ? mat : cahaya[key.split(',')[0] as Cahaya]);
        mesh.receiveShadow = shadow;
        if (shadow) { geo.computeBoundingBox(); pasangVersi(mesh, buatVersi(geo, [[12, 0.008], [40, 0.018]], 0), undefined, jarakKotak); }
        scene.add(mesh);
      }
    for (const { mat, list } of this.textured.values()) { const mesh = new THREE.Mesh(mergeGeometries(list), mat); mesh.receiveShadow = true; mesh.name = 'tekstur'; scene.add(mesh); }
    susun(scene);
    scene.add(...this.signs);
  }
}
