import * as THREE from 'three';
import { pasangKulitPolos } from '../render/kulitBenda';
import { BASAH } from '../render/air';

/** Kanvas untuk tekstur dilukis di memori biasa, bukan di kartu grafis. Di sebagian HP Android isi kanvas kartu grafis bisa hilang sebelum sempat disalin, dan bendanya jadi hitam. */
export const KANVAS: CanvasRenderingContext2DSettings = { willReadFrequently: true };

// Gradasi lembut: sisi gelap tidak pernah hitam, dan peralihannya halus seperti di gambar desain.
const N = 64, data = new Uint8Array(N);
for (let i = 0; i < N; i++) {
  const t = Math.max(0, Math.min(1, (i / (N - 1) - 0.34) / 0.5));
  data[i] = 255 * (0.3 + 0.7 * t * t * (3 - 2 * t));
}
const ramp = new THREE.DataTexture(data, N, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.LinearFilter;
ramp.needsUpdate = true;

// Dua sentuhan untuk semua bahan, di semua tingkat grafis (docs/PLAN-GAYA-VISUAL.md). Dikerjakan saat menggambar, jadi tanpa efek layar tambahan.
// 1. Warnanya diredam sedikit, supaya genteng, daun, dan cat terasa kena matahari bertahun-tahun.
THREE.ShaderChunk.tonemapping_fragment = `gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(.2126, .7152, .0722))), gl_FragColor.rgb, .89);\n${THREE.ShaderChunk.tonemapping_fragment}`;
// 2. Tokoh diberi cahaya tipis di tepi badannya, supaya jelas dari latar tanpa terlihat ditempel: dari matahari, dan dari langit yang menguat saat mataharinya redup.
//    Di luarnya garis tepi gelap. Jarak ke tepi badan dihitung dalam piksel dari perubahan arah permukaannya, jadi tebalnya seragam dan tidak perlu menggambar tokohnya dua kali.
THREE.ShaderChunk.lights_fragment_end += `
#if defined( TEPI ) && NUM_DIR_LIGHTS > 0
  float hadap = saturate(dot(geometryNormal, geometryViewDir)), pinggir = pow(1. - hadap, 3.);
  reflectedLight.directDiffuse += directionalLights[ 0 ].color * diffuseColor.rgb * .13 * pinggir * saturate(dot(geometryNormal, directionalLights[ 0 ].direction) + .25);
  #if NUM_HEMI_LIGHTS > 0
    float redup = 1. - smoothstep(.5, 2.2, max(directionalLights[ 0 ].color.r, directionalLights[ 0 ].color.b));
    reflectedLight.indirectDiffuse += hemisphereLights[ 0 ].skyColor * mix(diffuseColor.rgb, vec3(.5), .38) * mix(.05, .24, redup) * pinggir * (1.2 - hadap) * (dot(geometryNormal, hemisphereLights[ 0 ].direction) * .4 + .6);
    // Sisi teduh tokoh ikut warna waktu seperti tembok di dekatnya: hangat saat sore, kebiruan saat malam dan mendung. Rona hangat kulitnya ikut meredup, supaya wajah tidak menyala sendiri di gelap.
    vec3 waktu = directionalLights[ 0 ].color * .5 + hemisphereLights[ 0 ].skyColor; waktu /= max(waktu.r, max(waktu.g, waktu.b)) + 1e-4;
    reflectedLight.indirectDiffuse *= mix(vec3(1.), waktu, .14 + .36 * (1. - saturate(dot(geometryNormal, directionalLights[ 0 ].direction) * 1.5 + .6)));
    totalEmissiveRadiance *= mix(vec3(1.), hemisphereLights[ 0 ].skyColor * .72, redup);
  #endif
  float kePinggir = hadap / (2. * fwidth(hadap) + 1e-4), garis = 1. - .6 * (1. - smoothstep(.7, 2., kePinggir)) * (1. - smoothstep(9., 22., vViewPosition.z));
  reflectedLight.directDiffuse *= garis; reflectedLight.indirectDiffuse *= garis; totalEmissiveRadiance *= garis;
#endif`;
/** Tandai bahan tokoh supaya mendapat cahaya tepi. */
export const tepi = <T extends THREE.Material>(m: T) => { (m.defines ??= {}).TEPI = ''; return m; };

export const soft = (p: THREE.MeshToonMaterialParameters = {}) => new THREE.MeshToonMaterial({ gradientMap: ramp, ...p });

/**
 * Bahan bercahaya. Alpha di atas 1 menandai seberapa kuat titik itu berpendar (render/efek.ts), jadi dinding putih seterang apa pun tidak ikut berpendar.
 * Tanpa efek layar, alpha itu terpotong menjadi 1 dan tidak berpengaruh.
 */
class BahanCahaya extends THREE.MeshBasicMaterial {
  readonly pendar = { value: 0 };
  onBeforeCompile = (s: THREE.WebGLProgramParametersWithUniforms) => {
    s.uniforms.uPendar = this.pendar;
    s.fragmentShader = 'uniform float uPendar;\n' + s.fragmentShader.replace('#include <fog_fragment>', `#include <fog_fragment>
      float pendar = uPendar;
      #ifdef USE_FOG
        pendar *= 1. - fogFactor;
      #endif
      #ifdef OPAQUE
        gl_FragColor.a = 1. + pendar;
      #else
        gl_FragColor.a = pendar * max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
      #endif`);
  };
  customProgramCacheKey() { return 'cahaya'; }
}
/** Cahaya jendela dan lampu dari model: menambah terang hanya saat malam. */
export const nightMat = new BahanCahaya({ color: 0, vertexColors: true, transparent: true, depthWrite: false, fog: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });

/** jendela dan jalan menyala saat malam; lampu, api, dan layar menyala terus. */
export type Cahaya = 'jendela' | 'jalan' | 'lampu' | 'api' | 'layar';
const lampu = () => new BahanCahaya({ vertexColors: true });
export const cahaya: Record<Cahaya, BahanCahaya> = { jendela: lampu(), jalan: lampu(), lampu: lampu(), api: lampu(), layar: lampu() };

/** `malam` 0 sampai 1. `efek` = efek layar aktif; tanpa itu terangnya dijaga supaya warnanya tidak menjadi putih rata. `t` dalam detik, untuk kedipan api. */
export function aturCahaya(malam: number, efek: boolean, t: number) {
  const atur = (m: BahanCahaya, terang: number, pendar: number) => { m.color.setScalar(terang); m.pendar.value = pendar; };
  const kedip = 0.86 + 0.09 * Math.sin(t * 9.1) + 0.07 * Math.sin(t * 14.7 + 1.3);
  atur(nightMat, malam * (efek ? 0.92 : 0.85), malam * 1.8); nightMat.visible = malam > 0.02;
  atur(cahaya.jendela, 0.72 + malam * (efek ? 0.45 : 0.4), malam * 1.1);
  atur(cahaya.jalan, 0.55 + malam * 0.7, malam * 2.5);
  atur(cahaya.lampu, efek ? 1.05 : 0.9, 0.35);
  atur(cahaya.api, (efek ? 1.35 : 1.1) * kedip, 2 * kedip);
  atur(cahaya.layar, efek ? 1.1 : 0.95, 0.7);
}

/** Kaca jendela dilihat dari dalam ruangan. Warnanya mengikuti langit (world/ruang.ts). */
export const kacaRuang = new THREE.MeshBasicMaterial({ color: 0xcfe6f0, fog: false });

/** Tekstur yang tadinya terlalu ramai ditarik ke warna rata-ratanya, supaya tidak seperti kertas dinding. */
const TENANG: Record<string, string> = {
  // paving: nada antarbata lebih rata, debu tipis yang tidak berulang, dan tanah yang terbawa ke kedua tepi gang
  paving: `vec3 rata = texture2D(map, vMapUv, 6.).rgb; diffuseColor.rgb = mix(diffuseColor.rgb, rata, .34);
    vec2 q = vMapUv * 3.4; float ragam = sin(q.x * .37 + 1.7 * sin(q.y * .61)) * sin(q.y * .83 + 1.3 * sin(q.x * .23)), tepian = smoothstep(uGang.y - .75, uGang.y + .1, abs(q.y - uGang.x) + ragam * .16);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.56, .41, .25), .1 + .07 * ragam + .34 * tepian);
    // paving tua: nat berlumut dan bertanah, bagian yang ambles lebih gelap, sudut bata gompel, dan dua jalur bekas roda. Semuanya dangkal: hanya warna
    float nat = smoothstep(.02, .1, dot(rata - sampledDiffuseColor.rgb, vec3(.3, .6, .1))), dyG = abs(q.y - uGang.x);
    vec2 selP = q * .42 + ragam * .12, ttkP = fract(selP) - .5; float aP = fract(sin(dot(floor(selP), vec2(12.9898, 78.233))) * 43758.5453), ambles = step(.5, aP) * (1. - smoothstep(.5, 1., length(ttkP * vec2(1., 1.5)) / (.16 + .22 * fract(aP * 7.3)) + ragam * .3));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.3, .36, .17), vec3(.4, .29, .17), step(.5, fract(aP * 3.7 + ragam))), nat * (.22 + .5 * ambles + .3 * tepian));
    diffuseColor.rgb *= 1. - .2 * ambles - .07 * exp(-pow((dyG - .58) / .17, 2.)) * (.6 + .4 * ragam);
    selP = q * 3.1; ttkP = fract(selP) - .5; aP = fract(sin(dot(floor(selP), vec2(39.346, 11.135))) * 43758.5453); ttkP -= (vec2(aP, fract(aP * 57.3)) - .5) * .6;
    float gompel = step(.8 - .3 * ambles - .1 * tepian, aP) * (1. - smoothstep(.1, .2 + .16 * fract(aP * 9.7), abs(ttkP.x) + abs(ttkP.y) * 1.3));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .26, .18) * (.8 + .5 * smoothstep(-.1, .2, ttkP.y)), gompel * .8);
    // hujan: paving menggelap, yang ambles dan nat-nya paling basah
    diffuseColor.rgb *= 1. - uBasah * (.24 + .16 * ambles + .1 * nat);`,
  bata: 'BATA', tembok_bata: 'BATA',
};
// bata yang terkelupas: merahnya diredam ke warna plester dan nat-nya tidak setajam garis
const BATA = `vec3 rata = texture2D(map, vMapUv, 3.).rgb; float merah = smoothstep(.1, .34, diffuseColor.r - diffuseColor.b * 1.35);
    diffuseColor.rgb = mix(diffuseColor.rgb, rata, .3 + .12 * merah); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6, .43, .3), .22 * merah);`;
/** Letak tengah gang di tekstur pavingnya dan separuh lebarnya, dalam meter (world/jalan.ts). */
export const gangPaving = { value: new THREE.Vector2(0, 2) };
let bahanPaving: THREE.MeshToonMaterial | null = null;
/**
 * Permukaan tiap bahan saat kena cahaya: [timbulnya dalam meter, kilap matahari, ketajaman kilapnya, pantulan langit saat dilihat miring].
 * Timbulnya dari terang-gelap gambarnya sendiri, jadi tanpa tekstur baru. Gradasi kartunnya tetap. Semua bahan berbagi satu shader, bedanya hanya angka.
 */
const KULIT: Record<string, [number, number, number, number]> = {
  genteng: [0.045, 0.2, 14, 0.07], seng: [0.016, 0.5, 34, 0.24], ubin: [0.004, 0.42, 80, 0.26], kayu: [0.032, 0.2, 14, 0.07], semen: [0.02, 0.07, 10, 0.04], paving: [0, 0.16, 16, 0.07],
  plester: [0.028, 0.02, 8, 0.02], tembok: [0.028, 0.02, 8, 0.02], tembok_biru: [0.028, 0.03, 8, 0.02], tembok_merah: [0.028, 0.03, 8, 0.02], tembok_bata: [0.02, 0.02, 8, 0.02], bata: [0.02, 0.02, 8, 0.02], anyaman: [0.016, 0.08, 12, 0.04],
};
const kulit = { value: 0 };
const KULIT_TIMBUL = `#include <normal_fragment_maps>
  float terangKulit = dot(sampledDiffuseColor.rgb, vec3(.3, .6, .1));
  if (uKulit * uBahan.x > 0.) {
    vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float luas = dot(sx, r1);
    vec2 naik = vec2(dot(texture2D(map, vMapUv + ux).rgb, vec3(.3, .6, .1)), dot(texture2D(map, vMapUv + uy).rgb, vec3(.3, .6, .1))) - terangKulit;
    vec3 miring = sign(luas) * (naik.x * r1 + naik.y * r2) * uBahan.x / max(abs(luas), 1e-9); normal = normalize(normal - miring / max(1., length(miring) * 1.4));
  }`;
const KULIT_KILAP = `#include <lights_fragment_end>
  #if NUM_DIR_LIGHTS > 0 && NUM_HEMI_LIGHTS > 0
  if (uKulit > 0.) {
    // lampu terakhir yang dihitung = matahari, warnanya sudah dikalikan bayangan. Karat dan noda gelap tidak berkilap
    float bersih = smoothstep(.12, .5, terangKulit) * (1. - smoothstep(.1, .3, sampledDiffuseColor.r - sampledDiffuseColor.b) * step(.2, uBahan.y)), lurus = saturate(dot(normal, geometryViewDir));
    reflectedLight.directDiffuse += directLight.color * uBahan.y * bersih * pow(saturate(dot(normal, normalize(directLight.direction + geometryViewDir))), uBahan.z);
    reflectedLight.indirectDiffuse += hemisphereLights[ 0 ].skyColor * uBahan.w * bersih * pow(1. - lurus, 3.);
  }
  #endif`;
/** Permukaan berbeda tiap bahan menyala atau mati. Paving timbul ikut: tepi batanya menangkap matahari yang miring. */
export function permukaan(ya: boolean) { const m = bahanPaving; kulit.value = +ya; timbul = ya; if (!m || !!m.bumpMap === ya) return; m.bumpMap = ya ? m.map : null; m.needsUpdate = true; }
let timbul = false;
function tenangkan(m: THREE.MeshToonMaterial, nama: string) {
  const isi = TENANG[nama] === 'BATA' ? BATA : TENANG[nama], k = KULIT[nama]; if (!k || !m.map) return m; const uBahan = { value: new THREE.Vector4(...k) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGang: gangPaving, uKulit: kulit, uBahan, uBasah: BASAH });
    s.fragmentShader = 'uniform vec2 uGang; uniform float uKulit, uBasah; uniform vec4 uBahan;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n${isi ? `{ ${isi} }` : ''}`).replace('#include <normal_fragment_maps>', KULIT_TIMBUL).replace('#include <lights_fragment_end>', nama === 'paving' ? KULIT_KILAP.replace('uBahan.y * bersih', 'uBahan.y * (1. + 2.5 * uBasah) * bersih').replace('uBahan.w * bersih', 'uBahan.w * (1. + 5. * uBasah) * bersih') : KULIT_KILAP);
  };
  m.customProgramCacheKey = () => `kulit-${!isi ? '' : nama === 'paving' ? nama : 'bata'}`; if (nama === 'paving') { m.bumpScale = 1.6; bahanPaving = m; permukaan(timbul); } return m;
}

/** Bahan untuk model GLB: warna dan tekstur dari Blender, pencahayaan dari game. */
const cache = new Map<string, THREE.MeshToonMaterial>();
export function softFrom(src: THREE.MeshStandardMaterial, vertexColors: boolean): THREE.MeshToonMaterial | THREE.MeshBasicMaterial {
  if (src.name === 'cahaya') return nightMat;
  if (src.name === 'kaca_ruang') return kacaRuang;
  if (src.name === 'lampu_ruang') return cahaya.jendela;
  const key = src.uuid + vertexColors;
  if (!cache.has(key)) { const m = tenangkan(soft({ color: src.color, map: src.map, vertexColors, side: src.side }), src.name); cache.set(key, src.name === 'polos' && vertexColors ? pasangKulitPolos(m) : m); }
  return cache.get(key)!;
}
