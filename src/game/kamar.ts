import * as THREE from 'three';
import { soft } from '../core/materials';
import type { Player } from '../actors/player';
import { walkHeight } from '../world/layout';
import { DENAH, KASUR, LAYER_BAYANGAN_RUANG, LAYER_RUANG, titikRuang } from '../world/ruang';
import { KASUR_ATAS, SELIMUT, tarikan } from './lakonHari2';
import { duduk } from './mainan';

// Farel bangun tidur: terbaring di bawah selimut, menariknya sampai kepala, lalu duduk di tepi kasur.
const ROT = DENAH.rumah.tapak.rot, halus = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const LEBAR = 0.94, PANJANG = 1.16, TIDUR = titikRuang('rumah', [SELIMUT.u, -1.56]), TEPI = titikRuang('rumah', [-2.41, -2.0]);

export class Kamar {
  private kain: THREE.Mesh<THREE.PlaneGeometry, THREE.Material>; private asal: Float32Array; private t = 0; private tarik = -1; private duduk = false; /** Selimutnya masih di kaki, sampai ditarik Mbah. */ private menunggu = -1;
  constructor(private scene: THREE.Scene, private p: Player) {
    const g = new THREE.PlaneGeometry(LEBAR, PANJANG, 26, 30).rotateX(-Math.PI / 2), a = g.attributes.position, c = new Float32Array(a.count * 3), biru = new THREE.Color(0x4f78a8), tua = new THREE.Color(0x2f4d78), muda = new THREE.Color(0xe9dcc0), w = new THREE.Color();
    for (let i = 0; i < a.count; i++) { const x = Math.round((a.getX(i) / LEBAR + 0.5) * 26), z = Math.round((a.getZ(i) / PANJANG + 0.5) * 30); w.copy(biru); if (x % 6 < 2) w.lerp(tua, 0.55); if (z % 6 < 2) w.lerp(tua, 0.55); if (x % 6 === 4 || z % 6 === 4) w.lerp(muda, 0.45); w.toArray(c, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.asal = (a.array as Float32Array).slice();
    this.kain = new THREE.Mesh(g, soft({ vertexColors: true, side: THREE.DoubleSide })); this.kain.castShadow = this.kain.receiveShadow = true; this.kain.layers.set(LAYER_RUANG); this.kain.layers.enable(LAYER_BAYANGAN_RUANG); this.kain.rotation.y = ROT; scene.add(this.kain);
    this.tas(false); p.teleport(KASUR.x, KASUR.z); p.kendali = (dt) => this.gerak(dt); this.gerak(0);
  }
  /** Tasnya ditaruh dulu selama tidur. */
  private tas(v: boolean) { const t = this.p.char.root.getObjectByName('tas'); if (t) t.visible = v; }
  tarikSelimut() { this.tarik = 0; }
  /** Mbah menyelimuti Farel: kainnya naik dari kaki sampai dada (lihat lakonTidur.ts). */
  selimuti() { this.menunggu = 0; this.lipat(0); }
  bangkit() { this.duduk = true; this.p.char.root.rotation.set(0, ROT + Math.PI / 2, 0); }
  /** Masih dipegang adegan ini. Terputus kalau simpanan lain dimuat. */
  get aktif() { return !!this.p.kendali; }
  private gerak(dt: number) {
    this.t += dt; if (this.tarik >= 0) this.tarik += dt; if (this.menunggu >= 0) this.menunggu += dt; const c = this.p.char, r = c.root, k = this.duduk ? 0 : tarikan(this.tarik);
    if (this.duduk) { const d = duduk(KASUR_ATAS - walkHeight(TEPI.x, TEPI.z), -0.12, this.t); c.dudukan = d; r.position.set(TEPI.x, walkHeight(TEPI.x, TEPI.z), TEPI.z); r.rotation.set(0, ROT + Math.PI / 2, 0); this.p.pose = 'duduk'; }
    else { c.dudukan = null; r.position.set(TIDUR.x, KASUR_ATAS + 0.16, TIDUR.z); r.rotation.set(-Math.PI / 2, ROT, 0); this.p.pose = 'diam'; }
    this.p.speed = 0; this.p.yaw = ROT + Math.PI / 2; this.p.pos.set(TEPI.x, walkHeight(TEPI.x, TEPI.z), TEPI.z); c.update(dt, this.p.pose, 0); this.lipat(k);
  }
  /** Kain mengikuti badan di bawahnya, dan kepala kalau sudah ditarik. Setelah Farel duduk, kainnya tinggal gundukan. */
  private lipat(k: number) {
    const a = this.kain.geometry.attributes.position, v0 = SELIMUT.bawah - (SELIMUT.bawah - SELIMUT.atas) * k + PANJANG / 2 + (this.menunggu < 0 ? 0 : 0.55 * (1 - halus(2.4, 3.7, this.menunggu))), o = titikRuang('rumah', [SELIMUT.u, v0]); this.kain.position.set(o.x, KASUR_ATAS, o.z); const napas = Math.sin(this.t * 1.6) * 0.008;
    for (let i = 0; i < a.count; i++) {
      const x = this.asal[i * 3], z = this.asal[i * 3 + 2], v = v0 + z, kerut = Math.sin(x * 23 + z * 9) * 0.007 + Math.sin(z * 31 - x * 12) * 0.005;
      if (this.duduk) { const s = 0.09 + 0.17 * Math.exp(-((x + 0.12) ** 2 + (z - 0.1) ** 2) * 14); a.setXYZ(i, x * 0.72 - 0.1, s + kerut * 2.4, z * 0.8); continue; }
      const badan = 1 - halus(0.22, 0.42, Math.abs(x)), kepala = halus(-2.2, -2.42, v) * (1 - halus(0.26, 0.45, Math.abs(x))) * k, kaki = halus(-1.35, -1.62, v), ujung = halus(-1.8, -1.68, v);
      a.setY(i, 0.035 + ujung * 0.075 + badan * (0.26 + napas) * (0.6 + 0.4 * kaki) + kepala * (0.15 - 0.09 * halus(-2.75, -2.98, v)) + kerut);
    }
    a.needsUpdate = true; this.kain.geometry.computeVertexNormals();
  }
  /** Farel berdiri di samping kasur. */
  tutup() { this.tas(true); this.scene.remove(this.kain); this.kain.geometry.dispose(); this.kain.material.dispose(); const p = this.p; p.char.dudukan = null; p.teleport(KASUR.x, KASUR.z); p.yaw = Math.PI / 2; p.pose = 'diam'; p.char.root.rotation.set(0, p.yaw, 0); p.char.root.position.copy(p.pos); }
}
