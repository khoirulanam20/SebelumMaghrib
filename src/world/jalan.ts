import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { soft } from '../core/materials';
import type { Builder } from './builder';
import * as L from './layout';
import type { Jalur } from './jalur.ts';

type Titik = [sisi: number, y: number];
/**
 * Pita yang mengikuti jalan dari s0 sampai s1. `profil` = penampang melintang sebagai titik (sisi, y).
 * Muka yang terlihat: sisi bertambah untuk muka atas, y bertambah untuk muka yang menghadap ke kiri jalan.
 */
export function pita(j: Jalur, s0: number, s1: number, langkah: number, profil: Titik[], uv: (s: number, sisi: number, keliling: number) => [number, number], warna: (s: number, k: number) => number = () => 1) {
  const n = Math.max(1, Math.round((s1 - s0) / langkah)), pos: number[] = [], nor: number[] = [], tex: number[] = [], col: number[] = [];
  const kel = [0]; for (let k = 1; k < profil.length; k++) kel.push(kel[k - 1] + Math.hypot(profil[k][0] - profil[k - 1][0], profil[k][1] - profil[k - 1][1]));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), nrm = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const sa = s0 + ((s1 - s0) * i) / n, sb = s0 + ((s1 - s0) * (i + 1)) / n, pa = L.padaJalan(j, sa), pb = L.padaJalan(j, sb);
    for (let k = 1; k < profil.length; k++) {
      const [u0, y0] = profil[k - 1], [u1, y1] = profil[k], w = warna((sa + sb) / 2, k - 1);
      a.set(pa.x + pa.nx * u0, y0, pa.z + pa.nz * u0); b.set(pa.x + pa.nx * u1, y1, pa.z + pa.nz * u1);
      c.set(pb.x + pb.nx * u0, y0, pb.z + pb.nz * u0); d.set(pb.x + pb.nx * u1, y1, pb.z + pb.nz * u1);
      nrm.subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
      const t = [uv(sa, u0, kel[k - 1]), uv(sa, u1, kel[k]), uv(sb, u0, kel[k - 1]), uv(sb, u1, kel[k])];
      for (const [p, q] of [[a, 0], [b, 1], [c, 2], [b, 1], [d, 3], [c, 2]] as [THREE.Vector3, number][]) { pos.push(p.x, p.y, p.z); nor.push(nrm.x, nrm.y, nrm.z); tex.push(t[q][0], t[q][1]); col.push(w, w, w); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
/** Pita dipotong per 20 m supaya bagian yang tidak terlihat tidak digambar. */
function potong(s0: number, s1: number, fn: (a: number, b: number, x: number, z: number) => void, j: Jalur) {
  const n = Math.max(1, Math.ceil((s1 - s0) / 20));
  for (let i = 0; i < n; i++) { const a = s0 + ((s1 - s0) * i) / n, b = s0 + ((s1 - s0) * (i + 1)) / n, m = L.padaJalan(j, (a + b) / 2); fn(a, b, m.x, m.z); }
}
/** Pita berwarna polos (tanah, aspal). */
function polos(b: Builder, j: Jalur, s0: number, s1: number, profil: Titik[], warna: number, langkah = 1) {
  potong(s0, s1, (a, c, x, z) => b.add(pita(j, a, c, langkah, profil, () => [0, 0]).translate(-x, 0, -z), warna, x, 0, z), j);
}
/** Pita bertekstur dari kampung.glb. */
function tekstur(b: Builder, bahan: string, j: Jalur, s0: number, s1: number, langkah: number, profil: Titik[], uv: Parameters<typeof pita>[5], warna?: Parameters<typeof pita>[6]) {
  potong(s0, s1, (a, c, x, z) => b.shape(pita(j, a, c, langkah, profil, uv, warna), bahan, x, z), j);
}
/** Balok semen bertekstur, memanjang searah jalan. */
export function balok(b: Builder, p: { x: number; z: number; rot: number }, lebar: number, tinggi: number, panjang: number, y: number, terang = 1) {
  const g = new THREE.BoxGeometry(lebar, tinggi, panjang).toNonIndexed(), n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(terang), 3));
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(p.rot).setPosition(p.x, y + tinggi / 2, p.z));
  b.shape(g, 'semen', p.x, p.z);
}

/** Tambalan tanah di tepi selokan, dalam koordinat dunia. */
export const BAHU: THREE.BufferGeometry[] = [];
const ASPAL = 0x5f646c, GARIS = 0xf5f0dc;
/** Ada jalan lain di titik ini: di situ kanstin dan rumput tepi jalan terputus. */
export const simpang = (j: Jalur, x: number, z: number, lebih = 0.3) => L.JALUR.some((o) => o !== j && (L.diJalan(x, z, (q) => q === o)?.jarak ?? 99) < o.lebar / 2 + lebih);

/** Semua jalan kampung: aspal jalan desa, paving dan selokan Gang Melati, serta gang tanah. */
export function jalan(b: Builder) {
  for (const j of L.JALUR) {
    const h = j.lebar / 2, y = L.TINGGI_JALAN[j.jenis];
    if (j.jenis === 'aspal') {
      // berhenti di jembatan; dari sana disambung jalan kota
      const akhir = j.s[j.x.findIndex((x) => x > 65)] ?? j.panjang;
      polos(b, j, 0, akhir, [[-h, y - 0.005], [h, y - 0.005]], ASPAL);
      for (let s = 3; s < akhir - 2; s += 7) { const p = L.padaJalan(j, s); b.at(p.x, 0, p.z, p.rot, () => b.box(0.16, 0.01, 2.6, 0, y, 0, GARIS)); }
    }
    // gang tanah dan jalan setapak tidak punya pita sendiri: warnanya dilukis ke tanah (world.ts) supaya tepi dan ujungnya membaur
  }
  melati(b);
}

function melati(b: Builder) {
  const j = L.MELATI, h = j.lebar / 2, S = L.SELOKAN, LR = L.LURUS;
  // di luar potongan lurus (yang modelnya dari Blender), gang dibentuk di sini dengan tekstur yang sama
  const luar: [number, number][] = [[0, LR.dari], [LR.sampai, j.panjang]];
  const uvPaving = (s: number, sisi: number): [number, number] => [(L.POTONGAN.x1 - (s - LR.dari)) / 3.4, 1 - (L.POTONGAN.z - sisi) / 3.4];
  const uvSemen = (s: number, _: number, k: number): [number, number] => [s / 2, k / 2];
  for (const [a, c] of luar) {
    tekstur(b, 'paving', j, a, c, 1, [[-h, 0.06], [0, 0.06], [h, 0.06]], uvPaving);
    // kanstin belang hitam putih di sisi tanpa selokan, terputus di mulut gang lain
    const n = Math.round((c - a) / 0.5);
    for (let i = 0; i < n; i++) {
      const s0 = a + ((c - a) * i) / n, s1 = a + ((c - a) * (i + 1)) / n, p = L.padaJalan(j, (s0 + s1) / 2, -h - 0.09);
      if (simpang(j, p.x, p.z)) continue;
      b.shape(pita(j, s0 + 0.005, s1 - 0.005, 1, [[-h - 0.175, -0.05], [-h - 0.175, 0.15], [-h - 0.005, 0.15], [-h - 0.005, 0.03]], uvSemen, () => (i % 2 ? 1.18 : 0.42)), 'semen', p.x, p.z);
    }
  }
  for (const [a, c] of [[S.dari, LR.dari], [LR.sampai, S.sampai]]) {
    // selokan: dinding dan dasar; airnya di airSelokan()
    const d = S.dalam, l = S.luar;
    tekstur(b, 'semen', j, a, c, 1, [[d, 0.03], [d, 0.11], [d + 0.2, 0.11], [d + 0.2, -0.42], [l - 0.2, -0.42], [l - 0.2, 0.11], [l, 0.11], [l, -0.08]], uvSemen, (s, k) => (k === 3 ? 0.6 : 0.9 + 0.12 * Math.sin(Math.floor(s) * 12.9898)));
    // tanah berpetak 1 m tidak bisa dilubangi persis di lengkungan, jadi tepi luarnya ditutup bahu tanah.
    // Bahu ini digambar world.ts dengan bahan dan warna tanah yang sama, supaya tidak terlihat sebagai pita tersendiri.
    BAHU.push(pita(j, a - 1.5, c + 1.5, 1, [[l - 0.03, 0.012], [l + 0.7, 0.012], [l + 1.4, 0.012]], () => [0, 0]));
  }
  for (const [s, arah] of [[S.dari, -1], [S.sampai, 1]]) {
    // ujung selokan: dinding penutup dan tambalan tanah
    balok(b, L.padaJalan(j, s + arah * 0.1, S.tengah), 1, 0.6, 0.2, -0.49, 0.95);
    BAHU.push(pita(j, Math.min(s, s + arah * 1.5), Math.max(s, s + arah * 1.5), 0.5, [[S.dalam - 0.1, 0.012], [S.tengah, 0.012], [S.luar, 0.012]], () => [0, 0]));
  }
  for (const [s, w] of L.TUTUP) {
    if (s > LR.dari && s < LR.sampai) continue;
    balok(b, L.padaJalan(j, s, S.tengah), 1.14, 0.12, w * 2, 0.04, w > 1 ? 1.05 : 0.95);
  }
}

/** Muka air selokan. Sedikit di atas air diam yang ikut di model gang (kampung.glb, y -0,27), jadi yang itu tertutup seluruhnya. */
const MUKA_AIR = -0.26;
/**
 * Air selokan dari ujung ke ujung dalam satu mesh, jadi tidak ada sambungan warna dan cukup satu kali gambar.
 * Tepinya naik sedikit di kedua dinding sebagai garis lumut. Tidak tembus pandang: kedalamannya hanya dilukis.
 */
export function airSelokan(waktu: { value: number }) {
  const S = L.SELOKAN, LR = L.LURUS, d = S.dalam + 0.205, l = S.luar - 0.205, atas = MUKA_AIR + 0.09, bagian: THREE.BufferGeometry[] = [];
  // ruas dan langkahnya sama dengan dinding semen di melati(), supaya tepinya menempel juga di lengkungan. uv = (jarak sepanjang gang, sisi)
  for (const [a, c] of [[S.dari, LR.dari], [LR.dari, LR.sampai], [LR.sampai, S.sampai]])
    potong(a, c, (s0, s1) => bagian.push(pita(L.MELATI, s0, s1, 1, [[d, atas], [d, MUKA_AIR], [l, MUKA_AIR], [l, atas]], (s, sisi) => [s, sisi - S.tengah])), L.MELATI);
  const g = mergeGeometries(bagian); g.deleteAttribute('color');
  const mat = soft({ color: 0xffffff });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWaktu = waktu;
    s.vertexShader = 'varying vec3 vW; varying vec2 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vS = uv;');
    s.fragmentShader = `varying vec3 vW; varying vec2 vS; uniform float uWaktu;
      float acak(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      float derau(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(acak(i), acak(i + vec2(1., 0.)), f.x), mix(acak(i + vec2(0., 1.)), acak(i + 1.), f.x), f.y); }
      ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float tinggi = vW.y - (${MUKA_AIR.toFixed(2)}), tepi = ${((l - d) / 2).toFixed(3)} - abs(vS.y), jauh = distance(cameraPosition, vW), halus = 1. - smoothstep(7., 24., jauh);
      vec3 lumut = vec3(.055, .062, .026);
      if (tinggi > .004) {
        // noda lumut di dinding, tepi atasnya tidak rata
        if (tinggi > .022 + .06 * derau(vec2(vS.x * 5., vS.y * 9. + 40.))) discard;
        diffuseColor.rgb = lumut * (.8 + .9 * derau(vec2(vS.x * 23., vW.y * 60.)));
      } else {
        // mengalir pelan ke arah kali; dua lapis dengan laju berbeda supaya polanya tidak bergeser kaku
        vec2 q = vec2(vS.x + uWaktu * .2, vS.y), r = vec2(vS.x + uWaktu * .34, vS.y + .03 * sin(vS.x * 1.7 + uWaktu * .5));
        float keruh = derau(q * vec2(1.3, 5.)), arus = derau(r * vec2(3.1, 19.) + 17.), dasar = derau(vS * vec2(2.3, 6.) + 60.);
        vec3 c = mix(vec3(.075, .078, .026), vec3(.215, .2, .085), keruh * .65 + dasar * .35);
        c *= mix(1., .62 + .76 * arus, halus);
        // dangkal di tepi: lumut dasar membayang
        c = mix(lumut * 1.25, c, smoothstep(.0, .05 + .07 * dasar, tepi));
        // riak kecil memantulkan langit, makin landai pandangan makin banyak
        float a = r.x * 15. + 3. * keruh, k = q.x * 8. + vS.y * 21.;
        vec3 V = normalize(cameraPosition - vW), N = normalize(vec3((.05 * cos(a + vS.y * 9.) + .05 * cos(k)) * halus, 1., (.06 * cos(a * .6 - vS.y * 26.) + .08 * (arus - .5)) * halus));
        float pantul = pow(1. - max(dot(N, V), 0.), 3.);
        c = mix(c, vec3(.42, .52, .55), clamp(.03 + pantul * .6, 0., .42));
        c += vec3(.5, .49, .42) * smoothstep(.975, .998, dot(reflect(-V, N), normalize(vec3(.45, .72, .3)))) * .5 * halus;
        // buih sabun: benang tipis yang hanyut dan meliuk, bergerombol di beberapa tempat
        vec2 h = q * vec2(5., 15.) + 1.6 * vec2(arus, keruh);
        float benang = 1. - smoothstep(.02, .1, abs(derau(h + 90.) - .5)), kumpul = smoothstep(.55, .8, derau(q * vec2(1.1, 3.) + 30.));
        c = mix(c, vec3(.5, .49, .4), benang * kumpul * .5 * halus);
        diffuseColor.rgb = c;
      }`);
  };
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'air selokan'; return m;
}
