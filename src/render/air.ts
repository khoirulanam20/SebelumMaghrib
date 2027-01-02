import * as THREE from 'three';
import { INDUK, RIVER_WATER, PADDY_WATER, keInduk, keSaluran, paddyCell, riverX } from '../world/layout';
import { hemat } from './kualitas';
import type { Culling } from './culling';
import { TERTUTUP } from './occlusion';

/** Keadaan langit saat ini. Diisi game/sky.ts, dipakai kubah langit, gunung, dan semua air. */
export const LANGIT = {
  top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, arah: { value: new THREE.Vector3(0, 1, 0) }, surya: { value: new THREE.Color() },
  bulan: { value: new THREE.Vector3(0, 1, 0) }, malam: { value: 0 }, /** Kuat cahaya keemasan saat terbit dan terbenam. */ emas: { value: 0 },
};
/** 1 = matahari terlihat jelas, 0 = tertutup awan atau sudah malam. */
export const KILAU = { value: 1 };
/** Basahnya jalan dan tanah, 0 sampai 1. Naik cepat saat hujan, kering pelan-pelan sesudahnya. */
export const BASAH = { value: 0 }; let basahLalu = 0;
export function aturBasah(hujan: number, kini: number) { const dt = Math.min(0.1, Math.max(0, kini - basahLalu)); basahLalu = kini; BASAH.value += Math.max(-dt / 90, Math.min(dt / 9, Math.max(0, Math.min(1, hujan)) - BASAH.value)); }
/** Pantulan sungguhan: gambarnya, dari mana dilihat, tinggi muka airnya, dan seberapa kuat (0 = tidak ada). */
const PANTUL = { tPantul: { value: null as THREE.Texture | null }, mPantul: { value: new THREE.Matrix4() }, yPantul: { value: 0 }, kPantul: { value: 0 } };

/** Langit terbit dan terbenam: hangat ke arah matahari, lembayung dan lebih redup di seberangnya. Butuh `arah` dan `surya`. */
export const EMAS = `uniform float emas; vec3 emasLangit(vec3 c, vec3 d) {
  float m = dot(normalize(d.xz + 1e-4), normalize(arah.xz + 1e-4)) * .5 + .5, y = max(d.y, 0.), dekat = m * m * m;
  c = mix(c, c * vec3(.64, .68, .98) + vec3(.07, .025, .06) * exp(-pow((y - .16) * 9., 2.)), emas * (1. - m) * .8);
  return c + surya * emas * (dekat * exp(-y * 5.5) * .34 + dekat * dekat * exp(-y * 13.) * .3); }`;
const UMUM = `uniform vec3 top; uniform vec3 bot; uniform vec3 arah; uniform vec3 surya; uniform vec3 bulan; uniform float malam; uniform float kilau; ${EMAS}
  vec3 langitAir(vec3 R) { vec3 c = emasLangit(mix(bot, top, smoothstep(-.02, .5, max(R.y, 0.))), R); return c + surya * pow(max(dot(R, arah), 0.), 24.) * .16 * kilau; }
  vec3 kilauAir(vec3 R, float tajam) { return surya * smoothstep(tajam, .9985, dot(R, arah)) * 1.1 * kilau + vec3(.55, .62, .8) * smoothstep(tajam, .9985, dot(R, bulan)) * .7 * malam; }
`;
export const seragamAir = (s: { uniforms: Record<string, THREE.IUniform> }) => Object.assign(s.uniforms, LANGIT, { kilau: KILAU }, PANTUL);
export { UMUM as LANGIT_AIR };

/** Bahan air kali, sawah, dan saluran. `kali` = airnya mengalir dan tepiannya ikut terpantul. */
export function bahanAir(warna: number, tembus: number, angin: { value: number }, kali = false) {
  const m = new THREE.MeshToonMaterial({ color: warna, transparent: true, opacity: tembus }); if (kali) m.defines = { ...m.defines, KALI: '' };
  m.onBeforeCompile = (s) => {
    seragamAir(s); s.uniforms.uWind = angin;
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position,1.)).xyz;');
    s.fragmentShader = `varying vec3 vW; uniform float uWind; float buihTepi; uniform sampler2D tPantul; uniform mat4 mPantul; uniform float yPantul; uniform float kPantul;\n${UMUM}` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 V = cameraPosition - vW; float jauhAir = length(V); V /= jauhAir; vec2 q = vW.xz; float t = uWind;
      float dx = .09*cos(q.x*1.9 + t*1.1 + sin(q.y*.7)*1.3) + .06*cos(q.x*4.3 - t*1.7 + q.y*1.1) + .035*cos(q.x*9.1 + q.y*3.3 + t*2.3);
      float dz = .09*cos(q.y*1.3 - t*1.4 + sin(q.x*.9)*1.1) + .06*cos(q.y*3.7 + t*1.2 - q.x*1.7) + .035*cos(q.y*8.3 - q.x*2.9 - t*2.1);
      buihTepi = 0.;
      #ifdef KALI
        // ombak kecil di garis air saja: dua baris yang datang dan pergi, putus-putus, dan hilang di kejauhan. Garis airnya 6,85 m dari tengah kali
        float keTepi = 6.9 - abs(q.x - 72. - 6. * sin(q.y * .03)) + .06 * sin(q.y * 1.7 + q.x) + .04 * sin(q.y * 5.3 + t * .5) + .025 * sin(q.y * 13. - t * .7);
        if (keTepi < 1.5 && jauhAir < 55.) {
          float putus = .5 + .5 * sin(q.y * .9 + 2. * sin(q.y * .31 + t * .12)), a = t * .8 + sin(q.y * .22) * 2.4, o1 = .05 + .13 * (.5 + .5 * sin(a)), o2 = .2 + .38 * fract(-a * .16 + .2 * sin(q.y * .5)), lebar = .028 + jauhAir * .002, pecah = .5 + .5 * sin(q.y * 21. + 3. * sin(q.y * 7.) + q.x * 9.);
          buihTepi = (1. - smoothstep(lebar * .5, lebar * 2.1, abs(keTepi - o1))) * (.5 + .5 * putus) * (.65 + .35 * sin(a + 1.2)) * (.55 + .45 * pecah) + .55 * pecah * (1. - smoothstep(lebar * .4, lebar * 1.7, abs(keTepi - o2))) * smoothstep(.35, .9, putus) * (1. - smoothstep(.42, .58, o2));
          buihTepi = clamp(buihTepi, 0., 1.) * (1. - smoothstep(32., 55., jauhAir));
        }
      #endif
      #ifndef KALI
        dx *= .3; dz *= .3; // air petak hampir diam
      #endif
      diffuseColor.rgb *= .85 + 1.2 * (dx + dz);`).replace('#include <opaque_fragment>', `
      // riaknya mengecil di kejauhan, supaya pantulannya tidak berbintik
      float redam = 1. / (1. + jauhAir * .06); vec3 nAir = normalize(vec3(dx * redam, 1., dz * redam)), R = reflect(-V, nAir); R.y = abs(R.y);
      vec3 cermin = langitAir(R);
      #ifdef KALI
        // tepian kali: sejauh mana arah pantulnya sampai ke tebing, lalu dibandingkan dengan tinggi semaknya
        // riaknya dibuat jauh lebih halus di sini, supaya tepinya tidak belang
        vec3 H = reflect(-V, normalize(vec3(dx * redam * .22, 1., dz * redam * .22))); H.y = abs(H.y);
        float sisi = H.x < 0. ? -1. : 1., ke = (9.5 * sisi - (vW.x - 72. - 6. * sin(vW.z * .03))) / (abs(H.x) < .001 ? .001 * sisi : H.x), zT = vW.z + H.z * ke;
        float semak = 1.5 + .45 * sin(zT * .5 + sisi) + .25 * sin(zT * 1.3);
        cermin = mix(cermin, vec3(.1, .17, .06) * (surya * .55 * (1. - malam) + bot * .5), (1. - smoothstep(semak - 1., semak + 1., H.y * ke)) * .7);
      #endif
      if (kPantul > 0. && abs(vW.y - yPantul) < .05) {
        vec4 p = mPantul * vec4(vW, 1.); vec2 uvP = clamp(p.xy / p.w + vec2(dx, dz) * redam * .16, .002, .998);
        cermin = mix(cermin, texture2D(tPantul, uvP).rgb, kPantul);
      }
      float fres = .24 + .7 * pow(1. - max(dot(nAir, V), 0.), 2.6);
      outgoingLight = mix(outgoingLight, cermin, fres) + kilauAir(reflect(-V, normalize(vec3(dx, 1., dz))), .986);
      outgoingLight = mix(outgoingLight, (surya * .5 + bot * .55) * vec3(.86, .9, .86), buihTepi * .8);
      diffuseColor.a = mix(diffuseColor.a, .96, clamp(fres * 1.3, 0., 1.));
      #include <opaque_fragment>`);
  };
  return m;
}

/** Benda yang tidak ikut dipantulkan: semua air, rumput, dan padi. */
export const tanpaPantul: THREE.Object3D[] = [];
const GILIR = 5, JAUH = 60, titik = new THREE.Vector3(), arahSinar = new THREE.Vector3();
/** Air mana yang ada di sebuah titik, disebut dengan tinggi mukanya. */
function airDi(x: number, z: number) {
  if (Math.abs(x - riverX(z)) < 8.6) return RIVER_WATER;
  if (keInduk(x, z) < 2) return INDUK.air;
  const c = paddyCell(x, z); return (c && c.depth > 0.9) || keSaluran(x, z) < 1.2 ? PADDY_WATER : null;
}
/**
 * Pantulan sungguhan di permukaan air: dunia digambar sekali lagi dari bawah air, berukuran kecil.
 * Hanya satu muka air tiap saat, yaitu yang paling banyak terlihat, dan tidak digambar sama sekali kalau tidak ada air di layar.
 */
export class Pantulan {
  /** Ukuran gambar pantulan dibanding layar, 0 = mati. */ skala = 0; /** Digambar tiap berapa gambar layar. Letaknya disimpan bersama gambarnya, jadi pantulannya tetap di tempat. */ private selang = 1; private giliran = 0; private sasaran: THREE.WebGLRenderTarget | null = null;
  private mata = new THREE.PerspectiveCamera(); private hitung = 0; private pilih: number | null = null; private bidang = new THREE.Plane(); private potong = new THREE.Vector4(); private q = new THREE.Vector4(); private ukuran = new THREE.Vector2();
  constructor(private renderer: THREE.WebGLRenderer, private scene: THREE.Scene, private culling: Culling) {}
  atur(skala: number, selang = 1) { this.skala = skala; this.selang = selang; if (!skala) { PANTUL.kPantul.value = 0; PANTUL.tPantul.value = null; this.sasaran?.dispose(); this.sasaran = null; } this.hitung = 0; }
  /** Tembakkan beberapa sinar dari layar ke permukaan tanah, lalu lihat air mana yang paling banyak kena dan tidak tertutup rumah. */
  private cari(camera: THREE.PerspectiveCamera) {
    const suara = new Map<number, number>(), m = camera.position;
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) {
      arahSinar.set(-0.95 + i * 0.2375, -0.97 + j * 0.24, 0.5).unproject(camera).sub(m).normalize(); if (arahSinar.y > -0.01) continue;
      const s = (-0.2 - m.y) / arahSinar.y; if (s < 0 || s > JAUH) continue; titik.copy(m).addScaledVector(arahSinar, s);
      const y = airDi(titik.x, titik.z); if (y === null) continue; // selokan tidak ikut: terlalu sempit untuk menggambar dunia sekali lagi, jadi hanya memantulkan langit (jalan.ts)
      if (this.culling.enabled && this.culling.buffer.test(titik.x - 0.3, y, titik.z - 0.3, titik.x + 0.3, y + 0.3, titik.z + 0.3) === TERTUTUP) continue;
      suara.set(y, (suara.get(y) ?? 0) + 1);
    }
    let ada: number | null = null, n = 0; for (const [y, k] of suara) { const nilai = k + (y === PANTUL.yPantul.value ? 3 : 0); if (nilai > n) { n = nilai; ada = y; } } // yang sedang tampil didahulukan supaya tidak berganti-ganti
    return ada;
  }
  /** Panggil sebelum culling.update dan sebelum menggambar layar. `dt` dalam detik. */
  gambar(camera: THREE.PerspectiveCamera, dt: number) {
    if (!this.skala) return; const P = PANTUL; camera.updateMatrixWorld();
    if (this.hitung-- <= 0) { this.hitung = GILIR; this.pilih = this.cari(camera); }
    // berganti air: yang lama memudar dulu, baru yang baru muncul
    if (P.kPantul.value <= 0 && this.pilih !== null) P.yPantul.value = this.pilih;
    const baru = P.kPantul.value <= 0; P.kPantul.value = Math.max(0, Math.min(1, P.kPantul.value + (this.pilih === P.yPantul.value ? dt : -dt) * 2.5));
    const y = P.yPantul.value; if (P.kPantul.value <= 0 || camera.position.y < y + 0.05) return;
    if (++this.giliran < this.selang && !baru) return; this.giliran = 0;
    const r = this.renderer; r.getDrawingBufferSize(this.ukuran); const w = Math.max(2, Math.round(this.ukuran.x * this.skala)), h = Math.max(2, Math.round(this.ukuran.y * this.skala));
    if (!this.sasaran) { this.sasaran = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); P.tPantul.value = this.sasaran.texture; } else this.sasaran.setSize(w, h);
    // kamera cermin di bawah muka air. Cara hitungnya sama dengan Reflector bawaan Three.js
    const k = this.mata, e = camera.matrixWorld.elements; k.position.set(camera.position.x, 2 * y - camera.position.y, camera.position.z); k.up.set(e[4], -e[5], e[6]);
    k.lookAt(k.position.x - e[8], k.position.y + e[9], k.position.z - e[10]); k.near = camera.near; k.far = camera.far; k.updateMatrixWorld(); k.projectionMatrix.copy(camera.projectionMatrix); k.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    P.mPantul.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
    this.culling.semua(k);
    // yang ada di bawah muka air dipotong
    const pe = k.projectionMatrix.elements, c = this.potong, q = this.q; this.bidang.set(arahSinar.set(0, 1, 0), -y).applyMatrix4(k.matrixWorldInverse); c.set(this.bidang.normal.x, this.bidang.normal.y, this.bidang.normal.z, this.bidang.constant);
    q.set((Math.sign(c.x) + pe[8]) / pe[0], (Math.sign(c.y) + pe[9]) / pe[5], -1, (1 + pe[10]) / pe[14]); c.multiplyScalar(2 / c.dot(q)); pe[2] = c.x; pe[6] = c.y; pe[10] = c.z + 1 - 0.003; pe[14] = c.w; k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
    const lihat = tanpaPantul.map((o) => o.visible), bayang = r.shadowMap.autoUpdate; for (const o of tanpaPantul) o.visible = false;
    const kuat = P.kPantul.value; P.tPantul.value = null; P.kPantul.value = 0; // air lain yang ikut tergambar tidak boleh membaca gambar yang sedang ditulis
    r.shadowMap.autoUpdate = false; r.setRenderTarget(this.sasaran); r.clear(); hemat.cermin = this.skala; r.render(this.scene, k); hemat.cermin = 0; r.setRenderTarget(null); r.shadowMap.autoUpdate = bayang; P.tPantul.value = this.sasaran.texture; P.kPantul.value = kuat;
    tanpaPantul.forEach((o, i) => { o.visible = lihat[i]; });
  }
}
