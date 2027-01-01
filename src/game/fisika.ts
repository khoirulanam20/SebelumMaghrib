// Mesin fisika kecil (Rapier) hanya untuk benda lepas: sandal terbang, kelereng yang keluar garis, tazos, kerikil, barang yang dibuang.
// Dimuat saat pertama dibutuhkan. Selama belum siap atau gagal dimuat, `duniaLepas` mengembalikan null dan pemakainya memakai rumus gerak lamanya.
import * as THREE from 'three';
import type { RigidBody, World } from '@dimforge/rapier3d-compat';
import { colliderAktif, resolveCircle, type Collider } from '../world/collision';
import { walkHeight, type P2 } from '../world/layout';

type Mesin = typeof import('@dimforge/rapier3d-compat');
let mesin: Mesin | null = null, muat: Promise<void> | null = null;
/** Mulai memuat mesinnya. Aman dipanggil berkali-kali. */
export const siapkanFisika = () => (muat ??= import('@dimforge/rapier3d-compat').then(async (m) => { await m.init(); mesin = m; await panaskan(); }).catch((e) => console.warn('Fisika tidak dimuat, gerak lama dipakai', e)));
export const fisikaSiap = () => !!mesin;

/** Kode mesinnya diterjemahkan peramban saat pertama dipakai. Dicicil di sini, satu langkah tiap gambar, supaya tepukan atau tendangan pertama tidak tersendat. */
async function panaskan() {
  const d = duniaLepas(900, 0.05); if (!d) return; for (let i = 0; i < 4; i++) d.tambah({ bentuk: i % 2 ? { keping: [0.05, 0.011] } : { balok: new THREE.Vector3(0.05, 0.02, 0.1) }, di: new THREE.Vector3(0, 900.01 + i * 0.035, 0), laju: new THREE.Vector3(0.1 * i, 1, 0), pusing: new THREE.Vector3(5, 0, 0) });
  for (let i = 0; i < 70 && !d.mati; i++) { await new Promise((r) => setTimeout(r, 16)); d.langkah(H); } d.buang();
}

/** Langkah tetap (detik), dan paling banyak langkah dalam satu gambar. */
const H = 1 / 60, MAKS = 5;
/** Petak tanah: lebar selnya (m) dan banyak sel sesisi. Petaknya sejajar kisi dunia, jadi petak bertetangga menyambung. */
const SEL = 0.1, N = 16, L = SEL * N;
/** Dianggap berhenti kalau selama TENANG detik tidak pergi sejauh ini (m, radian), dan paling lama UMUR detik. Diukur dari letaknya, bukan lajunya, jadi getaran halus di tempat tidak dihitung bergerak. */
const GESER = 0.003, PUTAR = 0.05, TENANG = 0.25, UMUR = 7;
const Q = new THREE.Quaternion();

export type Bentuk = { bola: number } | { balok: THREE.Vector3; pusat?: THREE.Vector3 } | { keping: [jari: number, tebal: number] } | { titik: Float32Array };
export interface Spek { bentuk: Bentuk; di: THREE.Vector3; putar?: THREE.Quaternion; laju?: THREE.Vector3; pusing?: THREE.Vector3; /** Kelentingan 0 sampai 1. */ lenting?: number; gesek?: number; /** Hambatan menggeser dan berputar. */ hambat?: [number, number]; /** Digerakkan rumus lain: mendorong, tetapi tidak terdorong. */ diatur?: boolean }

/** Balok yang tepinya meruncing di tengah tebalnya, jadi benda pipih rebah dan tidak berdiri di sisinya. `b` = separuh ukurannya. */
function pipih(b: THREE.Vector3) {
  const u = b.toArray(), t = u.indexOf(Math.min(...u)), m = u[t] * 0.55, a: number[] = [];
  for (const lapis of [-1, 0, 1]) for (const i of [-1, 1]) for (const j of [-1, 1]) { const p = [0, 0, 0], k = lapis ? m : 0; p[t] = lapis * u[t]; p[(t + 1) % 3] = i * (u[(t + 1) % 3] - k); p[(t + 2) % 3] = j * (u[(t + 2) % 3] - k); a.push(...p); }
  return new Float32Array(a);
}

export class Lepas {
  private p0 = new THREE.Vector3(); private p1 = new THREE.Vector3(); private q0 = new THREE.Quaternion(); private q1 = new THREE.Quaternion(); private pa = new THREE.Vector3(); private qa = new THREE.Quaternion();
  /** Sudah berhenti. */ diam = false; /** Benturan terkeras sejak terakhir dibaca (m/detik). */ private keras = 0; private vy = 0; private umur = 0; private tenang = 0; private digeser = false;
  constructor(private d: DuniaLepas, readonly b: RigidBody, private r: number, readonly diatur: boolean, private gesek: number) { this.baca(); this.p0.copy(this.p1); this.q0.copy(this.q1); this.vy = b.linvel().y; }
  /** Mesinnya masih berjalan. false = lanjutkan dengan rumus lama. */
  get hidup() { return !this.d.mati; }
  get laju() { return this.b.linvel(); }
  benturan() { const k = this.keras; this.keras = 0; return k; }
  private baca() { const t = this.b.translation(), r = this.b.rotation(); this.p1.set(t.x, t.y, t.z); this.q1.set(r.x, r.y, r.z, r.w); }
  /** Letaknya di antara dua langkah terakhir, supaya tidak tersendat di layar cepat. */
  pasang(m: THREE.Object3D, k = this.d.sela) { m.position.lerpVectors(this.p0, this.p1, k); m.quaternion.slerpQuaternions(this.q0, this.q1, k); }
  /** Yang diatur rumus lain: letaknya sekarang. Pindah jauh = dipindahkan, tidak menyapu yang di jalan. */
  ke(x: number, y: number, z: number, padat: boolean) {
    const { b, p1 } = this; if (b.isEnabled() !== padat) b.setEnabled(padat); if (!padat) return;
    if (Math.hypot(x - p1.x, z - p1.z) > 0.4) { b.setTranslation({ x, y, z }, true); this.p1.set(x, y, z); } else b.setNextKinematicTranslation({ x, y, z });
  }
  /** Selama digeser turun tidak ada gesekan. Pencegah tembusnya juga dimatikan, karena menahan geseran pelan yang menempel; menyala lagi begitu jatuh. */
  private licin(ya: boolean) { this.digeser = ya; this.b.enableCcd(!ya); const c = this.b.collider(0); c.setFriction(ya ? 0 : this.gesek); c.setFrictionCombineRule(ya ? 1 : 0); }
  sebelum() { this.p0.copy(this.p1); this.q0.copy(this.q1); }
  sesudah() {
    const { b } = this; if (this.diatur) return this.baca(); if (this.diam) { if (b.isSleeping()) return; this.diam = false; this.umur = this.tenang = 0; } // tersenggol lagi
    const v = b.linvel(), t = b.translation(), g = this.d.tanah(t.x, t.z); this.keras = Math.max(this.keras, v.y - this.vy); this.vy = v.y; this.umur += H;
    if (!Number.isFinite(t.x + t.y + t.z)) throw new Error('letak benda lepas rusak');
    if (t.y < g - 0.01) { b.setTranslation({ x: t.x, y: g + this.r, z: t.z }, true); b.setLinvel({ x: v.x * 0.5, y: 0, z: v.z * 0.5 }, true); this.vy = 0; } // jaring pengaman: tidak pernah di bawah tanah
    this.baca(); const pelan = this.p1.distanceTo(this.pa) < GESER && this.q1.angleTo(this.qa) < PUTAR; if (!pelan) { this.pa.copy(this.p1); this.qa.copy(this.q1); } this.tenang = pelan || (this.umur > UMUR && Math.abs(v.y) < 0.2) || this.umur > UMUR + 2 ? this.tenang + H : 0;
    if (this.tenang > 0.1 && this.umur < UMUR && t.y - g > this.r + 0.06) { const u = this.d.turun(t.x, t.y, t.z); if (u) { b.setLinvel({ x: u.x * 0.8, y: 0.2, z: u.z * 0.8 }, true); this.tenang = 0; this.licin(true); } } // tersangkut di atas bangku atau pagar: tergelincir turun
    if (this.digeser && v.y < -1) this.licin(false);
    if (this.tenang > TENANG) { b.setLinvel({ x: 0, y: 0, z: 0 }, false); b.setAngvel({ x: 0, y: 0, z: 0 }, false); b.sleep(); this.diam = true; }
    this.baca();
  }
}

/** Satu dunia kecil milik satu pemakai. Hanya dihitung selama ada yang bergerak. */
export class DuniaLepas {
  private w: World; private isi: Lepas[] = []; private petak = new Set<string>(); private padat = new Set<Collider>(); private sisa = 0; private datar: unknown = null; mati = false; /** Bagian langkah yang sudah lewat, 0 sampai 1. */ sela = 1;
  /** `kecil` = ukuran benda (m) kalau jauh lebih kecil dari sandal, supaya tumbukannya teliti. */
  readonly tanah: (x: number, z: number) => number;
  constructor(private m: Mesin, alas: number | ((x: number, z: number) => number), kecil: number) {
    this.tanah = typeof alas === 'number' ? () => alas : alas; this.w = new m.World({ x: 0, y: -9.8, z: 0 }); this.w.timestep = H; this.w.lengthUnit = kecil;
    if (typeof alas === 'number') this.datar = this.w.createCollider(new m.ColliderDesc(new m.HalfSpace({ x: 0, y: 1, z: 0 })).setTranslation(0, alas, 0).setFriction(0.8).setRestitution(0.3)); // lantai rata: lebih murah dan lebih teliti daripada petak tanah
  }
  tambah(s: Spek): Lepas {
    const { m, w } = this, d = (s.diatur ? m.RigidBodyDesc.kinematicPositionBased() : m.RigidBodyDesc.dynamic()).setTranslation(s.di.x, s.di.y, s.di.z).setCcdEnabled(!s.diatur), [a, p] = s.hambat ?? [0.1, 0.6]; d.setLinearDamping(a).setAngularDamping(p);
    if (s.putar) d.setRotation(s.putar); if (s.laju) d.setLinvel(s.laju.x, s.laju.y, s.laju.z); if (s.pusing) d.setAngvel(s.pusing);
    const q = s.bentuk, C = m.ColliderDesc; let c, r: number;
    if ('bola' in q) { c = C.ball(q.bola); r = q.bola; }
    else if ('balok' in q) { c = C.convexHull(pipih(q.balok))!; r = Math.min(q.balok.x, q.balok.y, q.balok.z); if (q.pusat) c.setTranslation(q.pusat.x, q.pusat.y, q.pusat.z); }
    else if ('keping' in q) { c = C.cylinder(q.keping[1] / 2, q.keping[0]); r = q.keping[1] / 2; }
    else { c = C.convexHull(q.titik) ?? C.ball(0.02); r = 0.02; }
    const b = w.createRigidBody(d); w.createCollider(c.setRestitution(s.lenting ?? 0.25).setFriction(s.gesek ?? 0.6), b); const o = new Lepas(this, b, r, !!s.diatur, s.gesek ?? 0.6); this.isi.push(o); return o;
  }
  get bergerak() { return !this.mati && this.isi.some((q) => !q.diam && !q.diatur); }
  /** Panggil tiap gambar. Tidak menghitung apa-apa kalau semuanya diam, kecuali `paksa`: ada benda yang diatur rumus lain sedang lewat. */
  langkah(dt: number, paksa = false) {
    if (this.mati || !(paksa || this.bergerak)) { this.sisa = 0; this.sela = 1; return; }
    this.sisa = Math.min(this.sisa + dt, H * MAKS); while (this.sisa >= H && !this.mati) { this.sisa -= H; this.sekali(); } this.sela = this.sisa / H;
  }
  /** Hitung `n` langkah sekaligus. Hasilnya letak dan putaran tiap benda di tiap langkah: 7 angka per benda. */
  rekam(n: number) { const k = this.isi.length, a = new Float32Array((n + 1) * k * 7), o = new THREE.Object3D(), catat = (i: number) => this.isi.forEach((q, j) => { q.pasang(o, 1); o.position.toArray(a, (i * k + j) * 7); o.quaternion.toArray(a, (i * k + j) * 7 + 3); }); catat(0); for (let i = 1; i <= n; i++) { this.sekali(); catat(i); } return this.mati ? null : a; }
  private sekali() {
    try { for (const q of this.isi) { q.sebelum(); if (!q.diam && !q.diatur) { const t = q.b.translation(); this.siapkan(t.x, t.z); } } this.w.step(); for (const q of this.isi) q.sesudah(); }
    catch (e) { console.warn('Fisika berhenti, gerak lama dipakai', e); this.mati = true; mesin = null; }
  }
  /** Tanah dan penabrak di sekitar titik ini, dibuat sekali tiap petak. */
  private siapkan(x: number, z: number) {
    const i0 = Math.floor((x - 0.45) / L), i1 = Math.floor((x + 0.45) / L), j0 = Math.floor((z - 0.45) / L), j1 = Math.floor((z + 0.45) / L);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const kunci = `${i},${j}`; if (this.petak.has(kunci)) continue; this.petak.add(kunci); const { m, w } = this, h = new Float32Array((N + 1) ** 2), cx = (i + 0.5) * L, cz = (j + 0.5) * L, C = m.ColliderDesc;
      if (!this.datar) { for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) h[a * (N + 1) + b] = this.tanah(i * L + a * SEL, j * L + b * SEL);
      w.createCollider(C.heightfield(N, N, h, { x: L, y: 1, z: L }).setTranslation(cx, 0, cz).setFriction(0.8).setRestitution(0.3)); }
      for (const c of colliderAktif()) {
        const jauh = c.hw + c.hd + L; if (c.y0 > 1.2 || this.padat.has(c) || Math.abs(c.x - cx) > jauh || Math.abs(c.z - cz) > jauh) continue; this.padat.add(c);
        const bawah = c.y0 > 0.1 ? c.y0 : Math.min(c.y0, c.h) - 1, t = (c.h - bawah) / 2; if (t > 0.01 && c.hw > 0 && c.hd > 0) w.createCollider(C.cuboid(c.hw, t, c.hd).setTranslation(c.x, bawah + t, c.z).setRotation(Q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, c.rot)).setFriction(0.3).setRestitution(c.jaring ? 0.05 : 0.3));
      }
    }
  }
  /** Arah terdekat untuk turun dari penabrak yang diduduki; null = tidak di atas apa-apa, atau tidak ada sisi yang kosong. */
  turun(x: number, y: number, z: number): P2 | null {
    let arah: P2 | null = null, best = Infinity;
    for (const c of this.padat) {
      const dx = x - c.x, dz = z - c.z, s = Math.sin(c.rot), k = Math.cos(c.rot), a = k * dx - s * dz, b = s * dx + k * dz; if (y < c.h - 0.05 || y > c.h + 0.3 || Math.abs(a) > c.hw + 0.1 || Math.abs(b) > c.hd + 0.1) continue;
      for (const [u, v, l] of [[1, 0, c.hw - a], [-1, 0, c.hw + a], [0, 1, c.hd - b], [0, -1, c.hd + b]]) { const ux = k * u + s * v, uz = -s * u + k * v, g = l + 0.2; if (l < best && !resolveCircle({ x: x + ux * g, z: z + uz * g }, 0.1)) { best = l; arah = { x: ux, z: uz }; } }
    }
    return arah;
  }
  buang() { if (!this.mati) this.w.free(); this.mati = true; this.isi.length = 0; }
}
/** Dunia baru, atau null kalau mesinnya belum siap. `alas` = tinggi tanahnya, atau satu angka kalau rata. */
export const duniaLepas = (alas: number | ((x: number, z: number) => number) = walkHeight, kecil = 1) => (mesin ? new DuniaLepas(mesin, alas, kecil) : null);
