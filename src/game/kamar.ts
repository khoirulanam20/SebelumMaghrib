import * as THREE from 'three';
import { soft } from '../core/materials';
import type { Player } from '../actors/player';
import { walkHeight } from '../world/layout';
import { DENAH, KASUR, LAYER_BAYANGAN_RUANG, LAYER_RUANG, titikRuang } from '../world/ruang';
import { BANGKIT, KASUR_ATAS, SELIMUT, tarikan, tasDi } from './lakonHari2';
import { berdiri, duduk, naikDuduk } from './mainan';
import { REBAH } from './gantiHari';

// Farel bangun tidur: terbaring di bawah selimut, menariknya sampai kepala, duduk di tepi kasur, lalu berdiri dan memakai tasnya.
const ROT = DENAH.rumah.tapak.rot, halus = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const LEBAR = 0.94, PANJANG = 1.16, TIDUR = titikRuang('rumah', [SELIMUT.u, -1.56]), TEPI = titikRuang('rumah', [-2.41, -2.0]), TURUN = titikRuang('rumah', [-2.41 + 0.17, -2.0]);

const BARING = new THREE.Quaternion(), POROS = new THREE.Vector3(), d0 = (s: number, y: number) => 0.39 + (y + 0.03 - 0.39) * s;

export class Kamar {
  private kain: THREE.Mesh<THREE.PlaneGeometry, THREE.Material>; private asal: Float32Array; private t = 0; private tarik = -1; /** Detik sejak mulai duduk. */ private dudukT = -1; /** Selimutnya masih di kaki, sampai ditarik Mbah. */ private menunggu = -1; /** Detik sejak mulai turun dari kasur. */ private turunT = -1; private ransel: THREE.Mesh | null = null;
  /** Selimut yang ditinggal berantakan, sampai Farel tidur lagi. */ private static sisa: THREE.Mesh<THREE.PlaneGeometry, THREE.Material> | null = null;
  static rapikan() { const k = Kamar.sisa; if (!k) return; Kamar.sisa = null; k.removeFromParent(); k.geometry.dispose(); k.material.dispose(); }
  constructor(scene: THREE.Scene, private p: Player) {
    Kamar.rapikan(); const g = new THREE.PlaneGeometry(LEBAR, PANJANG, 26, 30).rotateX(-Math.PI / 2), a = g.attributes.position, c = new Float32Array(a.count * 3), biru = new THREE.Color(0x4f78a8), tua = new THREE.Color(0x2f4d78), muda = new THREE.Color(0xe9dcc0), w = new THREE.Color();
    for (let i = 0; i < a.count; i++) { const x = Math.round((a.getX(i) / LEBAR + 0.5) * 26), z = Math.round((a.getZ(i) / PANJANG + 0.5) * 30); w.copy(biru); if (x % 6 < 2) w.lerp(tua, 0.55); if (z % 6 < 2) w.lerp(tua, 0.55); if (x % 6 === 4 || z % 6 === 4) w.lerp(muda, 0.45); w.toArray(c, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.asal = (a.array as Float32Array).slice();
    this.kain = new THREE.Mesh(g, soft({ vertexColors: true, side: THREE.DoubleSide })); this.kain.castShadow = this.kain.receiveShadow = true; this.kain.layers.set(LAYER_RUANG); this.kain.layers.enable(LAYER_BAYANGAN_RUANG); this.kain.rotation.y = ROT; scene.add(this.kain);
    const t = p.char.root.getObjectByName('tas'); if (t instanceof THREE.Mesh && t.visible) { this.ransel = new THREE.Mesh(t.geometry, t.material); this.ransel.castShadow = true; this.ransel.layers.set(LAYER_RUANG); this.ransel.layers.enable(LAYER_BAYANGAN_RUANG); this.ransel.scale.copy(p.char.root.scale); this.ransel.rotation.y = ROT + Math.PI; scene.add(this.ransel); this.ayunTas(0); }
    this.tas(false); p.teleport(KASUR.x, KASUR.z); p.kendali = (dt) => this.gerak(dt); this.gerak(0);
  }
  /** Tasnya ditaruh dulu selama tidur. */
  private tas(v: boolean) { if (this.ransel) { this.p.char.tasPunggung(v); this.ransel.visible = !v; } }
  private ayunTas(t: number) { const [u, y, v] = tasDi(t), o = titikRuang('rumah', [-2.05 + u, -1.75 + v]); this.ransel?.position.set(o.x, walkHeight(KASUR.x, KASUR.z) + y, o.z); }
  tarikSelimut() { this.tarik = 0; }
  /** Mbah menyelimuti Farel: kainnya naik dari kaki sampai dada (lihat lakonTidur.ts). */
  selimuti() { this.menunggu = 0; this.lipat(0); }
  bangkit() { this.dudukT = 0; }
  /** Detik sejak duduk di tepi kasur sebelum tidur: kebalikan dari `bangkit`. */ private rebahT = -1;
  rebah() { this.rebahT = 0; this.gerak(0); }
  /** `malam` = cuma sebentar: tasnya tetap di lantai, dan kamarnya tetap ada sampai Farel tidur lagi. */
  turun(malam = false) { this.malam = malam; this.turunT = 0; this.p.char.sambungkan = true; }
  malam = false;
  /** Farel sudah berdiri dan berjalan sendiri; selimut dan tasnya ditinggal. */
  lepasMalam() { const p = this.p; this.malam = true; this.lipat(0, 1); p.kendali = null; p.char.dudukan = null; p.pos.set(KASUR.x, walkHeight(KASUR.x, KASUR.z), KASUR.z); p.yaw = ROT + Math.PI; p.speed = 0; p.pose = 'diam'; p.sync(0); }
  /** Masih dipegang adegan ini. Terputus kalau simpanan lain dimuat. */
  get aktif() { return !!this.p.kendali; }
  private gerak(dt: number) {
    this.t += dt; if (this.tarik >= 0) this.tarik += dt; if (this.menunggu >= 0) this.menunggu += dt; const c = this.p.char, r = c.root, s = this.rebahT >= 0 ? 1 - halus(REBAH.duduk, REBAH.duduk + REBAH.baring, (this.rebahT += dt)) : this.dudukT < 0 ? 0 : halus(0, BANGKIT.duduk, (this.dudukT += dt)), k = tarikan(this.tarik) * (1 - s);
    if (this.turunT >= 0) this.bangun(dt);
    else if (s >= 1) { const d = duduk(KASUR_ATAS - walkHeight(TEPI.x, TEPI.z), -0.12, this.t); c.dudukan = d; r.position.set(TEPI.x, walkHeight(TEPI.x, TEPI.z), TEPI.z); r.rotation.set(0, ROT + Math.PI / 2, 0); this.p.pose = 'duduk'; }
    else if (s > 0) { // badannya terangkat dan berputar ke tepi kasur dengan pinggul sebagai poros, sambil kakinya turun
      const y = walkHeight(TEPI.x, TEPI.z), d = naikDuduk(s, berdiri(0, 0), duduk(KASUR_ATAS - y, -0.12, this.t), (_, q, z) => new THREE.Vector3(q * 0.185, d0(s, KASUR_ATAS - y), z + 0.03)), q0 = BARING.setFromEuler(new THREE.Euler(-Math.PI / 2, ROT, 0)), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ROT + Math.PI / 2, 0)), a = POROS.set(0, 0.424, 0).applyQuaternion(q0), b = new THREE.Vector3(0, duduk(KASUR_ATAS - y, -0.12).pinggul.y, -0.12).applyQuaternion(q1);
      a.x += TIDUR.x; a.y += KASUR_ATAS + 0.16; a.z += TIDUR.z; b.x += TEPI.x; b.y += y; b.z += TEPI.z; r.quaternion.slerpQuaternions(q0, q1, s); a.lerp(b, s); a.y += 0.07 * Math.sin(Math.PI * s); c.dudukan = d; r.position.copy(a).sub(b.copy(d.pinggul).applyQuaternion(r.quaternion)); this.p.pose = 'duduk';
    }
    else { c.dudukan = null; r.position.set(TIDUR.x, KASUR_ATAS + 0.16, TIDUR.z); r.rotation.set(-Math.PI / 2, ROT, 0); this.p.pose = 'diam'; }
    if (this.turunT < 0) { this.p.speed = 0; this.p.yaw = ROT + Math.PI / 2; this.p.pos.set(TEPI.x, walkHeight(TEPI.x, TEPI.z), TEPI.z); c.update(dt, this.p.pose, 0); } this.lipat(k, s);
  }
  /** Berdiri dari tepi kasur, selangkah ke sampingnya sambil berbalik ke tasnya, lalu memakainya. */
  private bangun(dt: number) {
    const { p } = this, c = p.char, r = c.root, lalu = this.turunT, t = (this.turunT += dt), B = BANGKIT, y = walkHeight(TEPI.x, TEPI.z), tinggi = KASUR_ATAS - y;
    if (t < B.berdiri) { c.dudukan = naikDuduk(1 - t / B.berdiri, berdiri(0, 0.17), duduk(tinggi, -0.12, this.t), (_, s, z) => new THREE.Vector3(s * 0.185, tinggi + 0.03, Math.min(-0.03, z + 0.03))); p.pose = 'duduk'; p.pos.set(TURUN.x, y, TURUN.z); r.position.set(TEPI.x, y, TEPI.z); c.update(dt, 'duduk', 0); return; }
    if (lalu < B.berdiri) c.sambungkan = true; c.dudukan = null; const u = Math.min(1, (t - B.berdiri) / (B.langkah - B.berdiri)), e = halus(0, 1, u), jalan = u < 1;
    p.pos.set(TURUN.x + (KASUR.x - TURUN.x) * e, y, TURUN.z + (KASUR.z - TURUN.z) * e); p.yaw = ROT + Math.PI / 2 + (Math.PI / 2) * e; p.speed = jalan ? 0.7 : 0; p.pose = jalan ? 'jalan' : 'diam'; r.position.copy(p.pos); r.rotation.set(0, p.yaw, 0); c.update(dt, p.pose, p.speed);
    if (this.malam) return; const s = t - B.ambil; if (s >= B.pakai) this.tas(true); else if (s > 0) this.ayunTas(s);
  }
  /** Kain mengikuti badan di bawahnya, dan kepala kalau sudah ditarik. Setelah Farel duduk, kainnya tinggal gundukan. */
  private lipat(k: number, kusut = 0) {
    const a = this.kain.geometry.attributes.position, v0 = SELIMUT.bawah - (SELIMUT.bawah - SELIMUT.atas) * k + PANJANG / 2 + (this.rebahT >= 0 ? 0.53 * (1 - halus(REBAH.tarik[0], REBAH.tarik[1], this.rebahT)) : this.menunggu < 0 ? 0 : 0.55 * (1 - halus(2.4, 3.7, this.menunggu))), o = titikRuang('rumah', [SELIMUT.u, v0]); this.kain.position.set(o.x, KASUR_ATAS, o.z); const napas = Math.sin(this.t * 1.6) * 0.008;
    for (let i = 0; i < a.count; i++) {
      const x = this.asal[i * 3], z = this.asal[i * 3 + 2], v = v0 + z, kerut = Math.sin(x * 23 + z * 9) * 0.007 + Math.sin(z * 31 - x * 12) * 0.005;
      const gunduk = 0.09 + 0.17 * Math.exp(-((x + 0.12) ** 2 + (z - 0.1) ** 2) * 14) + kerut * 2.4; if (kusut >= 1) { a.setXYZ(i, x * 0.72 - 0.1, gunduk, z * 0.8); continue; }
      const badan = 1 - halus(0.22, 0.42, Math.abs(x)), kepala = halus(-2.2, -2.42, v) * (1 - halus(0.26, 0.45, Math.abs(x))) * k, kaki = halus(-1.35, -1.62, v), ujung = halus(-1.8, -1.68, v);
      const y = 0.035 + ujung * 0.075 + badan * (0.26 + napas) * (0.6 + 0.4 * kaki) + kepala * (0.15 - 0.09 * halus(-2.75, -2.98, v)) + kerut; a.setXYZ(i, x + (x * 0.72 - 0.1 - x) * kusut, y + (gunduk - y) * kusut, z * (1 - 0.2 * kusut));
    }
    a.needsUpdate = true; this.kain.geometry.computeVertexNormals();
  }
  /** Farel berdiri di samping kasur. `bangun` = selimutnya tetap di kasur. */
  tutup(bangun = false) {
    if (bangun) this.lipat(0, 1); this.tas(true); this.ransel?.removeFromParent(); this.ransel = null; Kamar.sisa = this.kain; if (!bangun) Kamar.rapikan();
    const p = this.p; p.char.dudukan = null; p.teleport(KASUR.x, KASUR.z); p.yaw = ROT + Math.PI; p.pose = 'diam'; p.char.root.rotation.set(0, p.yaw, 0); p.char.root.position.copy(p.pos); }
}
