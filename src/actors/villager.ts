import { hemat } from '../render/kualitas';
import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { indeksRingan, nanti, pasangVersi, sambung, type Versi } from '../render/versi';
import { model } from '../core/assets';
import { soft, tepi } from '../core/materials';
import { layar } from '../core/setelan';
import type { Look, Pose } from './character';
import { berayun, isiBerat } from './ayun';
import { Rig, type Joint } from './rig';
import { anyaman, canvas, debuKain, lukisGaris, paintFace, pudar, shade, texture, type Bibir, type Mood } from './wardrobe';

// Warga dirakit dari bagian di warga.glb jadi SATU mesh dengan satu tekstur, supaya tiap orang cukup satu draw call.
// Menambah bagian baru (misalnya kacamata untuk Raka): buat mesh-nya di warga.py, lalu sebut namanya di `Look.extras`.

/** Kotak di atlas 1024 x 1024: enam wajah di atas, baju dan bawahan di bawahnya, sisanya putih polos. */
const SIZE = 1024, CELL = 340, FACE_ROWS = 2;
type Box = [x: number, y: number, w: number, h: number];
const SHIRT: Box = [0, 684, 680, 240], BOTTOM: Box = [686, 684, 338, 338], HAIR: Box = [0, 930, 400, 92], GARIS: Box = [408, 932, 180, 86], PLAIN: Box = [600, 970, 1, 1];
/** Rok dibungkus keliling badan; ujung kanan kotaknya mengulang bagian kiri supaya sambungannya tidak terlihat. */
const WRAP = 1.12;

interface Part { name: string; /** Memudar ke warna kulit di tepinya: alfanya 0 = kulit. */ pudar?: boolean; color?: number; second?: number; /** Warna sisi kanan badan. */ kanan?: number; box?: Box; wrap?: boolean; skin?: boolean; /** Yang di atas tinggi ini selalu tertutup, jadi tidak digambar. */ bawah?: number }
const WHITE = 0xffffff, HAIR_PART = { pendek: 'pendek', bob: 'bob', kuncir: 'kuncir', cepak: 'cepak', topi: 'cepak', kerudung: 'kerudung' } as const;

function partsOf(l: Look): Part[] {
  const list: Part[] = [{ name: l.style === 'kerudung' ? 'wajah' : 'kepala', skin: true, box: [0, 0, CELL, CELL] }], body = l.adult ? 'dewasa' : 'anak';
  if (l.style === 'kerudung') list.push({ name: 'kerudung', color: l.veil ?? l.shirt });
  else { if (l.style === 'bob') list.push({ name: 'bob', box: HAIR }); list.push({ name: l.style === 'bob' ? 'alas_rambut' : HAIR_PART[l.style], box: GARIS, pudar: true }); }
  if (l.style === 'topi' && !l.extras?.some((e) => e.part.startsWith('topi'))) list.push({ name: 'topi', color: 0xc8402f, second: 0xa8301f });
  for (const e of l.extras ?? []) list.push({ name: e.part, color: e.color, second: e.second });
  const feet = l.feet ?? 0x6b4a35;
  if (body === 'anak') list.push({ name: 'anak_kulit', color: l.skin, skin: true }, { name: 'anak_kaus', box: SHIRT }, l.skirt ? { name: 'anak_rok', box: BOTTOM, wrap: true } : { name: 'anak_celana', box: BOTTOM },
    ...(l.nyeker ? [] : [l.shoes ? { name: 'anak_sepatu', color: feet, second: 0xf4efe6 } : { name: 'anak_sandal', color: feet, kanan: l.feet2 }]));
  else {
    list.push({ name: 'dewasa_lengan', color: l.skin, skin: true }, { name: 'dewasa_kaki', color: l.skin, skin: true, bawah: l.skirt ? undefined : 0.17 }, { name: 'dewasa_sandal', color: feet });
    list.push({ name: l.skirt ? 'blus' : 'kemeja', box: SHIRT }, l.skirt ? { name: 'rok_panjang', box: BOTTOM, wrap: true } : { name: 'celana_panjang', box: BOTTOM });
    if (l.sleeves ?? l.style === 'kerudung') list.push({ name: 'lengan_panjang', color: l.shirt });
  }
  return list;
}

// ---------- merakit mesh ----------
interface Source { meshes: Map<string, THREE.SkinnedMesh>; hips: Record<'anak' | 'dewasa', THREE.Object3D> }
let source: Source | null = null;
function load(): Source {
  if (source) return source;
  const g = model('warga'), meshes = new Map<string, THREE.SkinnedMesh>();
  g.traverse((n) => { if ((n as THREE.SkinnedMesh).isSkinnedMesh) meshes.set(n.name, n as THREE.SkinnedMesh); });
  return (source = { meshes, hips: { anak: g.getObjectByName('pinggul')!, dewasa: g.getObjectByName('pinggul2')! } });
}
/** Satu bagian dari warga.glb, dipakai bersama: jangan diubah. */
export function bagianWarga(nama: string) { const m = load().meshes.get(nama); if (!m) throw new Error(`Bagian "${nama}" tidak ada di warga.glb`); return m; }
/** Kepala dibuat di ruang anak. Untuk orang dewasa dikecilkan terhadap sendi leher (SKALA_KEPALA di dewasa.py). */
const HEAD_SCALE = 0.88;
const jointAt = (s: THREE.Skeleton, name: string) => new THREE.Vector3().setFromMatrixPosition(s.boneInverses[s.bones.findIndex((b) => b.name === name)].clone().invert());

function assemble(parts: Part[], skeleton: THREE.Skeleton, adult: boolean) {
  const { meshes } = load(), list = parts.map((p) => { const m = meshes.get(p.name); if (!m) throw new Error(`Bagian "${p.name}" tidak ada di warga.glb`); const g = m.geometry, y = g.attributes.position, i = Array.from(g.index!.array); return { p, m, g, idx: p.bawah === undefined ? i : i.filter((_, k) => { const t = k - (k % 3); return Math.min(y.getY(i[t]), y.getY(i[t + 1]), y.getY(i[t + 2])) < p.bawah!; }) }; });
  const n = list.reduce((a, q) => a + q.g.attributes.position.count, 0), ni = list.reduce((a, q) => a + q.idx.length, 0);
  const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = new Uint16Array(n * 2), col = new Uint16Array(n * 4), ji = new Uint8Array(n * 4), jw = new Uint8Array(n * 4), hi = new Uint32Array(ni), lentur = new Uint8Array(n * 4);
  const slot = new Map(skeleton.bones.map((b, i) => [b.name, i])), neck = adult ? jointAt(skeleton, 'leher') : null;
  const a = new THREE.Color(), b = new THREE.Color(), a2 = new THREE.Color(); let v = 0, f = 0;
  for (const { p, m, g, idx: isi } of list) {
    const { position: P, normal: N, uv: T, color: C, skinIndex: J, skinWeight: W } = g.attributes, bones = m.skeleton.bones.map((q) => slot.get(q.name.replace('2', ''))!);
    const child = !m.skeleton.bones[0].name.endsWith('2'), from = adult && child ? jointAt(m.skeleton, 'leher') : null;
    const [x, y, w, h] = p.box ?? PLAIN; const kain = (c: number | undefined) => (c === undefined || p.skin ? c ?? WHITE : pudar(c, /sandal|sepatu/.test(p.name) ? 1.6 : 1)); a.set(p.box ? WHITE : kain(p.color)); b.set(kain(p.second ?? p.color)); a2.set(kain(p.kanan ?? p.color)); // di memori warna sudah linear
    for (let i = 0; i < P.count; i++) {
      const k = v + i, q = [P.getX(i), P.getY(i), P.getZ(i)];
      if (from && neck) { q[0] = (q[0] - from.x) * HEAD_SCALE + neck.x; q[1] = (q[1] - from.y) * HEAD_SCALE + neck.y; q[2] = (q[2] - from.z) * HEAD_SCALE + neck.z; }
      pos.set(q, k * 3); nor.set([N.getX(i) * 127, N.getY(i) * 127, N.getZ(i) * 127], k * 4);
      let s = 0.5, t = 0.5; if (p.box && T) { s = T.getX(i) * 2.5 - 0.5; t = T.getY(i) * 2.5 - 0.5; if (p.wrap) s /= WRAP; if (p.skin) { s = Math.max(0.012, Math.min(0.988, s)); t = Math.max(0.012, Math.min(0.988, t)); } } // lihat hemat.py. Leher ikut kepala: tanpa batas ini ia mengambil warna baju dan celana saat gambar wajahnya berganti
      uv.set([((x + s * w) / SIZE) * 65535, ((y + t * h) / SIZE) * 65535].map((u) => Math.max(0, Math.min(65535, u))), k * 2);
      const mix = C.getW(i), kanan = p.kanan !== undefined && q[0] < 0, utama = kanan ? a2 : a, kedua = kanan ? a2 : b, c = (u: number, base: 'r' | 'g' | 'b') => Math.min(65535, u * (kedua[base] + (utama[base] - kedua[base]) * mix) * 65535);
      col.set([c(C.getX(i), 'r'), c(C.getY(i), 'g'), c(C.getZ(i), 'b'), p.skin ? 65535 : p.pudar ? (1 - mix) * 65535 : 0], k * 4);
      ji.set([bones[J.getX(i)], bones[J.getY(i)], bones[J.getZ(i)], bones[J.getW(i)]], k * 4);
      jw.set([W.getX(i) * 255, W.getY(i) * 255, W.getZ(i) * 255, W.getW(i) * 255].map(Math.round), k * 4);
    }
    for (const i of isi) hi[f++] = v + i; isiBerat(p.name, P, lentur, v);
    v += P.count;
  }
  const g = new THREE.BufferGeometry(), set = (k: string, d: THREE.TypedArray, size: number, norm = false) => g.setAttribute(k, new THREE.BufferAttribute(d, size, norm));
  set('position', pos, 3); set('normal', nor, 4, true); set('uv', uv, 2, true); set('color', col, 4, true); set('skinIndex', ji, 4); set('skinWeight', jw, 4, true); set('ayun', lentur, 4, true);
  // versi sederhana di belakang indeks yang sama: dipakai untuk bayangan dan dari jauh
  const [low] = MeshoptSimplifier.simplify(hi, pos, 3, Math.floor((ni * LOW) / 3) * 3, 0.03, []);
  const awal = sambung(g, [hi, low]), versi: Versi = { rentang: awal, jarak: [RENDAH], bayang: awal[1] };
  versi.sisa = () => { versi.sisa = undefined; const rentang = sambung(g, [hi, indeksRingan(g, SEDANG[1], hi, { warna: 8, batang: false }), low, indeksRingan(g, SAMAR[1], low, { warna: 8, batang: false })]); Object.assign(versi, { rentang, jarak: [SEDANG[0], RENDAH, SAMAR[0]], bayang: rentang[2] }); }; nanti(() => versi.sisa?.());
  g.userData.bagian = list.map((q) => [q.p.name, q.g.attributes.position.count]); return { g, versi };
}
/** Bagian segitiga yang disisakan di versi sederhana, dan jarak mulai dipakainya. */
const LOW = 0.24, FAR = 12;
/** Dua versi lagi: [jarak dari kamera, galat] dalam meter, lalu jarak kamera untuk versi sederhana di atas. */
const SEDANG = [4.2, 0.0025], SAMAR = [34, 0.022], RENDAH = 16;
await MeshoptSimplifier.ready;

// ---------- tekstur ----------
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
/** Sel wajah berurutan: lurus, lirik kiri, lirik kanan, berkedip, senang, kaget. */
/** Isi sel yang sama selama cutscene: dua yang terakhir menjadi mulut setengah dan lebar terbuka. */
const SEL_LAKON = (m: Mood): [Mood, 'buka' | 'tutup', number, Bibir][] => [[m, 'buka', 0, 0], [m, 'buka', -1, 0], [m, 'buka', 1, 0], [m, 'tutup', 0, 0], [m, 'buka', 0, 1], [m, 'buka', 0, 2]];
const CELLS = (m: Mood): [Mood, 'buka' | 'tutup', number][] => [[m, 'buka', 0], [m, 'buka', -1], [m, 'buka', 1], [m, 'tutup', 0], ['senang', 'buka', 0], ['kaget', 'buka', 0]];

function star(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.5 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath();
}
function flower(g: CanvasRenderingContext2D, x: number, y: number, r: number, petal: string, heart: string) {
  g.fillStyle = petal; for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5 - Math.PI / 2; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.46, 0, 7); g.fill(); }
  g.fillStyle = heart; g.beginPath(); g.arc(x, y, r * 0.34, 0, 7); g.fill();
}
/** Motif kain. Ukuran dalam piksel atlas. */
function pattern(g: CanvasRenderingContext2D, [x, y, w, h]: Box, kind: Look['print'], ink: string) {
  g.fillStyle = g.strokeStyle = ink;
  if (kind === 'garis') { g.lineWidth = 3; for (let i = 8; i < w; i += 17) { g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i, y + h); g.stroke(); } }
  if (kind === 'kotak') { g.globalAlpha = 0.5; for (let i = 0; i < w; i += 30) g.fillRect(x + i, y, 11, h); for (let i = 0; i < h; i += 30) g.fillRect(x, y + i, w, 11); g.globalAlpha = 1; }
  if (kind === 'bunga') for (let j = 0, r = 0; j < h + 20; j += 27, r++) for (let i = r % 2 ? 0 : 17; i < w + 10; i += 34) flower(g, x + i, y + j, 9, ink, '#fff3cf');
  if (kind === 'batik') for (let j = 0, r = 0; j < h + 20; j += 20, r++) for (let i = r % 2 ? 0 : 17; i < w + 20; i += 34) {
    g.lineWidth = 2.2; g.beginPath(); g.moveTo(x + i, y + j - 12); g.quadraticCurveTo(x + i + 13, y + j, x + i, y + j + 12); g.quadraticCurveTo(x + i - 13, y + j, x + i, y + j - 12); g.stroke();
    g.beginPath(); g.arc(x + i, y + j, 2.6, 0, 7); g.fill();
  }
}

type Sel = [Mood, 'buka' | 'tutup', number, Bibir?][];
/**
 * Gambar wajah dan pakaian satu orang. Kanvasnya 4 MB (di HP digambar 768, bukan 1024), jadi dilepas begitu sudah disalin ke kartu grafis, dan dilukis lagi hanya kalau diminta: saat ekspresinya berganti, atau saat browser mengosongkan kartu grafisnya.
 * Tanpa itu puluhan warga menghabiskan memori HP, dan browser memuat ulang halamannya di tengah permainan.
 */
function atlas(l: Look) {
  const biasa = CELLS(l.face?.mood ?? 'biasa'); let sel: Sel = biasa, k: ReturnType<typeof lukisAtlas> | null = lukisAtlas(l, sel), sendiri = true;
  const map = texture(k.c), sumber = map.source, lukis = () => (k ??= lukisAtlas(l, sel));
  Object.defineProperty(sumber, 'data', { configurable: true, get: () => lukis().c, set: (v: unknown) => { sendiri = false; k = null; Object.defineProperty(sumber, 'data', { value: v, writable: true, configurable: true }); } }); // diganti gambar lain, misalnya yang lebih kecil
  map.onUpdate = () => { if (!sendiri || sel !== biasa || !k) return; k.c.width = k.c.height = 0; k = null; };
  return { map, /** Ganti wajahnya; null = wajah sehari-hari. */ wajah(baru: Sel | null) { if (!sendiri) return; sel = baru ?? biasa; if (k) k.wajah(sel); else lukis(); map.needsUpdate = true; } };
}
function lukisAtlas(l: Look, awal: Sel) {
  const s = layar.sentuh ? 0.75 : 1, [c, g] = canvas(SIZE * s, SIZE * s); g.scale(s, s); const skin = hex(l.skin), hair = hex(l.hair), shirt = pudar(l.shirt), pants = pudar(l.pants);
  const wajah = (sel: Sel) => {
    const face = { skin, hair, eye: l.adult ? 0.84 : l.face?.smirk ? 0.94 : 1, ...l.face }; g.fillStyle = skin; g.fillRect(0, 0, SIZE, CELL * FACE_ROWS + 3);
    sel.forEach(([m, eyes, look, bibir], i) => paintFace(g, (i % 3) * CELL, Math.floor(i / 3) * CELL, CELL, face, m, eyes, look, bibir));
  };
  wajah(awal);
  g.fillStyle = '#fff'; g.fillRect(0, SHIRT[1] - 1, SIZE, SIZE);
  const inBox = (b: Box, color: string, paint: () => void) => { g.save(); g.beginPath(); g.rect(b[0] - 3, b[1] - 3, b[2] + 6, b[3] + 6); g.clip(); g.fillStyle = color; g.fillRect(b[0] - 3, b[1] - 3, b[2] + 6, b[3] + 6); paint(); g.restore(); };

  const [sx, sy, sw] = SHIRT, mid = sx + sw / 4, ink = l.printColor === undefined ? shade(shirt, 0.7) : pudar(l.printColor), seam = shade(shirt, 0.72);
  inBox(SHIRT, shirt, () => {
    if (l.print === 'bintang') { g.fillStyle = ink; g.strokeStyle = shade(ink, 0.75); g.lineWidth = 2.5; star(g, mid, sy + 132, 42); g.fill(); g.stroke(); }
    else if (l.print === 'nomor') { g.fillStyle = ink; g.font = '800 104px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.fillText('1', mid, sy + 172); g.save(); g.translate(mid + sw / 2, 0); g.scale(-1, 1); g.fillText('1', 0, sy + 172); g.restore(); } // sisi belakang tercermin
    else pattern(g, SHIRT, l.print, ink);
    g.strokeStyle = seam; g.lineWidth = 1.8; const line = (x0: number, y0: number, x1: number, y1: number) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    if (!l.adult) for (const m of [mid, mid + sw / 2]) line(m - 130, sy + 219, m + 130, sy + 219); // kelim bawah
    else for (const m of [mid, mid + sw / 2]) line(m - 90, sy + (l.skirt ? 214 : 222), m + 90, sy + (l.skirt ? 214 : 222));
    if (l.adult && !l.skirt) { // belahan kancing dan saku kemeja
      line(mid - 6, sy + 24, mid - 6, sy + 240); line(mid + 6, sy + 24, mid + 6, sy + 240);
      for (let i = 0; i < 5; i++) { g.fillStyle = '#fff9ec'; g.beginPath(); g.arc(mid, sy + 58 + i * 36, 3.6, 0, 7); g.fill(); g.stroke(); }
      g.strokeRect(mid + 24, sy + 74, 38, 40); line(mid + 24, sy + 83, mid + 62, sy + 83);
    }
    anyaman(g, SHIRT[0] - 3, SHIRT[1] - 3, SHIRT[2] + 6, SHIRT[3] + 6, 4);
  });
  const [bx, by, bw, bh] = BOTTOM, low = shade(pants, 0.66);
  inBox(BOTTOM, pants, () => {
    if (l.skirtPrint) pattern(g, BOTTOM, l.skirtPrint, l.skirtColor === undefined ? low : pudar(l.skirtColor));
    g.strokeStyle = low; g.lineWidth = 2; const line = (...p: number[]) => { g.beginPath(); g.moveTo(bx + p[0] * bw, by + p[1] * bh); for (let i = 2; i < p.length; i += 2) g.lineTo(bx + p[i] * bw, by + p[i + 1] * bh); g.stroke(); };
    if (l.skirt) { line(0, 0.93, 1, 0.93); if (!l.adult) { line(0, 0.13, 1, 0.13); const f = 0.5 / WRAP; line(f, 0.13, f, 0.93); line(f - 0.1, 0.13, f - 0.13, 0.3, f - 0.19, 0.34); line(f + 0.1, 0.13, f + 0.13, 0.3, f + 0.19, 0.34); g.fillStyle = '#c9b58a'; g.fillRect(bx + f * bw - 9, by + 0.045 * bh, 18, 20); } }
    else if (!l.adult) { line(0, 0.81, 1, 0.81); line(0.25, 0.07, 0.25, 0.53); line(0.75, 0.07, 0.75, 0.53); }
    else { line(0.25, 0.03, 0.25, 0.3); line(0.75, 0.03, 0.75, 0.3); line(0, 0.95, 1, 0.95); for (const m of [0.25, 0.75]) for (const s of [-1, 1]) line(m + s * 0.09, 0.32, m + s * 0.1, 0.93); }
    // ujung kain yang dekat tanah berdebu: celana panjang dan rok panjang paling banyak, celana pendek anak sedikit saja
    anyaman(g, bx - 3, by - 3, bw + 6, bh + 6, 4); const ujung = l.adult || l.skirt ? 1 : 0.86; debuKain(g, bx - 3, bw + 6, by + bh * ujung + 3, by + bh * (ujung - 0.3), l.adult ? 0.34 : 0.18);
  });
  inBox(HAIR, hair, () => {
    const q = g.createLinearGradient(0, HAIR[1] + HAIR[3], 0, HAIR[1]); for (const [t, a] of [[0, 0], [0.3, 0.02], [0.52, 0.13], [0.72, 0.03], [1, 0]]) q.addColorStop(t, `rgba(255,214,186,${a})`);
    g.fillStyle = q; g.fillRect(...HAIR);
  });
  inBox(GARIS, hair, () => lukisGaris(g, ...GARIS, hair, skin));
  return { c, wajah };
}

/** Bahan warga: wajah berganti lewat geseran UV, dan kulit (alfa warna titik) diberi sedikit merah seperti Budi. */
function material(map: THREE.Texture, cell: THREE.Vector2) {
  const m = tepi(soft({ map, vertexColors: true, shadowSide: THREE.FrontSide, emissive: 0x2a0d05 }));
  m.onBeforeCompile = (s) => {
    s.uniforms.uCell = { value: cell };
    s.vertexShader = 'uniform vec2 uCell;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nif (vMapUv.y < ${((CELL * FACE_ROWS) / SIZE).toFixed(4)}) vMapUv += uCell;`);
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.a;');
  };
  m.customProgramCacheKey = () => 'warga'; return m;
}

type Sendi = Record<string, Joint>;
/** Lama menekuk lutut sampai duduk, dan lama jatuh sampai berdiri lagi (detik). */
const LAMA_DUDUK = 0.55; export const LAMA_JATUH = 2.6;
/** Duduk diam di motor: tangan di setang, atau berpegangan pada orang di depannya. */
export function dudukMotor(j: Sendi, bonceng = false) {
  j.pinggul.set(0); j.dada.set(bonceng ? 0.02 : 0.1); j.leher.set(bonceng ? 0 : -0.08);
  for (const [n, s] of [['L', 1], ['R', -1]] as const) { j['paha' + n].set(-1.32, 0, s * 0.13); j['lutut' + n].set(1.3); j['kaki' + n].set(0.05); j['lengan' + n].set(bonceng ? -0.75 : -0.98, 0, s * (bonceng ? 0.02 : 0.1)); j['siku' + n].set(bonceng ? -0.75 : -0.22, 0, s * (bonceng ? -0.25 : 0)); }
}
/** Duduk santai di bangku: tangan di pangkuan, badan sedikit membungkuk. */
export function dudukBangku(j: Sendi, t: number) {
  j.pinggul.set(0.04); j.dada.set(0.12 + Math.sin(t * 1.8) * 0.012); j.leher.set(0.06, Math.sin(t * 0.45) * 0.22, 0);
  for (const [n, s] of [['L', 1], ['R', -1]] as const) { j['paha' + n].set(-1.42, 0, s * 0.05); j['lutut' + n].set(1.45); j['kaki' + n].set(0); j['lengan' + n].set(-0.45, 0, s * 0.02); j['siku' + n].set(-0.8, 0, s * -0.4); }
}

/** Warga kampung, anak maupun dewasa. Cara pakainya sama dengan `Kid`. */
export class Villager extends Rig {
  readonly mesh: THREE.SkinnedMesh; private lukis: ReturnType<typeof atlas>; private mood: Mood | null = null; private cell = new THREE.Vector2(); private susunan: ReturnType<typeof assemble>;
  /** `kembar` = orang yang sama persis: bentuk, gambar, dan kedipannya dipakai bersama, dan tidak boleh dibuang selama masih ada kembarannya. */
  constructor(readonly look: Look, kembar?: Villager) {
    super(); this.lukis = kembar?.lukis ?? atlas(look); if (kembar) this.cell = kembar.cell;
    const adult = !!look.adult, src = load(), hips = src.hips[adult ? 'dewasa' : 'anak'].clone(true), any = src.meshes.get(adult ? 'dewasa_kaki' : 'kepala')!.skeleton;
    const bones = any.bones.map((b) => hips.getObjectByName(b.name) as THREE.Bone ?? (hips as THREE.Bone)), skeleton = new THREE.Skeleton(bones, any.boneInverses);
    for (const b of bones) b.name = b.name.replace('2', '');
    const { g, versi } = (this.susunan = kembar?.susunan ?? assemble(partsOf(look), skeleton, adult));
    this.mesh = new THREE.SkinnedMesh(g, kembar?.mesh.material ?? material(this.lukis.map, this.cell)); if (!kembar) berayun(this.mesh.material as THREE.Material, this.ayun.nilai.kain);
    this.pakaiVersi(versi);
    this.body.add(hips, this.mesh); this.root.updateMatrixWorld(true); this.mesh.bind(skeleton, new THREE.Matrix4());
    this.kenali(bones);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, adult ? 0.86 : 0.66, 0), adult ? 1.15 : 0.95); // supaya tidak dihitung ulang dari tulang
    this.dewasa = adult; if (look.skirt) { this.stride = adult ? 0.62 : 0.85; this.armOut = adult ? 0.1 : 0.12; }
    if (look.size) this.root.scale.setScalar(look.size);
  }
  protected versi!: Versi;
  protected pakaiVersi(v: Versi) { this.versi = v; pasangVersi(this.mesh, v, () => (this.far ? Math.min(2, v.rentang.length - 1) : 0)); }
  /** Dilepas dari dunia dan tidak dipakai lagi. */
  buang() { this.root.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.lukis.map.dispose(); this.mesh.skeleton.dispose(); }
  /** Hemat gambar menurut jarak ke pemain. */
  detail(d: number) { this.far = d > FAR * Math.max(0.55, hemat.dekat) - (this.far ? 1.2 : 0); this.mesh.castShadow = d < 40; }
  duduk(bonceng = false) { dudukMotor(this.j, bonceng); }
  /** Tinggi pantatnya di atas titik kaki badannya selama duduk (m). Letak badannya = tinggi bangku dikurangi ini. */
  get pangku() { const [l1, l2, t] = (this.ruas ??= this.ukur()); return (l1 + l2 + t - (this.dewasa ? 0.122 : 0.07)) * this.root.scale.x; }
  /** Duduk di bangku; dipanggil tiap frame sebagai ganti `update`. `naik` = letak badannya di atas lantai (negatif = di bawahnya); lututnya diturunkan sampai telapaknya menyentuh lantai. */
  santai(dt: number, naik = 0) {
    const [l1] = (this.ruas ??= this.ukur()), b = this.body.position, r = this.root, s = r.scale.x;
    if (!this.terduduk) { // baru datang: lututnya menekuk pelan-pelan, tidak langsung berganti pose
      this.terduduk = true; const lalu = (this.tinggiLalu - r.position.y) / s; this.turun = Math.abs(lalu) < 0.7 ? { w: 1, y: lalu, q: Object.values(this.j).map((k) => k.bone.quaternion.clone()) } : null;
    }
    b.set(0, 0, 0); this.body.quaternion.identity(); this.kedip(dt); dudukBangku(this.j, this.t); const sela = l1 * (1 - Math.cos(1.42)) + naik / s, paha = Math.acos(Math.max(0.15, Math.min(0.42, sela / l1 + Math.cos(1.42)))), ujung = Math.max(0, Math.min(0.5, (sela - l1 * (Math.cos(paha) - Math.cos(1.42))) / 0.14)); for (const n of ['L', 'R']) { this.j['paha' + n].tambah(1.42 - paha); this.j['lutut' + n].tambah(paha - 1.42); this.j['kaki' + n].tambah(ujung); } this.pasangSikap(); const a = this.turun;
    if (a) { const w = (a.w = Math.max(0, a.w - dt / LAMA_DUDUK)), k = w * w * (3 - 2 * w); Object.values(this.j).forEach((o, i) => { o.bone.quaternion.slerp(a.q[i], k); o.segar(); }); b.y = a.y * k; b.z = 0.1 * Math.sin(Math.PI * k); if (!w) this.turun = null; }
    this.tinggiLalu = r.position.y + b.y * s;
  }
  private terduduk = false; private turun: { w: number; y: number; q: THREE.Quaternion[] } | null = null; private tinggiLalu = 99;
  /** Sikap badan menurut wataknya, di atas pose apa pun: condong dada, tunduk leher, dan renggang lengan (radian). */
  sikap: { dada: number; leher: number; lengan: number } | null = null;
  private pasangSikap() { const { sikap: a, j } = this; if (!a) return; j.dada.tambah(a.dada); j.leher.tambah(a.leher - a.dada * 0.6); if (!this.terduduk) { j.lenganL.tambah(0, 0, a.lengan); j.lenganR.tambah(0, 0, -a.lengan); } }
  /** Jatuh terduduk lalu bangun sendiri, misalnya tertabrak sepeda. Terlempar ke belakang ke `arah` (radian di dunia); letaknya digeser reaksiWarga.ts. */
  jatuh(arah: number) { if (this.jatuhU < 1) return; this.jatuhU = 0; this.root.rotation.y = arah + Math.PI; }
  /** Kemajuan jatuhnya, 1 = tidak sedang jatuh. */ jatuhU = 1;
  get sedangJatuh() { return this.jatuhU < 1; }
  /** Pusat tempurung kepala di koordinat dunia, untuk memasang helm. */
  pusatKepala(v: THREE.Vector3) { const l = this.j.leher.bone; return l.getWorldPosition(v).add(new THREE.Vector3(0, 0.19, -0.03).multiplyScalar(this.root.scale.x)); }
  /** Wajah untuk cutscene, dipanggil setelah `update`. Ekspresi baru dilukis ulang di tekstur yang sama. */
  ekspresi(mood: Mood, bibir: Bibir, lirik: -1 | 0 | 1, kedip: boolean) {
    if (mood !== this.mood) { this.mood = mood; this.lukis.wajah(SEL_LAKON(mood)); }
    const i = kedip ? 3 : bibir ? 3 + bibir : lirik < 0 ? 1 : lirik > 0 ? 2 : 0; this.cell.set(((i % 3) * CELL) / SIZE, (Math.floor(i / 3) * CELL) / SIZE);
  }
  usaiEkspresi() { if (this.mood === null) return; this.mood = null; this.lukis.wajah(null); }
  kedip(dt: number) { this.t += dt; const i = this.t % 3.4 < 0.12 ? 3 : 0; this.cell.set(((i % 3) * CELL) / SIZE, (Math.floor(i / 3) * CELL) / SIZE); }
  private tunggakan = 0;
  update(dt: number, pose: Pose, speed = 0) {
    // yang jauh dari kamera digerakkan lebih jarang; letak badannya tetap berpindah tiap frame
    // letaknya dibaca di dunia, karena yang naik motor menempel di motornya. Yang sedang dipegang adegan tidak pernah dilewati: gerakan adegan ditambahkan di atas pose ini, jadi akan menumpuk
    const r0 = this.root.matrixWorld.elements, tetap = this.dilakonkan; this.dilakonkan = false; dt += this.tunggakan; if (!tetap && dt < hemat.jeda && Math.hypot(r0[12] - hemat.mata.x, r0[14] - hemat.mata.z) > hemat.jauh) { this.tunggakan = dt; return; } this.tunggakan = 0;
    if (this.terduduk) { this.terduduk = false; this.turun = null; this.lamaSambung = LAMA_DUDUK; const e = this.body.matrixWorld.elements, p = this.root.position; this.sambungkan = Math.hypot(e[12] - p.x, e[13] - p.y, e[14] - p.z) < 1; /* kecuali sudah dipindah ke tempat lain */ } else this.lamaSambung = 0.22;
    if (this.jatuhU < 1) { this.jatuhU = Math.min(1, this.jatuhU + dt / LAMA_JATUH); this.jatuhT = this.jatuhU; pose = 'jatuh'; }
    this.move(dt, pose, speed); if (pose === 'diam' || pose === 'jalan' || pose === 'lari') this.pasangSikap(); this.tinggiLalu = this.root.position.y + this.body.position.y * this.root.scale.x; const { t } = this;
    const i = t % 3.4 < 0.12 ? 3 : pose === 'masak' ? 4 : pose === 'udara' || (pose === 'jatuh' && this.jatuhU < 0.75) ? 5 : pose === 'diam' ? [0, 0, 1, 0, 2][Math.floor(t / 1.7) % 5] : 0;
    this.cell.set(((i % 3) * CELL) / SIZE, (Math.floor(i / 3) * CELL) / SIZE);
  }
}
