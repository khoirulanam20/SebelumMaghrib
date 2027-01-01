import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { hemat } from './kualitas';

/**
 * Berkas sinar matahari di sela daun, tiang, dan rumah, pagi dan sore. Menapaki garis pandang sambil bertanya ke peta bayangan yang sudah ada, di gambar seperempat ukuran layar.
 * Langkahnya digeser dengan pola tetap 4x4, lalu diratakan tepat 4x4 juga, jadi polanya hilang dan tidak bergerak dari satu frame ke frame berikutnya.
 */
const keadaan = { kuat: 0, matahari: null as THREE.DirectionalLight | null };
/** `emas` = 1 saat matahari rendah, 0 saat siang atau malam. */
export function aturSinar(emas: number, matahari: THREE.DirectionalLight) { keadaan.kuat = hemat.udara > 1 && matahari.castShadow ? emas : 0; keadaan.matahari = matahari; }

/** Bahan gambar layar yang tidak ada di dunia, supaya shadernya ikut dibuat di siapShader.ts. */
export const bahanLayar: THREE.Material[] = [];
const LANGKAH = 20, TITIK = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export class Sinar {
  private a = this.sasaran(); private b = this.sasaran(); private quad = new FullScreenQuad(); private balik = new THREE.Matrix4();
  private tapak = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: TITIK,
    uniforms: { tDalam: { value: null }, tBayang: { value: null }, balik: { value: this.balik }, keBayang: { value: null }, mata: { value: new THREE.Vector3() }, arah: { value: new THREE.Vector3() }, jauh: { value: 40 } },
    fragmentShader: `precision highp sampler2DShadow; uniform sampler2D tDalam; uniform sampler2DShadow tBayang; uniform mat4 balik; uniform mat4 keBayang; uniform vec3 mata; uniform vec3 arah; uniform float jauh; varying vec2 vUv;
      void main(){
        vec4 w = balik * vec4(vec3(vUv, texture2D(tDalam, vUv).r) * 2. - 1., 1.); vec3 v = w.xyz / w.w - mata; float penuh = length(v), d = min(penuh, jauh); v /= penuh;
        vec2 p = mod(gl_FragCoord.xy, 4.); float geser = (mod(p.x * 4. + p.y * 7. + floor(p.y * .5) * 2. + floor(p.x * .5) * 5., 16.) + .5) / 16.;
        vec3 q = (keBayang * vec4(mata, 1.)).xyz, s = (keBayang * vec4(v * d, 0.)).xyz / ${LANGKAH}.; float n = 0., y = v.y * d / ${LANGKAH}.;
        for (int i = 0; i < ${LANGKAH}; i++) { float t = float(i) + geser; vec3 r = q + s * t; vec2 e = abs(r.xy - .5); n += mix(texture(tBayang, r), 1., smoothstep(.42, .5, max(e.x, e.y))) * exp(-max(mata.y + y * t, 0.) * .07); }
        // paling kuat kalau melihat ke arah matahari
        float c = max(dot(v, arah), 0.); n /= ${LANGKAH}.; gl_FragColor = vec4(n * n * (1. - exp(-max(d - 3., 0.) * .06)) * (.06 + .94 * c * c * c * c), min(penuh, 200.), 0., 1.);
      }` });
  private rata = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: TITIK, uniforms: { t: { value: null }, p: { value: new THREE.Vector2() } },
    fragmentShader: `uniform sampler2D t; uniform vec2 p; varying vec2 vUv;
      void main(){ vec2 g = texture2D(t, vUv).rg; float n = 0., b = 0.; for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) { vec2 q = texture2D(t, vUv + (vec2(x, y) - 1.5) * p).rg; float w = 1. / (.02 + abs(q.g - g.g) / (g.g + 1.)); n += q.r * w; b += w; } gl_FragColor = vec4(n / b, g.g, 0., 1.); }` });
  constructor() { bahanLayar.push(this.tapak, this.rata); }
  private sasaran() { return new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false }); }
  ukuran(w: number, h: number, ya: boolean) { for (const r of [this.a, this.b]) r.setSize(ya ? Math.max(1, w >> 2) : 1, ya ? Math.max(1, h >> 2) : 1); this.rata.uniforms.p.value.set(1 / this.a.width, 1 / this.a.height); }
  /** Gambar terangnya, atau null kalau sekarang tidak ada sinar. `warna` diisi warna dan kuatnya. */
  gambar(renderer: THREE.WebGLRenderer, dalam: THREE.Texture, kamera: THREE.PerspectiveCamera, warna: THREE.Color) {
    const m = keadaan.matahari, peta = m?.shadow.map?.depthTexture, u = this.tapak.uniforms; if (!m || !peta || keadaan.kuat < 0.01) return null;
    u.tDalam.value = dalam; u.tBayang.value = peta; u.keBayang.value = m.shadow.matrix; u.mata.value.setFromMatrixPosition(kamera.matrixWorld); u.arah.value.copy(m.position).sub(m.target.position).normalize(); u.jauh.value = m.shadow.camera.right;
    this.balik.multiplyMatrices(kamera.matrixWorld, kamera.projectionMatrixInverse); warna.copy(m.color).multiplyScalar(keadaan.kuat * 0.66 * Math.min(1, m.intensity / 1.5));
    this.quad.material = this.tapak; renderer.setRenderTarget(this.a); this.quad.render(renderer);
    this.rata.uniforms.t.value = this.a.texture; this.quad.material = this.rata; renderer.setRenderTarget(this.b); this.quad.render(renderer); return this.b.texture;
  }
}
