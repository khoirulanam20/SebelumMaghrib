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
import { alasKulit, alfaKulit, alfaKulitKayu, kulitTitik, pasangKulit, type Kulit } from '../render/kulitBenda';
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
/** Bagian polos benda dari Blender yang diberi kulit cat tangan, supaya senada dengan rumah (docs/PLAN-SENADA.md). */
const KULIT_POLOS: Record<string, Kulit> = { telepon: 'besi', pompa: 'besi', tiang: 'besi', toren: 'besi', ban: 'semen', pot1: 'tembok', pot2: 'tembok', pot3: 'tembok', pot_sd: 'tembok', lonceng_sd: 'besi', pagar: 'kayu', pagar2: 'kayu', gerobak: 'besi', rental: 'besi', warung: 'besi' };
/** Benda yang bagian polosnya bercampur: hanya tiang kayu dan bambunya yang diberi kulit kayu. */
const KULIT_KAYU = new Set(['jemuran', 'pos_ronda', 'musala']);
/** Pangkal rumput dari Blender dicampur warna tanah, sekali untuk geometri bersamanya, supaya rumpunnya tidak seperti ditancapkan. */
const TANAH_PANGKAL = new THREE.Color(0xa8875c);
function pangkalTanah(g: THREE.BufferGeometry) {
  const c = g.attributes.color, p = g.attributes.position; if (!c || g.userData.pangkal) return; g.userData.pangkal = true;
  for (let i = 0; i < c.count; i++) { const t = 0.62 * Math.max(0, 1 - p.getY(i) / 0.09); if (t > 0) c.setXYZ(i, c.getX(i) + (TANAH_PANGKAL.r - c.getX(i)) * t, c.getY(i) + (TANAH_PANGKAL.g - c.getY(i)) * t, c.getZ(i) + (TANAH_PANGKAL.b - c.getZ(i)) * t); }
}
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

  /** Bahan benda yang dirakit di dalam `fn`. */
  private kulit: Kulit | null = null;
  private bersih = false;
  /** `bersih` = tanpa percikan tanah di kakinya, untuk yang berdiri di atas air atau lantai. */
  pakai(bahan: Kulit | null, fn: () => void, bersih = false) { const lama = this.kulit, b = this.bersih; this.kulit = bahan; this.bersih = bersih; fn(); this.kulit = lama; this.bersih = b; }

  add(geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1], glow?: Cahaya) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)).premultiply(this.m);
    if (!glow) g.setAttribute('kulit', kulitTitik(g, this.kulit, new THREE.Vector3(...s), this.kulit ? ((x * 7.13 + y * 3.77 + z * 5.31) % 1) : 0));
    g.applyMatrix4(m); if (!glow && this.kulit) { if (this.bersih) { const k = g.attributes.kulit as THREE.BufferAttribute; for (let i = 0; i < k.count; i++) k.setW(i, -9); } else alasKulit(g); }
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
      if ((part ?? name) === 'rumput') pangkalTanah(mesh.geometry);
      const src = mesh.material as THREE.MeshStandardMaterial, mat = softFrom(src, !!mesh.geometry.attributes.color);
      // daun: bayangannya diwakili inti tajuk. genteng: diwakili papan di bawahnya
      const cast = mat !== nightMat && mat.side !== THREE.DoubleSide && src.name !== 'genteng' && !(part && FLAT.test(part));
      const kulit = src.name === 'polos' ? KULIT_POLOS[part ?? name] : undefined;
      out.push({ p: { geo: mesh.geometry, mat, m: this.m.clone().multiply(mesh.matrixWorld), warna: warna?.[src.name], lapis: kulit ? alfaKulit(kulit) : src.name === 'polos' && KULIT_KAYU.has(part ?? name) ? alfaKulitKayu() : undefined }, cast });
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
  sign(text: string, w: number, h: number, x: number, y: number, z: number, bg: string, fg: string, rotY = 0, tua = true) {
    const c = document.createElement('canvas');
    c.height = 128; c.width = Math.round((128 * w) / h);
    const g = c.getContext('2d', KANVAS)!;
    g.fillStyle = bg; g.fillRect(0, 0, c.width, 128);
    g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(7, 7, c.width - 14, 114);
    let size = 84;
    do g.font = `800 ${size}px "Baloo 2", sans-serif`; while (g.measureText(text).width > c.width - 40 && --size > 10);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, c.width / 2, 70);
    if (tua) papanTua(c, text, bg, fg, size);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
    mesh.applyMatrix4(new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z).premultiply(this.m));
    this.signs.push(mesh);
  }

  finish(scene: THREE.Scene) {
    tapakBenda(scene, [...this.kaki, ...pangkalModel(benda, walkHeight)], walkHeight); this.kaki = [];
    bayanganDiam(scene, [...this.solid.values()].flat(), this.bayang);
    const mat = pasangKulit(toon({ vertexColors: true }));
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

/** Papan yang dicat tangan dan sudah lama kena matahari: hurufnya tidak rata sempurna, catnya tipis di beberapa tempat, dan tepinya terkelupas. */
function papanTua(c: HTMLCanvasElement, text: string, bg: string, fg: string, size: number) {
  const g = c.getContext('2d', KANVAS)!, W = c.width, H = c.height, r = rng(text.length * 97 + text.charCodeAt(0)); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // sapuan kuas mendatar
  for (let i = 0; i < 70; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)'; g.fillRect(r() * W - 80, r() * H, 60 + r() * W * 0.5, 2 + r() * 7); }
  g.strokeStyle = fg; g.lineJoin = 'round'; for (let k = 0; k < 2; k++) { g.lineWidth = 4 + k; g.globalAlpha = 0.6; g.beginPath(); const j = () => (r() - 0.5) * 2.4; g.moveTo(9 + j(), 9 + j()); for (const [x, y] of [[W / 2, 9], [W - 9, 9], [W - 9, H / 2], [W - 9, H - 9], [W / 2, H - 9], [9, H - 9], [9, H / 2]]) g.lineTo(x + j(), y + j()); g.closePath(); g.stroke(); } g.globalAlpha = 1;
  // huruf satu per satu
  g.font = `800 ${size}px "Baloo 2", sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = fg; let x = (W - g.measureText(text).width) / 2;
  for (let i = 0; i < text.length; i++) { const l = g.measureText(text.slice(0, i + 1)).width - g.measureText(text.slice(0, i)).width; g.save(); g.translate(x + l / 2, 70 + (r() - 0.5) * size * 0.07); g.rotate((r() - 0.5) * 0.05); g.scale(1, 0.96 + r() * 0.08); g.globalAlpha = 0.84 + r() * 0.14; g.fillText(text[i], -l / 2, 0); g.restore(); x += l; }
  // cat huruf yang menipis mengikuti sapuan, lalu kelupas di tepi papan
  g.fillStyle = bg; for (let i = 0; i < W / 7; i++) { g.globalAlpha = 0.08 + r() * 0.18; g.fillRect(r() * W, 14 + r() * (H - 28), 4 + r() * 16, 1 + r() * 1.6); } g.globalAlpha = 1;
  const bercak = (bx: number, by: number, b: number, w: string) => { g.fillStyle = w; g.beginPath(); for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283, d = b * (0.45 + r() * 0.75); g.lineTo(bx + Math.cos(a) * d * 1.7, by + Math.sin(a) * d); } g.fill(); };
  for (let i = 0; i < W / 42; i++) { const sisi = r() < 0.75, bx = sisi ? r() * W : r() < 0.5 ? r() * 8 : W - r() * 8, by = sisi ? (r() < 0.62 ? H - r() * 5 : r() * 5) : r() * H, b = 2 + r() ** 2 * 10; bercak(bx, by, b * 1.25, 'rgba(60,40,25,0.35)'); bercak(bx, by, b, r() < 0.5 ? '#9a7a55' : '#a8623a'); }
  // debu dan lelehan air hujan dari atas ke bawah
  for (let i = 0; i < W / 30; i++) { const a = r() * W, t = 20 + r() * 80, q = g.createLinearGradient(0, 0, 0, t); q.addColorStop(0, 'rgba(70,52,36,0.2)'); q.addColorStop(1, 'rgba(70,52,36,0)'); g.fillStyle = q; g.fillRect(a, 0, 2 + r() * 6, t); }
  const q = g.createLinearGradient(0, H * 0.55, 0, H); q.addColorStop(0, 'rgba(112,86,56,0)'); q.addColorStop(1, 'rgba(112,86,56,0.26)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
}
