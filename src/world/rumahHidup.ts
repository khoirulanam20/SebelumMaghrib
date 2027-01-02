import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { material } from '../core/assets';
import { nightMat, soft, softFrom } from '../core/materials';
import { benda, type Benda, type Letak } from '../render/kumpulan';
import { colliders, type Collider } from './collision';
import { lukisanRuang } from './isiRumah';
import { HOUSES, TEMPAT } from './layout';

// Pintu rumah yang bisa terbuka, lampu tiap rumah, dan warung Mbah yang bisa ditutup.
// Daun pintu dilepas dari model rumahnya, lalu dipasang lagi sebagai benda sendiri di BatchedMesh yang sama. Jadi bentuk dan warnanya persis, dan perintah gambarnya tidak bertambah.

interface Pintu { daun: Letak[]; rumah: THREE.Matrix4; cx: number; h: number; /** 0 tertutup, 1 terbuka. */ k: number; tahan: number; /** Bukaannya dipegang adegan Farel lewat pintu; null = bergerak sendiri. */ pegang: number | null; lubang: THREE.Mesh | null }
interface Lampu { kaca: Letak[]; k: number; tuju: number }

const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const M = new THREE.Matrix4(), R = new THREE.Matrix4(), C = new THREE.Color(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), SATU = new THREE.Vector3(1, 1, 1);

// ---------- pintu ----------
/** Ukuran pintu depan di model (tools/blender): lantai teras, muka dinding, setengah lebar daun, sudut buka, lama gerak, dan lama terbuka. */
export const PINTU = { y: 0.3, z: 1.2, a: 0.46, sudut: 1.42, gerak: 0.75, tahan: 2 };
const ukuran = (nama: string) => (nama === 'rumah_c' ? { cx: 0.75, h: 1.95 } : { cx: 0, h: 2.05 });

/** Segitiga daun pintu di sebuah geometri rumah, menurut letaknya. */
function cariDaun(g: THREE.BufferGeometry, cx: number, h: number) {
  const p = g.attributes.position, idx = g.index!, ada = new Uint8Array(p.count), out: number[] = [];
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) - PINTU.y, z = p.getZ(i) - PINTU.z; ada[i] = +(Math.abs(p.getX(i) - cx) < PINTU.a + 0.002 && y > 0.03 && y < h + 0.003 && z > 0.007 && z < 0.13); }
  for (let i = 0; i < idx.count; i += 3) if (ada[idx.getX(i)] && ada[idx.getX(i + 1)] && ada[idx.getX(i + 2)]) out.push(i);
  return out;
}
/** Geometri dari sebagian segitiga saja. */
export function petik(g: THREE.BufferGeometry, tiga: number[]) {
  const baru = new Map<number, number>(), idx: number[] = [], out = new THREE.BufferGeometry();
  for (const t of tiga) for (let k = 0; k < 3; k++) { const v = g.index!.getX(t + k); if (!baru.has(v)) baru.set(v, baru.size); idx.push(baru.get(v)!); }
  for (const [nama, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
    const n = a.itemSize, isi = new (a.array.constructor as new (n: number) => THREE.TypedArray)(baru.size * n); for (const [v, i] of baru) for (let k = 0; k < n; k++) isi[i * n + k] = a.array[v * n + k];
    out.setAttribute(nama, new THREE.BufferAttribute(isi, n, a.normalized));
  }
  out.setIndex(idx); return out;
}
/** Lepas daun pintu dari semua rumah (juga rumah di kecamatan, karena bentuknya dipakai bersama). */
function lepasDaun(rumah: Benda[]) {
  interface Daun { geo: THREE.BufferGeometry; pakai: { b: Benda; v: 'dekat' | 'jauh'; m: THREE.Matrix4; warna?: THREE.Color; asal: number }[] }
  const per = new Map<THREE.BatchedMesh, Map<number, Daun | null>>(), hasil = new Map<Benda, Letak[]>();
  for (const b of rumah) for (const v of ['dekat', 'jauh'] as const) for (const [mesh, inst, versi] of b.letak[v]) {
    if (mesh.material === nightMat) continue;
    if (!per.has(mesh)) per.set(mesh, new Map());
    const id = mesh.getGeometryIdAt(inst), isi = per.get(mesh)!, p = b[v].find((q) => q.mat === mesh.material)!;
    if (!isi.has(id)) {
      const { cx, h } = ukuran(b.nama), tiga = cariDaun(p.geo, cx, h);
      // segitiga daunnya di model dibuat gepeng, jadi tidak tergambar. Begitu juga di versi-versi ringannya
      const bentuk = mesh.userData.bentuk as Map<number, THREE.BufferGeometry>, idx = mesh.geometry.index!;
      if (tiga.length) for (const n of new Set(versi)) { const awal = mesh.getGeometryRangeAt(n)!.indexStart; for (const t of n === id ? tiga : cariDaun(bentuk.get(n)!, cx, h)) for (let k = 1; k < 3; k++) idx.setX(awal + t + k, idx.getX(awal + t)); idx.needsUpdate = true; }
      isi.set(id, tiga.length ? { geo: petik(p.geo, tiga), pakai: [] } : null);
    }
    isi.get(id)?.pakai.push({ b, v, m: p.m, warna: p.warna, asal: inst });
  }
  for (const [mesh, isi] of per) {
    const daun = [...isi.values()].filter((d) => !!d), pos = mesh.geometry.attributes.position.count, idx = mesh.geometry.index!.count; if (!daun.length) continue;
    mesh.setInstanceCount(mesh.maxInstanceCount + daun.reduce((n, d) => n + d.pakai.length, 0));
    mesh.setGeometrySize(pos + daun.reduce((n, d) => n + d.geo.attributes.position.count, 0), idx + daun.reduce((n, d) => n + d.geo.index!.count, 0));
    for (const d of daun) {
      const id = mesh.addGeometry(d.geo);
      for (const { b, v, m, warna, asal } of d.pakai) {
        const i = mesh.addInstance(id), l: Letak = [mesh, i, [id], m]; mesh.setMatrixAt(i, m); if (warna) mesh.setColorAt(i, warna); mesh.setVisibleAt(i, mesh.getVisibleAt(asal));
        b.letak[v].push(l); if (!hasil.has(b)) hasil.set(b, []); hasil.get(b)!.push(l);
      }
    }
  }
  return hasil;
}
/** Bidang lukisan isi rumah (isiRumah.ts), dari lantai sampai ambang atas. */
const bentukLubang = () => new THREE.PlaneGeometry(0.91, 1).translate(0, 0.5, 0);
const SIANG = new THREE.Color(0.62, 0.58, 0.55), GELAP = new THREE.Color(0.05, 0.05, 0.075), HANGAT = new THREE.Color(1.5, 1.2, 0.8);

// ---------- warung ----------
/** Bukaan di atas meja warung, dalam koordinat bangunannya. `u0` sampai `u1` ditutup papan, sisanya (jalan keluar masuk) ditutup daun pintu. */
const W = { u0: -2.65, u1: 1.235, y0: 1.106, y1: 2.545, v: 1.295, papan: 11, lama: 2.3 }, LEBAR = (W.u1 - W.u0) / W.papan;
type Kotak = [w: number, h: number, d: number, x: number, y: number, z: number, warna: number];
/** Balok kayu bertekstur, seratnya mengikuti sisi terpanjang. Satu mesh untuk semua balok yang diam bersama. */
function kayu(isi: Kotak[]) {
  return mergeGeometries(isi.map(([w, h, d, x, y, z, c], n) => {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, a = new Float32Array(p.count * 3); C.set(c);
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), [s, t] = Math.abs(nor.getX(i)) > 0.5 ? [Z, Y] : Math.abs(nor.getY(i)) > 0.5 ? [Z, X] : [X, Y], tegak = h >= w;
      uv.setXY(i, (tegak ? t : s) / 1.1 + n * 0.37, (tegak ? s : t) / 1.1 + n * 0.21); C.toArray(a, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g.translate(x, y, z);
  }))!;
}

/** Pintu rumah yang bisa terbuka, lampu tiap rumah, dan papan penutup warung Mbah. */
export class RumahHidup {
  private pintu: Pintu[] = []; private lampuRumah: Lampu[] = []; private gerak: number[] = []; private kolam: THREE.Mesh[] = []; private bentuk: THREE.BufferGeometry | null = null;
  private g = new THREE.Group(); private papan: THREE.InstancedMesh; private daun: THREE.Mesh; private palang: THREE.Mesh; private gembok: THREE.Mesh; private lampuWarung: Letak[] = [];
  /** 0 = warung buka, 1 = tertutup rapat. */ private k = 0; private tuju = 0;

  constructor(private scene: THREE.Scene) {
    const rumah = benda.filter((b) => /^rumah(_[abc]2?)?$/.test(b.nama)), daun = lepasDaun(rumah);
    const kaca = (b?: Benda) => (b ? [...b.letak.dekat, ...b.letak.jauh].filter(([m]) => m.material === nightMat) : []);
    for (const h of HOUSES) {
      const b = rumah.find((q) => Math.hypot(q.x - h.x, q.z - h.z) < 0.01);
      this.pintu.push({ daun: (b && daun.get(b)) ?? [], rumah: b?.dekat[0].m ?? new THREE.Matrix4(), ...ukuran(h.kind), k: 0, tahan: 0, pegang: null, lubang: null }); this.lampuRumah.push({ kaca: kaca(b), k: 1, tuju: 1 });
    }
    this.lampuWarung = kaca(benda.find((b) => b.nama === 'warung'));

    const T = TEMPAT.warung, mat = softFrom(material('kayu'), true), H = W.y1 - W.y0, g = this.g; g.position.set(T.x, 0, T.z); g.rotation.y = T.rot; scene.add(g);
    const pasang = <M extends THREE.Mesh>(m: M) => { m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    // yang selalu ada: rel atas, tiang kiri tempat papan merapat, lis tiang kanan, dan kaki di kedua ujung meja
    pasang(new THREE.Mesh(kayu([[5.4, 0.1, 0.245, 0, 2.6, 1.2225, 0xc8b8a8], [0.075, H + 0.04, 0.11, -2.665, (W.y0 + W.y1) / 2, 1.215, 0xc8b8a8], [0.05, 2.36, 0.03, 2.62, 1.37, 1.152, 0xc8b8a8], [1.42, 0.1, 0.03, 1.9, 2.51, 1.155, 0xc8b8a8], [0.066, 0.85, 0.09, 1.132, 0.617, 1.1, 0xc8b8a8], [0.06, 0.85, 0.05, -2.62, 0.617, 1.12, 0xc8b8a8]]), mat));
    this.papan = pasang(new THREE.InstancedMesh(kayu([[LEBAR - 0.012, H, 0.02, 0, 0, 0.002, 0xffffff], [LEBAR + 0.02, H - 0.002, 0.006, 0, 0, -0.011, 0x3c302a]]), mat, W.papan)); this.papan.frustumCulled = false;
    for (let i = 0; i < W.papan; i++) this.papan.setColorAt(i, C.setScalar(0.86 + ((i * 7) % 5) * 0.085));
    // daun pintu di jalan keluar masuk, engselnya di kanan dan membuka ke dalam. Bilah tebal di ujungnya menutup sela ke papan
    const L = 1.44, y = 2.3, isi: Kotak[] = [[0.076, y, 0.143, -L + 0.038, y / 2, 0.0715, 0xc8b8a8]]; for (let i = 0; i < 4; i++) isi.push([L / 4 - 0.006, y, 0.026, -L + ((i + 0.5) * L) / 4, y / 2, -0.018, [0xffffff, 0xeadfd4, 0xf6efe6, 0xe2d6ca][i]]);
    isi.push([L, y, 0.006, -L / 2, y / 2, -0.033, 0x5a4a40]); for (const t of [0.3, 1.15, 2]) isi.push([L - 0.05, 0.09, 0.02, -L / 2 + 0.02, t, 0.004, 0xc8b8a8]);
    this.daun = pasang(new THREE.Mesh(kayu(isi), mat)); this.daun.position.set(2.605, 0.19, 1.135);
    // palang dan gemboknya. Selama warung buka, palangnya tergantung di muka meja
    this.palang = pasang(new THREE.Mesh(kayu([[3.5, 0.095, 0.036, 0, 0, 0, 0xe6d8c8], ...[-1.45, 0, 1.45].map((x): Kotak => [0.05, 0.12, 0.012, x, 0, 0.022, 0x4c4a4c])]), mat));
    const cat = (q: THREE.BufferGeometry, c: number) => { const a = new Float32Array(q.attributes.position.count * 3); C.set(c); for (let i = 0; i < a.length; i += 3) C.toArray(a, i); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
    this.gembok = pasang(new THREE.Mesh(mergeGeometries([cat(new THREE.BoxGeometry(0.1, 0.05, 0.008).translate(0, 0.035, 0), 0x8d9095), cat(new THREE.BoxGeometry(0.085, 0.07, 0.03).translate(0, -0.055, 0.014), 0xe0ad3c), cat(new THREE.TorusGeometry(0.027, 0.007, 6, 12, Math.PI).translate(0, -0.02, 0.014), 0xc4c8cc)])!, soft({ vertexColors: true }))); this.gembok.position.set(1.62, 0, 0.026); this.palang.add(this.gembok); this.susunWarung();
  }

  /** Pintu rumah ke-`i` di HOUSES terbuka sebentar, lalu menutup sendiri. */
  buka(i: number) { const p = this.pintu[i]; if (!p?.daun.length) return; p.tahan = PINTU.tahan; if (!this.gerak.includes(i)) this.gerak.push(i); }
  /** Bukaan pintu rumah ke-`i` dipegang dari luar; null = dilepas dan langsung tertutup. */
  atur(i: number, k: number | null) { const p = this.pintu[i]; if (!p?.daun.length) return; p.pegang = k; p.k = k ?? 0; p.tahan = 0; if (!this.gerak.includes(i)) this.gerak.push(i); this.gerakPintu(i, 0, this.malam); }
  /** Dilepas dari keadaannya sekarang, lalu menutup sendiri. */
  tutup(i: number) { const p = this.pintu[i]; if (p) { p.pegang = null; p.tahan = 0; } }
  private malam = 0;
  /** Pintunya sudah terbuka lebar. */
  terbuka(i: number) { return (this.pintu[i]?.k ?? 0) > 0.9; }
  /** Pintu yang sedang tidak tertutup rapat. */ get bergerak(): readonly number[] { return this.gerak; }
  /** Pintu yang ada orangnya di jalur daunnya: false = jangan menutup dulu, true = daunnya berhenti di tempat. Diisi game.ts tiap frame. */ readonly halang = new Map<number, boolean>();
  /** Semua pintu langsung tertutup: layarnya sedang gelap. */
  rapat() { for (const i of this.gerak) { this.pintu[i].k = 0; this.pintu[i].tahan = 0; this.pintu[i].pegang = null; } }
  /** Lampu rumah ke-`i` di HOUSES. Tanpa pernah dipanggil, lampunya menyala. */
  lampu(i: number, nyala: boolean) { const l = this.lampuRumah[i]; if (l) l.tuju = +nyala; }
  /** Warung Mbah tertutup papan. `langsung` = tanpa gerakan. */
  warung(tutup: boolean, langsung = false) { this.tuju = +tutup; if (langsung && this.k !== this.tuju) { this.k = this.tuju; this.susunWarung(); } }

  /** `malam` 0 sampai 1. */
  update(dt: number, malam: number, mata: THREE.Vector3) {
    this.malam = malam; for (let n = this.gerak.length - 1; n >= 0; n--) if (!this.gerakPintu(this.gerak[n], dt, malam)) this.gerak.splice(n, 1);
    for (const l of this.lampuRumah) if (l.k !== l.tuju) { l.k = THREE.MathUtils.clamp(l.k + Math.sign(l.tuju - l.k) * dt * 2, 0, 1); C.setScalar(halus(l.k)); for (const [m, i] of l.kaca) m.setColorAt(i, C); }
    this.g.visible = Math.hypot(mata.x - this.g.position.x, mata.z - this.g.position.z) < 110;
    if (this.k !== this.tuju) { this.k = THREE.MathUtils.clamp(this.k + (Math.sign(this.tuju - this.k) * dt) / W.lama, 0, 1); this.susunWarung(); }
  }

  /** false = sudah tertutup lagi. */
  private gerakPintu(i: number, dt: number, malam: number) {
    const p = this.pintu[i], h = this.halang.get(i); if (h === false && p.k > 0) p.tahan = Math.max(p.tahan, 0.4);
    const arah = h ? 0 : p.tahan > 0 ? 1 : -1; p.k = p.pegang ?? THREE.MathUtils.clamp(p.k + (arah * dt) / PINTU.gerak, 0, 1); if (p.k === 1 && !h) p.tahan -= dt;
    // engsel di tepi kanan, di muka kusennya, supaya daunnya tidak menembus kusen
    const x = p.cx + PINTU.a - 0.008, z = PINTU.z + 0.068; M.copy(p.rumah);
    if (p.k > 0) M.multiply(R.makeRotationY(halus(p.k) * PINTU.sudut).setPosition(x, 0, z)).multiply(R.makeTranslation(-x, 0, -z));
    for (const [m, n] of p.daun) m.setMatrixAt(n, M);
    if (p.k > 0 && !p.lubang) {
      const l = this.kolam.pop() ?? new THREE.Mesh((this.bentuk ??= bentukLubang()), new THREE.MeshBasicMaterial({ map: lukisanRuang() })); p.lubang = l; l.scale.y = p.h;
      l.position.set(p.cx, PINTU.y, PINTU.z + 0.004).applyMatrix4(p.rumah); l.quaternion.setFromRotationMatrix(p.rumah); l.visible = true; if (!l.parent) this.scene.add(l);
    }
    if (p.lubang) { (p.lubang.material as THREE.MeshBasicMaterial).color.copy(GELAP).lerp(HANGAT, this.lampuRumah[i].k).lerp(SIANG, 1 - malam); if (p.k === 0) { p.lubang.visible = false; this.kolam.push(p.lubang); p.lubang = null; } }
    return p.k > 0 || p.tahan > 0 || p.pegang !== null;
  }

  private balok: Collider | null = null;
  /** Papan yang bersandar di samping warung tidak bisa ditembus. Begitu mulai dipasang, tempatnya kosong lagi. */
  private padatPapan() {
    if (!this.balok) { const o = new THREE.Vector3(-2.93, 0, 0.41).applyMatrix4((this.g.updateMatrixWorld(true), this.g.matrixWorld)); this.balok = { x: o.x, z: o.z, hw: 0.11, hd: 0.42, rot: this.g.rotation.y, h: 2, y0: 0 }; }
    const i = colliders.indexOf(this.balok), ada = this.k < 0.4; if (ada && i < 0) colliders.push(this.balok); else if (!ada && i >= 0) colliders.splice(i, 1);
  }
  /** Letakkan papan, daun pintu, dan palang menurut `k`. Papannya bersandar di samping kiri warung, lalu masuk ke relnya satu per satu, mulai dari yang paling kanan. */
  private susunWarung() {
    this.padatPapan();
    const k = this.k, n = W.papan, H = W.y1 - W.y0;
    for (let i = 0; i < n; i++) {
      const t = THREE.MathUtils.clamp((k * 1.18 - (n - 1 - i) * 0.055) / 0.42, 0, 1), a = halus(t / 0.34), b = halus((t - 0.28) / 0.6), c = halus((t - 0.86) / 0.14), kolom = i % 2, lapis = i >> 1;
      const u = W.u0 + (i + 0.5) * LEBAR, y0 = 0.19 + H / 2, y1 = (W.y0 + W.y1) / 2, miring = 0.05 * (1 - a);
      P.set(-2.86 - lapis * 0.037, y0, 0.62 - kolom * 0.42); P.x = THREE.MathUtils.lerp(THREE.MathUtils.lerp(P.x, -3.05, a), u, b); P.y = THREE.MathUtils.lerp(y0, y1 + 0.004, a) - c * 0.004; P.z = THREE.MathUtils.lerp(THREE.MathUtils.lerp(P.z, 1.42, a), W.v + (i % 2) * 0.006, c);
      this.papan.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(-miring, -(Math.PI / 2) * (1 - halus(a * 0.45 + b * 1.6)), 0, 'YXZ')), SATU));
    }
    this.papan.instanceMatrix.needsUpdate = true;
    this.daun.rotation.y = (-Math.PI / 2) * (1 - halus((k - 0.35) / 0.4));
    const e = halus((k - 0.8) / 0.2), maju = Math.sin(e * Math.PI) * 0.14; this.palang.position.set(-0.62, THREE.MathUtils.lerp(0.86, 1.86, e), THREE.MathUtils.lerp(1.2, 1.336, e) + maju); this.gembok.visible = k > 0.98;
    C.setScalar(1 - halus(k * 1.3)); for (const [m, i] of this.lampuWarung) m.setColorAt(i, C);
  }
}
