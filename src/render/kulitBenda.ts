import * as THREE from 'three';
import { material } from '../core/assets';
import { KANVAS } from '../core/materials';

/**
 * Kulit untuk benda yang dirakit di kode: semua gambarnya ditumpuk di satu tekstur berlapis, dan tiap titik menunjuk lapisannya.
 * Jadi benda kayu, besi, dan semen tetap digambar sekaligus. Gayanya mengikuti rumah warga (docs/PLAN-SENADA.md).
 */
export type Kulit = 'kayu' | 'semen' | 'seng' | 'plester' | 'besi' | 'cat' | 'tembok';
/** Lebar dan tinggi satu ulangan dalam meter, dan apakah seratnya mengikuti sisi terpanjang. */
export const LAPIS: Record<Kulit, { no: number; u: number; v: number; serat?: boolean }> = {
  kayu: { no: 0, u: 1.5, v: 0.8, serat: true }, semen: { no: 1, u: 1.6, v: 1.6 }, seng: { no: 2, u: 1.6, v: 1.6 }, plester: { no: 3, u: 2.4, v: 2.4 }, besi: { no: 4, u: 1.5, v: 0.9 }, cat: { no: 5, u: 1.5, v: 0.8, serat: true }, tembok: { no: 6, u: 1.7, v: 3.1 },
};
const N = 512, NAMA = Object.keys(LAPIS) as Kulit[], BARU: Partial<Record<Kulit, string>> = { besi: 'tekstur/besi.webp', cat: 'tekstur/cat.webp' };

let peta: THREE.DataArrayTexture | null = null;
/** Warna gambarnya apa adanya, terangnya disamakan. Alfa = seberapa banyak catnya masih ada: 0 = karat atau kayu telanjang, yang tidak ikut warna bendanya. */
function isi(d: Uint8Array, no: number, gambar: CanvasImageSource, kelupas: boolean, pudar = false) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', KANVAS)!; g.drawImage(gambar, 0, 0, N, N);
  const s = g.getImageData(0, 0, N, N).data, awal = no * N * N * 4, t = new Float32Array(N * N); let jumlah = 0, n = 0;
  for (let i = 0; i < N * N; i++) { const r = s[i * 4], h = s[i * 4 + 1], b = s[i * 4 + 2], a = kelupas ? 1 - THREE.MathUtils.smoothstep(r - b, 34, 74) : 1; t[i] = a; if (a > 0.5) { jumlah += 0.3 * r + 0.6 * h + 0.1 * b; n++; } }
  const k = 178 / (jumlah / Math.max(1, n));
  // cat kapur: di noda yang paling gelap catnya sudah lepas, jadi plesternya yang terlihat
  if (pudar) for (let i = 0; i < N * N; i++) t[i] = 0.25 + 0.75 * THREE.MathUtils.smoothstep((0.3 * s[i * 4] + 0.6 * s[i * 4 + 1] + 0.1 * s[i * 4 + 2]) * k, 136, 168);
  for (let i = 0; i < N * N; i++) { const kk = t[i] > 0.5 ? k : 1; for (let j = 0; j < 3; j++) d[awal + i * 4 + j] = Math.min(255, s[i * 4 + j] * (pudar ? k : kk)); d[awal + i * 4 + 3] = t[i] * 255; }
}
function petaKulit() {
  if (peta) return peta; const d = new Uint8Array(N * N * 4 * NAMA.length).fill(178); for (let i = 3; i < d.length; i += 4) d[i] = 255;
  const t = (peta = new THREE.DataArrayTexture(d, N, N, NAMA.length)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  for (const nama of NAMA) {
    const file = BARU[nama], { no } = LAPIS[nama];
    if (!file) isi(d, no, material(nama).map!.image as CanvasImageSource, nama === 'seng', nama === 'tembok');
    else { const im = new Image(); im.onload = () => { isi(d, no, im, true); t.needsUpdate = true; }; im.src = import.meta.env.BASE_URL + file; }
  }
  t.needsUpdate = true; return t;
}

const v = new THREE.Vector3(), lo = new THREE.Vector3(), hi = new THREE.Vector3();
/** Letak gambar tiap titik, dihitung dari ukuran bendanya sendiri dalam meter. z = nomor lapisan, -1 = tanpa kulit. w = tinggi kaki bendanya, diisi `alasKulit`. Dipanggil sebelum bendanya diputar. */
export function kulitTitik(g: THREE.BufferGeometry, nama: Kulit | null, skala: THREE.Vector3, geser: number) {
  const p = g.attributes.position, n = g.attributes.normal, out = new Float32Array(p.count * 4); if (!nama) { for (let i = 2; i < out.length; i += 4) out[i] = -1; return new THREE.BufferAttribute(out, 4); }
  const L = LAPIS[nama]; g.computeBoundingBox(); lo.copy(g.boundingBox!.min).multiply(skala); hi.copy(g.boundingBox!.max).multiply(skala); const luas = v.subVectors(hi, lo).toArray();
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i) * skala.x, p.getY(i) * skala.y, p.getZ(i) * skala.z], a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], muka = a[1] > a[0] && a[1] > a[2] ? 1 : a[0] > a[2] ? 0 : 2;
    let [s, t] = muka === 1 ? [0, 2] : muka === 0 ? [2, 1] : [0, 1]; if (L.serat && luas[t] > luas[s]) [s, t] = [t, s];
    out[i * 4] = q[s] / L.u + geser; out[i * 4 + 1] = q[t] / L.v + geser * 1.7; out[i * 4 + 2] = L.no;
    // gambar tembok punya atas dan bawah (lumut di bawah atap, kotor di kaki): di tiang dan bidang tinggi kakinya selalu di kaki benda, dan yang lebih tinggi dari satu ulangan direntangkan supaya tidak bersambung di tengah
    if (nama === 'tembok' && t === 1 && luas[1] > 2) out[i * 4 + 1] = 1 - (q[1] - lo.y) / Math.max(L.v, luas[1]);
  }
  return new THREE.BufferAttribute(out, 4);
}
/** Benda yang berdiri di tanah atau di lantai teras: percikan tanahnya dihitung dari kakinya sendiri. Dipanggil sesudah bendanya ditaruh. */
export function alasKulit(g: THREE.BufferGeometry) {
  const k = g.attributes.kulit as THREE.BufferAttribute; g.computeBoundingBox(); const y = g.boundingBox!.min.y; if (y > KAKI || y < 0.02) return; for (let i = 0; i < k.count; i++) k.setW(i, y);
}
const KAKI = 0.7;
const WARNA = `
        vec4 k = texture(uLapis, vec3(uvK, floor(lapisK + .5))); float terang = dot(k.rgb, vec3(.3, .6, .1)) / .698; terang *= terang;
        diffuseColor.rgb = mix(k.rgb * k.rgb, diffuseColor.rgb * mix(1., terang, .9), k.a);
        // percikan tanah di kaki benda, tepi atasnya mengikuti noda gambarnya
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .235, .14), .5 * (1. - smoothstep(.02, .3 + .5 * (1. - terang), tinggiK)));`;
/** Pasang kulit di bahan benda rakitan. Yang tanpa kulit tidak membaca teksturnya. */
export function pasangKulit(m: THREE.MeshToonMaterial) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uLapis = { value: petaKulit() };
    s.vertexShader = 'attribute vec4 kulit; varying vec4 vKulit; varying float vTinggi;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKulit = kulit; vTinggi = (modelMatrix * vec4(position, 1.)).y;');
    s.fragmentShader = 'precision highp sampler2DArray; uniform sampler2DArray uLapis; varying vec4 vKulit; varying float vTinggi;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (vKulit.z > -.5) {
        vec2 uvK = vKulit.xy; float lapisK = vKulit.z, tinggiK = vTinggi - vKulit.w;${WARNA}
      }`);
  };
  m.customProgramCacheKey = () => 'kulit-benda'; return m;
}
/**
 * Kulit untuk benda dari Blender yang berbagi satu bahan polos (telepon umum, pompa, pot): nomor lapisannya dititipkan di alfa warna tiap benda
 * (lihat render/kumpulan.ts; barang pasar dan gerobak menitipkannya di alfa warna tiap titik, lihat core/rakit.ts), dan letak gambarnya dihitung dari letak titiknya di dunia. Jadi tidak ada data titik, bahan, atau perintah gambar tambahan.
 */
export function pasangKulitPolos(m: THREE.MeshToonMaterial) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uLapis = { value: petaKulit() };
    s.vertexShader = 'varying vec3 vKulitP; varying vec3 vKulitN;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_BATCHING
        vKulitP = (modelMatrix * batchingMatrix * vec4(transformed, 1.)).xyz; vKulitN = mat3(batchingMatrix) * objectNormal;
      #endif`);
    s.fragmentShader = 'precision highp sampler2DArray; uniform sampler2DArray uLapis; varying vec3 vKulitP; varying vec3 vKulitN;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      #ifdef USE_COLOR_ALPHA
      if (vColor.a > 1.5) {
        float noK = floor(vColor.a + .1); // angkanya bisa sampai sebagai 5,9999: dibulatkan dulu, supaya lapisan dan saringannya tidak berganti-ganti antar titik
        vec3 aK = abs(vKulitN) * vec3(1.02, 1., .99); vec2 uvK = (aK.y > aK.x && aK.y > aK.z ? vKulitP.xz : aK.x > aK.z ? vKulitP.zy : vKulitP.xy) / 1.3; float lapisK = noK - 2., tinggiK = vKulitP.y; vec3 polosK = diffuseColor.rgb;${WARNA}
        // tersaring: hanya bagian berwarna kayu dan bambu yang berkulit, jadi baju di jemuran dan sandal di musala tetap cerah
        if (vColor.a - noK > .12) { float hK = vColor.g / max(vColor.r, .001), bK = vColor.b / max(vColor.r, .001); diffuseColor.rgb = mix(polosK, diffuseColor.rgb, step(.45, hK) * step(hK, .72) * step(.138, bK) * step(bK, .34)); }
      }
      #endif`);
  };
  m.customProgramCacheKey = () => 'kulit-polos'; return m;
}
/** Alfa warna benda di BatchedMesh untuk lapisan `nama`. 1 = tanpa kulit. */
export const alfaKulit = (nama: Kulit) => 2 + LAPIS[nama].no;
/** Sama, tetapi hanya untuk bagian benda yang warnanya kayu atau bambu. */
export const alfaKulitKayu = () => alfaKulit('kayu') + 0.25;
