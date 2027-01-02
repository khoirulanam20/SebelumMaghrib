import * as THREE from 'three';
import { suaraDialog } from '../../core/audio';
import type { NamaKlip } from '../../actors/gerak';
import { wrap } from '../../actors/player';
import type { Mood } from '../../actors/wardrobe';
import { resolveCircle } from '../../world/collision';
import { walkHeight } from '../../world/layout';
import { Pemeran, bacaan, type Titik } from '../pemeran';
import type { Dunia, Orang } from './jenis';

// Farel dan satu orang yang berdiri berhadapan untuk menyerahkan sesuatu: mendekat, menghadap, bicara bergantian, dan barangnya pindah dari tangan ke tangan.
/** Jarak berdirinya (m), dan paling lama ia melangkah mendekat (detik). */
const DEKAT = 0.92, RAPAT = 0.74, SABAR = 2.6, V = new THREE.Vector3();
export const mulus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
export type Siapa = 'Farel' | 'dia';

export class Berdua {
  readonly aku: Pemeran; readonly dia: Pemeran; /** Sudah berdiri berhadapan. */ sampai = false; private sabar = 0; private maju = false;
  private kata: { siapa: Siapa; t: number; lama: number; teks: string } | null = null;
  /** `nama` = tulisan namanya di bawah layar. `sisi` = tangan yang dipakai orang itu. */
  constructor(private d: Dunia, readonly n: Orang & { duduk?: number }, private nama: string, private sisi: 'L' | 'R' = 'R', private sisiFarel: 'L' | 'R' = 'R') { this.aku = new Pemeran('Farel', d.player.char, null); this.dia = new Pemeran('dia', n.c, n); this.aku.mood = this.dia.mood = 'senang'; this.aku.lihat = 'dia'; this.dia.lihat = 'Farel'; n.patuh = true; n.ke = undefined; d.player.kendali = (dt) => this.jalan(dt); }
  get bicara() { return !!this.kata; }
  badan(s: Siapa) { return s === 'Farel' ? this.aku : this.dia; }
  ucap(siapa: Siapa, teks: string | null, klip: NamaKlip | null = null, mood: Mood = 'senang') {
    const m = this.badan(siapa); m.mood = mood; if (klip) m.main(klip); if (!teks) return; this.kata = { siapa, t: 0, lama: bacaan(teks), teks }; this.d.hud.gumam(siapa === 'Farel' ? 'Farel' : this.nama, teks, 30);
  }
  private jalan(dt: number) {
    const { n } = this, p = this.d.player, dx = n.x - p.pos.x, dz = n.z - p.pos.z, l = Math.hypot(dx, dz) || 1, kurang = l - DEKAT; let v = 0;
    if (!this.sampai) { this.sabar += dt; const mundur = l < RAPAT; if ((!mundur && kurang < 0.03) || this.sabar > SABAR) this.sampai = true; else { v = mundur ? -0.7 : Math.min(1.5, 0.5 + kurang * 2); const s = Math.min(v * dt, kurang); const q = { x: p.pos.x + (dx / l) * (mundur ? v * dt : s), z: p.pos.z + (dz / l) * (mundur ? v * dt : s) }; if (resolveCircle(q, 0.2) && this.sabar > 0.8) this.sampai = true; p.pos.x = q.x; p.pos.z = q.z; } }
    p.pos.y += (walkHeight(p.pos.x, p.pos.z) - p.pos.y) * Math.min(1, dt * 16); p.yaw += wrap(Math.atan2(dx, dz) - p.yaw) * Math.min(1, dt * 9); p.speed = Math.abs(v); p.pose = this.maju ? 'jalan' : 'diam'; this.maju = v !== 0; p.sync(dt);
    if (!n.duduk) n.yaw += wrap(Math.atan2(-dx, -dz) - n.yaw) * Math.min(1, dt * 7);
  }
  update(dt: number) {
    const k = this.kata; if (!k) return; k.t += dt; const sisa = suaraDialog.sisa(); if (sisa !== null) k.lama = Math.min(k.t + sisa, suaraDialog.lama(bacaan(k.teks)) + 1); if (k.t >= k.lama) { this.kata = null; this.d.hud.gumam(null); }
  }
  /** Tempat bertemunya kedua tangan. */
  tengah(v: THREE.Vector3) { const p = this.d.player.pos, { n } = this; return v.set((p.x + n.x) / 2, p.y + 0.74, (p.z + n.z) / 2); }
  tangan(s: Siapa) { return s === 'Farel' ? this.sisiFarel : this.sisi; }
  telapak(s: Siapa, v: THREE.Vector3) { return this.badan(s).rig.telapakTangan(this.tangan(s), v); }
  /** Tangannya menuju titik ini; null = ditarik lagi. */
  raih(s: Siapa, ke: ((v: THREE.Vector3) => THREE.Vector3) | null) { const m = this.badan(s); if (this.tangan(s) === 'L') m.tujuKiri = ke; else { if (ke) m.tuju = ke; m.raihKe = ke ? 1 : 0; } }
  akhir(dt: number) {
    const { kata } = this, p = this.d.player, sisa = suaraDialog.sisa(), keras = !kata ? -1 : sisa === null ? Math.max(0, Math.min(1, 0.45 + 0.75 * Math.sin(kata.t * 17) * Math.sin(kata.t * 5.3))) : suaraDialog.keras();
    const titik = (q: Titik, v: THREE.Vector3) => (typeof q !== 'string' ? v.set(q[0], q[1], q[2]) : this.badan(q === 'Farel' ? 'Farel' : 'dia').rig.kepala(v)), suara = (s: Siapa) => (kata?.siapa === s ? keras : -1);
    this.aku.update(dt, suara('Farel'), titik, true, p.pos, this.maju); this.dia.update(dt, suara('dia'), titik, true, p.pos, !!this.n.duduk);
  }
  tutup() { if (this.kata) this.d.hud.gumam(null); this.kata = null; const p = this.d.player; p.kendali = null; this.n.patuh = false; p.char.suapan = this.n.c.suapan = null; p.char.usaiEkspresi(); this.n.c.usaiEkspresi(); }
}

/** Barang yang berpindah dari tangan satu orang ke tangan yang lain. */
export class Oper {
  private t = -1; private lalu: THREE.Vector3 | null = null;
  /** Lama mengulurkan, berpindah, dan menarik tangan (detik). */ static readonly LAMA = [0.55, 0.3, 0.5];
  /** `taruh` memasang barangnya di titik itu, menghadap ke `yaw`. */
  constructor(private b: Berdua, public di: Siapa, private taruh: (v: THREE.Vector3, yaw: number, siapa: Siapa) => void) {}
  mulai() { this.t = 0; }
  get jalan() { return this.t >= 0; }
  /** Dipanggil tiap frame sesudah `b.akhir`. Mengembalikan true sekali, begitu barangnya sudah di tangan yang baru dan tangannya ditarik. */
  akhir(dt: number): boolean {
    const { b } = this, [a, c, e] = Oper.LAMA, lain: Siapa = this.di === 'Farel' ? 'dia' : 'Farel'; let beres = false;
    if (this.t >= 0) {
      const lama = this.t; this.t += dt; const ke = (v: THREE.Vector3) => b.tengah(v);
      if (this.t < a + c) for (const s of [this.di, lain]) { b.raih(s, s === this.di || this.t > 0.15 ? ke : null); b.badan(s).rig.genggam(b.tangan(s), s === this.di ? 0.8 : 0.35); }
      if (lama < a && this.t >= a) this.lalu = b.telapak(this.di, new THREE.Vector3());
      if (this.lalu && this.t >= a + c) { this.lalu = null; this.di = lain; for (const s of ['Farel', 'dia'] as const) b.raih(s, null); }
      if (this.t >= a + c + e) { this.t = -1; beres = true; }
    }
    const yaw = b.badan(this.di).rig.root.rotation.y; b.telapak(this.di, V); if (this.lalu) V.copy(this.lalu).lerp(b.telapak(lain, V), mulus((this.t - a) / c)); b.badan(this.di).rig.genggam(b.tangan(this.di), 0.85); this.taruh(V, yaw, this.di); return beres;
  }
}
