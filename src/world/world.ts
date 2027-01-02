import * as THREE from 'three';
import { KANVAS } from '../core/materials';
import { kainBendera, pasangBendera } from './bendera';
import { Builder, rng, toon } from './builder';
import { hemat } from '../render/kualitas';
import { pilihVersi } from '../render/kumpulan';
import { buatVersi, jarakKotak, pasangVersi } from '../render/versi';
import { pilihTapak } from '../render/tapakBenda';
import { pasangSorot } from '../render/sorotLampu';
import { jejakTanah, pilihJejak, rumputTepi } from './jejakTanah';
import * as L from './layout';
import { colliders } from './collision';
import * as P from './props';
import { kampung } from './gang';
import { deretTiang, listrik } from './listrik';
import { aspal } from './aspal';
import { gerobakJajan } from './gerobak';
import { BASAH, bahanAir, tanpaPantul } from '../render/air';
import { BAHU, airSelokan, balok, jalan, pijakTepi, pita, simpang } from './jalan';
import { diLapangan, gundul, lapangan } from './lapangan';
import { pasar, tanahPasar } from './pasar';
import { iklanKampung, iklanPasar } from './iklan';
import { CAGAK, ORANG_SAWAH } from './orangSawah';
import { Gedung, batang, gapura, pusat } from './pusat';
import { benteng, markas, dermaga, tungku } from './tempat';
import { BAKAR, HANGUS, bakaran } from './bakaran';
import { gudang } from './gudang';
import { pangkalan } from './pangkalan';
import * as V from './tumbuhan';
import { REBAH } from '../game/imersiAturan';
import { duniaLuar } from './luar';

const wind = { value: 0 };
export const noise = (x: number, z: number) => Math.sin(x * 0.13 + Math.sin(z * 0.09) * 2) * Math.cos(z * 0.11 + Math.sin(x * 0.07));

/** Tekstur butiran untuk tanah: saluran merah berisi helai rumput halus, saluran hijau berisi butir tanah dan kerikil. Nilainya di sekitar abu-abu tengah. */
function sapuan() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d', KANVAS)!, r = rng(91), img = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { img.data[i * 4] = 128 + (r() - 0.5) * 26; img.data[i * 4 + 1] = 128 + (r() - 0.5) * 44; img.data[i * 4 + 2] = 0; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  const ulang = (x: number, y: number, fn: (x: number, y: number) => void) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) if (x + dx > -40 && x + dx < N + 40 && y + dy > -40 && y + dy < N + 40) fn(x + dx, y + dy); };
  // rumput: ribuan helai pendek, sebagian besar tegak
  for (let i = 0; i < 7000; i++) {
    const x = r() * N, y = r() * N, l = 5 + r() * 12, a = -1.57 + (r() - 0.5) * 1.5, v = Math.floor(10 + r() * 50);
    g.globalCompositeOperation = r() < 0.5 ? 'lighter' : 'difference'; g.strokeStyle = `rgb(${v},0,0)`; g.lineWidth = 0.8 + r() * 1.1; g.lineCap = 'round';
    ulang(x, y, (px, py) => { g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); g.stroke(); });
  }
  // tanah: bercak lembap, kerikil, dan retakan halus
  for (let i = 0; i < 300; i++) {
    const x = r() * N, y = r() * N, rad = 6 + r() * 30, v = Math.floor(5 + r() * 16);
    g.globalCompositeOperation = r() < 0.5 ? 'lighter' : 'difference'; g.fillStyle = `rgba(0,${v},0,0.7)`;
    ulang(x, y, (px, py) => { g.beginPath(); g.ellipse(px, py, rad, rad * (0.5 + r() * 0.4), r() * 3, 0, 6.3); g.fill(); });
  }
  for (let i = 0; i < 900; i++) {
    const x = r() * N, y = r() * N, v = Math.floor(25 + r() * 60), rad = 1 + r() * 3;
    ulang(x, y, (px, py) => { g.globalCompositeOperation = 'difference'; g.fillStyle = `rgb(0,${v},0)`; g.beginPath(); g.arc(px + 0.6, py + 0.8, rad, 0, 6.3); g.fill(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgb(0,${v},0)`; g.beginPath(); g.arc(px, py, rad * 0.8, 0, 6.3); g.fill(); });
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace;
  return t;
}
export const halus = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function terrain() {
  const { minX, maxX, minZ, maxZ } = L.TERRAIN, w = maxX - minX, d = maxZ - minZ;
  const g = new THREE.PlaneGeometry(w, d, w, d);
  g.rotateX(-Math.PI / 2); g.translate((minX + maxX) / 2, 0, (minZ + maxZ) / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const grassA = new THREE.Color(0x7fa64e), grassB = new THREE.Color(0x678f43), grassC = new THREE.Color(0x9ab25c), sand = new THREE.Color(0xd0b98c), mud = new THREE.Color(0x7a5c3d),
    dike = new THREE.Color(0x86a84c), becek = new THREE.Color(0x7d6549), yard = new THREE.Color(0xc8a87a), yardB = new THREE.Color(0xb39068), tapak = new THREE.Color(0xd9c096);
  const warna = (x: number, z: number, y: number) => {
    const pc = L.keInduk(x, z) < 4 ? null : L.paddyCell(x, z);
    // rumput: tiga rona yang berbaur dalam bercak besar
    const n1 = noise(x, z), n2 = noise(x * 0.37 + 40, z * 0.41 - 17);
    c.copy(grassA).lerp(grassB, halus(-0.15, 0.45, n1)).lerp(grassC, halus(0.25, 0.8, n2) * 0.7);
    const rd = Math.abs(x - L.riverX(z)), goyah = noise(x * 4, z * 4) * 0.5;
    if (rd < 11.5) c.lerp(sand, 1 - halus(9, 11.5, rd + goyah)).lerp(mud, rd < 9.5 ? Math.min(1, -y / 1.2) : 0);
    else if (pc) c.copy(mud).lerp(dike, 1 - halus(0.15, 0.7, pc.depth));
    else if (y < -0.03) c.lerp(sand, 0.8).lerp(mud, Math.min(1, -y / 0.5));
    else {
      // tanah terbuka: halaman, bahu jalan, dan sekitar rumah. Bobotnya menurun halus ke rumput.
      let t = L.halamanUmum(x, z, 0.4 + goyah * 1.2) ? 1 : 0;
      if (x > 84) t = Math.max(t, 1 - halus(0.5, 1.9, Math.abs(z) - L.RAYA.lebar / 2 + goyah));
      const ps = x > L.CITY_X ? tanahPasar(x, z, goyah) : null; if (ps) t = Math.max(t, ps.tanah);
      t = Math.max(t, 1 - halus(0.5, 1.9, L.tepiJalan(x, z) + goyah), 1 - halus(2.2, 3.6, L.tepiMelati(x, z) + goyah), (1 - halus(1.2, 2.8, L.keSaluran(x, z) + goyah)) * 0.7);
      if (t < 1) for (const h of L.HOUSES) { const q = L.diTapak(h, 0, 2), dd = Math.hypot(x - q.x, (z - q.z) * 1.05); if (dd < 9) { t = Math.max(t, 1 - halus(5.6, 8, dd - goyah * 2)); if (t >= 1) break; } }
      if (t > 0) c.lerp(yardB.clone().lerp(yard, halus(-0.3, 0.4, n1)), t);
      if (ps) c.lerp(becek, ps.becek);
      // gang tanah dan jalan setapak: tanah terinjak yang lebih terang, memudar di tepi dan ujungnya
      const jl = L.diJalan(x, z, (j) => j.jenis !== 'aspal' && j.jenis !== 'paving', true);
      if (jl) c.lerp(tapak, (1 - halus(-0.7, 0.35, jl.jarak - jl.jalur.lebar / 2 + goyah * 0.8)) * 0.8);
      // lapangan: rumput di pinggir, gundul di tengah dan di depan gawang
      if (diLapangan(x, z)) c.lerp(yardB.clone().lerp(tapak, halus(-0.4, 0.5, n2 + goyah)), gundul(x, z) * 0.95);
    }
    return c;
  };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = L.terrainHeight(x, z); p.setY(i, y); warna(x, z, y).toArray(col, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  // dibagi per petak 60 m supaya yang tidak terlihat dilewati, dan dilubangi di jalur selokan
  const ix = g.index!, parts = new Map<string, number[]>(), mat = toon({ vertexColors: true }), out = new THREE.Group(), kuas = { value: sapuan() };
  // sapuan kuas ditimpakan ke warna titik: rumput memakai saluran merah, tanah memakai saluran hijau
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uKuas = kuas; sh.uniforms.uBasah = BASAH;
    sh.vertexShader = 'varying vec3 vDunia;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDunia = position;');
    sh.fragmentShader = 'varying vec3 vDunia; uniform sampler2D uKuas; uniform float uBasah;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 kd = texture2D(uKuas, vDunia.xz * 0.31).rg, kj = texture2D(uKuas, vDunia.zx * 0.037 + 0.37).rg;
      float hijau = smoothstep(0.0, 0.12, diffuseColor.g - diffuseColor.r);
      float k = mix(kd.g, kd.r, hijau) - 0.5, kb = mix(kj.g, kj.r, hijau) - 0.5;
      diffuseColor.rgb *= 1.0 + k * mix(0.75, 0.95, hijau) + kb * mix(0.5, 0.7, hijau);
      // kerikil, daun kering, dan bekas genangan lama. Dihitung dari letaknya, tanpa gambar baru, dan memudar menjauh supaya tidak berkedip
      float dekatT = (1. - smoothstep(7., 24., length(vViewPosition))) * step(-.04, vDunia.y);
      if (dekatT > 0.) {
        vec2 sel = vDunia.xz * 8.5, id = floor(sel); float a1 = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453), a2 = fract(a1 * 57.31);
        vec2 ttk = (fract(sel) - .5 - (vec2(a1, a2) - .5) * .56) * vec2(1., .75 + a2 * .6); float jr = .07 + .15 * fract(a1 * 13.7), batu = step(.66, a2) * (1. - smoothstep(jr * .7, jr, length(ttk)));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.74, .69, .6), vec3(.36, .3, .25), step(.45, fract(a1 * 7.13))) * (1. - .25 * smoothstep(-.02, jr, ttk.y - ttk.x)), batu * dekatT * mix(.5, .14, hijau));
        sel = vDunia.xz * 2.6; id = floor(sel); a1 = fract(sin(dot(id, vec2(39.346, 11.135))) * 43758.5453); a2 = fract(a1 * 91.7);
        float sd = a1 * 6.283; ttk = fract(sel) - .5 - (vec2(a2, fract(a1 * 33.3)) - .5) * .7; ttk = vec2(ttk.x * cos(sd) + ttk.y * sin(sd), ttk.y * cos(sd) - ttk.x * sin(sd));
        float daun = step(.5 - kb * .9, a2) * step(a2, .78) * (1. - smoothstep(.75, 1., length(ttk * vec2(7., 16. + 26. * abs(ttk.x)))));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.6, .42, .16), vec3(.4, .25, .11), fract(a1 * 5.7)) * (.82 + .3 * step(0., ttk.y)), daun * dekatT * mix(.85, .5, hijau));
      }
      { vec2 sel = vDunia.xz * .23 + kj * .5, ttk = fract(sel) - .5; float a1 = fract(sin(dot(floor(sel), vec2(27.17, 61.73))) * 43758.5453), jr = length(ttk * vec2(1., 1.5 - a1 * .6)) / (.16 + .2 * fract(a1 * 9.1)) + k * .5;
        diffuseColor.rgb *= 1. - step(.55, a1) * (1. - hijau) * (.1 * (1. - smoothstep(.7, 1., jr)) - .09 * smoothstep(.75, 1., jr) * (1. - smoothstep(1., 1.16, jr))); }
      // tanah basah menggelap, rumputnya hanya sedikit
      diffuseColor.rgb *= 1. - uBasah * mix(.36 + .5 * max(0., -kb), .1, hijau);
      // pasir basah di garis air kali, naik turun bersama ombaknya
      float keKali = abs(vDunia.x - 72. - 6. * sin(vDunia.z * .03)); if (keKali < 8. && keKali > 5.) diffuseColor.rgb *= 1. - .34 * (1. - smoothstep(-.7, -.5, vDunia.y + .035 * sin(vDunia.z * 1.9) + .02 * sin(vDunia.z * 5.3)));`);
  };
  for (let i = 0; i < ix.count; i += 3) {
    const v = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)], x = v.reduce((s, q) => s + p.getX(q), 0) / 3, z = v.reduce((s, q) => s + p.getZ(q), 0) / 3;
    // segitiga yang menyentuh selokan dibuang; di lengkungan tepinya ditutup bahu tanah (jalan.ts)
    if (L.inGutter(x, z) || v.some((q, k) => { const o = v[(k + 1) % 3]; return L.inGutter(p.getX(q), p.getZ(q), 0.02) || L.inGutter((p.getX(q) + p.getX(o)) / 2, (p.getZ(q) + p.getZ(o)) / 2, 0.02); })) continue;
    const k = `${Math.floor(x / 60)},${Math.floor(z / 60)}`; if (!parts.has(k)) parts.set(k, []); parts.get(k)!.push(...v);
  }
  for (const [k, list] of parts) {
    const [i, j] = k.split(',').map(Number), q = new THREE.BufferGeometry();
    for (const n of ['position', 'normal', 'color']) q.setAttribute(n, g.attributes[n]);
    q.setIndex(list); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(i * 60 + 30, 0, j * 60 + 30), 44);
    q.boundingBox = new THREE.Box3(new THREE.Vector3(i * 60 - 1, -2, j * 60 - 1), new THREE.Vector3(i * 60 + 61, 1, j * 60 + 61));
    const m = new THREE.Mesh(q, mat); m.receiveShadow = true; out.add(m); pasangVersi(m, buatVersi(q, TANAH, 0, { warna: 5, tepi: true }), undefined, jarakKotak);
  }
  tambalan = () => BAHU.map((q) => {
    // bahu selokan memakai bahan dan warna tanah di bawahnya, jadi menyatu dengan sekitarnya
    const pp = q.attributes.position, cc = new Float32Array(pp.count * 3);
    for (let i = 0; i < pp.count; i++) warna(pp.getX(i), pp.getZ(i), 0).toArray(cc, i * 3);
    q.setAttribute('color', new THREE.BufferAttribute(cc, 3)); q.deleteAttribute('uv');
    const m = new THREE.Mesh(q, mat); m.receiveShadow = true; return m;
  });
  return { out, warna, kuas };
}
/** Petak tanah yang jauh: [jarak dari tepinya, galat] dalam meter. */
const TANAH: [number, number][] = [[10, 0.008], [40, 0.02]];
let tambalan: () => THREE.Mesh[] = () => [];

/** Letak Farel (x, z), kuat rebahnya 0..1, dan jari-jarinya: rumput dan padi di dekat kakinya merunduk menjauh. */
const injak = { value: new THREE.Vector4(0, 0, 0, REBAH) };
export function injakRumput(x: number, z: number, kuat: number) { injak.value.set(x, z, kuat, REBAH); }
function sway(mat: THREE.Material, amount: number) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind; s.uniforms.uKuat = V.kuatAngin; s.uniforms.uInjak = injak;
    // rebahnya dihitung di arah dunia, lalu diputar balik ke arah rumpunnya sendiri. Helai makin rebah makin rendah, jadi tidak memanjang
    s.vertexShader = 'uniform float uWind, uKuat;\nuniform vec4 uInjak;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = instanceMatrix[3].xyz;
      transformed.x += sin(uWind * 1.8 + ip.x * 0.35 + ip.z * 0.2) * ${amount.toFixed(3)} * position.y * (1. + uKuat);
      vec2 jauhnya = ip.xz - uInjak.xy; float jrk = length(jauhnya), reb = uInjak.z * (1. - smoothstep(0.25, 1., jrk / uInjak.w));
      if (reb > 0.) { mat3 arahRumpun = mat3(instanceMatrix); vec3 dorong = vec3(jauhnya.x, 0., jauhnya.y) / max(jrk, 0.05); transformed += ((dorong * arahRumpun) / dot(arahRumpun[0], arahRumpun[0])) * (reb * 0.75 * position.y); transformed.y -= reb * 0.42 * position.y; }`);
  };
  return mat;
}
/** `ringan` = satu segitiga per helai, untuk petak yang jauh. */
function tuft(blades: number, h: number, w: number, spread: number, ringan = false) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  for (let i = 0; i < blades; i++) {
    // helai melengkung ke luar: pangkal, tengah, ujung
    const a = (i / blades) * 6.28 + Math.sin(i * 7.3) * 0.5, tinggi = h * (0.65 + 0.35 * Math.abs(Math.sin(i * 3.1))), cx = Math.cos(a), cz = Math.sin(a), px = -cz * w, pz = cx * w;
    const x = cx * spread * 0.35, z = cz * spread * 0.35, mx = cx * spread * 0.6, mz = cz * spread * 0.6, tx = cx * spread * 1.15, tz = cz * spread * 1.15, my = tinggi * 0.6;
    const d = [0.5, 0.6, 0.45], m = [0.85, 0.92, 0.7], t = [1.15, 1.12, 0.85];
    // helai ringan sedikit lebih lebar supaya luas warnanya sama
    if (ringan) { const k = 1.35; pos.push(x - px * k, 0, z - pz * k, x + px * k, 0, z + pz * k, tx, tinggi, tz); col.push(...d, ...d, ...t); }
    else {
      pos.push(x - px, 0, z - pz, x + px, 0, z + pz, mx + px * 0.7, my, mz + pz * 0.7, x - px, 0, z - pz, mx + px * 0.7, my, mz + pz * 0.7, mx - px * 0.7, my, mz - pz * 0.7, mx - px * 0.7, my, mz - pz * 0.7, mx + px * 0.7, my, mz + pz * 0.7, tx, tinggi, tz);
      col.push(...d, ...d, ...m, ...d, ...m, ...m, ...m, ...m, ...t);
    }
    for (let k = 0; k < (ringan ? 3 : 9); k++) nor.push(0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
/** Petak rumput dan padi, lengkap dan ringan. Letak helainya dipakai bersama. */
const PETAK = 40, RUMPUT_JAUH = 18, hamparan: { x: number; z: number; dekat: THREE.InstancedMesh; jauh: THREE.InstancedMesh; hilang: number; /** Banyaknya kalau penuh; 0 = padi, tidak pernah dikurangi. */ rumput: number }[] = [];
function scatter(scene: THREE.Scene, bentuk: Parameters<typeof tuft>, pts: [number, number, number, number][], colors: number[], amount: number) {
  // dipisah per petak agar bagian yang tidak terlihat tidak digambar
  const groups = new Map<string, typeof pts>(), lengkap = tuft(...bentuk), ringan = tuft(bentuk[0], bentuk[1], bentuk[2], bentuk[3], true);
  for (const q of pts) { const k = `${Math.floor(q[0] / PETAK)},${Math.floor(q[2] / PETAK)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(q); }
  const mat = sway(toon({ side: THREE.DoubleSide, vertexColors: true }), amount), m = new THREE.Matrix4(), c = new THREE.Color();
  const rumput = bentuk[1] < 0.5;
  for (const [k, list] of groups) {
    const im = new THREE.InstancedMesh(lengkap, mat, list.length);
    list.forEach(([x, y, z, s], i) => {
      m.makeRotationY(x * 7 + z * 3).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z);
      im.setMatrixAt(i, m); im.setColorAt(i, c.set(colors[Math.floor(Math.abs(Math.sin(x * 12.9 + z * 78.2)) * colors.length)]));
    });
    const jauh = new THREE.InstancedMesh(ringan, mat, 0); jauh.count = list.length; jauh.instanceMatrix = im.instanceMatrix; jauh.instanceColor = im.instanceColor;
    for (const q of [im, jauh]) { q.receiveShadow = true; q.computeBoundingSphere(); scene.add(q); tanpaPantul.push(q); }
    const [px, pz] = k.split(',').map((v) => (Number(v) + 0.5) * PETAK); hamparan.push({ x: px, z: pz, dekat: im, jauh, hilang: rumput ? 120 : 260, rumput: rumput ? list.length : 0 });
  }
}
/** Acak urutan rumputnya sekali, sebelum pertama kali dikurangi, supaya yang hilang tersebar rata. */
let teracak = false;
function acakRumput() {
  teracak = true;
  for (const { dekat: { instanceMatrix: a, instanceColor: w }, rumput: n } of hamparan) {
    if (!n) continue; const r = rng(n), ma = a.array.slice(), wa = w!.array.slice(), ke = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ke[i], ke[j]] = [ke[j], ke[i]]; }
    ke.forEach((k, i) => { a.array.set(ma.subarray(k * 16, k * 16 + 16), i * 16); w!.array.set(wa.subarray(k * 3, k * 3 + 3), i * 3); }); a.needsUpdate = w!.needsUpdate = true;
  }
}
/** Rumput lengkap hanya di petak yang berjarak kurang dari RUMPUT_JAUH dari kamera. Lebih jauh dari `hilang`, helainya lebih kecil dari satu piksel dan tidak digambar. */
function pilihRumput(p: THREE.Vector3) {
  if (hemat.rumput < 1 && !teracak) acakRumput(); pilihJejak();
  for (const h of hamparan) { const d = Math.hypot(Math.max(0, Math.abs(p.x - h.x) - PETAK / 2), Math.max(0, Math.abs(p.z - h.z) - PETAK / 2)); h.dekat.visible = d < RUMPUT_JAUH * hemat.benda; h.jauh.visible = !h.dekat.visible && d < Math.min(h.hilang * hemat.benda, hemat.pandang); if (h.rumput) h.dekat.count = h.jauh.count = Math.ceil(h.rumput * hemat.rumput); }
}

export function buildWorld(scene: THREE.Scene) {
  const b = new Builder(), r = rng(7);
  const tanah = terrain(); scene.add(tanah.out);

  // air
  const water = bahanAir(0x2f7f8c, 0.72, wind, true), pw = bahanAir(0x6f8f74, 0.5, wind);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(36, 260).rotateX(-Math.PI / 2), water);
  river.position.set(72, L.RIVER_WATER, 0); scene.add(river);
  for (const p of L.PADDIES) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.nx * L.CELL, p.nz * L.CELL).rotateX(-Math.PI / 2), pw);
    m.position.set(p.x0 + (p.nx * L.CELL) / 2 + 0.5, L.PADDY_WATER, p.z0 + (p.nz * L.CELL) / 2 + 0.5); scene.add(m);
  }
  // air di hamparan sawah kampung: satu lembar per hamparan, pematangnya menyembul dari tanah
  for (const h of L.HAMPARAN) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(h.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2), pw);
    m.position.y = L.PADDY_WATER; scene.add(m);
  }
  // saluran irigasi: air mengalir di parit, pintu air di pangkalnya, gorong-gorong di bawah jalan
  const S = L.SALURAN;
  // di hulu pintu air, parit setinggi kali dan berdinding semen; air sawah baru mulai di balik pintunya
  for (let s = L.PINTU_AIR; s < S.panjang; s += 30) scene.add(new THREE.Mesh(pita(S, s, Math.min(S.panjang, s + 30), 1.5, [[-1.5, L.SALURAN_AIR], [1.5, L.SALURAN_AIR]], () => [0, 0]), pw));
  for (let s = L.PINTU_AIR - 0.5; s > 0; s--) for (const o of [-1.55, 1.55]) {
    const q = L.padaJalan(S, s, o), t = Math.max(0, Math.min(1, (9 - Math.abs(q.x - L.riverX(q.z))) / 4)), atas = L.RIVER_BED * t * t * (3 - 2 * t) + 0.1;
    if (atas > -0.72) balok(b, q, 0.72, atas + 1.35, 1.06, -1.35, 0.95);
  }
  const pa = L.padaJalan(S, L.PINTU_AIR);
  b.at(pa.x, 0, pa.z, pa.rot, () => {
    for (const s of [-1, 1]) { b.box(0.45, 3.5, 0.6, s * 1.45, -1.2, 0, 0xb9b6ad); b.collide(0.45, 0.6, s * 1.45, 0, 2.3); }
    b.box(3.5, 0.32, 0.7, 0, 2.2, 0, 0xa9a69d); b.box(2.5, 2.1, 0.1, 0, -1.2, 0, 0x4f6f8a); b.collide(2.5, 0.2, 0, 0, 0.9);
    b.cyl(0.035, 0.035, 2, 0, 0.9, 0, 0x55585c, 6); b.add(new THREE.TorusGeometry(0.32, 0.04, 6, 14).rotateX(Math.PI / 2), 0xb33a2e, 0, 2.95, 0);
  });
  let diBawahJalan = false;
  for (let s = 0; s <= S.panjang; s += 0.25) {
    const q = L.padaJalan(S, s), bawah = L.tepiJalan(q.x, q.z) < 0.7;
    if (bawah !== diBawahJalan) { const m = L.padaJalan(S, s + (bawah ? -0.35 : 0.1)); balok(b, m, 3.6, 0.95, 0.35, -0.55); b.at(m.x, 0, m.z, m.rot, () => b.box(1.5, 0.5, 0.37, 0, -0.5, 0, 0x2b2d30)); }
    diBawahJalan = bawah;
  }

  // jalan
  jalan(b); aspal(scene);
  scene.add(...tambalan(), airSelokan(wind));
  // jembatan
  b.box(23, 0.35, 8.6, 72, -0.27, 0, 0x6f6c66);
  // dek beton per petak; celah gelap di antaranya adalah siar muai
  const dek = new Gedung(b, { x: 72, z: 0, rot: 0, w: 1, d: 1 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) dek.kotak('semen', 5.68, 0.02, 4.24, -8.625 + i * 5.75, 0.07, s * 2.14, [0.86 + (i % 2) * 0.06, 0.83 + (i % 2) * 0.05, 0.77], 3.1 + i * 0.4);
  // sandaran semen dicat merah putih: catnya sudah lepas di sana-sini dan kakinya kotor
  for (const s of [-1, 1]) b.pakai('tembok', () => {
    b.box(23, 0.14, 0.2, 72, 1, s * 4.2, 0xe8534f); b.box(23, 0.12, 0.16, 72, 0.55, s * 4.2, 0xe9e3d0);
    // tiangnya tidak lagi putih bersih: kusam tidak rata, kakinya berlumut, dan ada bekas air hujan di bawah palang
    for (let x = 61, i = 0; x <= 83; x += 2.2, i++) { b.box(0.24, 1.1, 0.24, x, 0, s * 4.2, [0xece6d4, 0xddd6c0, 0xe4ddc8][(i * 2 + (s > 0 ? 1 : 0)) % 3]); b.box(0.255, 0.16 + (i % 3) * 0.06, 0.255, x, 0, s * 4.2, 0x8e8f6c); b.box(0.245, 0.2, 0.245, x, 0.78, s * 4.2, 0xbdb79f); if (i % 2 === 0 && x < 82) b.box(1.3 + (i % 3) * 0.3, 0.05, 0.165, x + 1.1, 0.5, s * 4.2, 0xb4b197); }
    b.at(72, 0, s * 4.3, 0, () => b.collide(23, 0.25, 0, 0, 1.1));
    b.pakai('semen', () => { b.box(0.9, 1.4, 0.9, 68, -1.5, s * 3, 0x7d828a); b.box(0.9, 1.4, 0.9, 76, -1.5, s * 3, 0x7d828a); });
  });

  // kampung
  kampung(b);
  pusat(b);
  benteng(b, scene); markas(b, scene); dermaga(b, scene); gudang(b); pangkalan(b);
  P.halte(b, L.HALTE.x, L.HALTE.z, L.HALTE.rot, 'KAMPUNG SUKAMAJU'); P.halte(b, L.PLACES.halteKota.x, -7, 0, 'PASAR SUKAMAJU');
  // gapura
  const gp = L.padaJalan(L.MELATI, 6.5);
  gapura(b, gp.x, gp.z, gp.rot + Math.PI);
  // bendera segitiga di gang
  const flags = [0xe5322d, 0xffffff, 0xf4c542, 0x3f8fd9, 0x58b368];
  for (let s = 12, k = 0; s < L.LURUS.dari - 4; s += 8, k++) {
    const q = L.padaJalan(L.MELATI, s), tepi = [-1, 1].map((o) => L.padaJalan(L.MELATI, s, o * 3.3));
    // digantung di antara dua tiang bambu; barisnya dilewati kalau tiangnya jatuh di bangunan atau jalan lain
    if (tepi.some((t) => L.tertutup(t.x, t.z, 1.2) || simpang(L.MELATI, t.x, t.z, 0.6))) continue;
    b.at(q.x, 0, q.z, q.rot, () => {
      for (const o of [-3.3, 3.3]) { b.cyl(0.05, 0.035, 4.2, o, 0, 0, 0xc9a84e, 6); b.collide(0.2, 0.2, o, 0, 4.2); }
      // satu tali yang melendut dari tiang ke tiang; benderanya dijahit di tali dan miring mengikutinya
      const tali = (x: number) => 4.08 - 0.5 * (1 - (x / 3.3) ** 2);
      for (let i = 0; i < 24; i++) { const x0 = -3.3 + i * 0.275, x1 = x0 + 0.275; batang(b, [x0, tali(x0), 0], [x1, tali(x1), 0], 0.012, 0x4a4038, 5); }
      for (const o of [-3.3, 3.3]) b.cyl(0.062, 0.062, 0.07, o, 4.045, 0, 0x4a4038, 8);
      for (let i = 0; i < 12; i++) { const x = -3.025 + i * 0.55; kainBendera(b, { x, y: tali(x) + 0.01, z: 0, w: 0.36, h: 0.37, warna: flags[(i + k * 2) % 5], segitiga: true, miring: Math.atan(x / 10.89), fase: i * 1.1 + k }); }
    });
  }

  // lapangan
  const F = L.FIELD, lap = lapangan(b, scene);

  tungku(b, scene); // masak-masakan di samping benteng
  bakaran(b); // tumpukan daun kering yang dibakar sore hari

  // krat di teras rumah tokoh utama
  b.model('krat', -19.2, 0.3, -40.9, 0.2); b.at(-19.2, 0, -40.9, 0.2, () => b.collide(0.48, 0.38, 0, 0, 0.7));

  // pasar kecamatan di timur
  const ps = pasar(b, scene); iklanPasar(scene);

  // tiang listrik & kabel
  const tiang: { x: number; z: number; rot: number }[] = [];
  for (let s = 14; s < L.DESA.panjang; s += 24) {
    // di kampung mengikuti lengkung jalan desa, di sisi selatan
    let q = L.padaJalan(L.DESA, s, L.DESA.lebar / 2 + 2.25); if (q.x > 58) break;
    if (simpang(L.DESA, q.x, q.z, 1.5) || Math.hypot(q.x - L.HALTE.x, q.z - L.HALTE.z) < 5) q = L.padaJalan(L.DESA, s + 6, L.DESA.lebar / 2 + 2.25);
    tiang.push(q);
  }
  for (let x = 94; x < 335; x += 24) { tiang.push({ x, z: 5, rot: Math.PI / 2 }); if (x > L.CITY_X && x < 320) P.lampuTiang(b, x, 5, 0, -1); }
  { const h = tiang.reduce((a, q) => (Math.hypot(q.x - L.HALTE.x, q.z - L.HALTE.z) < Math.hypot(a.x - L.HALTE.x, a.z - L.HALTE.z) ? q : a)), s = Math.sin(L.HALTE.rot), c = Math.cos(L.HALTE.rot); P.lampuTiang(b, h.x, h.z, s, c); } // tiang terdekat dari halte kampung
  deretTiang(b, tiang); listrik(b); iklanKampung(scene, b);

  // tumbuhan: hindari jalan, bangunan, sawah, kali, lapangan
  const free = (x: number, z: number, m: number) => {
    if (L.inYard(x, z) || L.inGutter(x, z) || L.paddyCell(x, z) || Math.abs(x - L.riverX(z)) < 9.5 || x > L.CITY_X - 2) return false;
    if (Math.abs(x - F.x) < F.hw + 3 && Math.abs(z - F.z) < F.hd + 3) return false;
    if (L.keSaluran(x, z) < 2 + m) return false;
    if (L.tepiJalan(x, z) < m + 0.4 || L.ROADS.some((s) => Math.abs(x - s.x) < s.w / 2 + m && Math.abs(z - s.z) < s.d / 2 + m)) return false;
    if (Object.values(L.PLACES).some((q) => Math.hypot(q.x - x, q.z - z) < 3 + m)) return false;
    return !colliders.some((c) => Math.abs(x - c.x) < c.hw + m + 0.8 && Math.abs(z - c.z) < c.hd + m + 0.8);
  };
  const bebas = (x: number, z: number, m: number) => free(x, z, m) && !L.dalamPoligon(L.MAKAM, x, z) && !L.dalamPoligon(L.KEBUN_BAMBU, x, z);
  const dekatSawah = (x: number, z: number, d: number) => [[d, 0], [-d, 0], [0, d], [0, -d]].some(([u, v]) => L.paddyCell(x + u, z + v));
  const dekatRumah = (x: number, z: number, d: number) => L.HOUSES.some((h) => Math.hypot(h.x - x, h.z - z) < d);
  // pohon: jenisnya mengikuti tempat tumbuhnya, dan tidak saling berdempetan
  const pohon: [number, number][] = [];
  for (let i = 0; i < 2600 && pohon.length < 150; i++) {
    const x = -112 + r() * 300, z = -110 + r() * 220;
    if (!bebas(x, z, 1.7) || pohon.some(([px, pz]) => Math.hypot(px - x, pz - z) < 5)) continue;
    const kali = Math.abs(x - L.riverX(z)) < 24, k = r();
    if (kali) (k < 0.5 ? P.palm : k < 0.8 ? P.bamboo : P.tree)(b, x, z, i);
    else if (dekatSawah(x, z, 7)) (k < 0.6 ? P.palm : k < 0.85 ? P.banana : P.tree)(b, x, z, i);
    else if (dekatRumah(x, z, 15)) (k < 0.28 ? P.banana : k < 0.45 ? V.pepaya : k < 0.72 ? P.tree : P.palm)(b, x, z, i);
    else (k < 0.6 ? P.tree : k < 0.85 ? P.palm : P.bamboo)(b, x, z, i);
    pohon.push([x, z]);
  }
  // semak berkumpul di kaki pohon dan di tanah kosong
  for (let i = 0, n = 0; i < 1400 && n < 330; i++) {
    const dekat = i % 2 ? pohon[Math.floor(r() * pohon.length)] : null, a = r() * 6.28, d = 1.6 + r() * 2.2;
    const x = dekat ? dekat[0] + Math.cos(a) * d : -110 + r() * 298, z = dekat ? dekat[1] + Math.sin(a) * d : -108 + r() * 216;
    if (bebas(x, z, 0.5)) { P.bush(b, x, z, i); n++; }
  }
  // talas di tepi saluran dan pematang luar
  for (let q = 14, i = 0; q < L.SALURAN.panjang; q += 2.5 + r() * 4, i++) {
    const t = L.padaJalan(L.SALURAN, q, (i % 2 ? 1 : -1) * (1.25 + r() * 0.5));
    if (L.tepiJalan(t.x, t.z) > 1.2 && !L.tertutup(t.x, t.z, 0.5)) V.talas(b, t.x, t.z, i);
  }
  const grass: [number, number, number, number][] = [];
  for (let i = 0; i < 15000; i++) { const x = -112 + r() * 302, z = -110 + r() * 220; if (free(x, z, 0) && !(diLapangan(x, z) && gundul(x, z) > 0.3)) grass.push([x, 0, z, 0.7 + r() * 0.8]); }
  // rumput pendek di pinggir lapangan, menipis ke arah tanah gundul
  for (let i = 0; i < 5200; i++) { const x = F.x + (r() * 2 - 1) * (F.hw + 3), z = F.z + (r() * 2 - 1) * (F.hd + 3); if (r() > gundul(x, z) * 2.2 + 0.1 && !L.inYard(x, z) && L.tepiJalan(x, z) > 0.4) grass.push([x, 0, z, 0.35 + r() * 0.4]); }
  // ilalang tumbuh berkelompok di tepi kali, sawah, dan saluran; bunga liar di padang
  for (let i = 0, n = 0; i < 9000 && n < 2200; i++) {
    const x = -112 + r() * 302, z = -110 + r() * 220;
    if (!bebas(x, z, 0.2) || noise(x * 1.7 + 9, z * 1.9) < 0.15) continue;
    if (Math.abs(x - L.riverX(z)) < 15 || dekatSawah(x, z, 2.5) || L.keSaluran(x, z) < 4.5 || noise(x * 0.6, z * 0.6 + 30) > 0.72) n++, grass.push([x, 0, z, 2.1 + r() * 1.1]);
  }
  for (let i = 0, n = 0; i < 6000 && n < 260; i++) { const x = -112 + r() * 302, z = -110 + r() * 220; if (noise(x * 0.9 - 20, z * 0.8) > 0.35 && bebas(x, z, 0.6) && L.tepiJalan(x, z) > 1.6) { V.bunga(b, x, z, i); n++; } }
  grass.push(...ps.rumput, ...rumputTepi(rng(53)));
  scatter(scene, [7, 0.3, 0.022, 0.13], grass.filter(([x, , z]) => BAKAR.every(([a, c]) => Math.hypot(x - a, z - c) > HANGUS)), [0x7a9f48, 0x93ad58, 0x66893f, 0xa3a85c], 0.22);

  const rice: typeof grass = [], gold: typeof grass = [];
  // sawah kampung: padi mengikuti petak, petak berair dibiarkan berair saja
  for (const h of L.HAMPARAN) {
    const xs = h.map((q) => q[0]), zs = h.map((q) => q[1]);
    for (let x = Math.max(L.TERRAIN.minX, Math.min(...xs)); x <= Math.max(...xs); x += 1.1) for (let z = Math.max(L.TERRAIN.minZ, Math.min(...zs)); z <= Math.min(L.TERRAIN.maxZ, Math.max(...zs)); z += 1.1) {
      const px = x + r() * 0.3, pz = z + r() * 0.3, c = L.paddyCell(px, pz); if (!c || c.k > 99 || c.kosong || c.depth < 0.9 || L.keInduk(px, pz) < 4.4) continue;
      ((c.i * 2 + c.j + c.k) % 5 === 0 ? gold : rice).push([px, L.PADDY_FLOOR, pz, 1 + r() * 0.35]);
    }
  }
  L.PADDIES.forEach((p, k) => {
    for (let i = 0; i < p.nx; i++) for (let j = 0; j < p.nz; j++) {
      const out = (i * 2 + j + k) % 5 === 0 ? gold : rice;
      for (let u = 2; u <= 13; u += 0.85) for (let v = 2; v <= 13; v += 0.85) out.push([p.x0 + i * L.CELL + u + r() * 0.15, L.PADDY_FLOOR, p.z0 + j * L.CELL + v + r() * 0.15, 0.85 + r() * 0.3]);
    }
  });
  scatter(scene, [6, 0.85, 0.05, 0.28], rice, [0x6cc04a, 0x7fce52, 0x59b045], 0.16);
  scatter(scene, [6, 0.95, 0.055, 0.34], gold, [0xe9c653, 0xdcb545, 0xf2d56b], 0.16);
  // gubuk & orang-orangan sawah
  b.at(121, 0, 22, 0, () => P.gubuk(b));
  for (const { x, z, rot, jarak } of ORANG_SAWAH) b.at(x, 0, z, rot, () => { b.collide(0.7, 0.25, 0, 0, 2); b.collide(0.06, 0.06, 0, jarak - CAGAK.mundur, 0.8); }); // digambar di orangSawah.ts

  gerobakJajan(b); const luar = duniaLuar(b, scene, { ...tanah, air: water, airSawah: pw });
  pijakTepi(); pasangSorot(scene); jejakTanah(scene); pasangBendera(scene); b.finish(scene);

  return {
    update(dt: number, eye: THREE.Vector3) {
      wind.value += dt * (1 + V.kuatAngin.value * 0.85); lap.update(wind.value); ps.update(dt, eye); V.angin.value = wind.value; pilihVersi(eye); pilihTapak(eye); pilihRumput(eye); luar.update(eye);
    },
  };
}
