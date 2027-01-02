import * as THREE from 'three';
import type { Player } from '../actors/player';
import { sfx } from '../core/audio';
import { walkHeight, type P2 } from '../world/layout';
import type { Chickens } from './activities';
import { bentuk } from './bukaTas';
import { halus } from './dariTas';
import { kelerengHalus } from '../world/bendaHalus';
import { DAGANGAN, kantongJagung, Taburan } from './kegiatan/benda';
import { Senter } from './peraga';
import type { Pegang } from './roda';

// Mainan yang dipilih di Roda Mainan, terlihat di tangan Farel dan bisa dipakai kapan saja.
/** Lama mengeluarkan dan menyimpannya, menebar jagung, dan melambungkan kelereng (detik). */
const KELUAR = 0.4, TEBAR = 0.75, LAMBUNG = 0.62;
/** Jagung habis dipatuk setelah selama ini, dan ayam dari sejauh ini datang. */
const HABIS = 9;
const V = new THREE.Vector3(), W = new THREE.Vector3(), T = new THREE.Vector3(), DEPAN = new THREE.Vector3(), ATAS = new THREE.Vector3(0, 1, 0), M4 = new THREE.Matrix4();
const campur = (a: readonly number[], b: readonly number[], u: number) => V.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
/** Letak tangan di koordinat badan Farel: x = kirinya, y = atas, z = depannya. Agak ke samping, supaya terlihat dari kamera di belakangnya. */
const SAKU = [-0.17, 0.5, -0.1], PEGANG = [-0.31, 0.62, 0.17], SENTER = [-0.27, 0.58, 0.19], KANTONG = [0.31, 0.56, 0.13], AYUN = [-0.2, 0.7, 0.32];

export class Pegangan {
  /** Yang dipilih pemain. Tetap diingat selama bendanya disimpan sebentar. */ kini: Pegang = 'kosong'; menyala = true;
  private tampil: Pegang = 'kosong'; private w = 0; private aksi = -1; private lempar = false;
  private benda: Partial<Record<Pegang, THREE.Object3D>> = {}; private cahaya: Senter | null = null; private tabur: Taburan | null = null; private umpan: P2 | null = null; private sisa = 0;
  constructor(private scene: THREE.Scene, private p: Player, private ayam: Chickens) {}

  private buat(n: Pegang): THREE.Object3D | null {
    if (n === 'kosong' || n === 'senter' || n === 'bekal' || n === 'bukuUtang' || n === 'bukuKeping') return null;
    return (this.benda[n] ??= (() => {
      const m = n === 'kelereng' ? kelerengHalus(0.027, [[0, 0, 0, 0x3f8fd8]])
        : n === 'permen' ? DAGANGAN.permen() : n === 'bel' || n === 'mobil' || n === 'gimbot' ? bentuk(n) as THREE.Object3D : kantongJagung();
      m.castShadow = true; m.traverse((o) => { o.layers.mask = this.p.char.root.layers.mask; }); /* terlihat juga di dalam rumah, seperti badannya */ this.scene.add(m); return m;
    })());
  }
  /** Ayam yang bisa datang ke jagungnya. */
  adaAyam() { return this.ayam.dekat(this.depan(1.5)); }
  private depan(l: number): P2 { const { pos, yaw } = this.p; return { x: pos.x + Math.sin(yaw) * l, z: pos.z + Math.cos(yaw) * l }; }
  /** Tangannya sedang bekerja atau bendanya belum keluar. */
  get sibuk() { return this.aksi >= 0 || this.tampil !== this.kini || this.w < 1; }
  /** Mulai gerakan memakainya. */
  pakai() { if (this.sibuk) return false; if (this.kini === 'senter') { this.menyala = !this.menyala; sfx.blip(); } else { this.aksi = 0; this.lempar = false; } return true; }

  /** Dipanggil setelah badan Farel digerakkan. `boleh` false = tangannya dipakai yang lain, jadi bendanya disimpan dulu. */
  akhir(dt: number, boleh: boolean) {
    this.jagung(dt); const { p } = this, mau: Pegang = boleh ? this.kini : 'kosong';
    if (this.tampil !== mau) { this.aksi = -1; if (!boleh) this.w = 0; else this.w = Math.max(0, this.w - dt / KELUAR); if (this.w <= 0) { this.tampil = mau; this.buat(mau); } } else if (mau !== 'kosong') this.w = Math.min(1, this.w + dt / KELUAR);
    const n = this.tampil, w = halus(0, 1, this.w), nampak = n !== 'kosong' && this.w > 0.35; for (const [k, m] of Object.entries(this.benda)) m.visible = k === n && nampak;
    if (n !== 'senter' || !nampak || !this.menyala) this.cahaya?.padam(); if (n === 'kosong') return;
    const k = p.char, r = k.root; r.updateWorldMatrix(true, false); const q = k.dudukan?.pinggul, turun = q ? q.y - 0.424 : 0, mundur = q ? q.z : 0, /* duduk: pinggulnya berpindah, jadi bendanya ikut */ dunia = (v: THREE.Vector3) => { v.y += turun; v.z += mundur; return r.localToWorld(v); }, pegangDi = n === 'senter' ? SENTER : PEGANG;
    if (this.aksi >= 0) this.aksi += dt / (n === 'jagung' ? TEBAR : LAMBUNG); const u = Math.min(1, this.aksi);
    if (n === 'jagung') {
      // kantongnya di kiri, tangan kanan mengambil dari situ lalu menebar
      T.copy(dunia(campur(SAKU, KANTONG, w))); if (w < 0.99) T.lerp(dunia(V.set(-SAKU[0], SAKU[1], SAKU[2])), 1 - w); k.genggam('L'); k.raih('L', T, w); this.benda.jagung!.position.copy(k.telapakTangan('L', W)); this.benda.jagung!.rotation.y = r.rotation.y;
      if (u >= 0) {
        const ambil = halus(0, 0.3, u) * (1 - halus(0.3, 0.6, u)), ayun = halus(0.3, 0.6, u) * (1 - halus(0.75, 1, u)), kuat = Math.max(ambil, ayun); campur([KANTONG[0] - 0.06, KANTONG[1] + 0.05, KANTONG[2] + 0.02], AYUN, halus(0.3, 0.6, u));
        k.genggam('R', u < 0.55 ? 1 : 0); k.raih('R', dunia(V), Math.min(1, kuat * 1.4)); if (u > 0.52 && !this.lempar) { this.lempar = true; this.tebar(k.telapakTangan('R', W)); }
      }
    } else if (n === 'gimbot') {
      // di depan dada dengan layar menghadap wajah, dipegang dua tangan
      const m = this.benda.gimbot!, dari = V.set(SAKU[0], SAKU[1], SAKU[2]).clone(), ke = new THREE.Vector3(0, 0.63, 0.24); m.position.copy(dunia(dari.lerp(ke, w))); k.kepala(T); M4.lookAt(T, m.position, ATAS); m.quaternion.setFromRotationMatrix(M4); DEPAN.set(0, 0, 1).applyQuaternion(m.quaternion);
      for (const s of ['R', 'L'] as const) { k.genggam(s, 0.6); k.raih(s, V.set(s === 'R' ? 0.05 : -0.05, -0.012, -0.004).applyQuaternion(m.quaternion).add(m.position), w, DEPAN); }
    } else {
      const goyang = n === 'kelereng' && u >= 0 ? Math.sin(Math.min(1, u * 4) * Math.PI) * 0.05 - (u > 0.85 ? Math.sin(((u - 0.85) / 0.15) * Math.PI) * 0.025 : 0) : 0;
      campur(SAKU, pegangDi, w); V.y += goyang; if (n === 'permen' && u >= 0) V.lerp(r.worldToLocal(k.kepala(T)).add(DEPAN.set(-0.03, -0.05 - turun, 0.15 - mundur)), Math.sin(u * Math.PI)); /* disuapkan */ DEPAN.set(Math.sin(r.rotation.y), n === 'senter' ? -0.16 : 0.25, Math.cos(r.rotation.y)).normalize(); k.genggam('R', n === 'kelereng' && u >= 0 && u < 0.88 ? 0.35 : 1); k.raih('R', dunia(V), w, n === 'senter' ? DEPAN : null); k.telapakTangan('R', W);
      if (n === 'kelereng') { const m = this.benda.kelereng!; W.y += 0.034; if (u >= 0) W.y += 4 * 0.42 * Math.max(0, (u - 0.1) / 0.9) * (1 - Math.max(0, (u - 0.1) / 0.9)); m.position.copy(W); if (u >= 0) m.rotation.x += dt * 14; }
      else if (n === 'permen') { const m = this.benda.permen!; m.position.copy(W); m.position.y += 0.012; m.rotation.y = r.rotation.y; if (u >= 0.5) m.visible = false; }
      else if (n === 'bel' || n === 'mobil') { const m = this.benda[n]!; m.position.copy(W); m.position.y += n === 'bel' ? 0.03 : 0.022; m.rotation.y = r.rotation.y + (n === 'mobil' ? 0.5 : 0); if (u >= 0) { m.position.y += Math.sin(u * 19) * 0.012 * (1 - u); m.rotation.z = Math.sin(u * 25) * 0.18 * (1 - u); } else m.rotation.z = 0; }
      else if (nampak) (this.cahaya ??= new Senter(this.scene)).tangan(W, r.rotation.y, this.menyala);
    }
    if (this.aksi >= 1) { this.aksi = -1; if (n === 'kelereng') sfx.kelereng(0.15); }
  }
  /** Tangannya dipakai membuka tas atau buku: bendanya disimpan seketika, lalu dikeluarkan lagi sesudahnya. */
  sembunyi() { this.tampil = 'kosong'; this.w = 0; this.aksi = -1; for (const m of Object.values(this.benda)) m.visible = false; this.cahaya?.padam(); }
  /** Kembali ke tangan kosong, misalnya saat tidur. */
  masukkan() { this.sembunyi(); this.kini = 'kosong'; this.menyala = true; this.sisa = 0; this.jagung(0); }

  private tebar(dari: THREE.Vector3) {
    this.tabur ??= new Taburan(this.scene, new THREE.IcosahedronGeometry(0.022), 0xf0c33a, 84); this.tabur.mesh.visible = true; const q = this.depan(1.5); sfx.tabur();
    this.tabur.lempar(dari.x, dari.y, dari.z, this.p.yaw, 28, 1.9, walkHeight(q.x, q.z)); this.sisa = HABIS; this.ayam.umpan = this.umpan = q;
  }
  /** Jagung di tanah berkurang sedikit demi sedikit selama ayamnya mematuk. */
  private jagung(dt: number) {
    if (!this.umpan || !this.tabur) return; const lalu = this.sisa; this.sisa -= dt; this.tabur.update(dt);
    if (this.sisa < HABIS - 2.5) for (let i = Math.floor(lalu * 12) - Math.floor(this.sisa * 12); i > 0; i--) this.tabur.dipatuk();
    if (this.sisa <= 0) { if (this.ayam.umpan === this.umpan) this.ayam.umpan = null; this.umpan = null; this.tabur.bersih(); this.tabur.mesh.visible = false; }
  }
}
