import * as THREE from 'three';
import { buatVersi, pasangVersi } from '../render/versi';
import type { Look } from '../actors/character';
import type { Player } from '../actors/player';
import { colliders } from '../world/collision';
import { HOUSES, walkHeight, type P2 } from '../world/layout';
import { kacamata, kursiKarso, laciKarso, mejaKarso } from './bendaSampingan';
import type { Npc } from './game';
import { Pemeran } from './pemeran';
import { SAMPINGAN, KARSO, LACI, RUMAH_KARSO, TINGGI_MEJA, kepalaKarso, tk } from './sampingan';
import type { GameState } from './state';

// Mbah Karso di teras rumah nomor 1: perabotnya, kesehariannya, dan kacamatanya. Ia keluar dan masuk lewat pintunya.
const LOOK: Look = { skin: 0xd99a68, hair: 0xe6e2da, shirt: 0xb9c7a4, pants: 0x5a4a3c, style: 'pendek', adult: true, print: 'kotak', printColor: 0x7f9170, feet: 0x4a3a32, size: 0.99, face: { lines: true, moustache: true, mood: 'senang' } };
export const NAMA_KARSO = 'Mbah Karso', JAM_KARSO = { pagi: 7, masuk: 10.5, sore: 15, pulang: 17.4 } as const;
/** Tempat kacamatanya. */ export type Kaca = 'kepala' | 'mata' | 'karso' | 'farel';
export interface DuniaKarso { scene: THREE.Scene; s: GameState; farel: Player; tambah(look: Look, di: P2, yaw: number): Npc; pintu(i: number): void; terlihat(q: P2): boolean; /** Badannya dipegang adegan atau obrolan. */ sibuk(n: Npc): boolean }
/** Jalurnya urut, dari ambang pintu sampai kursi goyang. */
const JALUR: P2[] = [KARSO.ambang, KARSO.luar, ...KARSO.lewatMeja, KARSO.meja, ...KARSO.lewatKursi, KARSO.kursi], DI_MEJA = KARSO.lewatMeja.length + 2, /** Lama pintunya terbuka sampai tertutup lagi (detik). */ PINTU_LAMA = 3.4, DI_LUAR = 1, DI_KURSI = JALUR.length - 1, LAJU = 0.75;
const jarak = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), H = HOUSES[RUMAH_KARSO];

export class MbahKarso {
  readonly n: Npc; /** Titik terakhir di jalurnya; -1 = di dalam rumah. */ private i = -1; private buka = 0; private pintuT = 0; private halang = 0; private t = 0; private tinggi = walkHeight(KARSO.meja.x, KARSO.meja.z);
  private g = new THREE.Group(); private kursi = kursiKarso(); private laci = laciKarso(); private laciU = 0; private laciKe = 0; private ayun = 0; private kaca = kacamata(); private paksa: Kaca | null = null; private kacaKini: Kaca = 'mata'; private pindah = 1; private dariP = new THREE.Vector3(); private dariQ = new THREE.Quaternion();
  private aku: Pemeran; private meraba = 0; private P = new THREE.Vector3(); private Q = new THREE.Quaternion(); private T = new THREE.Vector3();
  constructor(private d: DuniaKarso) {
    this.n = d.tambah(LOOK, KARSO.ambang, H.rot); this.n.pergi = true; this.n.patuh = true; this.aku = new Pemeran(NAMA_KARSO, this.n.c, this.n);
    this.g.position.set(H.x, this.tinggi, H.z); this.g.rotation.y = H.rot; this.laci.position.set(LACI.u, LACI.y, LACI.v); this.kursi.position.set(2.72, 0, 1.95); this.g.add(mejaKarso(), this.laci, this.kursi); d.scene.add(this.g, this.kaca); this.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.geometry.index) pasangVersi(m, buatVersi(m.geometry, [[6, 0.0035], [14, 0.01], [35, 0.02]], 0.012)); });
    const kotak = (u: number, v: number, hw: number, hd: number, h: number) => { const q = tk(u, v); colliders.push({ x: q.x, z: q.z, hw, hd, rot: H.rot, h: this.tinggi + h, y0: 0 }); }; kotak(1.4, 2.55, 0.55, 0.25, TINGGI_MEJA); kotak(2.72, 1.93, 0.29, 0.34, 1);
  }
  private get mencari() { const { s } = this.d, id = 'barangHilang'; return !(id in s.tamat) && (id in s.misi || SAMPINGAN[id].buka(s)); }
  /** Titik jalurnya menurut jam. */
  private get mau() {
    const { s } = this.d, h = s.hour, k = JAM_KARSO, siang = h >= k.pagi && h < k.pulang; if (!siang) return -1;
    if (!this.mencari) return h < k.masuk || h >= k.sore || s.tamat.barangHilang === s.day ? DI_KURSI : -1; // hari tamatnya ia masih menemani sampai sore
    return 'barangHilang' in s.misi || (s.sampingan.tunda.barangHilang ?? 0) <= s.day ? DI_MEJA : DI_KURSI;
  }
  /** Sedang berdiri di belakang mejanya. */ get diMeja() { return !this.n.pergi && this.i === DI_MEJA; }
  get diKursi() { return !this.n.pergi && this.i === DI_KURSI; }
  get diTeras() { return !this.n.pergi; }
  /** Langsung di tempatnya menurut jam: sesudah memuat atau tidur. */
  langsung() { this.paksa = null; this.laciKe = this.laciU = 0; this.buka = 0; this.tempatkan(this.mau); this.pindah = 1; this.kacaKini = this.tempatKaca; }
  private tempatkan(i: number) { const { n } = this; this.i = i; n.pergi = i < 0; n.gerak = undefined; n.ke = undefined; const q = JALUR[Math.max(0, i)]; n.x = q.x; n.z = q.z; n.yaw = H.rot; this.buka = 0; n.duduk = i === DI_KURSI ? KARSO.kursi.duduk : undefined; n.c.root.rotation.set(0, H.rot, 0); }
  /** Dipanggil adegan saat layarnya gelap: ia sudah duduk di kursinya. */
  dudukkan() { this.tempatkan(DI_KURSI); }
  bukaLaci(ya: boolean, langsung = false) { this.laciKe = ya ? 1 : 0; if (langsung) this.laciU = this.laciKe; }
  kacamata(k: Kaca, langsung = false) { this.paksa = k; if (langsung) { this.kacaKini = k; this.pindah = 1; } }
  private get tempatKaca(): Kaca { return this.paksa ?? (this.mencari ? 'kepala' : 'mata'); }

  /** Sebelum warga digerakkan. */
  update(dt: number) {
    const { n, d } = this, mau = this.mau, f = d.farel.pos; this.t += dt; this.pintuT -= dt; n.patuh = true; if (d.sibuk(n)) { n.gerak = undefined; return; }
    if (jarak(f, KARSO.meja) > 70 || (this.i < 0 && mau < 0)) { if (this.i !== mau) this.tempatkan(mau); return; }
    if (this.i < 0) { if (mau < 0) return; if (this.buka <= 0) { d.pintu(RUMAH_KARSO); this.buka = 0.7; return; } if ((this.buka -= dt) > 0) return; this.buka = 0; this.pintuT = PINTU_LAMA; this.tempatkan(0); return; }
    if (this.i === mau) { n.gerak = undefined; const q = JALUR[mau]; if (mau === DI_KURSI) { if (jarak(n, q) < 0.03) n.duduk = KARSO.kursi.duduk; } n.yaw = H.rot; return; }
    if (n.duduk) { n.duduk = undefined; this.halang = -0.6; } // berdiri dulu, baru melangkah
    if (this.halang < 0) { this.halang = Math.min(0, this.halang + dt); return; }
    const ke = mau > this.i ? this.i + 1 : this.i - 1; if (ke < 0) return this.tempatkan(-1);
    // daun pintunya mengayun ke luar: ditunggu dulu di sampingnya
    if (this.i === DI_LUAR && ke > DI_LUAR && this.pintuT > 0) { n.gerak = undefined; n.yaw = H.rot; return; }
    if (this.i === DI_LUAR && ke < DI_LUAR) { if (this.buka <= 0) { d.pintu(RUMAH_KARSO); this.buka = 0.75; } if (this.buka > 0.02) { this.buka = Math.max(0.02, this.buka - dt); n.gerak = undefined; n.yaw = H.rot + Math.PI; return; } }
    const q = JALUR[ke], dx = q.x - n.x, dz = q.z - n.z, l = Math.hypot(dx, dz), hadap = Math.atan2(dx, dz), mundur = ke === DI_KURSI; n.yaw = mundur ? H.rot : hadap;
    if (jarak(f, n) < 0.75 && Math.abs(wrap(Math.atan2(f.x - n.x, f.z - n.z) - hadap)) < 0.9 && this.halang < 4) { this.halang += dt; n.gerak = undefined; return; } // Farel di depannya: ditunggu sebentar
    if (Math.abs(wrap(n.c.root.rotation.y - n.yaw)) > 0.7) { n.gerak = undefined; return; } const v = mundur ? 0.5 : LAJU, k = Math.min(l, v * dt); if (l > 1e-4) { n.x += (dx / l) * k; n.z += (dz / l) * k; } n.gerak = { pose: 'jalan', laju: v }; if (l - k < 0.01) { this.i = ke; this.halang = 0; if (ke === DI_KURSI) n.duduk = KARSO.kursi.duduk; }
  }
  /** Sesudah semua badan digerakkan: tangan yang meraba meja, ayunan kursi, dan kacamatanya. */
  akhir(dt: number) {
    const { n, d } = this, r = n.c.root, dekat = jarak(d.farel.pos, KARSO.meja) < 45, ada = !n.pergi && r.visible; this.laciU += Math.sign(this.laciKe - this.laciU) * Math.min(Math.abs(this.laciKe - this.laciU), dt * 2.4); this.laci.position.x = LACI.u + 0.2 * this.laciU; this.kaca.visible = ada && dekat; if (!ada || !dekat) return;
    const duduk = !!n.duduk && this.i === DI_KURSI; this.ayun += ((duduk ? 1 : 0) - this.ayun) * Math.min(1, dt * 1.5); const a = Math.sin(this.t * 1.5) * 0.05 * this.ayun; this.kursi.rotation.x = a; r.rotation.x = duduk ? a : 0;
    const sibuk = d.sibuk(n), cari = !sibuk && this.diMeja && this.mencari && !n.gerak; this.meraba += ((cari ? 1 : 0) - this.meraba) * Math.min(1, dt * 4);
    if (!sibuk) {
      const m = this.aku, u = this.t, dekatF = jarak(d.farel.pos, n) < 4.5, Y = this.tinggi + TINGGI_MEJA + 0.035; m.raihKe = cari ? 1 : 0; m.klip = cari ? 'merendah' : null;
      const di = (uu: number, vv: number, naik: number, v: THREE.Vector3) => { const q = tk(uu, vv); return v.set(q.x, Y + naik, q.z); };
      // kedua tangannya bergantian meraba dari koran sampai cangkir
      m.tuju = (v) => di(1.14 + Math.sin(u * 0.8) * 0.16, 2.4 + Math.sin(u * 1.7) * 0.05, Math.max(0, Math.sin(u * 3.2)) * 0.05, v); m.tujuKiri = cari ? (v) => di(1.64 + Math.sin(u * 0.65 + 1) * 0.14, 2.4 + Math.sin(u * 1.4 + 2) * 0.05, Math.max(0, -Math.sin(u * 3.2)) * 0.05, v) : null;
      const q = tk(1.4 + Math.sin(u * 0.5) * 0.45, 2.55); m.lihat = cari ? [q.x, Y, q.z] : dekatF ? 'Farel' : null; m.mood = 'biasa';
      if (cari || this.meraba > 0.02 || dekatF) m.update(dt, -1, (t, v) => (typeof t === 'string' ? d.farel.char.kepala(v) : v.set(t[0], t[1], t[2])), true, r.position, duduk || !!n.gerak); else n.c.usaiEkspresi();
    }
    this.letakKaca(dt);
  }
  private letakKaca(dt: number) {
    const mau = this.tempatKaca, b = this.n.c['j'].leher.bone, u = this.n.c.root.scale.x, m = this.kaca; b.updateWorldMatrix(true, false); this.T.set(0, 0.42, 0.13).applyMatrix4(b.matrixWorld); kepalaKarso.x = this.T.x; kepalaKarso.y = this.T.y; kepalaKarso.z = this.T.z;
    if (mau !== this.kacaKini) { this.kacaKini = mau; this.pindah = 0; this.dariP.copy(m.position); this.dariQ.copy(m.quaternion); }
    if (mau === 'kepala' || mau === 'mata') { this.P.set(0, mau === 'mata' ? 0.168 : 0.395, mau === 'mata' ? 0.2 : 0.155).applyMatrix4(b.matrixWorld); b.getWorldQuaternion(this.Q); if (mau === 'kepala') this.Q.multiply(MIRING); }
    else { const rig = mau === 'karso' ? this.n.c : this.d.farel.char; rig.genggam('R', 0.6); rig.telapakTangan('R', this.P); this.Q.setFromEuler(E.set(-0.5, rig.root.rotation.y, 0, 'YXZ')); this.P.add(this.T.set(-0.05, 0.03, 0.03).applyQuaternion(this.Q)); }
    this.pindah = Math.min(1, this.pindah + dt / 0.3); const k = this.pindah * this.pindah * (3 - 2 * this.pindah); m.position.lerpVectors(this.dariP, this.P, k); m.quaternion.slerpQuaternions(this.dariQ, this.Q, k); m.scale.setScalar(u * 1.5);
  }
}
const MIRING = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.8, 0, 0)), E = new THREE.Euler();
