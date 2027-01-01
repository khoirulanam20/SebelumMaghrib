import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
import { hemat } from './kualitas';
import { Sinar } from './sinar';
import { CUACA } from './suasana';
import { warnaJam, warnaNetral } from './warna';

const KUAT = 1.45;

const layarPenuh = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, lain: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({
  uniforms, fragmentShader, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', ...lain,
});

/**
 * Pendar (bloom) untuk titik yang alpha-nya di atas 1. Gambarnya diperkecil bertahap lalu dibesarkan lagi sambil dicampur, jadi pendarnya lebar tetapi murah.
 * Tingginya tetap, tidak mengikuti layar, supaya lebar pendarnya sama di semua ukuran layar.
 */
class Pendar {
  private tingkat: THREE.WebGLRenderTarget[] = []; private quad = new FullScreenQuad();
  private kecil = layarPenuh(`uniform sampler2D t; uniform vec2 p; uniform float lembut; varying vec2 vUv;
    vec3 a(float x, float y){ vec4 c = texture2D(t, vUv + p * vec2(x, y));
      #ifdef SARING
        return c.rgb * clamp(c.a - 1., 0., 4.) + min(c.rgb, 3.) * smoothstep(.42, 1.1, dot(c.rgb, vec3(.3, .59, .11))) * lembut; // yang terang ikut berpendar tipis
      #else
        return c.rgb;
      #endif
    }
    void main(){
      vec3 c = a(0., 0.) * .125 + (a(-2., -2.) + a(2., -2.) + a(-2., 2.) + a(2., 2.)) * .03125 + (a(-2., 0.) + a(2., 0.) + a(0., -2.) + a(0., 2.)) * .0625 + (a(-1., -1.) + a(1., -1.) + a(-1., 1.) + a(1., 1.)) * .125;
      gl_FragColor = vec4(c, 1.);
    }`, { t: { value: null }, p: { value: new THREE.Vector2() }, lembut: { value: 0 } });
  /** Pendar tipis untuk semua yang terang, bukan hanya lampu. */ set lembut(n: number) { this.kecil.uniforms.lembut.value = n; }
  private saring = layarPenuh(this.kecil.fragmentShader, this.kecil.uniforms, { defines: { SARING: '' } });
  private besar = layarPenuh(`uniform sampler2D t; uniform vec2 p; uniform float campur; varying vec2 vUv; vec3 a(float x, float y){ return texture2D(t, vUv + p * vec2(x, y)).rgb; }
    void main(){ gl_FragColor = vec4((a(0., 0.) * 4. + (a(-1., 0.) + a(1., 0.) + a(0., -1.) + a(0., 1.)) * 2. + a(-1., -1.) + a(1., -1.) + a(-1., 1.) + a(1., 1.)) / 16., campur); }`,
    { t: { value: null }, p: { value: new THREE.Vector2() }, campur: { value: 0.62 } }, { transparent: true });
  get hasil() { return this.tingkat[0]?.texture ?? null; }

  ukuran(lebar: number, tinggi: number, maks: number) {
    for (const r of this.tingkat) r.dispose(); this.tingkat = [];
    if (!maks) return;
    for (let h = Math.min(maks, Math.round(tinggi / 2)); h >= 12; h = Math.round(h / 2)) this.tingkat.push(new THREE.WebGLRenderTarget(Math.max(1, Math.round((h * lebar) / tinggi)), h, { type: THREE.HalfFloatType, depthBuffer: false }));
  }
  render(renderer: THREE.WebGLRenderer, sumber: THREE.Texture) {
    const T = this.tingkat, clear = renderer.autoClear; renderer.autoClear = false;
    const ke = (m: THREE.ShaderMaterial, dari: THREE.Texture, tujuan: THREE.WebGLRenderTarget, w: number, h: number) => { m.uniforms.t.value = dari; m.uniforms.p.value.set(w, h); this.quad.material = m; renderer.setRenderTarget(tujuan); this.quad.render(renderer); };
    T.forEach((r, i) => ke(i ? this.kecil : this.saring, i ? T[i - 1].texture : sumber, r, 0.5 / r.width, 0.5 / r.height));
    for (let i = T.length - 2; i >= 0; i--) ke(this.besar, T[i + 1].texture, T[i], 1 / T[i + 1].width, 1 / T[i + 1].height);
    renderer.autoClear = clear;
  }
}

/** Mengolah warna layar: rona bagian gelap dan terang, kontras, saturasi, dan tepi yang sedikit redup. */
class WarnaPass extends Pass {
  /** Contoh per piksel saat dunianya digambar. */ halus = 4;
  /** Kamera dunianya; null = sedang di tempat yang tidak bersinar matahari. */ mata: THREE.PerspectiveCamera | null = null;
  needsDepthTexture = false; private dalam: THREE.Texture | null = null; private sinar = new Sinar(); setDepthTexture(t: THREE.Texture) { this.dalam = t; }
  readonly pendar = new Pendar(); private maks = 0; private lebar = 1; private tinggi = 1;
  readonly u = {
    tDiffuse: { value: null as THREE.Texture | null }, gelap: { value: new THREE.Vector3(1, 1, 1) }, terang: { value: new THREE.Vector3(1, 1, 1) },
    kontras: { value: 1 }, saturasi: { value: 1 }, vignet: { value: 0 }, film: { value: 0 }, suasana: { value: 0 }, toneMappingExposure: { value: 1 },
    tPendar: { value: null as THREE.Texture | null }, kuatPendar: { value: 0 }, tSinar: { value: null as THREE.Texture | null }, warnaSinar: { value: new THREE.Color(0) },
  };
  private quad = new FullScreenQuad(layarPenuh(
    // warnanya dihitung di ruang gamma supaya kontras terasa rata di mata
    // tone mapping film ikut di sini, jadi tidak menambah satu gambar layar penuh pun
    `${THREE.ShaderChunk.tonemapping_pars_fragment} uniform float film; uniform float suasana; uniform sampler2D tDiffuse; uniform vec3 gelap; uniform vec3 terang; uniform float kontras; uniform float saturasi; uniform float vignet; uniform sampler2D tPendar; uniform float kuatPendar; uniform sampler2D tSinar; uniform vec3 warnaSinar; varying vec2 vUv;
      void main(){
        vec3 a = max(texture2D(tDiffuse, vUv).rgb + texture2D(tPendar, vUv).rgb * kuatPendar + texture2D(tSinar, vUv).r * warnaSinar, 0.);
        a *= 1. + .12 * suasana; a = mix(a, ACESFilmicToneMapping(a), film); vec3 c = pow(a, vec3(1. / 2.2));
        c *= mix(gelap, terang, smoothstep(.1, .85, dot(c, vec3(.299, .587, .114)))); vec3 j = min(c, 1.); c = mix(c, j * j * (3. - 2. * j), .28 * suasana);
        c = (c - .5) * kontras + .5;
        c = mix(vec3(dot(c, vec3(.299, .587, .114))), c, saturasi);
        vec2 q = vUv - .5; c *= 1. - vignet * smoothstep(.12, .5, dot(q, q));
        gl_FragColor = vec4(pow(max(c, 0.), vec3(2.2)), 1.);
      }`, this.u));
  /** `maks` = tinggi gambar pendar, 0 berarti mati. */
  aturPendar(maks: number) { this.maks = maks; this.setSize(this.lebar, this.tinggi); }
  setSize(w: number, h: number) { this.lebar = w; this.tinggi = h; this.pendar.ukuran(w, h, this.maks); this.u.tPendar.value = this.pendar.hasil; this.sinar.ukuran(w, h, this.needsDepthTexture); }
  render(renderer: THREE.WebGLRenderer, tulis: THREE.WebGLRenderTarget, baca: THREE.WebGLRenderTarget) {
    if (this.maks) this.pendar.render(renderer, baca.texture);
    const s = this.needsDepthTexture && this.dalam && this.mata ? this.sinar.gambar(renderer, this.dalam, this.mata, this.u.warnaSinar.value) : null; this.u.tSinar.value = s; if (!s) this.u.warnaSinar.value.setRGB(0, 0, 0);
    this.u.tDiffuse.value = baca.texture; renderer.setRenderTarget(tulis); this.quad.render(renderer);
    if (baca.samples !== this.halus) { baca.samples = this.halus; baca.dispose(); } // gambarnya dibuat ulang di frame berikutnya
  }
}

const RONA = new THREE.Vector3();
/** Semua efek layar beserta urutannya. Tanpa efek, Three.js menggambar langsung ke layar. */
export class Efek {
  private warna = new WarnaPass(); private olah = true; private tepi = true;
  /** Untuk membandingkan: efek tetap jalan, tetapi warnanya tidak diubah. */
  netral = false;
  constructor(private renderer: THREE.WebGLRenderer) {}
  /** `pendar` = tinggi gambar pendar dalam piksel, 0 berarti mati. `halus` = contoh per piksel, `sinar` = berkas sinar matahari. Semuanya berbagi satu gambar layar penuh, yang dilewati kalau tidak ada yang menyala. */
  pasang(olah: boolean, tepi: boolean, pendar: number, halus: number, sinar: boolean) { this.warna.needsDepthTexture = sinar; this.olah = olah; this.tepi = tepi; this.warna.halus = halus; this.warna.aturPendar(pendar); this.warna.u.kuatPendar.value = pendar ? KUAT : 0; this.renderer.setEffects(olah || tepi || pendar || sinar ? [this.warna] : null); }
  set mata(k: THREE.PerspectiveCamera | null) { this.warna.mata = k; }
  update(jam: number) {
    const j = warnaJam(jam), w = this.netral || !this.olah ? warnaNetral() : j, u = this.warna.u;
    u.gelap.value.fromArray(w.gelap); u.terang.value.fromArray(w.terang); u.kontras.value = w.kontras; u.saturasi.value = w.saturasi; u.vignet.value = this.netral || !this.tepi ? 0 : j.vignet; u.film.value = w.film;
    // malam, mendung, dan di dalam rumah dikurangi, supaya yang gelap tetap terbaca
    const s = hemat.suasana && w === j ? (1 - 0.8 * Math.max(0, Math.min(1, Math.max(5.6 - jam, jam - 18) * 1.2))) * (1 - 0.6 * CUACA.mendung) * (this.warna.mata ? 1 : 0.3) : 0; u.suasana.value = s; this.warna.pendar.lembut = 0.19 * s;
    // gelapnya mendingin, terangnya menghangat
    u.gelap.value.multiply(RONA.set(1 - 0.07 * s, 1 - 0.03 * s, 1 + 0.08 * s)); u.terang.value.multiply(RONA.set(1 + 0.05 * s, 1, 1 - 0.07 * s));
  }
}
