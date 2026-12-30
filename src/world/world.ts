import * as THREE from 'three';
import { Builder, rng, toon } from './builder';
import { pilihVersi } from '../render/kumpulan';
import * as L from './layout';
import { colliders } from './collision';
import * as P from './props';
import { cable, kampung } from './gang';
import { BAHU, balok, jalan, pita, simpang } from './jalan';
import { diLapangan, gundul, lapangan } from './lapangan';
import { batang, gapura, pusat } from './pusat';
import { benteng, markas } from './tempat';
import * as V from './tumbuhan';

const wind = { value: 0 };
const noise = (x: number, z: number) => Math.sin(x * 0.13 + Math.sin(z * 0.09) * 2) * Math.cos(z * 0.11 + Math.sin(x * 0.07));

/** Tekstur butiran untuk tanah: saluran merah berisi helai rumput halus, saluran hijau berisi butir tanah dan kerikil. Nilainya di sekitar abu-abu tengah. */
function sapuan() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d')!, r = rng(91), img = g.createImageData(N, N);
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
const halus = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function terrain() {
  const { minX, maxX, minZ, maxZ } = L.TERRAIN, w = maxX - minX, d = maxZ - minZ;
  const g = new THREE.PlaneGeometry(w, d, w, d);
  g.rotateX(-Math.PI / 2); g.translate((minX + maxX) / 2, 0, (minZ + maxZ) / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  const grassA = new THREE.Color(0x7fa64e), grassB = new THREE.Color(0x678f43), grassC = new THREE.Color(0x9ab25c), sand = new THREE.Color(0xd0b98c), mud = new THREE.Color(0x7a5c3d),
    dike = new THREE.Color(0x86a84c), city = new THREE.Color(0xc9c6bd), yard = new THREE.Color(0xc8a87a), yardB = new THREE.Color(0xb39068), tapak = new THREE.Color(0xd9c096);
  const warna = (x: number, z: number, y: number) => {
    const pc = L.paddyCell(x, z);
    // rumput: tiga rona yang berbaur dalam bercak besar
    const n1 = noise(x, z), n2 = noise(x * 0.37 + 40, z * 0.41 - 17);
    c.copy(grassA).lerp(grassB, halus(-0.15, 0.45, n1)).lerp(grassC, halus(0.25, 0.8, n2) * 0.7);
    const rd = Math.abs(x - L.riverX(z)), goyah = noise(x * 4, z * 4) * 0.5;
    if (rd < 11.5) c.lerp(sand, 1 - halus(9, 11.5, rd + goyah)).lerp(mud, rd < 9.5 ? Math.min(1, -y / 1.2) : 0);
    else if (pc) c.copy(mud).lerp(dike, 1 - halus(0.15, 0.7, pc.depth));
    else if (y < -0.03) c.lerp(sand, 0.8).lerp(mud, Math.min(1, -y / 0.5));
    else if (x > L.CITY_X) c.copy(city);
    else {
      // tanah terbuka: halaman, bahu jalan, dan sekitar rumah. Bobotnya menurun halus ke rumput.
      let t = L.halamanUmum(x, z, 0.4 + goyah * 1.2) ? 1 : 0;
      t = Math.max(t, 1 - halus(0.5, 1.9, L.tepiJalan(x, z) + goyah), 1 - halus(2.2, 3.6, L.tepiMelati(x, z) + goyah), (1 - halus(1.2, 2.8, L.keSaluran(x, z) + goyah)) * 0.7);
      if (t < 1) for (const h of L.HOUSES) { const q = L.diTapak(h, 0, 2), dd = Math.hypot(x - q.x, (z - q.z) * 1.05); if (dd < 9) { t = Math.max(t, 1 - halus(5.6, 8, dd - goyah * 2)); if (t >= 1) break; } }
      if (t > 0) c.lerp(yardB.clone().lerp(yard, halus(-0.3, 0.4, n1)), t);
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
    sh.uniforms.uKuas = kuas;
    sh.vertexShader = 'varying vec3 vDunia;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDunia = position;');
    sh.fragmentShader = 'varying vec3 vDunia; uniform sampler2D uKuas;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 kd = texture2D(uKuas, vDunia.xz * 0.31).rg, kj = texture2D(uKuas, vDunia.zx * 0.037 + 0.37).rg;
      float hijau = smoothstep(0.0, 0.12, diffuseColor.g - diffuseColor.r);
      float k = mix(kd.g, kd.r, hijau) - 0.5, kb = mix(kj.g, kj.r, hijau) - 0.5;
      diffuseColor.rgb *= 1.0 + k * mix(0.75, 0.95, hijau) + kb * mix(0.5, 0.7, hijau);`);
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
    const m = new THREE.Mesh(q, mat); m.receiveShadow = true; out.add(m);
  }
  tambalan = () => BAHU.map((q) => {
    // bahu selokan memakai bahan dan warna tanah di bawahnya, jadi menyatu dengan sekitarnya
    const pp = q.attributes.position, cc = new Float32Array(pp.count * 3);
    for (let i = 0; i < pp.count; i++) warna(pp.getX(i), pp.getZ(i), 0).toArray(cc, i * 3);
    q.setAttribute('color', new THREE.BufferAttribute(cc, 3)); q.deleteAttribute('uv');
    const m = new THREE.Mesh(q, mat); m.receiveShadow = true; return m;
  });
  return out;
}
let tambalan: () => THREE.Mesh[] = () => [];

function sway(mat: THREE.Material, amount: number) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = instanceMatrix[3].xyz;
      transformed.x += sin(uWind * 1.8 + ip.x * 0.35 + ip.z * 0.2) * ${amount.toFixed(3)} * position.y;`);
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
const PETAK = 40, RUMPUT_JAUH = 18, hamparan: { x: number; z: number; dekat: THREE.Object3D; jauh: THREE.Object3D }[] = [];
function scatter(scene: THREE.Scene, bentuk: Parameters<typeof tuft>, pts: [number, number, number, number][], colors: number[], amount: number) {
  // dipisah per petak agar bagian yang tidak terlihat tidak digambar
  const groups = new Map<string, typeof pts>(), lengkap = tuft(...bentuk), ringan = tuft(bentuk[0], bentuk[1], bentuk[2], bentuk[3], true);
  for (const q of pts) { const k = `${Math.floor(q[0] / PETAK)},${Math.floor(q[2] / PETAK)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(q); }
  const mat = sway(toon({ side: THREE.DoubleSide, vertexColors: true }), amount), m = new THREE.Matrix4(), c = new THREE.Color();
  for (const [k, list] of groups) {
    const im = new THREE.InstancedMesh(lengkap, mat, list.length);
    list.forEach(([x, y, z, s], i) => {
      m.makeRotationY(x * 7 + z * 3).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z);
      im.setMatrixAt(i, m); im.setColorAt(i, c.set(colors[Math.floor(Math.abs(Math.sin(x * 12.9 + z * 78.2)) * colors.length)]));
    });
    const jauh = new THREE.InstancedMesh(ringan, mat, 0); jauh.count = list.length; jauh.instanceMatrix = im.instanceMatrix; jauh.instanceColor = im.instanceColor;
    for (const q of [im, jauh]) { q.receiveShadow = true; q.computeBoundingSphere(); scene.add(q); }
    const [px, pz] = k.split(',').map((v) => (Number(v) + 0.5) * PETAK); hamparan.push({ x: px, z: pz, dekat: im, jauh });
  }
}
/** Rumput lengkap hanya di petak yang berjarak kurang dari RUMPUT_JAUH dari kamera. */
function pilihRumput(p: THREE.Vector3) {
  for (const h of hamparan) { const d = Math.hypot(Math.max(0, Math.abs(p.x - h.x) - PETAK / 2), Math.max(0, Math.abs(p.z - h.z) - PETAK / 2)); h.dekat.visible = d < RUMPUT_JAUH; h.jauh.visible = !h.dekat.visible; }
}

export function buildWorld(scene: THREE.Scene) {
  const b = new Builder(), r = rng(7);
  scene.add(terrain());

  // tanah luar + air
  const outer = toon({ color: 0x86ae55 });
  const T = L.TERRAIN;
  for (const [x, z, w, d] of [[110, T.minZ - 200, 1400, 400], [110, T.maxZ + 200, 1400, 400], [T.minX - 230, 0, 460, 260], [T.maxX + 230, 0, 460, 260]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), outer); m.position.set(x, -0.02, z); scene.add(m);
  }
  const water = new THREE.MeshToonMaterial({ color: 0x2f7f8c, transparent: true, opacity: 0.72 });
  water.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vW; uniform float uWind;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      // permukaan beriak: makin landai sudut pandangnya, makin banyak langit yang terpantul
      vec3 V = normalize(cameraPosition - vW); vec2 q = vW.xz; float t = uWind;
      float dx = .09*cos(q.x*1.9 + t*1.1 + sin(q.y*.7)*1.3) + .06*cos(q.x*4.3 - t*1.7 + q.y*1.1) + .035*cos(q.x*9.1 + q.y*3.3 + t*2.3);
      float dz = .09*cos(q.y*1.3 - t*1.4 + sin(q.x*.9)*1.1) + .06*cos(q.y*3.7 + t*1.2 - q.x*1.7) + .035*cos(q.y*8.3 - q.x*2.9 - t*2.1);
      vec3 N = normalize(vec3(dx, 1., dz));
      float fres = pow(1. - max(dot(N, V), 0.), 4.);
      diffuseColor.rgb *= .85 + 1.2 * (dx + dz);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.52, .72, .88), clamp(fres * 1.1 + .05, 0., .62));
      diffuseColor.rgb += vec3(1., .97, .88) * smoothstep(.988, .998, dot(reflect(-V, N), normalize(vec3(.45, .72, .3)))) * .55;
      diffuseColor.a = mix(diffuseColor.a, .93, clamp(fres * 1.4, 0., 1.));`);
  };
  const river = new THREE.Mesh(new THREE.PlaneGeometry(36, 260).rotateX(-Math.PI / 2), water);
  river.position.set(72, L.RIVER_WATER, 0); scene.add(river);
  const pw = water.clone(); pw.onBeforeCompile = water.onBeforeCompile; pw.color.set(0x6f8f74); pw.opacity = 0.5;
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
  // tebing penutup di kedua ujung kali
  for (const z of [T.minZ, T.maxZ]) b.box(24, 1.5, 0.6, L.riverX(z), -1.5, z, 0x8f7a55);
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
  jalan(b);
  scene.add(...tambalan());
  L.ROADS.forEach((s, k) => {
    const y = 0.02 + k * 0.004;
    b.box(s.w, 0.03, s.d, s.x, y, s.z, 0x5f646c);
    const along = s.w > s.d, len = along ? s.w : s.d;
    for (let t = -len / 2 + 3; t < len / 2; t += 7) b.box(along ? 2.6 : 0.16, 0.01, along ? 0.16 : 2.6, s.x + (along ? t : 0), y + 0.03, s.z + (along ? 0 : t), 0xf5f0dc);
  });
  // jembatan
  b.box(23, 0.35, 8.6, 72, -0.27, 0, 0x8d9299);
  for (const s of [-1, 1]) {
    b.box(23, 0.14, 0.2, 72, 1, s * 4.2, 0xe8534f); b.box(23, 0.12, 0.16, 72, 0.55, s * 4.2, 0xffffff);
    for (let x = 61; x <= 83; x += 2.2) b.box(0.24, 1.1, 0.24, x, 0, s * 4.2, 0xffffff);
    b.at(72, 0, s * 4.3, 0, () => b.collide(23, 0.25, 0, 0, 1.1));
    b.box(0.9, 1.4, 0.9, 68, -1.5, s * 3, 0x7d828a); b.box(0.9, 1.4, 0.9, 76, -1.5, s * 3, 0x7d828a);
  }

  // kampung
  kampung(b);
  pusat(b);
  benteng(b); markas(b);
  P.halte(b, L.HALTE.x, L.HALTE.z, L.HALTE.rot, 'KAMPUNG SUKAMAJU'); P.halte(b, L.PLACES.halteKota.x, -7, 0, 'HALTE MALL CERIA');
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
      for (let i = 0; i < 12; i++) { const x = -3.025 + i * 0.55; b.add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.18, 0.01), new THREE.Vector2(0, -0.36), new THREE.Vector2(0.18, 0.01)]), { depth: 0.012, bevelEnabled: false }).translate(0, 0, -0.006), flags[(i + k * 2) % 5], x, tali(x), 0, [Math.sin(i * 2.3 + k) * 0.16, 0, Math.atan(x / 10.89)]); }
    });
  }

  // lapangan
  const F = L.FIELD, lap = lapangan(b, scene);

  // tungku masak-masakan
  const t = L.PLACES.tungku;
  b.box(3, 0.04, 2.2, t.x + 1.8, 0.01, t.z + 0.6, 0x4f7fc0); b.box(2.6, 0.045, 1.8, t.x + 1.8, 0.012, t.z + 0.6, 0xf4c542);
  for (let i = 0; i < 3; i++) b.box(0.36, 0.28, 0.2, t.x + Math.cos(i * 2.1) * 0.34, 0, t.z + Math.sin(i * 2.1) * 0.34, 0xb8553a, [0, -i * 2.1, 0]);
  b.cyl(0.2, 0.32, 0.26, t.x, 0.28, t.z, 0x3b3d42, 12); b.light(0.25, 0.14, 0.25, t.x, 0.04, t.z, 0xff8a2c, 'api');

  // krat di teras rumah tokoh utama
  b.model('krat', -19.2, 0.3, -40.9, 0.2); b.at(-19.2, 0, -40.9, 0.2, () => b.collide(0.48, 0.38, 0, 0, 0.7));

  // kota
  P.mall(b, L.MALL.x, L.MALL.z);
  const names = ['WARNET GALAXY', 'WARTEL MAJU', 'TOKO KASET', 'FOTO KILAT', 'APOTEK SEHAT', 'BAKSO PAK DE', 'SALON AYU', 'TOKO BUKU', 'ELEKTRONIK 99', 'SEPATU MURAH', 'PLAY VCD', 'ROTI ENAK'];
  const cols = [0xf6c6a8, 0xbfe0d2, 0xf7e3a1, 0xc7cdee, 0xf2b7bd, 0xdfe8b6];
  for (let i = 0; i < 12; i++) P.ruko(b, 207 + i * 7.6, 12.5, Math.PI, names[i], cols[i % 6], i);
  for (let i = 0; i < 3; i++) P.ruko(b, 308.5 + i * 7.6, -12.5, 0, ['MARTABAK 88', 'TOKO MAS', 'OPTIK JELAS'][i], cols[(i + 2) % 6], i + 1);
  for (const [x, z, w, h, d, c] of [[215, 38, 14, 24, 14, 0xe8b48f], [238, 42, 18, 34, 14, 0x9fc4d8], [264, 38, 16, 20, 16, 0xf0d9a4], [285, 44, 14, 42, 16, 0xb8b5dc], [318, 42, 18, 28, 16, 0xe9a9a0], [220, 78, 20, 40, 16, 0x9ccfc0], [250, 80, 18, 26, 18, 0xe8c9b0], [280, 82, 18, 50, 18, 0x93b4d6], [320, 80, 18, 36, 18, 0xf0d9a4], [214, -84, 16, 30, 16, 0xd6b6dc], [242, -86, 18, 44, 16, 0xe9b38f], [272, -84, 20, 32, 18, 0x9ccfc0], [320, -45, 18, 38, 20, 0x9fc4d8], [320, -84, 18, 26, 18, 0xf2b7bd]])
    P.building(b, x, z, w, h, d, c, x + z);
  for (let i = 0; i < 12; i++) { const x = 206 + i * 7.6; if (Math.abs(x - 262) > 9 && Math.abs(x - 244) > 4) P.tree(b, x, -10, i + 90, 0.75); }

  // tiang listrik & kabel
  const tiang: { x: number; z: number; rot: number }[] = [];
  for (let s = 14; s < L.DESA.panjang; s += 24) {
    // di kampung mengikuti lengkung jalan desa, di sisi selatan
    let q = L.padaJalan(L.DESA, s, L.DESA.lebar / 2 + 2.25); if (q.x > 58) break;
    if (simpang(L.DESA, q.x, q.z, 1.5) || Math.hypot(q.x - L.HALTE.x, q.z - L.HALTE.z) < 5) q = L.padaJalan(L.DESA, s + 6, L.DESA.lebar / 2 + 2.25);
    tiang.push(q);
  }
  for (let x = 94; x < 335; x += 24) if (Math.abs(x - 300) > 5 && Math.abs(x - 198) > 5) tiang.push({ x, z: 5, rot: Math.PI / 2 });
  tiang.forEach((q, i) => {
    b.at(q.x, 0, q.z, q.rot + Math.PI / 2, () => P.pole(b, 0, 0));
    const o = tiang[i - 1]; if (!o) return;
    // kabel melendut dari isolator ke isolator, jadi tetap menempel di lengan tiang waktu jalannya menikung
    const pasak = (t: typeof q, s: number) => new THREE.Vector3(t.x + 0.14 * Math.cos(t.rot + Math.PI / 2) + s * Math.sin(t.rot + Math.PI / 2), P.KABEL.tinggi, t.z - 0.14 * Math.sin(t.rot + Math.PI / 2) + s * Math.cos(t.rot + Math.PI / 2));
    const searah = Math.cos(q.rot - o.rot) < 0 ? -1 : 1;
    for (const s of [-P.KABEL.samping, P.KABEL.samping]) b.add(cable(pasak(o, s * searah), pasak(q, s), 0.5), 0x34373c);
  });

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
  scatter(scene, [7, 0.3, 0.022, 0.13], grass, [0x7a9f48, 0x93ad58, 0x66893f, 0xa3a85c], 0.22);

  const rice: typeof grass = [], gold: typeof grass = [];
  // sawah kampung: padi mengikuti petak, petak kepiting dibiarkan berair saja
  for (const h of L.HAMPARAN) {
    const xs = h.map((q) => q[0]), zs = h.map((q) => q[1]);
    for (let x = Math.max(L.TERRAIN.minX, Math.min(...xs)); x <= Math.max(...xs); x += 1.1) for (let z = Math.max(L.TERRAIN.minZ, Math.min(...zs)); z <= Math.min(L.TERRAIN.maxZ, Math.max(...zs)); z += 1.1) {
      const px = x + r() * 0.3, pz = z + r() * 0.3, c = L.paddyCell(px, pz); if (!c || c.k > 99 || c.kosong || c.depth < 0.9) continue;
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
  for (const [x, z] of [[118, -30], [150, 40], [36, 50]]) { b.cyl(0.06, 0.06, 2, x, -0.3, z, 0x8a5a35, 5); b.box(1.5, 0.1, 0.1, x, 1.2, z, 0x8a5a35); b.box(0.7, 0.8, 0.25, x, 0.7, z, 0xe8534f); b.blob(0.24, x, 1.75, z, 0xf0d9a4); b.cyl(0.5, 0.02, 0.35, x, 1.85, z, 0xd9b45c, 9); }

  // gunung dan awan; di barat-barat daya ada celah tempat matahari terbenam
  const mt = new THREE.MeshBasicMaterial({ color: 0x8fb7d6, fog: false }), mt2 = new THREE.MeshBasicMaterial({ color: 0xa9cbe2, fog: false });
  for (const [x, z, rad, h, m] of [[-420, -260, 210, 190, mt], [-250, -470, 230, 150, mt2], [-60, -520, 260, 210, mt], [180, -540, 200, 110, mt2], [-520, 40, 200, 120, mt2], [-360, 430, 230, 150, mt]] as const) {
    const g = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 9, 1), m); g.position.set(x, h / 2 - 4, z); g.rotation.y = x; scene.add(g);
  }
  const clouds = new THREE.Group(), cm = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), cg = new THREE.IcosahedronGeometry(1, 2);
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(cg, cm); const s = 9 + r() * 9; m.scale.set(s * 1.4, s * 0.55, s); m.position.set((k - 2) * 12, r() * 4, r() * 8); g.add(m); }
    g.position.set(-400 + r() * 900, 95 + r() * 60, -420 + r() * 840); clouds.add(g);
  }
  scene.add(clouds);
  b.finish(scene);

  return {
    cloudMat: cm, mountainMats: [mt, mt2],
    update(dt: number, eye: THREE.Vector3) {
      wind.value += dt; lap.update(wind.value); V.angin.value = wind.value; pilihVersi(eye); pilihRumput(eye);
      for (const c of clouds.children) { c.position.x += dt * 1.5; if (c.position.x > 560) c.position.x = -460; }
    },
  };
}
