import * as THREE from 'three';
import { LANGIT_AIR, seragamAir, tanpaPantul } from '../render/air';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gangPaving, soft } from '../core/materials';
import type { Builder } from './builder';
import * as L from './layout';
import { buatJalur, type Jalur } from './jalur.ts';

type Titik = [sisi: number, y: number];
/**
 * Pita yang mengikuti jalan dari s0 sampai s1. `profil` = penampang melintang sebagai titik (sisi, y).
 * Muka yang terlihat: sisi bertambah untuk muka atas, y bertambah untuk muka yang menghadap ke kiri jalan.
 */
export function pita(j: Jalur, s0: number, s1: number, langkah: number, bentuk: Titik[] | ((s: number) => Titik[]), uv: (s: number, sisi: number, keliling: number) => [number, number], warna: (s: number, k: number) => number = () => 1) {
  const di = typeof bentuk === 'function' ? bentuk : () => bentuk, profil = di(s0), n = Math.max(1, Math.round((s1 - s0) / langkah)), pos: number[] = [], nor: number[] = [], tex: number[] = [], col: number[] = [];
  const kel = [0]; for (let k = 1; k < profil.length; k++) kel.push(kel[k - 1] + Math.hypot(profil[k][0] - profil[k - 1][0], profil[k][1] - profil[k - 1][1]));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), nrm = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const sa = s0 + ((s1 - s0) * i) / n, sb = s0 + ((s1 - s0) * (i + 1)) / n, pa = L.padaJalan(j, sa), pb = L.padaJalan(j, sb), A = di(sa), B = di(sb);
    for (let k = 1; k < profil.length; k++) {
      const [u0, y0] = A[k - 1], [u1, y1] = A[k], [v0, h0] = B[k - 1], [v1, h1] = B[k], w = warna((sa + sb) / 2, k - 1);
      a.set(pa.x + pa.nx * u0, y0, pa.z + pa.nz * u0); b.set(pa.x + pa.nx * u1, y1, pa.z + pa.nz * u1);
      c.set(pb.x + pb.nx * v0, h0, pb.z + pb.nz * v0); d.set(pb.x + pb.nx * v1, h1, pb.z + pb.nz * v1);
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
/** Ada jalan lain di titik ini: di situ kanstin dan rumput tepi jalan terputus. */
export const simpang = (j: Jalur, x: number, z: number, lebih = 0.3) => L.JALUR.some((o) => o !== j && (L.diJalan(x, z, (q) => q === o)?.jarak ?? 99) < o.lebar / 2 + lebih);

/**
 * Jalan kampung yang bermodel: paving dan selokan Gang Melati. Aspal jalan desa ada di aspal.ts.
 * Gang tanah dan jalan setapak tidak punya pita sendiri: warnanya dilukis ke tanah (world.ts) supaya tepi dan ujungnya membaur.
 */
export function jalan(b: Builder) { melati(b); }
/** Bentuk kanstin, dicatat sebagai pijakan sesudah semua tumbuhan selesai diletakkan. */
const TEPI_JALAN: THREE.BufferGeometry[] = [];
export function pijakTepi() {
  const { MELATI: j, LURUS: r, catatTepi } = L, h = -j.lebar / 2; TEPI_JALAN.push(pita(j, r.dari, r.sampai, 1, [[h - 0.175, 0.15], [h - 0.005, 0.15]], () => [0, 0]));
  for (const g of TEPI_JALAN.splice(0)) catatTepi((g.index ? g.toNonIndexed() : g).attributes.position.array);
}

function melati(b: Builder) {
  const j = L.MELATI, h = j.lebar / 2, S = L.SELOKAN, LR = L.LURUS;
  // di luar potongan lurus (yang modelnya dari Blender), gang dibentuk di sini dengan tekstur yang sama
  const luar: [number, number][] = [[0, LR.dari], [LR.sampai, j.panjang]];
  const uvPaving = (s: number, sisi: number): [number, number] => [(L.POTONGAN.x1 - (s - LR.dari)) / 3.4, 1 - (L.POTONGAN.z - sisi) / 3.4];
  gangPaving.value.set(3.4 - L.POTONGAN.z, h);
  const uvSemen = (s: number, _: number, k: number): [number, number] => [s / 2, k / 2];
  for (const [a, c] of luar) {
    tekstur(b, 'paving', j, a, c, 1, [[-h, 0.06], [0, 0.06], [h, 0.06]], uvPaving);
    // kanstin belang hitam putih di sisi tanpa selokan, terputus di mulut gang lain
    const n = Math.round((c - a) / 0.5), di = (i: number) => a + ((c - a) * i) / n, tengah = (i: number) => L.padaJalan(j, (di(i) + di(i + 1)) / 2, -h - 0.09);
    // di mulut gang ke jalan desa kanstinnya melengkung sendiri, jadi bukan persimpangan yang perlu tambalan tanah
    const sudut = L.MULUT.flatMap((m) => m.sudut.filter((q) => q.o < 0).map((q) => ({ sa: q.sa, arah: m.arah })));
    /** Petak kanstin dipotong tepat di awal lengkungannya, jadi keduanya tidak bertumpuk dan tidak bercelah. */
    const petak = (i: number): [number, number] => { let p = di(i), q = di(i + 1); for (const m of sudut) if (m.arah > 0) p = Math.max(p, m.sa); else q = Math.min(q, m.sa); return [p, q]; }, mulut = (i: number) => { const [p, q] = petak(i); return q - p < 0.06; };
    const buka = Array.from({ length: n }, (_, i) => { const p = tengah(i); return !mulut(i) && simpang(j, p.x, p.z); });
    for (let i = 0; i < n; i++) {
      const [s0, s1] = petak(i), p = tengah(i);
      if (mulut(i) || buka[i]) continue;
      // di mulut gang tanah kanstinnya membelok keluar dan merendah sampai rata dengan tanah
      const ujung = buka[i + 1] || buka[i + 2] ? di(buka[i + 1] ? i + 1 : i + 2) : buka[i - 1] || buka[i - 2] ? di(buka[i - 1] ? i : i - 1) : null;
      const profil = (s: number): Titik[] => { const e = ujung === null ? 0 : Math.max(0, 1 - Math.abs(ujung - s)), o = -h - 0.42 * e * e, y = 0.15 - 0.15 * Math.max(0, (e - 0.35) / 0.65) ** 1.6; return [[o - 0.175, -0.05], [o - 0.175, y], [o - 0.005, y], [o - 0.005, Math.min(0.03, y - 0.02)]]; };
      const g = pita(j, s0 + 0.005, s1 - 0.005, ujung === null ? 1 : 0.1, profil, uvSemen, () => (i % 2 ? 1.18 : 0.42)); TEPI_JALAN.push(g); b.shape(g, 'semen', p.x, p.z);
    }
    // tanah gangnya terbawa naik ke tepi paving, jadi batasnya tidak terpotong lurus
    for (let i = 0; i < n; i++) {
      if (!buka[i] || buka[i - 1]) continue; let k = i; while (buka[k]) k++; const s0 = di(i) - 0.25, s1 = di(k) + 0.25;
      BAHU.push(pita(j, s0, s1, 0.08, (s) => { const u = (s - s0) / (s1 - s0), t = Math.min(1, Math.min(u, 1 - u) * 5), masuk = t * (0.24 + 0.12 * Math.sin(s * 4.3) + 0.04 * Math.sin(s * 9.7 + 1)); return [[-h - 1.1, 0.012], [-h - 0.5, 0.03], [-h - 0.02, 0.064], [-h + Math.max(0.01, masuk), 0.0655]]; }, () => [0, 0]));
    }
  }
  for (const m of L.MULUT) {
    const kanstin = (lengkung: Jalur, o: number, mulai: number) => {
      const n = Math.max(1, Math.round(lengkung.panjang / 0.5)), p = o * m.arah; // lengkungnya berjalan dari gang ke jalan raya
      const profil: Titik[] = p > 0 ? [[-0.175, -0.05], [-0.175, 0.15], [-0.005, 0.15], [-0.005, 0.03]] : [[0.005, 0.03], [0.005, 0.15], [0.175, 0.15], [0.175, -0.05]];
      for (let i = 0; i < n; i++) { const s0 = (lengkung.panjang * i) / n, s1 = (lengkung.panjang * (i + 1)) / n, q = L.padaJalan(lengkung, s0); const g = pita(lengkung, s0 + 0.005, s1 - 0.005, 0.25, profil, uvSemen, () => ((i + mulai) % 2 ? 1.18 : 0.42)); TEPI_JALAN.push(g); b.shape(g, 'semen', q.x, q.z); }
    };
    for (const q of m.sudut) {
      const N = 14, luarnya: [number, number][] = [], dalamnya: [number, number][] = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N, u = (1 - t) ** 2, v = t * t; luarnya.push([q.k.x + (q.a.x - q.k.x) * u + (q.b.x - q.k.x) * v, q.k.z + (q.a.z - q.k.z) * u + (q.b.z - q.k.z) * v]);
        const e = t < 0.5 ? L.padaJalan(j, q.sa + (q.sk - q.sa) * t * 2, q.o * (h - 0.05)) : L.padaJalan(L.DESA, q.jk + (q.jb - q.jk) * (t * 2 - 1), m.sisi * (L.TEPI_ASPAL - 0.02)); dalamnya.push([e.x, e.z]);
      }
      const pos: number[] = [], tex: number[] = [], titik = (p: [number, number]) => { const w = L.diJalan(p[0], p[1], (o) => o === j)!; pos.push(p[0], 0.0595, p[1]); tex.push(...uvPaving(w.s, w.sisi)); };
      for (let i = 0; i < N; i++) for (const s of [[dalamnya[i], luarnya[i], dalamnya[i + 1]], [luarnya[i], luarnya[i + 1], dalamnya[i + 1]]]) { const [A, B, C] = s, atas = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) > 0; for (const p of atas ? s : [A, C, B]) titik(p); }
      const g = new THREE.BufferGeometry(), banyak = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: banyak * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(banyak * 3).fill(1), 3)); b.shape(g, 'paving', q.k.x, q.k.z);
      // kanstinnya ikut melengkung sampai ke tepi aspal
      kanstin(buatJalur('sudut', { lebar: 0, jenis: 'paving', titik: luarnya }, 0.2), q.o, 0);
      if (q.o > 0) { const ujung = m.arah > 0 ? S.dari - 0.3 : S.sampai; kanstin(buatJalur('tepi', { lebar: 0, jenis: 'paving', titik: Array.from({ length: 8 }, (_, i) => { const p = L.padaJalan(j, ujung + ((q.sa - ujung) * i) / 7, h); return [p.x, p.z]; }) }, 0.5), q.o, 1); }
    }
    // pembatas semen rata di antara paving dan aspal
    const [p, r] = m.sisi > 0 ? [L.TEPI_ASPAL - 0.12, L.TEPI_ASPAL + 0.14] : [-L.TEPI_ASPAL - 0.14, -L.TEPI_ASPAL + 0.12];
    b.shape(pita(L.DESA, m.dari, m.sampai, 0.5, [[p, 0.04], [p, 0.09], [r, 0.09], [r, 0.04]], uvSemen, () => 0.92), 'semen', m.sudut[0].k.x, m.sudut[0].k.z);
  }
  for (const [a, c] of [[S.dari, LR.dari], [LR.sampai, S.sampai]]) {
    // selokan: dinding dan dasar; airnya di airSelokan()
    const d = S.dalam, l = S.luar;
    tekstur(b, 'semen', j, a, c, 1, [[d, 0.03], [d, 0.11], [d + 0.2, 0.11], [d + 0.2, -0.42], [l - 0.2, -0.42], [l - 0.2, 0.11], [l, 0.11], [l, -0.08]], uvSemen, (s, k) => (k === 3 ? 0.6 : 0.9 + 0.12 * Math.sin(Math.floor(s) * 12.9898)));
    // tanah berpetak 1 m tidak bisa dilubangi persis di lengkungan, jadi tepi luarnya ditutup bahu tanah.
    // Bahu ini digambar world.ts dengan bahan dan warna tanah yang sama, supaya tidak terlihat sebagai pita tersendiri.
    BAHU.push(pita(j, a - 1.5, c === S.sampai ? c : c + 1.5, 1, [[l - 0.03, 0.012], [l + 0.7, 0.012], [l + 1.4, 0.012]], () => [0, 0]));
  }
  // ujung timur masuk gorong-gorong di bawah jalan desa: dinding penutup, lubangnya yang gelap, dan tambalan tanah
  gorong(b, j, S.dari, -1, S.tengah); BAHU.push(pita(j, S.dari - 1.5, S.dari, 0.5, [[S.dalam - 0.1, 0.012], [S.tengah, 0.012], [S.luar, 0.012]], () => [0, 0]));
  // lanjutannya sampai ke sawah dan ke saluran irigasi
  for (const { jalur: q, tutup } of L.PARIT) {
    tekstur(b, 'semen', q, 0, q.panjang, 0.5, [[-0.5, -0.08], [-0.5, 0.11], [-0.3, 0.11], [-0.3, -0.42], [0.3, -0.42], [0.3, 0.11], [0.5, 0.11], [0.5, -0.08]], uvSemen, (s, k) => (k === 3 ? 0.6 : 0.9 + 0.12 * Math.sin(Math.floor(s) * 12.9898)));
    // bahu tanahnya turun mengikuti pematang dan tebing saluran di ujungnya
    for (const arah of [-1, 1]) BAHU.push(pita(q, 0, q.panjang, 0.5, (s) => { const p = L.padaJalan(q, s), y = (o: number): Titik => [o, Math.min(0.012, L.terrainHeight(p.x + p.nx * o, p.z + p.nz * o) + 0.012)]; return arah < 0 ? [y(-1.9), y(-1.2), y(-0.47)] : [y(0.47), y(1.2), y(1.9)]; }, () => [0, 0]));
    for (const [s, w] of tutup) balok(b, L.padaJalan(q, s), 1.14, 0.12, w * 2, 0.04, 1.05);
  }
  { const q = L.PARIT[0].jalur, u = L.padaJalan(q, q.panjang), luar = buatJalur('mulut', { lebar: 0, jenis: 'paving', titik: [[u.x, u.z], [u.x + u.ax * 1.5, u.z + u.az * 1.5]] }, 0.5); gorong(b, q, q.panjang, 1, 0); BAHU.push(pita(luar, 0, 1.5, 0.5, [[-1.9, 0.012], [0, 0.012], [1.9, 0.012]], () => [0, 0])); }
  for (const [s, w] of L.TUTUP) {
    if (s > LR.dari && s < LR.sampai) continue;
    balok(b, L.padaJalan(j, s, S.tengah), 1.14, 0.12, w * 2, 0.04, w > 1 ? 1.05 : 0.95);
  }
}

/** Mulut gorong-gorong: dinding semen di ujung selokan dengan lubang gelap tempat airnya masuk. `arah` = ke luar selokan. */
function gorong(b: Builder, j: Jalur, s: number, arah: number, sisi: number) {
  const p = L.padaJalan(j, s, sisi), di = (d: number) => ({ x: p.x + p.ax * arah * d, z: p.z + p.az * arah * d, rot: p.rot });
  balok(b, di(0.12), 1.16, 0.66, 0.24, -0.49, 1); balok(b, di(-0.012), 0.5, 0.25, 0.03, -0.32, 0.06); balok(b, di(-0.02), 0.6, 0.05, 0.05, -0.07, 0.8);
}

const MUKA_AIR = L.AIR_SELOKAN;
/**
 * Air selokan dari ujung ke ujung dalam satu mesh, jadi tidak ada sambungan warna dan cukup satu kali gambar.
 * Tepinya naik sedikit di kedua dinding sebagai garis lumut. Tidak tembus pandang: kedalamannya hanya dilukis.
 */
export function airSelokan(waktu: { value: number }) {
  const S = L.SELOKAN, LR = L.LURUS, d = S.dalam + 0.205, l = S.luar - 0.205, atas = MUKA_AIR + 0.09, bagian: THREE.BufferGeometry[] = [];
  // ruas dan langkahnya sama dengan dinding semen di melati(), supaya tepinya menempel juga di lengkungan. uv = (jarak sepanjang gang, sisi)
  for (const [a, c] of [[S.dari, LR.dari], [LR.dari, LR.sampai], [LR.sampai, S.sampai]])
    potong(a, c, (s0, s1) => bagian.push(pita(L.MELATI, s0, s1, 1, [[d, atas], [d, MUKA_AIR], [l, MUKA_AIR], [l, atas]], (s, sisi) => [s, sisi - S.tengah])), L.MELATI);
  for (const { jalur: q } of L.PARIT) bagian.push(pita(q, 0, q.panjang, 0.5, [[-0.295, atas], [-0.295, MUKA_AIR], [0.295, MUKA_AIR], [0.295, atas]], (s, sisi) => [s, sisi]));
  const g = mergeGeometries(bagian); g.deleteAttribute('color');
  const mat = soft({ color: 0xffffff });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWaktu = waktu; seragamAir(s);
    s.vertexShader = 'varying vec3 vW; varying vec2 vS;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz; vS = uv;');
    s.fragmentShader = `varying vec3 vW; varying vec2 vS; uniform float uWaktu; uniform sampler2D tPantul; uniform mat4 mPantul; uniform float yPantul; uniform float kPantul; ${LANGIT_AIR}
      float acak(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
      float derau(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(acak(i), acak(i + vec2(1., 0.)), f.x), mix(acak(i + vec2(0., 1.)), acak(i + 1.), f.x), f.y); }
      ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float tinggi = vW.y - (${MUKA_AIR.toFixed(2)}), tepi = ${((l - d) / 2).toFixed(3)} - abs(vS.y), jauh = distance(cameraPosition, vW), halus = 1. - smoothstep(7., 24., jauh);
      vec3 lumut = vec3(.055, .062, .026), cermin = vec3(0.), kilat = vec3(0.); float pantul = 0.;
      if (tinggi > .004) {
        // noda lumut di dinding, tepi atasnya tidak rata
        if (tinggi > .022 + .06 * derau(vec2(vS.x * 5., vS.y * 9. + 40.))) discard;
        diffuseColor.rgb = lumut * (.8 + .9 * derau(vec2(vS.x * 23., vW.y * 60.)));
      } else {
        // mengalir pelan ke arah kali; dua lapis dengan laju berbeda supaya polanya tidak bergeser kaku
        vec2 q = vec2(vS.x + uWaktu * .2, vS.y), r = vec2(vS.x + uWaktu * .34, vS.y + .03 * sin(vS.x * 1.7 + uWaktu * .5));
        float keruh = derau(q * vec2(1.3, 5.)), arus = derau(r * vec2(3.1, 19.) + 17.), dasar = derau(vS * vec2(2.3, 6.) + 60.);
        vec3 c = mix(vec3(.028, .075, .062), vec3(.085, .165, .125), keruh * .6 + dasar * .4);
        c *= mix(1., .62 + .76 * arus, halus);
        // dangkal di tepi: lumut dasar membayang
        c = mix(lumut * 1.25, c, smoothstep(.0, .05 + .07 * dasar, tepi));
        // riak kecil memantulkan langit, makin landai pandangan makin banyak
        float a = r.x * 15. + 3. * keruh, k = q.x * 8. + vS.y * 21.;
        vec3 V = normalize(cameraPosition - vW), N = normalize(vec3((.05 * cos(a + vS.y * 9.) + .05 * cos(k)) * halus, 1., (.06 * cos(a * .6 - vS.y * 26.) + .08 * (arus - .5)) * halus));
        // arah melintang selokan di dunia, dari cara vS.y berubah di layar; dinding seberang menutupi langit kalau pandangannya landai
        vec2 gx = dFdx(vW.xz), gy = dFdy(vW.xz); float luas = gx.x * gy.y - gx.y * gy.x; vec2 lintang = (vec2(gy.y, -gy.x) * dFdx(vS.y) + vec2(-gx.y, gx.x) * dFdy(vS.y)) / (abs(luas) < 1e-9 ? 1e-9 : luas);
        vec3 R = reflect(-V, N); R.y = abs(R.y); float ke = dot(R.xz, lintang), sampai = (${((l - d) / 2).toFixed(3)} - vS.y * sign(ke)) * R.y / max(abs(ke), .001);
        cermin = mix(vec3(.075, .07, .045) * (surya + bot) * (1. - .75 * malam), langitAir(R), smoothstep(.2, .34, sampai)); kilat = kilauAir(R, .975) * .6 * halus;
        pantul = .2 + .62 * pow(1. - max(dot(N, V), 0.), 2.6);
        // pantulan sungguhan: dinding, pagar, dan rumah di atasnya
        if (kPantul > 0. && abs(vW.y - yPantul) < .02) { vec4 p = mPantul * vec4(vW, 1.); vec3 asli = texture2D(tPantul, clamp(p.xy / p.w + N.xz * .22, .002, .998)).rgb * vec3(.62, .8, .76); /* ikut warna airnya, dan langit tetap tampak di puncak riaknya */ cermin = mix(cermin, mix(asli, langitAir(R), .16 + .5 * smoothstep(.55, .85, arus) * halus), kPantul); pantul = mix(pantul, .2 + .6 * pow(1. - max(dot(N, V), 0.), 2.4), kPantul); }
        // buih sabun: benang tipis yang hanyut dan meliuk, bergerombol di beberapa tempat
        vec2 h = q * vec2(5., 15.) + 1.6 * vec2(arus, keruh);
        float benang = 1. - smoothstep(.02, .1, abs(derau(h + 90.) - .5)), kumpul = smoothstep(.55, .8, derau(q * vec2(1.1, 3.) + 30.));
        c = mix(c, vec3(.5, .49, .4), benang * kumpul * .28 * halus);
        pantul *= 1. - benang * kumpul * .5 * halus; diffuseColor.rgb = c;
      }`).replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, cermin, pantul) + kilat;\n#include <opaque_fragment>');
  };
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.name = 'air selokan'; tanpaPantul.push(m); return m;
}
