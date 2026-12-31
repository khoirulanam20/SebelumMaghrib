import * as THREE from 'three';
import { hemat } from '../render/kualitas';

// Hujan di sekitar kamera: satu kali gambar untuk semua garis air dan riaknya di tanah. Letaknya dihitung di kartu grafis, jadi tiap frame hanya beberapa angka yang berubah.
const LUAS = 20, TINGGI = 8, BANYAK = { irit: 700, rendah: 1100, sedang: 1900, tinggi: 2600 }, ATAP = 6;
interface Atap { x: number; z: number; rot: number; w: number; d: number }

export class Hujan {
  private mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>; private hitung = 0;
  private u = { uDeras: { value: 0 }, uT: { value: 0 }, uGeser: { value: new THREE.Vector3() }, uLaju: { value: new THREE.Vector3(0, -1, 0) }, uTerang: { value: 1 }, uAtap: { value: Array.from({ length: ATAP }, () => new THREE.Vector4(0, 0, 1, 0)) }, uLuas: { value: Array.from({ length: ATAP }, () => new THREE.Vector2()) } };
  /** `atap` = rumah-rumahnya: di bawah atap dan terasnya tidak hujan. */
  constructor(scene: THREE.Scene, private atap: Atap[]) {
    const g = new THREE.InstancedBufferGeometry(), n = BANYAK.tinggi, benih = new Float32Array(n * 4); for (let i = 0; i < benih.length; i++) benih[i] = Math.random();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('benih', new THREE.InstancedBufferAttribute(benih, 4));
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: `attribute vec4 benih; uniform float uDeras, uT; uniform vec3 uGeser, uLaju; uniform vec4 uAtap[${ATAP}]; uniform vec2 uLuas[${ATAP}]; varying vec2 vQ; varying float vA, vRiak;
        vec2 bungkus(vec2 q){ return mod(q - cameraPosition.xz + ${LUAS / 2}.0, ${LUAS}.0) - ${LUAS / 2}.0 + cameraPosition.xz; }
        void main(){
          vQ = position.xy; vRiak = step(benih.w, .3); vec3 p; float ada = step(benih.z, .1 + .9 * uDeras) * smoothstep(0., .08, uDeras);
          if (vRiak > .5) { float w = uT * 2.4 + benih.x * 7., k = floor(w), umur = fract(w); vec2 a = fract(sin(vec2(k * 12.98 + benih.x * 78.2, k * 39.34 + benih.y * 11.1)) * 43758.5);
            p = vec3(bungkus(a * ${LUAS}.0), .035).xzy; float r = .02 + .06 * umur; vec2 c = p.xz; p.xz += vec2(position.x, position.y - .5) * 2. * r; vA = (1. - umur) * .75; vA *= 1. - smoothstep(7., 10., distance(c, cameraPosition.xz)); }
          else { p.xz = bungkus(benih.xy * ${LUAS}.0 + uGeser.xz); p.y = mod(benih.z * 97. - uGeser.y, ${TINGGI}.0); float j = distance(p, cameraPosition); vec3 arah = normalize(uLaju), samping = normalize(cross(arah, cameraPosition - p));
            p += samping * position.x * max(.004, j * .0021) - arah * position.y * mix(.26, .52, uDeras); vA = mix(.42, .6, uDeras) * smoothstep(1.4, 3.4, j) * (1. - smoothstep(7.5, 10., j)); }
          for (int i = 0; i < ${ATAP}; i++) { vec2 d = p.xz - uAtap[i].xy; vec2 q = vec2(d.x * uAtap[i].z - d.y * uAtap[i].w, d.x * uAtap[i].w + d.y * uAtap[i].z); if (abs(q.x) < uLuas[i].x && abs(q.y) < uLuas[i].y && p.y < 3.4) ada = 0.; }
          vA *= ada; gl_Position = vA < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
        }`,
      fragmentShader: `uniform float uTerang; varying vec2 vQ; varying float vA, vRiak;
        void main(){ float a = vA; if (vRiak > .5) { float r = length(vec2(vQ.x, vQ.y - .5)) * 2.; a *= smoothstep(.62, .82, r) * (1. - smoothstep(.88, 1., r)); } else a *= smoothstep(0., .25, vQ.y) * (1. - smoothstep(.6, 1., vQ.y)) * (1. - abs(vQ.x) * 1.2);
          gl_FragColor = vec4(vec3(.8, .87, .93) * uTerang, a);
          #include <colorspace_fragment>
        }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false; scene.add(this.mesh);
  }
  /** `deras` 0..1, `angin` 0..1 meniup ke arah (ax, az). `q` = di sekitar siapa atapnya dicari. */
  update(dt: number, deras: number, angin: number, ax: number, az: number, malam: number, q: { x: number; z: number }) {
    const { u, mesh } = this; mesh.visible = deras > 0.002; if (!mesh.visible) return; mesh.geometry.instanceCount = BANYAK[hemat.tingkat];
    const v = 6.5 + 3.5 * deras, k = angin * 3.2, l = u.uLaju.value.set(ax * k, -v, az * k), g = u.uGeser.value; g.set((g.x + l.x * dt) % LUAS, (g.y + v * dt) % TINGGI, (g.z + l.z * dt) % LUAS); u.uDeras.value = deras; u.uT.value = (u.uT.value + dt) % 600; u.uTerang.value = 1 - 0.55 * malam;
    if ((this.hitung -= dt) > 0) return; this.hitung = 0.7; const a = this.atap, dekat = (r: Atap) => (r.x - q.x) ** 2 + (r.z - q.z) ** 2;
    for (let i = 0; i < ATAP; i++) { let b = i; for (let j = i + 1; j < a.length; j++) if (dekat(a[j]) < dekat(a[b])) b = j; const r = a[b]; a[b] = a[i]; a[i] = r; u.uAtap.value[i].set(r.x, r.z, Math.cos(r.rot), Math.sin(r.rot)); u.uLuas.value[i].set(r.w / 2 + 0.45, r.d / 2 + 0.55); }
  }
}
