import * as THREE from 'three';
import { KANVAS } from '../core/materials';
import { LANGIT } from './air';
import { hemat } from './kualitas';

/**
 * Suasana sinematik: udara keemasan ke arah matahari, awan tipis, daun yang menyala, dan olahan warna yang lebih tegas (docs/PLAN-SINEMATIK.md).
 * Semuanya menumpang gambar yang sudah ada: udara di kabut semua bahan, awan di kubah langit, pendar di gambar pendar. Jadi tidak ada gambar layar penuh baru.
 */
/** Udara: tebalnya tiap meter (0 = hitungannya dilewati) dan kuat emasnya. Lariknya dipakai bersama oleh semua bahan (lihat kabut.ts). */
export const UDARA = new Float32Array(2), ARAH_UDARA = new Float32Array(3), SURYA_UDARA = new Float32Array(3);
/** Warna udara di arah `v`: hangat ke arah matahari. `dasar` = warna langit di cakrawala. */
export const WARNA_UDARA = `vec3 warnaUdara(vec3 dasar, vec3 v, vec3 arahS, vec3 suryaS, float e) { float s = max(dot(v, arahS), 0.), c = s * s * s; return mix(dasar, suryaS, (.25 + .6 * c) * e) * (1. + (.5 * c * c - .18) * e); }`;

/** Awan di kubah langit. uAwan: seberapa kuat (0 = tidak ada), geserannya, dan ambangnya (makin kecil makin banyak). */
export const AWAN = { tAwan: { value: null as THREE.Texture | null }, uAwan: { value: new THREE.Vector4() }, uSisi: { value: new THREE.Vector2() }, awanCerah: { value: new THREE.Color() }, awanTeduh: { value: new THREE.Color() } };
const SISI = 512, PETAK = 6, GESER = 19;
/** Gumpalan awan yang berulang tanpa sambungan: merah = tebalnya, hijau dan biru = lerengnya, untuk sisi yang terkena matahari. Dilukis sekali, lalu cukup dibaca satu kali tiap titik langit. */
function gambarAwan() {
  const acak = new Float32Array(SISI * SISI); let b = 7; for (let i = 0; i < acak.length; i++) { b = (b * 16807) % 2147483647; acak[i] = b / 2147483647; }
  /** Derau di kisi berukuran `n` yang berulang. */
  const der = (x: number, y: number, n: number, g: number) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = ((i % n) + n) % n, c = ((j % n) + n) % n, a1 = (a + 1) % n, c1 = (c + 1) % n, q = (p: number, r: number) => acak[((r * 263 + g * 7919) * SISI + p * 131 + g * 977) % acak.length]; const k = q(a, c), l = q(a1, c), m = q(a, c1), o = q(a1, c1); return k + (l - k) * u + (m - k + (k - l - m + o) * u) * v; };
  const isi = (x: number, y: number, n0: number, lapis: number, g: number) => { let a = 0.5, s = 0, n = n0; for (let i = 0; i < lapis; i++, n *= 2, a *= 0.5) s += a * der(x * n, y * n, n, g + i); return s; };
  const c = document.createElement('canvas'); c.width = c.height = SISI; const k = c.getContext('2d', KANVAS)!, d = k.createImageData(SISI, SISI);
  // letaknya digeser derau lain, supaya seratnya tertarik angin dan tidak bulat-bulat
  const n = new Float32Array(SISI * SISI);
  for (let j = 0; j < SISI; j++) for (let i = 0; i < SISI; i++) { const x = i / SISI, y = j / SISI, w = (isi(x, y, 5, 2, 40) * 0.9) / PETAK; n[j * SISI + i] = isi(x + w, y + w * 0.8, PETAK, 5, 0) + (isi(x, y, PETAK * 3, 3, 20) - 0.44) * 0.16; }
  const di = (i: number, j: number) => n[((j + SISI) % SISI) * SISI + ((i + SISI) % SISI)];
  for (let j = 0; j < SISI; j++) for (let i = 0; i < SISI; i++) d.data.set([di(i, j) * 255, 127.5 + (di(i + GESER, j) - di(i - GESER, j)) * 510, 127.5 + (di(i, j + GESER) - di(i, j - GESER)) * 510, 255], (j * SISI + i) * 4);
  k.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** Potongan kubah langit. `m` = tebal awan di titik itu. */
export const KUBAH = `uniform sampler2D tAwan; uniform vec4 uAwan; uniform vec2 uSisi; uniform vec3 awanCerah; uniform vec3 awanTeduh; ${WARNA_UDARA}
  vec3 langitSuasana(vec3 c, vec3 d, float s, out float m) {
    m = 0.; if (uAwan.x <= 0.) return c; float y = max(d.y, 0.);
    c = mix(c, warnaUdara(bot, d, arah, surya, emas), .55 * exp(-y * 9.) * emas);
    vec3 n = texture2D(tAwan, d.xz / (y + .16) * ${(1.25 / PETAK).toFixed(5)} + uAwan.yz).rgb;
    m = smoothstep(uAwan.w, uAwan.w + .22, n.r) * smoothstep(.03, .24, d.y) * .92; float sisi = clamp(.5 - dot(n.gb - .5, uSisi), 0., 1.), k = s * s, s3 = k * s, s9 = s3 * s3 * s3;
    c = mix(c, mix(awanTeduh, awanCerah, sisi) * (1. + .5 * k * k * emas), m);
    float s54 = s9 * s9; s54 *= s54 * s54; return c + surya * (s9 * .2 + s54 * .25) * emas;
  }`;

/** Mendungnya sekarang, 0 sampai 1. Olahan warna dan pendarnya ikut mengalah. */
export const CUACA = { mendung: 0 };
const PUTIH = new THREE.Color(0xffffff), W = new THREE.Color();
/** `malam` dan `mendung` 0 sampai 1, `kini` detik. Dipanggil sesudah warna langitnya diisi. */
export function aturSuasana(jam: number, malam: number, mendung: number, hari: number, kini: number) {
  const ya = hemat.suasana, e = LANGIT.emas.value, s = THREE.MathUtils.smoothstep, siang = 1 - malam, m = (CUACA.mendung = Math.min(1, mendung));
  // udara tambahan hanya di grafis yang jarak pandangnya penuh; yang hemat sudah berkabut dekat
  UDARA[0] = ya && !hemat.aktif ? (0.0011 + 0.0023 * e + 0.0007 * m) * (0.45 + 0.55 * siang) : 0; UDARA[1] = e; LANGIT.arah.value.toArray(ARAH_UDARA); LANGIT.surya.value.toArray(SURYA_UDARA);
  AWAN.uAwan.value.x = ya ? 1 : 0; AWAN.tAwan.value ??= gambarAwan(); if (!ya) return;
  const A = LANGIT.arah.value, q = 0.8 / (Math.hypot(A.x, A.z) || 1); AWAN.uSisi.value.set(A.x * q, A.z * q);
  const a = (n: number) => { const v = Math.sin(hari * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
  // tiap hari awannya di tempat lain dan banyaknya berbeda, lalu hanyut pelan
  AWAN.uAwan.value.set(1, a(1) + kini * 0.00022, a(2) + kini * 0.00009, 0.465 + 0.075 * a(3) + 0.03 * s(jam, 18, 20) - 0.22 * m);
  const bot = LANGIT.bot.value, gelap = (0.42 + 0.58 * siang) * (1 - 0.22 * m);
  AWAN.awanCerah.value.setRGB(1.02, 1.02, 1.02).lerp(W.copy(LANGIT.surya.value).multiplyScalar(1.15).lerp(PUTIH, 0.1), (0.35 + 0.5 * e) * (1 - 0.7 * m)).lerp(W.copy(bot).multiplyScalar(1.5), malam * 0.85).lerp(W.copy(bot).lerp(LANGIT.top.value, 0.35), 0.9 * m * siang).multiplyScalar(gelap);
  AWAN.awanTeduh.value.setRGB(0.62, 0.66, 0.8).lerp(bot, 0.5 + 0.4 * malam).multiplyScalar(0.92 * gelap);
}
