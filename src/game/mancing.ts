import * as THREE from 'three';
import { N, PANJANG } from '../actors/gerak';
import type { Rig } from '../actors/rig';
import { mainkan, suaraDialog } from '../core/audio';
import { DERMAGA, RIVER_WATER } from '../world/layout';
import { bersihkan, rakit, silinder } from './kegiatan/benda';
import type { Orang } from './kegiatan/jenis';
import { turunDuduk } from './mainan';
import { Pemeran } from './pemeran';

// Memancing sambil duduk di tepi dermaga: joran dan senarnya, dan Rizky yang mancing di situ hampir tiap hari.
export const AIR = RIVER_WATER + 0.03, HADAP_KALI = Math.PI / 2, CONDONG = -1.02, PANJANG_JORAN = 2.6;
const V = new THREE.Vector3();

/** Satu joran bambu dengan senar, pelampung, dan riaknya. */
export class Pancing {
  readonly joran: THREE.Mesh; readonly pelampung: THREE.Mesh; readonly senar: THREE.Line; readonly riak: THREE.Mesh; readonly ujung = new THREE.Vector3();
  /** 1 = riak baru muncul, lalu melebar dan memudar. */ denyut = 0; private lentur = 0; private asli: Float32Array;
  constructor(scene: THREE.Scene, gagang: number) {
    this.joran = rakit([[new THREE.CylinderGeometry(0.005, 0.016, PANJANG_JORAN, 6, 12).translate(0, PANJANG_JORAN / 2, 0), 0xb98f4a], [silinder(0.02, 0.02, 0.3, 0, 0.1, 0, 8), gagang]]); this.asli = Float32Array.from(this.joran.geometry.attributes.position.array); this.joran.frustumCulled = false;
    this.pelampung = rakit([[new THREE.SphereGeometry(0.075, 12, 8), 0xe23f2f], [new THREE.SphereGeometry(0.06, 12, 8).translate(0, 0.05, 0), 0xfaf3e2]]);
    this.senar = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xf4efe6, transparent: true, opacity: 0.8 })); this.senar.frustumCulled = false;
    this.riak = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); this.riak.visible = false;
    scene.add(this.joran, this.pelampung, this.senar, this.riak);
  }
  tampak(joran: boolean, senar = joran) { this.joran.visible = joran; this.pelampung.visible = this.senar.visible = senar; if (!senar) this.riak.visible = false; }
  /** Batangnya melengkung ke arah tarikan ikan; `l` = simpangan ujungnya (m). */
  lengkung(l: number) {
    if (Math.abs(l - this.lentur) < 0.002) return; this.lentur = l; const a = this.joran.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) { const y = this.asli[i * 3 + 1], u = Math.max(0, y / PANJANG_JORAN); a.setX(i, this.asli[i * 3] + l * u * u); } a.needsUpdate = true;
  }
  /** Dipegang tangan kanan `rig`. `naik` = seberapa jauh diangkat (0..1), `kendur` = lengkung senarnya (m). */
  pegang(rig: Rig, naik: number, kendur: number, dt: number) {
    const j = this.joran; rig.genggam('R'); rig.telapakTangan('R', j.position); j.rotation.set(0, 0, CONDONG + naik * 0.9, 'XYZ'); if (!this.senar.visible) return;
    j.updateMatrixWorld(); this.ujung.set(this.lentur, PANJANG_JORAN, 0).applyMatrix4(j.matrixWorld); const a = this.senar.geometry.attributes.position as THREE.BufferAttribute, q = this.pelampung.position, u0 = this.ujung;
    for (let i = 0; i < 9; i++) { const u = i / 8; a.setXYZ(i, u0.x + (q.x - u0.x) * u, u0.y + (q.y + 0.08 - u0.y) * u - Math.sin(u * Math.PI) * kendur, u0.z + (q.z - u0.z) * u); } a.needsUpdate = true;
    this.denyut = Math.max(0, this.denyut - dt * 1.2); this.riak.visible = this.denyut > 0; this.riak.position.set(q.x, AIR + 0.02, q.z); this.riak.scale.setScalar(0.15 + (1 - this.denyut) * 0.9); (this.riak.material as THREE.MeshBasicMaterial).opacity = this.denyut * 0.7;
  }
  /** Tergeletak di lantai dermaga, gagangnya di (x, z). */
  taruh(x: number, z: number) { this.tampak(true, false); this.lengkung(0); this.joran.position.set(x, DERMAGA.h + 0.03, z); this.joran.rotation.set(0, 0.25, -Math.PI / 2 + 0.02, 'XYZ'); }
  buang() { this.senar.removeFromParent(); this.senar.geometry.dispose(); (this.senar.material as THREE.Material).dispose(); (this.riak.material as THREE.Material).dispose(); bersihkan(this.joran, this.pelampung, this.riak); }
}

/** Rizky di tepi dermaga. Selama ia ditempatkan di sana, ia duduk dan memancing. */
export class PemancingRizky {
  readonly g = new THREE.Object3D(); private d = turunDuduk(0, 0); private u = 0; private t = 0; private lagi = 9; private lempar = 9; private duduk = false; private kiri = 1; private pancing: Pancing; private aku: Pemeran | null = null; private Q = new THREE.Vector3(); private pose = new Float32Array(PANJANG);
  /** Menengok ke Farel, misalnya waktu ia sedang menarik ikan. */ tengok = false; /** Sedang mengucapkan sesuatu. */ bicara = false; /** Diminta berdiri: jorannya diletakkan di lantai. */ berdiri = false; /** Pelampungnya sedang digoda ikan. */ goyang = false; /** Tertawa sambil tetap memegang jorannya. */ tawa = false; /** Yang menggantung di kailnya. */ tangkapan: THREE.Object3D | null = null; private terangkat = false;
  /** Kailnya diangkat dari air dan ditahan di depannya, sampai diturunkan lagi. */ naikkan(ya: boolean) { if (ya && !this.terangkat) { this.lempar = -1.1; this.lagi = 99; } this.terangkat = ya; }
  /** Umpannya dilihat sebentar, lalu dilempar lagi sekarang. */ lemparUlang() { this.lempar = -1.1; this.lagi = 30; }
  get kail() { return this.pancing.pelampung.position; }
  /** Jorannya tergeletak di dermaga, dan sudah berapa jauh jatuhnya dari tangan. */ private geletak = false; private jatuh = 0; private dariP = new THREE.Vector3(); private dariQ = new THREE.Quaternion();
  /** Sudah duduk tenang di tepi dermaga. */ get siap() { return this.duduk && this.u >= 1; }
  get tergeletak() { return this.geletak; }
  /** Jorannya dipungut, atau sudah tidak terlihat lagi. */ angkat() { this.geletak = false; this.pancing.tampak(false); }
  get letakJoran() { return this.pancing.joran; }
  constructor(scene: THREE.Scene, private orang: () => Orang & { tempel?: { g: THREE.Object3D }; jalan?: unknown }) {
    const { x, z } = DERMAGA.rizky; this.g.position.set(x, DERMAGA.h, z); this.g.rotation.y = HADAP_KALI; scene.add(this.g); this.pancing = new Pancing(scene, 0x3f7f5a); this.pancing.tampak(false); this.Q.set(x + 2.7, AIR, z + 0.35);
  }
  /** Dipasang ke tokohnya saat ia sampai di dermaga. */
  tempel() { this.u = 0; this.lempar = -0.9; this.lagi = 12 + Math.random() * 12; Object.assign(this.d, turunDuduk(0, this.t)); return { g: this.g, di: new THREE.Vector3(), yaw: 0, dudukan: this.d }; }
  /** Sebelum warga digerakkan. `adegan` = ada cutscene yang bisa menyuruhnya berdiri. */
  update(dt: number, adegan: boolean) {
    const n = this.orang(), p = this.pancing, lama = this.duduk; this.duduk = !n.pergi && n.tempel?.g === this.g; this.t += dt;
    if (this.duduk && (n.ke || Math.hypot(n.x - DERMAGA.rizky.x, n.z - DERMAGA.rizky.z) > 0.1) && lama) { n.tempel = undefined; n.c.dudukan = null; this.duduk = false; }
    if (this.duduk) this.geletak = false;
    if (!this.duduk && this.geletak) { this.jatuh = Math.min(1, this.jatuh + dt / 0.35); p.taruh(DERMAGA.rizky.x - 0.5, DERMAGA.rizky.z + 0.5); if (this.jatuh < 1) { const j = p.joran, k = this.jatuh * this.jatuh; j.position.lerpVectors(this.dariP, V.copy(j.position), k); j.quaternion.slerpQuaternions(this.dariQ, j.quaternion.clone(), k); } return; }
    if (!this.duduk) { if (adegan && lama && !n.pergi) p.taruh(DERMAGA.rizky.x - 0.5, DERMAGA.rizky.z + 0.5); else if (!adegan) p.tampak(false); this.tengok = false; return; }
    this.u = Math.max(0, Math.min(1, this.u + (this.berdiri ? -dt : dt) / 0.9));
    if (this.berdiri && !this.u) { n.tempel = undefined; n.c.dudukan = null; n.c.sambungkan = true; this.duduk = false; this.geletak = true; this.jatuh = 0; this.dariP.copy(p.joran.position); this.dariQ.copy(p.joran.quaternion); n.c.usaiEkspresi(); return; }
    Object.assign(this.d, turunDuduk(this.u, this.t), { tengok: this.d.tengok });
  }
  /** Sesudah semua badan digerakkan. `sibuk` = badannya dipegang adegan atau obrolan. */
  akhir(dt: number, sibuk: boolean) {
    const n = this.orang(), p = this.pancing, r = n.c.root; if (!this.duduk) return; if (!r.visible || r.position.distanceToSquared(V.setFromMatrixPosition(r.matrixWorld)) > 1) return p.tampak(r.visible, false);
    if (!sibuk) { this.aku ??= new Pemeran('Rizky', n.c, n); if (this.tawa !== (this.aku.klip === 'tertawa')) this.aku.main(this.tawa ? 'tertawa' : null); this.aku.lihat = this.tengok ? 'Farel' : 'pelampung'; this.aku.mood = this.tengok ? 'senang' : 'biasa'; this.aku.update(dt, !this.bicara ? (this.tawa ? 0.45 + 0.4 * Math.sin(this.t * 14) : -1) : suaraDialog.sisa() === null ? 0.5 + 0.5 * Math.sin(this.t * 17) * Math.sin(this.t * 5.3) : suaraDialog.keras(), (q, v) => (q === 'Farel' ? v.set(DERMAGA.farel.x, DERMAGA.h + 0.6, DERMAGA.farel.z) : v.copy(p.pelampung.position)), true, this.Q, true); }
    // sesekali jorannya diangkat, umpannya dilihat, lalu dilempar lagi
    if (this.u >= 1) this.lempar = this.terangkat ? Math.min(-0.5, this.lempar + dt) : this.lempar + dt; if ((this.lagi -= dt) <= 0 && !sibuk && !this.goyang && !this.terangkat) { this.lagi = 14 + Math.random() * 16; this.lempar = -1.1; }
    const w = this.lempar, naik = w < 0 ? 0.75 * Math.min(1, (w + 1.1) / 0.5) : Math.max(0, 0.75 * (1 - w / 0.3)), k = Math.max(0, Math.min(1, w / 0.6)), a = this.pose; this.kiri += ((sibuk ? 0 : 1) - this.kiri) * Math.min(1, dt * 6);
    a.set([-0.78 - naik * 0.6, 0, 0.02, -0.75, 0.3], N.R); a.set([-0.98 - naik * 0.6, 0, 0.02, -0.55, 0.45], N.L); a[N.bR] = 1; a[N.bL] = this.kiri; n.c.lakon(a);
    const turun = this.u >= 1; p.tampak(true, turun); if (turun && w >= 0 && w - dt < 0.6 && w >= 0.6) { p.denyut = 1; mainkan('plung', { vol: 0.12 }); }
    n.c.telapakTangan('R', V); const q = p.pelampung.position; if (w < 0) q.lerp(this.terangkat ? V.set(V.x + 1.05, V.y + 0.6, V.z) : V.set(V.x + 1.7, V.y + 0.9, V.z), Math.min(1, dt * 5)); else if (k < 1) { V.set(V.x + 1.7, V.y + 0.9, V.z); q.lerpVectors(V, this.Q, k); q.y += Math.sin(k * Math.PI) * 0.7; } else q.set(this.Q.x, AIR + Math.sin(this.t * 2) * 0.012 + (this.goyang ? Math.sin(this.t * 26) * 0.045 : 0), this.Q.z);
    if (this.tangkapan) { this.tangkapan.position.set(q.x, q.y - 0.17, q.z); this.tangkapan.rotation.set(-1.35 + Math.sin(this.t * 22) * 0.35, 0.4, 0, 'YXZ'); }
    p.pegang(n.c, naik, w < 0 ? 0.05 : 0.3, dt);
  }
}
