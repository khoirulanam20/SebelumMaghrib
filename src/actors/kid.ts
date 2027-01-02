import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { model } from '../core/assets';
import { soft, tepi } from '../core/materials';
import type { Pose } from './character';
import { LAYER_BAYANGAN, posisi, ringkas } from '../render/bayangan';
import { hemat } from '../render/kualitas';
import { indeksRingan, pasangVersi, sambung } from '../render/versi';
import { BAWAAN_AKU, type Aku } from '../game/aku';
import { Rakit } from '../core/rakit';
import { KREM } from '../world/bendaHalus';
import { beriBerat, berayun, lentur } from './ayun';
import { Rig } from './rig';
import { bagianWarga, dudukMotor } from './villager';
import { dandan, drawFace, drawGaris, drawHair, drawPants, drawShirt, drawSkirt, paintSleeves, pudar, type Bibir, type Mood, type Outfit } from './wardrobe';

/** Sedikit merah dari dalam supaya sisi gelap kulit tetap hangat. */
const HANGAT = 0x2a0d05;
type Bahan = THREE.MeshToonMaterialParameters;
/** Sandal dan tas: bagian yang alfanya 0 berwarna krem, sisanya ikut warna pilihan (lihat netral() di budi.py). */
function duaWarna(s: THREE.SkinnedMesh) {
  if (!s.visible) return; const m = s.material as THREE.Material, dulu = m.onBeforeCompile, kunci = m.customProgramCacheKey();
  m.onBeforeCompile = (q, r) => { dulu.call(m, q, r); q.uniforms.uKrem = { value: KREM }; q.fragmentShader = 'uniform vec3 uKrem;\n' + q.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = mix(uKrem, diffuseColor.rgb, vColor.a) * vColor.rgb;'); };
  m.customProgramCacheKey = () => kunci + 'duaWarna';
}

/** Versi yang lebih ringan dari badannya: mulai berapa meter dari kamera, dan galatnya (m). Kamera main biasa berjarak 5 sampai 6 m. */
const TAHAP: [jarak: number, galat: number][] = [[3.6, 0.0022], [11, 0.006], [30, 0.016]];

/** Tokoh pemain. Badan dan rambut jabriknya dari budi.glb; rambut lain, rok, sepatu, dan topi dipinjam dari warga.glb yang kerangkanya sama. */
export class Kid extends Rig {
  /** Ekspresi dasar. `null` = mengikuti gerakan. */
  mood: Mood | null = null;
  private faces = new Map<string, THREE.Texture>(); private look = 0; outfit!: Outfit;
  private asli = new Map<string, THREE.SkinnedMesh>(); private tulang = new Map<string, THREE.Bone>();
  /** Bagian dari warga.glb dan tekstur milik penampilan sekarang; dibuang saat berganti. */
  private tambahan: THREE.SkinnedMesh[] = []; private buang: { dispose(): void }[] = [];
  private head = tepi(soft({ vertexColors: true, shadowSide: THREE.FrontSide, emissive: HANGAT }));

  constructor(aku: Aku = BAWAAN_AKU.laki) {
    super();
    const m = model('budi'); this.body.add(m); this.root.updateMatrixWorld(true);
    m.traverse((n) => {
      if ((n as THREE.Bone).isBone) this.tulang.set(n.name, n as THREE.Bone);
      const s = n as THREE.SkinnedMesh; if (!s.isSkinnedMesh) return;
      this.asli.set(s.name, s); this.siapkan(s);
    });
    this.kenali(this.tulang.values()); this.pakai(aku);
  }

  /** Ganti penampilan. Boleh dipanggil kapan saja. */
  pakai(aku: Aku) {
    this.lepas();
    const o = (this.outfit = dandan(aku)), kerudung = o.style === 'kerudung', topi = !kerudung && ['topi', 'topiBalik', 'peci'].includes(o.extra);
    // topi dan peci menutup kepala, jadi rambut di bawahnya selalu yang pipih
    const gaya = topi ? 'cepak' : o.style, jabrik = gaya === 'jabrik', tex = <T extends THREE.Texture>(t: T) => { this.buang.push(t); return t; };

    const garis = () => ({ map: tex(drawGaris(o)), emissive: HANGAT, emissiveMap: tex(drawGaris(o, true)) });
    const dasar = (nama: string, tampil: boolean, p: () => Bahan) => { const s = this.asli.get(nama)!; s.visible = tampil; if (tampil) s.material = this.bahan(p()); };
    dasar('kulit', true, () => ({ color: o.skin, emissive: HANGAT }));
    dasar('kaus', true, () => ({ map: tex(drawShirt(o)) })); paintSleeves(this.asli.get('kaus')!.material as THREE.Material, o);
    dasar('celana', !o.skirt, () => ({ map: tex(drawPants(o)) }));
    dasar('sandal', !o.shoes, () => ({ color: o.feet })); duaWarna(this.asli.get('sandal')!);
    dasar('tas', o.bag !== null, () => ({ color: o.bag! })); duaWarna(this.asli.get('tas')!);
    dasar('rambut', jabrik, () => ({ map: tex(drawHair(o)), shadowSide: THREE.BackSide }));
    dasar('batok', jabrik || gaya === 'kribo', garis);
    for (const n of ['kaus', 'tas', 'rambut']) { const s = this.asli.get(n)!; if (s.visible) this.lenturkan(n, s); }
    const kepala = this.asli.get('kepala')!; kepala.visible = !kerudung; kepala.material = this.head; this.head.map = this.face('biasa', false); this.head.needsUpdate = true;

    if (kerudung) { this.pinjam('wajah', this.head); this.pinjam('kerudung', { color: pudar(KERUDUNG[aku.baju] ?? '#f0c3c0') }); }
    else if (gaya === 'pendek' || gaya === 'bob' || gaya === 'kuncir') { if (gaya === 'bob') this.pinjam('bob', { map: tex(drawHair(o)) }); this.pinjam(gaya === 'bob' ? 'alas_rambut' : 'pendek', garis()); if (gaya === 'kuncir') { this.diKepala(ekor(), { color: o.hair }, 'ekor'); this.diKepala(new THREE.TorusGeometry(0.036, 0.015, 10, 20).rotateX(0.5).translate(0, 1.2, -0.252), { color: '#e8566f' }); } }
    else if (gaya === 'cepak' || gaya === 'cepol') this.pinjam(gaya === 'cepol' ? 'kuncir' : 'cepak', garis());
    else if (gaya === 'kribo') this.diKepala(ikal(this.asli.get('batok')!.geometry), { color: o.hair });
    if (o.skirt) this.pinjam('anak_rok', { map: tex(drawSkirt(o)) });
    if (o.shoes) this.pinjam('anak_sepatu', {}, o.feet, pudar('#f4efe6', 1.6));
    if (o.extra === 'kacamata') this.diKepala(kacamata(kepala.geometry), { color: '#5a3a2c' });
    else if (!kerudung && o.extra === 'topi') this.pinjam('topi', {}, pudar('#c8402f'), pudar('#9c2f22'));
    else if (!kerudung && o.extra === 'topiBalik') this.pinjam('topi_balik', {}, pudar('#66719c'), pudar('#3a4468'));
    else if (!kerudung && o.extra === 'peci') this.pinjam('peci', { color: '#2c2a30' });
    else if (!kerudung && o.extra === 'bando') this.pinjam('bando', { color: pudar('#f08a4c') });
    this.stride = o.skirt ? 0.85 : 1; this.armOut = o.skirt ? 0.12 : 0;
  }

  /** Warna tasnya; null = tidak memakai tas. */
  get warnaTas() { return this.outfit.bag; }
  /** Tas di punggung disembunyikan selama tasnya dibuka di depan. */
  tasPunggung(ya: boolean) { this.asli.get('tas')!.visible = ya && this.outfit.bag !== null; }
  /** Dibonceng motor; dipanggil setelah `update`. */
  /** Duduk mengangkang di belakang pengendara: pahanya di luar jok, tangan memegang pinggang orang di depan. */
  dibonceng() { dudukMotor(this.j, true); for (const [n, s] of [['L', 1], ['R', -1]] as const) { this.j[`paha${n}`].set(-1.12, 0, s * 0.52); this.j[`lutut${n}`].set(1.2); } this.body.position.set(0, 0, 0); this.body.quaternion.identity(); }
  /** Pose satu lengan, dipanggil setelah `update`. */
  lengan(n: 'L' | 'R', x: number, z: number, siku: number, dalam = 0) { const s = n === 'L' ? 1 : -1; this.j['lengan' + n].set(x, 0, z * s); this.j['siku' + n].set(siku, 0, dalam * s); }
  /** Letak telapak tangan di dunia, sesudah semua sendi diatur. */
  telapak(n: 'L' | 'R', v: THREE.Vector3) { const b = this.tulang.get('siku' + n)!; b.updateWorldMatrix(true, false); return v.set(n === 'L' ? 0.028 : -0.028, -0.215, 0.04).applyMatrix4(b.matrixWorld); }
  /** Bentuk sandal kirinya, sama persis dengan yang di kaki. Alasnya 2 cm di bawah titik nol, ujungnya ke +z. */
  bentukSandal() {
    const m = this.asli.get('sandal')!, g = m.geometry as THREE.BufferGeometry & { userData: { utuh?: THREE.BufferAttribute; penuh: number } }, a = g.attributes, i = (g.userData.utuh ?? g.index!).array, pilih: number[] = [], warna = new THREE.Color(this.outfit.feet), krem = new THREE.Color();
    for (let n = 0; n < g.userData.penuh; n += 3) if (a.position.getX(i[n]) > 0) pilih.push(i[n], i[n + 1], i[n + 2]);
    const h = new THREE.BufferGeometry(); for (const k of ['position', 'normal'] as const) h.setAttribute(k, new THREE.BufferAttribute(new Float32Array(pilih.flatMap((v) => [a[k].getX(v), a[k].getY(v), a[k].getZ(v)])), 3));
    h.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pilih.flatMap((v) => { const w = krem.copy(KREM).lerp(warna, a.color.getW(v)); return [a.color.getX(v) * w.r, a.color.getY(v) * w.g, a.color.getZ(v) * w.b]; })), 3));
    h.computeBoundingBox(); const b = h.boundingBox!; return h.translate(-(b.min.x + b.max.x) / 2, -b.min.y - 0.02, -(b.min.z + b.max.z) / 2);
  }
  bungkuk(x: number) { this.j.dada.set(x); this.j.leher.set(-x * 0.5); }
  /** Sandal kirinya terlepas: hanya yang kanan yang digambar. */
  sandalSebelah(ya: boolean) {
    const m = this.asli.get('sandal')!, g = m.geometry as THREE.BufferGeometry & { userData: { utuh?: THREE.BufferAttribute; kanan?: THREE.BufferAttribute } }, u = g.userData;
    if (!u.utuh) { u.utuh = g.index!; const p = g.attributes.position, i = u.utuh.array; u.kanan = u.utuh.clone(); u.kanan.array.forEach((_, n) => { if (p.getX(i[n - (n % 3)]) > 0) u.kanan!.array[n] = i[0]; }); } // segitiga sisi kiri diciutkan jadi satu titik
    g.setIndex(ya ? u.kanan! : u.utuh);
  }
  /** Sandal atau sepatunya dilepas, misalnya di dalam rumah. */
  lepasAlas(ya: boolean) { this.asli.get('sandal')!.visible = !ya && !this.outfit.shoes; for (const t of this.tambahan) if (t.name === 'anak_sepatu') t.visible = !ya; }
  /** Buang tekstur dan bagian milik penampilan sekarang dari memori kartu grafis. */
  lepas() {
    for (const t of this.tambahan) { t.removeFromParent(); t.geometry.dispose(); t.skeleton.dispose(); }
    for (const b of [...this.buang, ...this.faces.values()]) b.dispose();
    this.tambahan = []; this.buang = []; this.faces.clear(); this.head.map = null;
  }
  /** Bagian yang ikut berayun: tas, rambut, dan ujung kain. */
  private lenturkan(nama: string, s: THREE.SkinnedMesh) { if (!lentur(nama)) return; beriBerat(s.geometry, nama === 'rambut' && s.geometry === this.asli.get('rambut')?.geometry ? 'jabrik' : nama); berayun(s.material as THREE.Material, this.ayun.nilai[nama === 'tas' ? 'tas' : 'kain']); }
  private bahan(p: Bahan) { const m = tepi(soft({ vertexColors: true, shadowSide: THREE.FrontSide, ...p })); this.buang.push(m); return m; }
  private siapkan(s: THREE.SkinnedMesh) { s.castShadow = s.receiveShadow = true; s.frustumCulled = false; s.layers.enable(LAYER_BAYANGAN); s.layers.mask |= this.root.layers.mask; /* layer ruangan ikut induknya */ const g = (s.geometry = s.geometry.clone()), i = g.index!.array.slice(), r = sambung(g, [i, ...TAHAP.map(([, e]) => indeksRingan(g, e, i, { warna: 8, batang: false })), ringkas(posisi(g), i, s.name === 'rambut' || s.name === 'kulit' ? 0.0025 : 0.01)]); g.userData.penuh = i.length; pasangVersi(s, { bayang: r.pop()!, rentang: r, jarak: TAHAP.map(([j]) => j) }, () => +(hemat.dekat < 1 && !hemat.adegan)); /* bentuk kasar membuat bercak bayangan di rambut dan betisnya sendiri */ }
  private pasang(g: THREE.BufferGeometry, p: Bahan | THREE.Material, bones: THREE.Bone[], inv: THREE.Matrix4[], nama = '') {
    const s = new THREE.SkinnedMesh(g, p instanceof THREE.Material ? p : this.bahan(p)); s.name = nama; this.body.add(s); s.updateWorldMatrix(true, false);
    s.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); this.siapkan(s); g.dispose(); this.tambahan.push(s); this.lenturkan(nama, s);
  }
  /** Bagian dari warga.glb. `utama` dan `kedua` untuk benda dua warna: campurannya ada di alfa warna titik. */
  private pinjam(nama: string, p: Bahan | THREE.Material, utama = '#fff', kedua = utama) {
    const m = bagianWarga(nama), a = m.geometry.attributes, g = new THREE.BufferGeometry(), n = a.position.count;
    for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(k, a[k]);
    g.setIndex(m.geometry.index);
    const uv = new Float32Array(n * 2), col = new Float32Array(n * 3), x = new THREE.Color(utama), y = new THREE.Color(kedua);
    for (let i = 0; i < n; i++) {
      if (a.uv) uv.set([a.uv.getX(i) * 2.5 - 0.5, a.uv.getY(i) * 2.5 - 0.5], i * 2); // lihat hemat.py
      const t = a.color.getW(i); col.set([a.color.getX(i) * (y.r + (x.r - y.r) * t), a.color.getY(i) * (y.g + (x.g - y.g) * t), a.color.getZ(i) * (y.b + (x.b - y.b) * t)], i * 3);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.pasang(g, p, m.skeleton.bones.map((b) => this.tulang.get(b.name.replace('2', ''))!), m.skeleton.boneInverses, nama);
  }
  private tempelan: THREE.Mesh[] = [];
  /** Plester di lutut dan siku, sesudah dari puskesmas. */
  plester(ya: boolean) {
    if (ya === this.tempelan.length > 0) return; for (const m of this.tempelan) { m.removeFromParent(); m.geometry.dispose(); } this.tempelan = []; if (!ya) return;
    for (const [tulang, x, y, z, miring] of [['lututL', 0, -0.062, 0.05, 0.5], ['sikuR', -0.016, -0.012, -0.044, -0.4]] as const) {
      const r = new Rakit(); for (const a of [-1, 1]) r.kotak(0.072, 0.022, 0.007, 0, 0, 0, 0xfaf3e6, [0, 0, a * 0.7]); r.kotak(0.024, 0.024, 0.009, 0, 0, 0, 0xe9b7a0, [0, 0, 0.7]);
      const m = new THREE.Mesh(r.jadi(), soft({ vertexColors: true })); m.position.set(x, y, z); m.rotation.z = miring; m.castShadow = false; m.layers.mask = this.asli.get('kulit')!.layers.mask; this.tulang.get(tulang)!.add(m); this.tempelan.push(m);
    }
  }
  /** Bentuk yang seluruhnya mengikuti kepala. */
  private diKepala(g: THREE.BufferGeometry, p: Bahan, nama = '') {
    const n = g.attributes.position.count, sk = this.asli.get('kepala')!.skeleton, i = sk.bones.findIndex((b) => b.name === 'leher');
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, k) => +(k % 4 === 0)), 4));
    if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    this.pasang(g, p, [sk.bones[i]], [sk.boneInverses[i]], nama);
  }
  private face(mood: Mood, closed: boolean, bibir: Bibir = 0) {
    const k = `${mood}${closed}${this.look}${bibir}`;
    if (!this.faces.has(k)) this.faces.set(k, drawFace(this.outfit, mood, closed ? 'tutup' : 'buka', this.look, mood === 'makan' ? 512 : 1024, bibir));
    return this.faces.get(k)!;
  }

  private wajah = new Map<string, THREE.Texture>();
  /** Wajah untuk cutscene, dipanggil setelah `update`. Gambarnya lebih kecil karena jumlahnya banyak. */
  ekspresi(mood: Mood, bibir: Bibir, lirik: -1 | 0 | 1, kedip: boolean) {
    const k = `${mood}${bibir}${kedip ? 'x' : lirik}`; if (!this.wajah.has(k)) this.wajah.set(k, drawFace(this.outfit, mood, kedip ? 'tutup' : 'buka', kedip ? 0 : lirik, 512, bibir));
    this.head.map = this.wajah.get(k)!;
  }
  usaiEkspresi() { this.head.map = this.face('biasa', false); for (const t of this.wajah.values()) t.dispose(); this.wajah.clear(); }

  update(dt: number, pose: Pose, speed = 0) {
    this.move(dt, pose, speed); const { t } = this;
    // wajah: kedip sebentar, melirik pelan saat diam
    const makan = this.suapan, mood = makan !== null ? 'makan' : this.mood ?? (pose === 'lari' || pose === 'sepeda' || pose === 'main' ? 'senang' : pose === 'udara' ? 'kaget' : 'biasa');
    const l = pose === 'diam' && makan === null ? [0, 0, 1, 0, -1][Math.floor(t / 1.7) % 5] : 0; this.look = l;
    const map = this.face(mood, t % 3.4 < 0.12 && !makan, makan ?? 0); if (this.head.map !== map) this.head.map = map;
  }
}

/** Warna kerudung yang cocok dengan bajunya. */
const KERUDUNG: Partial<Record<Aku['baju'], string>> = { mobil: '#f3e3d2', bintang: '#f6e4b8', nomor: '#e9eef7', garis: '#dfeccf', dino: '#cfe3b4', bunga: '#f0b7c4', hijau: '#cfe0c8' };

/** Rambut kribo: gumpalan bulat yang disebar rata di permukaan batok kepala. */
function ikal(batok: THREE.BufferGeometry) {
  const p = batok.attributes.position, N = batok.attributes.normal, pilih: number[] = [], jarak = new Float32Array(p.count).fill(9), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0, c = 0; i < 84; i++) { // titik berikutnya selalu yang terjauh dari semua yang sudah dipilih
    pilih.push(c); a.fromBufferAttribute(p, c); let jauh = -1;
    for (let k = 0; k < p.count; k++) { jarak[k] = Math.min(jarak[k], a.distanceTo(b.fromBufferAttribute(p, k))); if (jarak[k] > jauh) { jauh = jarak[k]; c = k; } }
  }
  return mergeGeometries(pilih.map((k, i) => {
    a.fromBufferAttribute(p, k); b.fromBufferAttribute(N, k);
    const r = 0.05 + 0.012 * ((i * 7) % 5) / 4, g = new THREE.SphereGeometry(r, 9, 7).translate(a.x + b.x * 0.012, a.y + b.y * 0.012, a.z + b.z * 0.012), n = g.attributes.position.count, w = new Float32Array(n * 3);
    // sela di antara gumpalan lebih gelap
    for (let v = 0; v < n; v++) { const q = g.attributes.normal, t = 0.66 + 0.34 * Math.max(0, q.getX(v) * b.x + q.getY(v) * b.y + q.getZ(v) * b.z) ** 0.8; w.fill(t, v * 3, v * 3 + 3); }
    g.setAttribute('color', new THREE.BufferAttribute(w, 3)); return g;
  }))!;
}
/** Ekor kuncir kuda: lengkung yang menggembung lalu meruncing, dengan alur seperti helaian. */
function ekor() {
  const jalur = new THREE.CatmullRomCurve3([[0, 1.18, -0.2], [0, 1.215, -0.27], [0, 1.18, -0.36], [0, 1.05, -0.405], [0, 0.9, -0.385], [0, 0.79, -0.35]].map((v) => new THREE.Vector3(...v))), N = 28, M = 24;
  const g = new THREE.TubeGeometry(jalur, N, 1, M), p = g.attributes.position, w = new Float32Array(p.count * 3), c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const t = i / N, r = 0.03 + 0.058 * Math.sin(Math.PI * Math.min(1, t * 0.95) ** 0.75), ujung = t > 0.82 ? Math.sqrt(Math.max(0, 1 - ((t - 0.82) / 0.18) ** 2)) : 1; jalur.getPointAt(t, c);
    for (let k = 0; k <= M; k++) { const n = i * (M + 1) + k, alur = Math.cos((k / M) * Math.PI * 16); v.fromBufferAttribute(p, n).sub(c).multiplyScalar(r * ujung * (1 + 0.07 * alur)).add(c); p.setXYZ(n, v.x, v.y, v.z); w.fill(0.86 + 0.14 * alur, n * 3, n * 3 + 3); }
  }
  g.setAttribute('color', new THREE.BufferAttribute(w, 3)); g.computeVertexNormals(); return g;
}
/** Kacamata bulat. Letaknya diukur dari permukaan wajah di depan mata. */
function kacamata(kepala: THREE.BufferGeometry) {
  const p = kepala.attributes.position; let z = 0; for (let i = 0; i < p.count; i++) if (Math.abs(Math.abs(p.getX(i)) - 0.096) < 0.07 && Math.abs(p.getY(i) - 1.005) < 0.07) z = Math.max(z, p.getZ(i));
  const batang = (a: THREE.Vector3, b: THREE.Vector3) => { const g = new THREE.CylinderGeometry(0.0055, 0.0055, a.distanceTo(b), 8), d = b.clone().sub(a).normalize(); return g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
  const V = (x: number, y: number, q: number) => new THREE.Vector3(x, y, q), depan = z + 0.012;
  /** Titik di sisi kepala pada kedalaman `q`, supaya gagangnya menempel. */
  const sisi = (s: number, q: number) => { let x = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - 1.02) < 0.02 && Math.abs(p.getZ(i) - q) < 0.02) x = Math.max(x, Math.abs(p.getX(i))); return V(s * (x + 0.004), 1.02, q); };
  return mergeGeometries([1, -1].flatMap((s) => [
    new THREE.TorusGeometry(0.074, 0.0065, 8, 30).rotateY(s * 0.16).translate(s * 0.098, 1.003, depan - 0.006),
    batang(V(s * 0.17, 1.02, depan - 0.018), sisi(s, depan - 0.09)), batang(sisi(s, depan - 0.09), sisi(s, depan - 0.17)),
  ]).concat(batang(V(-0.027, 1.01, depan + 0.004), V(0.027, 1.01, depan + 0.004))))!;
}
