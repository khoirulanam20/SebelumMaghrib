import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { soft } from './materials';

type V3 = [number, number, number];
/** Satu warna, atau fungsi yang mengisi warna menurut letak titiknya. */
export type Cat = number | ((x: number, y: number, z: number, c: THREE.Color) => void);

/** Merakit banyak bentuk kecil menjadi satu geometri berwarna titik, supaya seekor hewan atau satu kendaraan cukup digambar sekali. */
export class Rakit {
  private isi: THREE.BufferGeometry[] = [];
  /** Alfa warna bagian berikutnya: nomor lapisan kulitnya (render/kulitBenda.ts), 1 = tanpa kulit. Diisi sebelum bagian pertama, supaya semua bagian berwarna empat angka. */
  alfa: number | null = null;
  /** `gerak` = [fase, bobot] per titik untuk bahanGerak(). Semua rakitan bergerak harus memakainya. */
  constructor(private bergerak = false) {}
  tambah(geo: THREE.BufferGeometry, cat: Cat, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1], gerak?: (x: number, y: number, z: number) => [number, number]) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    const q = g.attributes.position, n = q.count, c = new THREE.Color(typeof cat === 'number' ? cat : 0), u = this.alfa === null ? 3 : 4, w = new Float32Array(n * u), m = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const x = q.getX(i), y = q.getY(i), z = q.getZ(i);
      if (typeof cat === 'function') cat(x, y, z, c);
      c.toArray(w, i * u); if (u === 4) w[i * 4 + 3] = this.alfa!; if (gerak) m.set(gerak(x, y, z), i * 2);
    }
    g.setAttribute('color', new THREE.BufferAttribute(w, u)); if (this.bergerak) g.setAttribute('gerak', new THREE.BufferAttribute(m, 2));
    this.isi.push(g);
  }
  kotak(w: number, h: number, d: number, x: number, y: number, z: number, cat: Cat, r: V3 = [0, 0, 0]) { this.tambah(new THREE.BoxGeometry(w, h, d), cat, [x, y, z], r); }
  bola(rad: number, x: number, y: number, z: number, cat: Cat, s: V3 = [1, 1, 1], r: V3 = [0, 0, 0]) { this.tambah(new THREE.SphereGeometry(rad, 14, 10), cat, [x, y, z], r, s); }
  /** Batang berujung bulat dari a ke c. */
  ruas(a: V3, c: V3, r: number, cat: Cat, seg = 7, gerak?: (x: number, y: number, z: number) => [number, number]) {
    const d = new THREE.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), L = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    this.tambah(new THREE.CapsuleGeometry(r, L, 3, seg), cat, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], [e.x, e.y, e.z], [1, 1, 1], gerak);
  }
  /** Bentuk samping (titik [z, y]) yang ditebalkan selebar `w` ke arah x. `tumpul` = tepi miring. `ubah` mengubah tiap titik, misalnya merampingkan atap. */
  papan(sisi: [number, number][], w: number, cat: Cat, { tumpul = 0, x = 0, ubah, gerak }: { tumpul?: number; x?: number; ubah?: (v: THREE.Vector3) => void; gerak?: (x: number, y: number, z: number) => [number, number] } = {}) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(sisi.map(([z, y]) => new THREE.Vector2(z, y))), { depth: w - tumpul * 2, bevelEnabled: tumpul > 0, bevelSize: tumpul, bevelOffset: -tumpul, bevelThickness: tumpul, bevelSegments: 2 });
    g.rotateY(-Math.PI / 2).translate(w / 2 - tumpul + x, 0, 0);
    if (ubah) { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { ubah(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); }
    this.tambah(g, cat, undefined, undefined, undefined, gerak);
  }
  jadi() { return mergeVertices(mergeGeometries(this.isi)); }
}

export const waktu = { value: 0 };
/** Bahan untuk kawanan (InstancedMesh). `glsl` menggeser `transformed` memakai `gerak` (per titik), `ragam` = [fase, kuat] (per ekor), dan `uT` (detik). */
export function bahanGerak(glsl: string) {
  const m = soft({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = waktu;
    s.vertexShader = 'attribute vec2 gerak; attribute vec2 ragam; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + glsl);
  };
  m.customProgramCacheKey = () => glsl;
  return m;
}

/** Banyak benda bergerak berbentuk sama dalam satu perintah gambar. */
export class Kawanan {
  /** Letak kamera. Yang lebih jauh dari `jarak` darinya tidak digambar. */
  static mata = new THREE.Vector3();
  private asli: Float32Array; private n = 0; readonly mesh: THREE.InstancedMesh; private ragam?: THREE.InstancedBufferAttribute;
  constructor(scene: THREE.Scene, geo: THREE.BufferGeometry, mat: THREE.Material, n: number, ragam = false, private jarak = 45) {
    this.asli = new Float32Array(n * 2); this.mesh = new THREE.InstancedMesh(geo, mat, n); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
    if (ragam) geo.setAttribute('ragam', (this.ragam = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)));
    // dibungkus grup supaya culling.ts tidak menganggapnya benda diam
    const g = new THREE.Group(); g.add(this.mesh); scene.add(g);
  }
  /** Panggil untuk semua ekor tiap frame, urut dari 0. Yang tampak dirapatkan ke depan. `o` null = disembunyikan. */
  taruh(i: number, o: THREE.Matrix4 | null) {
    if (i === 0) this.n = 0; const { mesh, ragam, asli } = this, p = Kawanan.mata;
    if (o && Math.hypot(o.elements[12] - p.x, o.elements[14] - p.z) < this.jarak) {
      mesh.setMatrixAt(this.n, o); mesh.instanceMatrix.needsUpdate = true;
      if (ragam) { ragam.setXY(this.n, asli[i * 2], asli[i * 2 + 1]); ragam.needsUpdate = true; } this.n++;
    }
    mesh.count = this.n;
  }
  gerak(i: number, fase: number, kuat: number) { this.asli[i * 2] = fase; this.asli[i * 2 + 1] = kuat; }
}
