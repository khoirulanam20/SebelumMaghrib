import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { colliders } from './collision';
import { model, type ModelName } from '../core/assets';
import { soft, softFrom } from '../core/materials';

export const toon = soft;

export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const CHUNK = 60;
/** Mengumpulkan ribuan bentuk kecil lalu menggabungkannya per petak supaya draw call sedikit. */
export class Builder {
  private solid = new Map<string, THREE.BufferGeometry[]>();
  private glow = new Map<string, THREE.BufferGeometry[]>();
  private textured = new Map<string, { mat: THREE.Material; list: THREE.BufferGeometry[] }>();
  private m = new THREE.Matrix4();
  private rot = 0;
  private signs: THREE.Object3D[] = [];
  readonly glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });

  at(x: number, y: number, z: number, rotY: number, fn: () => void) {
    const pm = this.m.clone(), pr = this.rot;
    this.m.multiply(new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z));
    this.rot += rotY;
    fn();
    this.m = pm; this.rot = pr;
  }

  add(geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1], glow = false) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)).premultiply(this.m);
    g.applyMatrix4(m);
    const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    const key = `${Math.floor(m.elements[12] / CHUNK)},${Math.floor(m.elements[14] / CHUNK)}`;
    const map = glow ? this.glow : this.solid;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(g);
  }

  /** Model GLB lengkap dengan teksturnya, digabung per petak dan per bahan. */
  model(name: ModelName, x: number, y: number, z: number, rotY = 0, scale = 1, part?: string) {
    const top = model(name, part); top.position.set(x, y, z); top.rotation.y = rotY; top.scale.setScalar(scale); top.updateMatrixWorld(true);
    top.traverse((o) => {
      const mesh = o as THREE.Mesh; if (!mesh.isMesh) return;
      const m = this.m.clone().multiply(mesh.matrixWorld), g = mesh.geometry.clone().applyMatrix4(m);
      const mat = softFrom(mesh.material as THREE.MeshStandardMaterial, !!g.attributes.color);
      const key = `${mat.uuid},${Math.floor(m.elements[12] / CHUNK)},${Math.floor(m.elements[14] / CHUNK)}`;
      if (!this.textured.has(key)) this.textured.set(key, { mat, list: [] });
      this.textured.get(key)!.list.push(g);
    });
  }

  /** Benda dari kampung.glb. */
  prop(part: string, x: number, y: number, z: number, rotY = 0, scale = 1) { this.model('kampung', x, y, z, rotY, scale, part); }

  /** Balok, y = sisi bawah. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: number, r: [number, number, number] = [0, 0, 0]) {
    this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, r);
  }
  light(w: number, h: number, d: number, x: number, y: number, z: number, color: number) {
    this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, undefined, undefined, true);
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

  finish(scene: THREE.Scene) {
    const mat = toon({ vertexColors: true });
    for (const [map, material, shadow] of [[this.solid, mat, true], [this.glow, this.glowMat, false]] as const)
      for (const list of map.values()) {
        const mesh = new THREE.Mesh(mergeGeometries(list), material);
        mesh.castShadow = mesh.receiveShadow = shadow;
        scene.add(mesh);
      }
    for (const { mat: material, list } of this.textured.values()) {
      const mesh = new THREE.Mesh(mergeGeometries(list), material); mesh.receiveShadow = true;
      mesh.castShadow = material.side !== THREE.DoubleSide; // daun: bayangannya diwakili inti tajuk
      scene.add(mesh);
    }
    scene.add(...this.signs);
  }
}
