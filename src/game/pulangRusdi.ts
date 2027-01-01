import * as THREE from 'three';
import { WARGA } from '../actors/warga';
import type { Look } from '../actors/character';
import { diJalanRaya, makeVehicle, type Kendaraan } from '../actors/vehicles';
import { Loop } from '../core/audio';
import { dekatDi } from '../world/jalur';
import { DESA, HALTE, HOUSES, diTapak, walkHeight, type P2 } from '../world/layout';
import { AlatWarga } from './alatWarga';
import type { Npc } from './game';
import { RUSDI } from './giliranWarga';
import type { GameState } from './state';
import { ambang, depan } from './tetanggaTempat';
import type { Tempat } from './tokoh';

// Pak Rusdi pulang dari lapak ikannya di pasar: turun dari angkot di halte kampung sambil membawa ember kosong, lalu berjalan ke rumahnya di Gang Kebon.
export interface DuniaRusdi {
  scene: THREE.Scene; s: GameState; farel: P2; tambah(look: Look, di: P2, yaw: number): Npc; lepas(n: Npc): void; kirim(n: Npc, ke: Tempat | null, rumah: P2, laju: number): void; pintu(i: number): void; terlihat(q: P2): boolean; sibuk(n: Npc): boolean;
  /** Lapaknya di pasar sudah ditinggal. */ lapakKosong(): boolean; pejalan(q: P2): void; lengang(q: P2): boolean; depan(q: P2, yaw: number): number;
}
const RUMAH = 23, LAJUR = 1.4, S = dekatDi(DESA, HALTE.x, HALTE.z).s, DARI = 105, SAMPAI = 120, TURUN = diTapak(HALTE, 0.2, 1.9), jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);
const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
type Tahap = 'naik' | 'lompat' | 'turun' | 'jalan' | 'masuk';
export class PulangRusdi {
  private n: Npc | null = null; private alat = new AlatWarga('ember'); private k: Kendaraan | null = null; private mesin = new Loop('angkot', { ref: 6 }); private tahap: Tahap = 'jalan'; private j = 0; private v = 0; private t = 0; private putar = 0; private hari = 0; private ketuk = false;
  private jamLalu = -99; private hariLalu = 0;
  constructor(private d: DuniaRusdi) {}
  private buang() { if (this.n) { this.alat.buang(); this.d.lepas(this.n); this.n = null; } this.buangAngkot(); }
  private buangAngkot() { this.mesin.henti(); this.k?.buang(); this.k = null; }
  private buat(di: P2, yaw: number) { const n = this.d.tambah(WARGA.ikan, di, yaw); n.c.root.rotation.y = yaw; this.alat = new AlatWarga('ember'); this.ketuk = false; return (this.n = n); }
  /** Melompat ke jam ini: sedang di jalan, atau sudah di rumah. */
  langsung() {
    this.buang(); const { d } = this, h = d.s.hour; this.hari = 0; if (h < RUSDI[0] + 0.05) return; this.hari = d.s.day; const n = this.buat(TURUN, 0); this.berjalan(n); const j = n.jalan, maju = (h - RUSDI[0] - 0.05) * 120 * 1.35; if (!j || maju > j.rute.length - 3) return this.buang();
    j.s = maju; const q = j.rute[Math.floor(maju)], w = j.rute[Math.floor(maju) + 1]; j.s = Math.floor(maju); n.x = q.x; n.z = q.z; n.yaw = n.c.root.rotation.y = Math.atan2(w.x - q.x, w.z - q.z);
  }
  private berjalan(n: Npc) { this.d.kirim(n, { ...depan(RUMAH), yaw: HOUSES[RUMAH].rot + Math.PI }, depan(RUMAH), 1.35); this.tahap = 'jalan'; this.t = 0; }
  private letak(dt: number) { const g = this.k!.g, a = diJalanRaya(S + this.j, LAJUR), b = diJalanRaya(S + this.j - 0.5, LAJUR), yaw = Math.atan2(b.x - a.x, b.z - a.z), y = g.position.y, y0 = g.rotation.y; g.position.set(a.x, walkHeight(a.x, a.z), a.z); g.rotation.y = yaw; if (dt > 0) this.putar += (Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0)) / dt - this.putar) * Math.min(1, dt * 8); this.k!.maju(dt, this.v, { putar: this.putar, naik: g.position.y - y }); this.mesin.atur(0.35 + this.v * 0.05, 0.8 + this.v * 0.05, g.position); }
  /** Farel di depan angkotnya. */
  private hadang() { const g = this.k!.g, s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y), dx = this.d.farel.x - g.position.x, dz = this.d.farel.z - g.position.z, m = dx * s + dz * c; return m > 0 && m < 4 + this.v * this.v / 6 && Math.abs(dx * c - dz * s) < 1.5; }

  update(dt: number) {
    const { d } = this, { s } = d, lewat = (s.day - this.hariLalu) * 24 + s.hour - this.jamLalu; this.hariLalu = s.day; this.jamLalu = s.hour; if (lewat > 0.12 || lewat < -0.01) return this.langsung(); if (this.n && this.hari !== s.day) this.buang(); this.angkot(dt);
    if (!this.n) {
      if (this.hari === s.day || s.hour < RUSDI[0] || s.hour > RUSDI[1] + 1 || !d.lapakKosong()) return;
      if (jarak(d.farel, HALTE) > 95) { if (d.terlihat(HALTE)) return; this.hari = s.day; return this.berjalan(this.buat(TURUN, 0)); }
      const q = diJalanRaya(S + DARI, LAJUR); if (jarak(d.farel, q) < 50 || !d.lengang(q)) return; this.hari = s.day; this.k = makeVehicle('angkot', 0x3f9a6a); d.scene.add(this.k.g); this.j = DARI; this.v = 7; this.putar = 0; this.letak(0);
      const n = this.buat(q, 0); n.tempel = { g: this.k.g, di: new THREE.Vector3(0.74, 0.34, -0.02), yaw: 0 }; n.tekun = true; this.tahap = 'naik'; return;
    }
    const n = this.n; if (d.sibuk(n)) return; this.t += dt;
    if (this.tahap === 'naik') { if (this.j > 0.05 || this.v > 0.05) { this.t = 0; return; } if (this.t < 0.7) return; this.tahap = 'lompat'; this.t = 0; return; }
    if (this.tahap === 'lompat') { // berbalik ke luar dulu, lalu turun selangkah
      const g = this.k!.g, p = n.tempel!, a = halus(this.t / 0.45), b = halus((this.t - 0.45) / 0.5), x = 0.74 + 0.62 * b, tanah = walkHeight(g.position.x + Math.cos(g.rotation.y) * x, g.position.z - Math.sin(g.rotation.y) * x) - g.position.y; p.yaw = (a * Math.PI) / 2; p.di.set(x, 0.34 + (tanah - 0.34) * b * b, -0.02); if (this.t < 0.98) return;
      const q = { x: n.x, z: n.z }; n.tempel = undefined; n.yaw = g.rotation.y + Math.PI / 2; n.x = q.x; n.z = q.z; n.ke = { x: g.position.x + Math.cos(g.rotation.y) * 2, z: g.position.z - Math.sin(g.rotation.y) * 2 }; n.laju = 1; n.tekun = false; this.tahap = 'turun'; this.t = 0; return; }
    if (this.tahap === 'turun') { if (n.ke && this.t < 5) return; n.ke = undefined; if (this.t < 2.6) return; return this.berjalan(n); }
    const l = jarak(n, depan(RUMAH));
    if (this.tahap === 'jalan') { if (l < 2.5 && !this.ketuk) { this.ketuk = true; d.pintu(RUMAH); } if (n.jalan) return; if (l > 1) return this.berjalan(n); d.pintu(RUMAH); n.ke = ambang(RUMAH); n.laju = 1.1; this.tahap = 'masuk'; this.t = 0; return; }
    if (!n.pergi) { if (jarak(n, ambang(RUMAH)) > 0.25 && (this.t < 7 || d.terlihat(n))) { n.ke ??= ambang(RUMAH); n.laju = 1.1; return; } n.ke = undefined; n.pergi = true; return; } if (n.luar || n.bukaan) return; this.alat.buang(); d.lepas(n); this.n = null;
  }
  private angkot(dt: number) {
    if (!this.k) return; const { d } = this, naik = this.tahap === 'naik', g = this.k.g; let ke: number;
    if (naik) ke = Math.sqrt(2 * 2 * Math.max(0, this.j - 0.02)) + (this.j > 0.05 ? 0.12 : 0); else ke = this.tahap === 'lompat' || (this.tahap === 'turun' && this.t < 2) ? 0 : 7;
    if (this.hadang()) ke = 0; ke = Math.min(ke, 7, Math.sqrt(2 * 2.4 * Math.max(0, d.depan(g.position, g.rotation.y) - 6))); this.v = this.v < ke ? Math.min(ke, this.v + 2.2 * dt) : Math.max(ke, this.v - 5 * dt); if (naik && this.j < 0.05) this.v = 0; this.j -= this.v * dt; if (naik) this.j = Math.max(0, this.j); this.letak(dt);
    if (!naik && (this.j < -SAMPAI || (this.j < -40 && jarak(d.farel, g.position) > 70 && !d.terlihat(g.position)))) this.buangAngkot();
  }
  /** Sesudah semua badan digerakkan. */
  akhir(dt: number) { const { n, d } = this; if (this.k) d.pejalan({ x: this.k.g.position.x, z: this.k.g.position.z }); if (!n) return; if (n.c.root.visible && !n.pergi) this.alat.update(dt, n, false, d.sibuk(n)); else this.alat.simpan(); }
}
