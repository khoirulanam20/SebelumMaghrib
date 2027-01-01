// Sandal Farel yang ikut terbang saat menendang: tergeletak di tempat jatuhnya sampai Farel datang, memungut, dan memakainya lagi.
import * as THREE from 'three';
import type { Player } from '../actors/player';
import { sfx } from '../core/audio';
import type { Input } from '../core/input';
import { resolveCircle } from '../world/collision';
import { walkHeight } from '../world/layout';
import { duniaLepas, type DuniaLepas, type Lepas } from './fisika';
import { sandal } from './kegiatan/benda';
import { Pemeran } from './pemeran';

/** Farel memungut kalau sedekat ini (m), dan sandalnya dianggap diambilkan kalau ia pergi sejauh itu. */
const DEKAT = 0.75, JAUH = 30;
/** Berdiri sejauh ini dari sandalnya saat memungut (m). */
const JANGKAU = 0.34;
/** Lama pemain tidak menyentuh tombol jalan sampai Farel berjalan sendiri (detik). */
const DIAM = 0.35;
/** Urutan memungut (detik): tangannya sampai, sandalnya ditaruh di depan kaki, kakinya masuk, dan selesai. */
const PEGANG = 0.65, TARUH = 1.05, MASUK = 1.5, SELESAI = 2.15;
/** Lama memutar sandal yang baru dipegang sampai lurus di tangan (detik). */
const LURUS = 0.22;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), V = new THREE.Vector3(), Q = new THREE.Quaternion();

export class SandalLepas {
  private m: THREE.Mesh; private v: THREE.Vector3; private aku: Pemeran; private tahap: 'terbang' | 'geletak' | 'datang' | 'ambil' = 'terbang'; private t = 0; private diam = 0; private lelah = 0; private dipakai = false; private dunia: DuniaLepas | null = null; private lepasan: Lepas | null = null; private bunyi = false; private q0 = new THREE.Quaternion(); /** Sudah selesai, boleh dibuang. */ usai = false;
  constructor(scene: THREE.Scene, private p: Player) {
    const y = p.yaw; this.m = sandal(p.char); this.m.position.set(p.pos.x + Math.sin(y) * 0.3, p.pos.y + 0.25, p.pos.z + Math.cos(y) * 0.3); scene.add(this.m); this.v = new THREE.Vector3(Math.sin(y) * 3, 6.5, Math.cos(y) * 3); p.char.sandalSebelah(true); this.aku = new Pemeran('Farel', p.char, null); this.fisika(y);
  }
  /** Serahkan ke mesin fisika kalau sudah siap. Laju awalnya sama dengan rumus, jadi jatuhnya di sekitar tempat yang sama. */
  private fisika(y: number) {
    const d = (this.dunia = duniaLepas()), { m, p } = this; if (!d) return; const s = Math.sin(y), c = Math.cos(y), o = m.position; m.rotation.set(0, y, 0);
    if (resolveCircle(V.copy(o), 0.1, -Infinity, Infinity, o.y)) o.set(p.pos.x, o.y, p.pos.z); o.y = Math.max(o.y, walkHeight(o.x, o.z) + 0.05); // menempel tembok: dilepas dari kakinya, bukan dari balik tembok
    const a = (Math.random() - 0.5) * 6;
    this.lepasan = d.tambah({ bentuk: { titik: m.geometry.attributes.position.array as Float32Array }, di: o, putar: m.quaternion, laju: this.v, pusing: new THREE.Vector3(c * 10 + s * a, 2, -s * 10 + c * a), lenting: 0.25, gesek: 0.7, hambat: [0.05, 0.5] });
  }
  private gerak = (dt: number, input: Input | null) => {
    const { p, m } = this, dx = m.position.x - p.pos.x, dz = m.position.z - p.pos.z, d = Math.hypot(dx, dz), a = input?.axis(), mau = !!a && Math.hypot(a.x, a.y) > 0.2; this.t += dt; p.speed = 0; p.pose = 'diam';
    // pemain ingin berjalan ke tempat lain: kendalinya langsung dikembalikan, kecuali tangannya sedang memungut
    if (mau && (this.tahap === 'datang' || this.dipakai)) return this.lepas();
    if (this.tahap === 'datang') {
      if (this.t > 5) { this.lelah = 4; return this.lepas(); }
      const v = Math.min(2.6, 0.5 + (d - JANGKAU) * 4); p.pos.x += (dx / d) * v * dt; p.pos.z += (dz / d) * v * dt; resolveCircle(p.pos, 0.28); p.pos.y += (walkHeight(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 18); p.speed = v; p.pose = 'jalan'; if (d < JANGKAU + 0.06) this.ambil();
    } else if (!this.dipakai && this.t < PEGANG && Math.abs(d - JANGKAU) > 0.03) { const g = (d - JANGKAU) * Math.min(1, dt * 8); if (d > 1e-3) { p.pos.x += (dx / d) * g; p.pos.z += (dz / d) * g; } } // pas di depan sandalnya
    if (this.t < PEGANG || this.tahap === 'datang') p.yaw += wrap(Math.atan2(dx, dz) - p.yaw) * Math.min(1, dt * 11); p.sync(dt);
  };
  private lepas() { if (this.p.kendali === this.gerak) this.p.kendali = null; this.aku.main(null); this.aku.raihKe = 0; if (this.dipakai) return this.buang(); this.p.char.usaiEkspresi(); this.tahap = 'geletak'; this.t = this.diam = 0; }
  private ambil() { this.tahap = 'ambil'; this.t = 0; this.dunia?.buang(); this.dunia = this.lepasan = null; this.q0.copy(this.m.quaternion); this.p.vel.set(0, 0, 0); this.p.kendali = this.gerak; this.aku.main('pungut'); }
  /** `bebas` = pemain sedang memegang kendali Farel. */
  update(dt: number, bebas: boolean, input: Input, sibuk: boolean) {
    const { m, v, p } = this, d = Math.hypot(m.position.x - p.pos.x, m.position.z - p.pos.z); if (this.usai) return;
    if (this.tahap === 'terbang') {
      const q = this.lepasan; if (q?.hidup) { // jatuh, memantul, dan berguling sampai diam
        this.dunia!.langkah(dt); q.pasang(m); if (q.hidup) { const l = q.laju; v.set(l.x, l.y, l.z); } if (q.benturan() > 1.5 && !this.bunyi) { this.bunyi = true; sfx.guncang(0.5); } if (q.diam) this.tahap = 'geletak'; return;
      }
      v.y -= 9.8 * dt; m.position.addScaledVector(v, dt); resolveCircle(m.position, 0.1, -Infinity, Infinity, m.position.y); m.rotation.x += 11 * dt; m.rotation.z += 5 * dt; const g = walkHeight(m.position.x, m.position.z) + 0.02;
      if (v.y < 0 && m.position.y <= g) { m.position.y = g; m.rotation.set(0, 1.2, 0); this.tahap = 'geletak'; sfx.guncang(0.5); } return;
    }
    if (p.riding || p.aksi || d > JAUH) return this.buang();
    if (this.tahap !== 'geletak') { if (p.kendali !== this.gerak) this.buang(); return; } // kendalinya diambil yang lain
    if (!bebas || p.kendali || !p.grounded) { this.diam = 0; return; }
    const a = input.axis(); this.diam = Math.hypot(a.x, a.y) > 0.2 || sibuk ? 0 : this.diam + dt; this.lelah -= dt;
    if (d < DEKAT) this.ambil(); else if (this.diam > DIAM && this.lelah <= 0) { this.tahap = 'datang'; this.t = 0; p.vel.set(0, 0, 0); p.kendali = this.gerak; }
  }
  /** Tangan dan sandalnya. Panggil setelah badan Farel digerakkan. */
  akhir(dt: number) {
    if (this.usai || this.tahap === 'terbang' || this.tahap === 'geletak') return; const { p, m, aku, t } = this, y = p.yaw, c = p.char;
    if (this.tahap === 'ambil') {
      aku.raihKe = t > 0.12 && t < TARUH + 0.1 ? 1 : 0; const kaki = V.set(p.pos.x + Math.cos(y) * 0.075 + Math.sin(y) * 0.2, walkHeight(p.pos.x, p.pos.z) + 0.02, p.pos.z - Math.sin(y) * 0.075 + Math.cos(y) * 0.2);
      if (t >= PEGANG && t < TARUH) { const q = kaki.clone(); q.y += 0.1; aku.tuju = (w) => w.copy(q); } else if (t < PEGANG) aku.tuju = null;
      if (t >= TARUH) { if (aku.klip === 'pungut') aku.main('pakaiSandal'); m.position.lerp(kaki, Math.min(1, dt * 16)); m.rotation.set(0, y, 0); }
      if (t >= MASUK && !this.dipakai) { this.dipakai = true; m.visible = false; c.sandalSebelah(false); sfx.guncang(0.25); }
    }
    aku.lihat = this.dipakai ? null : 'sandal'; aku.update(dt, -1, (_, ke) => ke.copy(m.position), true, m.position, this.tahap === 'datang');
    if (this.tahap === 'ambil' && t >= PEGANG && t < TARUH) { c.genggam('R'); c.telapakTangan('R', m.position); m.rotation.set(-1.15 * Math.max(0, 1 - (t - PEGANG) / (TARUH - PEGANG)), y, 0, 'YXZ'); const u = (t - PEGANG) / LURUS; if (u < 1) m.quaternion.copy(Q.copy(this.q0).slerp(m.quaternion, u)); m.position.sub(V.set(0, 0, -0.055).applyQuaternion(m.quaternion)); }
    if (this.tahap === 'ambil' && t >= SELESAI) this.buang();
  }
  /** Selesai, atau disudahi karena ada adegan, naik sepeda, atau pergi jauh: sandalnya sudah di kaki. */
  buang() { if (this.usai) return; this.usai = true; this.dunia?.buang(); this.dunia = this.lepasan = null; if (this.p.kendali === this.gerak) this.p.kendali = null; this.m.removeFromParent(); this.m.geometry.dispose(); this.p.char.sandalSebelah(false); this.p.char.usaiEkspresi(); }
}
