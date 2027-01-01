import * as THREE from 'three';
import { hemat } from './kualitas';
import { ARAH_UDARA, SURYA_UDARA, UDARA, WARNA_UDARA } from './suasana';

/**
 * Kabut pagi yang rendah di sawah dan kali. Menumpang kabut jauh yang sudah ada di semua bahan, jadi tidak menambah gambar maupun jenis shader.
 * Tebalnya dihitung tepat sepanjang garis pandang, bukan lembaran, jadi tidak ada tepi yang memotong tanah.
 */
/** Tebal (0 = tidak ada, hitungannya dilewati), dan waktu untuk hanyutnya. Larik biasa dipakai bersama oleh semua bahan; kalau Vector, Three.js menyalinnya. */
const KABUT = new Float32Array(2);
for (const s of Object.values(THREE.ShaderLib) as { uniforms?: Record<string, THREE.IUniform> }[]) if (s.uniforms?.fogColor) Object.assign(s.uniforms, { uKabut: { value: KABUT }, uUdara: { value: UDARA }, uArahS: { value: ARAH_UDARA }, uSuryaS: { value: SURYA_UDARA } });
const C = THREE.ShaderChunk, sisip = (n: 'fog_pars_vertex' | 'fog_vertex' | 'fog_pars_fragment' | 'fog_fragment', dari: string, jadi: string) => { if (!C[n].includes(dari)) throw new Error(`Potongan ${n} berubah`); C[n] = C[n].replace(dari, jadi); };
sisip('fog_pars_vertex', 'varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vKabut;');
sisip('fog_vertex', 'vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vKabut = cameraPosition + mvPosition.xyz * mat3( viewMatrix );');
sisip('fog_pars_fragment', 'varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vKabut; uniform vec2 uKabut; uniform vec2 uUdara; uniform vec3 uArahS; uniform vec3 uSuryaS; ' + WARNA_UDARA);
sisip('fog_fragment', 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `
  vec3 warnaKabut = fogColor;
  if (uUdara.x > 0. && vFogDepth > 8.) {
    // udara siang dan sore: mulai 8 m dari mata, menipis ke atas, dan keemasan ke arah matahari
    vec3 v = vKabut - cameraPosition; float jauh = length(v), k = (1. - exp(-max(jauh - 8., 0.) * uUdara.x)) * (.2 * exp(-max(vKabut.y, 0.) * .018) + .8);
    warnaKabut = warnaUdara(fogColor, v / jauh, uArahS, uSuryaS, uUdara.y); fogFactor = min(1. - (1. - fogFactor) * (1. - k), max(fogFactor, .85));
  }
  if (uKabut.x > 0.) {
    // tebalnya berkurang separuh tiap 0,7 m ke atas, dihitung dari sedikit di bawah tanah
    float a = max(cameraPosition.y + .6, 0.), b = max(vKabut.y + .6, 0.), d = b - a, e = exp(-a), isi = abs(d) < .02 ? e : (e - exp(-b)) / d;
    // penuh di sawah dan kali, tipis di kampung dan pasar
    float kosong = length(max(abs(vKabut.xz - vec2(-38., -12.)) - vec2(62., 48.), 0.)), pasar = length(max(abs(vKabut.xz - vec2(262., -28.)) - vec2(62., 44.), 0.));
    float hanyut = .78 + .22 * sin(vKabut.x * .07 + uKabut.y + sin(vKabut.z * .05) * 1.4) * sin(vKabut.z * .09 - uKabut.y * .7);
    float pagi = 1. - exp(-max(length(vKabut - cameraPosition) - 4., 0.) * isi * uKabut.x * hanyut * mix(.2, 1., smoothstep(0., 26., min(kosong, pasar))));
    warnaKabut = mix(warnaKabut, warnaKabut * 1.06 + .05, pagi * (1. - fogFactor)); fogFactor = 1. - (1. - fogFactor) * (1. - pagi * .82);
  }
  gl_FragColor.rgb = mix( gl_FragColor.rgb, warnaKabut, fogFactor );`);

/** Pukul 5 sampai 8, menipis pelan sesudah setengah tujuh. `t` dalam detik. */
export function aturKabut(jam: number, t: number) {
  const s = THREE.MathUtils.smoothstep; KABUT[0] = hemat.udara ? 0.115 * s(jam, 4.6, 5.3) * (1 - s(jam, 6.5, 8.2)) : 0; KABUT[1] = (t * 0.05) % 62.8319;
}
