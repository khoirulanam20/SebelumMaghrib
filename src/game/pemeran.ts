import * as THREE from 'three';
import type { Rig } from '../actors/rig';
import { TANGAN_KLIP } from '../actors/tangan';
import { KLIP, N, PANJANG, Pegas, ambil, type NamaKlip } from '../actors/gerak';
import type { Bibir, Mood } from '../actors/wardrobe';
import type { Orang } from './kegiatan/jenis';

export type P3 = [x: number, y: number, z: number];
/** Nama tokoh (kepalanya diikuti), 'sandal', atau titik di dunia. */
export type Titik = string | P3;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), batas = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Lama membaca kalimat yang belum punya rekaman (detik). */
export const bacaan = (t: string) => Math.max(1.3, 0.7 + t.length * 0.062);
const V = new THREE.Vector3(), W = new THREE.Vector3(), U = new THREE.Vector3();

export type Badan = Rig & { ekspresi(m: Mood, b: Bibir, l: -1 | 0 | 1, k: boolean): void; usaiEkspresi(): void };
/** Satu orang yang badannya digerakkan adegan atau obrolan: tubuh, wajah, mulut, dan tatapan. */
export class Pemeran {
  readonly pegas = new Pegas(); mood: Mood = 'biasa'; lihat: Titik | null = null; raih = 0; raihKe = 0; /** Yang dituju tangan kanan; kosong = benda adegan. */ tuju: ((v: THREE.Vector3) => THREE.Vector3) | null = null; /** Yang dituju tangan kiri. */ tujuKiri: ((v: THREE.Vector3) => THREE.Vector3) | null = null; raihKiri = 0; /** Arah benda yang digenggam kedua tangan, di dunia. */ gagang: THREE.Vector3 | null = null; klip: NamaKlip | null = null; /** Matanya terpejam. */ merem = false; private t = 0; private umur = Math.random() * 20; private kedip = 1 + Math.random() * 3; private ke = new Float32Array(PANJANG);
  private giliran = Math.floor(Math.random() * 3); private bibir: Bibir = 0; private bibirT = 0; private maju = Math.random() * 6;
  constructor(readonly nama: string, readonly rig: Badan, readonly orang: Orang | null) {}
  private akhirKiri = new THREE.Vector3();
  main(k: NamaKlip | null) { this.klip = k; this.t = 0; }
  /** `keras` = kerasnya suara 0..1 kalau sedang bicara, atau -1. `jalan` = kakinya sedang melangkah, jadi badannya tidak ikut bergoyang. */
  update(dt: number, keras: number, titik: (q: Titik, ke: THREE.Vector3) => THREE.Vector3, aktif: boolean, sandal: THREE.Vector3, jalan = false) {
    const { ke, rig } = this; this.umur += dt; this.t += dt; const bicara = keras >= 0;
    if (this.klip && !(KLIP[this.klip] as { ulang?: boolean }).ulang && this.t >= KLIP[this.klip].lama) this.klip = null;
    if (!aktif) this.klip = null; else if (bicara && !this.klip) { this.klip = (['bicaraA', 'bicaraB', 'bicaraC'] as const)[this.giliran++ % 3]; this.t = 0; }
    if (this.klip) ambil(KLIP[this.klip], this.t, ke); else ke.fill(0);
    let lirik: -1 | 0 | 1 = 0;
    if (aktif) {
      // berat badan berpindah kaki, dan badan tidak pernah benar-benar diam
      const u = this.umur + this.maju, geser = jalan || ke[N.duduk] ? 0 : Math.tanh(Math.sin(u * 0.62) * 2.2); ke[N.geser] += geser * 0.022; ke[N.pinggul + 2] += geser * 0.035; ke[N.dada + 2] -= geser * 0.04; ke[N.dada] += Math.sin(u * 1.9) * 0.012; ke[N.leher + 2] += Math.sin(u * 0.83) * 0.03;
      if (bicara) { ke[N.leher] += Math.sin(u * 7.3) * 0.05 * keras + 0.04 * keras; ke[N.leher + 1] += Math.sin(u * 2.7) * 0.07; ke[N.leher + 2] += Math.sin(u * 3.9) * 0.04; }
      if (this.lihat) {
        const q = titik(this.lihat, V), k = rig.kepala(W), dx = q.x - k.x, dz = q.z - k.z, d = wrap(Math.atan2(dx, dz) - rig.root.rotation.y), a = batas(d, -1.35, 1.35);
        ke[N.leher + 1] += a * 0.62; ke[N.dada + 1] += a * 0.22; ke[N.leher] += batas(-Math.atan2(q.y - k.y, Math.hypot(dx, dz)), -0.45, 0.6) * 0.85;
        const sisa = d - (this.pegas.v[N.leher + 1] + this.pegas.v[N.dada + 1]); lirik = sisa > 0.24 ? 1 : sisa < -0.24 ? -1 : 0; // mata sampai lebih dulu daripada kepala
      }
    }
    const tangan = this.klip && TANGAN_KLIP[this.klip]; if (tangan) for (const n of ['L', 'R'] as const) if (tangan[n]) rig.bentuk(n, tangan[n]);
    this.pegas.update(dt, ke); rig.lakon(this.pegas.v);
    this.raih += (this.raihKe - this.raih) * Math.min(1, dt * 7); if (this.raih > 0.01) rig.raih('R', this.tuju ? this.tuju(U) : sandal, this.raih, this.tuju && this.gagang);
    this.raihKiri += ((this.tujuKiri && aktif ? 1 : 0) - this.raihKiri) * Math.min(1, dt * 7); if (this.raihKiri > 0.01) { if (this.tujuKiri) this.tujuKiri(this.akhirKiri); rig.raih('L', this.akhirKiri, this.raihKiri, this.gagang); }
    if (!aktif) return;
    if ((this.kedip -= dt) < -0.11) this.kedip = 1.6 + Math.random() * 3.2;
    if ((this.bibirT -= dt) <= 0) { const b: Bibir = !bicara ? 0 : keras > 0.5 ? 2 : keras > 0.12 ? 1 : 0; if (b !== this.bibir) { this.bibir = b; this.bibirT = 0.07; } }
    rig.ekspresi(this.mood, this.bibir, lirik, this.merem || this.kedip < 0);
  }
}
