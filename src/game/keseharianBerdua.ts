import * as THREE from 'three';
import { sfx, mainkan } from '../core/audio';
import { soft } from '../core/materials';
import { LINGKARAN, PLACES, walkHeight, type P2 } from '../world/layout';
import type { DuniaKeseharian } from './keseharian';
import type { Aktor, Sesi } from './keseharianLaku';
import { BUBAR_BOLA, LETAK, PULANG } from './tokoh';

// Permainan berdua di sela kesehariannya: Rangga dan Dafa saling mengoper, Nabila dan Rizky main kelereng.
type Jalan = (a: Aktor, ke: P2) => boolean;
const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), arah = (a: P2, b: P2) => Math.atan2(b.x - a.x, b.z - a.z);

abstract class Berdua implements Sesi {
  usai = false; aktif = false; readonly dua: Aktor[]; protected t = 0; protected lama = 0; protected g = 0; private jeda = 3; private sabar = 0;
  constructor(protected d: DuniaKeseharian, a: Aktor, b: Aktor, protected jalan: Jalan) { this.dua = [a, b]; }
  protected abstract boleh(): boolean; protected abstract mulai(): boolean; protected abstract main(dt: number): void; abstract saat(a: Aktor): void;
  protected abstract di(a: Aktor): boolean;
  private get siap() { return this.jeda <= 0 && this.dua.every((a) => a.hidup && !a.sesi && this.di(a)) && this.boleh(); }
  /** Yang sudah selesai duluan menunggu temannya. */
  menunggu(a: Aktor) { return !this.aktif && this.dua.includes(a) && this.siap; }
  update(dt: number) {
    if (this.aktif) { this.t += dt; if (this.dua.some((a) => !a.hidup) || !this.boleh()) return this.putus(); return this.main(dt); }
    if (this.jeda > 0) { this.jeda -= dt; this.sabar = 0; return; }
    if (!this.siap) return; if ((this.sabar += dt) > 20) { this.jeda = 15; return; }
    if (this.dua.some((a) => a.tahap !== 'diam')) return; this.t = 0; if (!this.mulai()) { this.jeda = 20; for (const a of this.dua) a.sesi = null; this.usai = true; return; }
    this.aktif = true; for (const a of this.dua) { a.sesi = this; a.simpan(); }
  }
  putus() { if (!this.aktif) return; this.aktif = false; this.usai = true; this.jeda = 22 + Math.random() * 18; this.beres(); }
  protected beres() {}
  protected ingat(a: Aktor, mood: 'biasa' | 'senang' | 'kesal' | 'kaget', klip: Parameters<Aktor['m']['main']>[0]) { a.m.mood = mood; a.m.main(klip); }
}

/** Saling mengoper dengan bola yang ada di lapangan. Farel yang mendekat ke bolanya selalu boleh mengambilnya. */
export class Oper extends Berdua {
  private fase: 'ambil' | 'siap' | 'ayun' | 'gulir' = 'ambil'; private f = 0; private lepas = false; private meleset = false; private tuju: P2 = { x: 0, z: 0 };
  protected di(a: Aktor) { return a.tempat === LETAK.mainBola.Rangga || a.tempat === LETAK.mainBola.Dafa; }
  private get punyaKita() { const b = this.d.ball; return b.lepas && b.diluar < 0.2 && !b.saatTendang && jarak(this.d.farel.pos, b.pos) > (this.d.farel.riding ? 3 : 2); }
  protected boleh() { const { s, ball } = this.d; return !('anakKota' in s.misi) && s.hour < BUBAR_BOLA && this.punyaKita && this.dua.some((a) => jarak(ball.pos, a.tempat!) < 5.5); }
  update(dt: number) { this.bawaBola(); super.update(dt); }
  /** Selagi tidak ada yang melihat, bolanya sudah mereka bawa ke dekat tempatnya. */
  private bawaBola() {
    const { d } = this, { ball: b, s } = d, q = LETAK.mainBola.Rangga, f = d.farel.pos, l = jarak(f, q); if (l < 28 || l > 70 || jarak(b.pos, q) < 5.5 || jarak(b.pos, f) < 28 || !b.lepas || b.saatTendang || 'anakKota' in s.misi || s.hour > BUBAR_BOLA) return;
    if (this.dua.some((a) => a.n.pergi || a.n.jalan || d.letak(a.t) !== LETAK.mainBola[a.t as 'Rangga' | 'Dafa']) || d.terlihat(b.pos) || d.terlihat(q)) return; b.taruh(q.x + 0.35, q.z + 0.75);
  }
  protected mulai() {
    const { ball } = this.d, [r, d] = this.dua; this.lama = 24 + Math.random() * 14; this.g = jarak(ball.pos, r.n) < jarak(ball.pos, d.n) ? 0 : 1; this.fase = 'ambil'; this.f = 0; this.meleset = false;
    // Dafa menjauh sedikit supaya ada jarak untuk mengoper
    const q = d.tempat!; return this.jalan(d, { x: q.x + 2.2, z: q.z + 2.4 });
  }
  protected main(dt: number) {
    const b = this.d.ball, a = this.dua[this.g], c = this.dua[1 - this.g], v = Math.hypot(b.vel.x, b.vel.z); this.f += dt; if (!c.n.ke) c.hadap(arah(c.n, b.pos));
    if (this.fase === 'gulir') { // `a` yang menerima
      if (!a.n.ke) a.hadap(arah(a.n, b.pos)); const l = jarak(a.n, b.pos); if (this.meleset && this.f > 0.75 && !this.lepas) { this.lepas = true; this.ingat(a, 'kaget', 'kaget'); this.ingat(c, 'senang', 'tertawa'); }
      if (l < 0.62 && v > 0.5) b.vel.multiplyScalar(Math.exp(-dt * 14)); // ditahan telapak kaki
      if (v < 0.35 || this.f > 4) { b.vel.set(0, b.vel.y, 0); this.fase = 'ambil'; this.f = 0; if (this.t > this.lama && !a.n.ke && !c.n.ke) return this.putus(); }
      return;
    }
    if (this.fase === 'ambil') {
      const y = arah(b.pos, c.n), x = b.pos.x - Math.sin(y) * 0.52, z = b.pos.z - Math.cos(y) * 0.52, l = Math.hypot(a.n.x - x, a.n.z - z);
      if (l < 0.16) { if (a.n.ke === a.keKu) a.n.ke = undefined; this.fase = 'siap'; this.f = 0; if (this.meleset) { this.meleset = false; this.ingat(a, 'biasa', null); this.ingat(c, 'biasa', null); } return; }
      if (this.f > 9 || Math.hypot(x - a.tempat!.x, z - a.tempat!.z) > 6.5) return this.putus();
      if ((!a.n.ke || Math.abs(this.tuju.x - x) + Math.abs(this.tuju.z - z) > 0.25) && !(this.meleset && this.f < 0.5)) { this.tuju.x = x; this.tuju.z = z; if (!this.jalan(a, this.tuju)) return this.putus(); } return;
    }
    a.hadap(arah(a.n, c.n)); if (this.fase === 'siap') { if (this.f > 0.75 && !c.n.ke) { this.fase = 'ayun'; this.f = 0; a.m.main('tendang'); } else if (this.f > 8) this.putus(); return; }
    if (this.f < 0.15) return; if (jarak(a.n, b.pos) > 0.95) return this.putus();
    const l = jarak(b.pos, c.n); this.meleset = this.g === 0 && Math.random() < 0.35; this.lepas = false; const y = arah(b.pos, c.n) + (this.meleset ? (Math.random() < 0.5 ? -1 : 1) * 0.3 : (Math.random() - 0.5) * 0.08), k = l * 0.96 + (this.meleset ? 1.7 : 1.15);
    b.vel.set(Math.sin(y) * k, 0.5, Math.cos(y) * k); mainkan('tendang', { pos: b.pos, vol: 0.45, ref: 3, laju: 1.15 + Math.random() * 0.1 }); this.g = 1 - this.g; this.fase = 'gulir'; this.f = 0;
  }
  private P: [number, number, number] = [0, 0, 0];
  saat(a: Aktor) { const b = this.d.ball.pos; this.P[0] = b.x; this.P[1] = b.y; this.P[2] = b.z; a.m.lihat = this.fase === 'siap' && a === this.dua[this.g] && this.f < 0.5 ? this.dua[1 - this.g].t : this.P; }
  akhir(_dt: number) {}
}

const C = PLACES.kelereng, R = 0.03, SASARAN = 6, WARNA = [0x3f8fd8, 0xe2574c, 0x59b36a, 0xf0b93a, 0x9a63c4, 0xf08a3c, 0xf4f1ea];
/** Nabila dan Rizky di lingkaran depan benteng: bergiliran menyentil, yang kena bersorak, yang lain protes. */
export class Kelereng extends Berdua {
  private m: THREE.InstancedMesh | null = null; private o = new THREE.Object3D(); private b = Array.from({ length: SASARAN + 1 }, () => ({ x: 0, z: 0, vx: 0, vz: 0 })); private fase: 'datang' | 'bidik' | 'gulir' | 'hasil' = 'datang'; private f = 0; private kena = -1; private rencana = -1; private putaran = 0; private P: [number, number, number] = [0, 0, 0]; private V = new THREE.Vector3();
  protected di(a: Aktor) { return a.tempat === LETAK.benteng.Nabila || a.tempat === LETAK.benteng.Rizky; }
  protected boleh() { const { s, farel } = this.d; return !('temanPertama' in s.misi) && s.hour < PULANG - 0.15 && jarak(farel.pos, C) > 0.9; }
  private pinggir(a: Aktor): P2 { const y = arah(C, a.tempat!); return { x: C.x + Math.sin(y) * (LINGKARAN + 0.35), z: C.z + Math.cos(y) * (LINGKARAN + 0.35) }; }
  protected mulai() {
    this.fase = 'datang'; this.f = 0; this.g = Math.random() < 0.5 ? 0 : 1; this.putaran = 0; this.b.forEach((q, i) => { const a = i * 1.26, r = i ? 0.2 : 0; q.x = C.x + Math.cos(a) * r; q.z = C.z + Math.sin(a) * r; q.vx = q.vz = 0; });
    return this.dua.every((a) => this.jalan(a, this.pinggir(a)));
  }
  protected main(dt: number) {
    const a = this.dua[this.g], c = this.dua[1 - this.g], k = this.b[SASARAN]; this.f += dt;
    if (this.fase === 'datang') { if (this.dua.some((q) => q.n.ke)) { if (this.f > 9) this.putus(); return; } for (const q of this.dua) { q.hadap(arah(q.n, C)); q.m.main('jongkok'); } this.pasang(); return this.ganti('bidik'); }
    if (this.fase === 'bidik') {
      const y = arah(a.n, C), r = 0.42; k.x = a.n.x + Math.sin(y) * r; k.z = a.n.z + Math.cos(y) * r; k.vx = k.vz = 0; if (this.f < 1.7) return;
      const sisa = this.sisa(); this.rencana = sisa.length && Math.random() < 0.6 ? sisa[Math.floor(Math.random() * sisa.length)] : -1; const q = this.rencana >= 0 ? this.b[this.rencana] : { x: C.x + 0.5 * Math.cos(y), z: C.z - 0.5 * Math.sin(y) }, w = arah(k, q); k.vx = Math.sin(w) * 2.9; k.vz = Math.cos(w) * 2.9; this.kena = -1; if (a.jarak < 9) sfx.kelereng(0.2); return this.ganti('gulir');
    }
    for (const q of this.b) { const v = Math.hypot(q.vx, q.vz); if (!v) continue; const n = Math.max(0, v - 1.2 * dt * (1 + v * 0.35)); q.vx *= n / v; q.vz *= n / v; q.x += q.vx * dt; q.z += q.vz * dt; }
    if (this.fase === 'gulir') {
      if (this.rencana >= 0 && this.kena < 0) { const q = this.b[this.rencana], l = jarak(k, q); if (l < 0.09) { this.kena = this.rencana; const y = arah(k, q) + (Math.random() - 0.5) * 0.5; q.vx = Math.sin(y) * 2.5; q.vz = Math.cos(y) * 2.5; k.vx *= 0.15; k.vz *= 0.15; if (a.jarak < 9) sfx.kelereng(0.6); } }
      if (this.f < 1.3) return; if (this.kena >= 0) { this.ingat(a, 'senang', 'sorak'); this.ingat(c, 'kesal', Math.random() < 0.5 ? 'tunjuk' : 'geleng'); } else this.ingat(a, 'biasa', 'garuk'); return this.ganti('hasil');
    }
    if (this.f < (this.kena >= 0 ? 2 : 1.4)) return; this.g = 1 - this.g; this.putaran++; if (this.putaran >= 7 || !this.sisa().length) return this.putus(); for (const q of this.dua) this.ingat(q, 'biasa', 'jongkok'); this.ganti('bidik');
  }
  private ganti(f: Kelereng['fase']) { this.fase = f; this.f = 0; }
  /** Yang masih di dalam lingkaran. */
  private sisa() { const h: number[] = []; for (let i = 0; i < SASARAN; i++) if (jarak(this.b[i], C) < LINGKARAN) h.push(i); return h; }
  private pasang() {
    if (!this.m) { this.m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), soft({}), SASARAN + 1); this.m.frustumCulled = false; this.m.castShadow = true; const w = new THREE.Color(); WARNA.forEach((q, i) => this.m!.setColorAt(i, w.set(q))); this.d.scene.add(this.m); } this.m.visible = true;
  }
  protected beres() { if (this.m) this.m.visible = false; for (const a of this.dua) if (a.hidup) { a.m.raihKe = 0; } }
  saat(a: Aktor) { const q = this.b[SASARAN]; this.P[0] = this.fase === 'gulir' ? q.x : C.x; this.P[1] = 0.05; this.P[2] = this.fase === 'gulir' ? q.z : C.z; a.m.lihat = this.fase === 'hasil' ? this.dua[a === this.dua[0] ? 1 : 0].t : this.P; }
  private titikR = (v: THREE.Vector3) => { const q = this.b[SASARAN]; return this.fase === 'bidik' ? v.set(q.x, walkHeight(q.x, q.z) + 0.07, q.z) : v.copy(this.V); };
  akhir(_dt: number) {
    if (!this.aktif || !this.m || this.fase === 'datang') return; const a = this.dua[this.g];
    for (const q of this.dua) { const bidik = q === a && this.fase === 'bidik'; if (bidik) { q.m.tuju = this.titikR; this.titikR(this.V); q.n.c.genggam('R', 0.7); } q.m.raihKe = bidik ? 1 : 0; }
    for (let i = 0; i <= SASARAN; i++) { const q = this.b[i], r = i === SASARAN ? R * 1.3 : R; this.o.position.set(q.x, walkHeight(q.x, q.z) + 0.024 + r, q.z); this.o.scale.setScalar(r); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); } this.m.instanceMatrix.needsUpdate = true;
  }
}
