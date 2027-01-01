import * as THREE from 'three';
import { MOTOR } from '../actors/bentukKendaraan';
import { DESA, walkHeight, type P2 } from '../world/layout';
import { dekatDi } from '../world/jalur';
import { Kendaraan, diJalanRaya } from '../actors/vehicles';
import type { Dudukan } from '../actors/rig';
import { Loop } from '../core/audio';
import type { Npc } from './game';
import type { GameState } from './state';
import { LETAK } from './tokoh';

// Mas Yanto menarik ojek: dua kali sehari ia pergi ke timur lewat jalan desa lalu kembali mangkal, dan jam 9 malam ia pulang.
export interface DuniaOjek {
  scene: THREE.Scene; s: GameState; /** Motor yang diparkir (mangkal.g); motor yang dikendarai dipasang di dalamnya. */ motor: THREE.Object3D; yanto(): Npc; /** Boleh berangkat sekarang. */ bebas(): boolean;
  terlihat(p: P2): boolean; jarakFarel(p: P2): number; /** Kendaraan lain mengerem untuk titik ini. */ pejalan(p: P2): void; lengang(p: P2): boolean;
  /** Jarak ke kendaraan di depan pada lajur yang sama (m). Kosong = tidak diperiksa. */ depan?(p: P2, yaw: number): number;
}
const JADWAL = [{ dari: 9.5, sampai: 10.5 }, { dari: 13.5, sampai: 14.5 }, { dari: 20.97 /* sesaat sebelum jadwalnya habis jam 21 */, sampai: 21.6, pulang: true }], LAMA = 35 / 60;
const LAJUR = 1.4, MAKS = 8.5, GAS = 2.6, REM = 3.2, JAUH = 70, LEPAS = 110, UJUNG = 330, SUMBU_RODA = MOTOR.depan - MOTOR.belakang;
const Q = LETAK.ojek, S0 = dekatDi(DESA, Q.x, Q.z).s;
/** Arah hadap jalan ke timur di `s`. */
const arahJalan = (s: number) => { const a = diJalanRaya(s - 0.5, 0), b = diJalanRaya(s + 0.5, 0); return Math.atan2(b.x - a.x, b.z - a.z); };
const beda = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); }, dekati = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
interface Titik { x: number; z: number; yaw: number }

/** Lengkung dari tempat mangkal ke jalan, dibagi rata menurut panjangnya. */
class Tikungan {
  private p: Titik[] = []; private l: number[] = [0];
  constructor(s: number, sisi: number, arah: 1 | -1, k0: number, k1: number) {
    const b = diJalanRaya(s, sisi), y = arahJalan(s) + (arah < 0 ? Math.PI : 0), X = [Q.x, Q.x + Math.sin(Q.yaw) * k0, b.x - Math.sin(y) * k1, b.x], Z = [Q.z, Q.z + Math.cos(Q.yaw) * k0, b.z - Math.cos(y) * k1, b.z];
    const di = (A: number[], t: number) => { const u = 1 - t; return u * u * u * A[0] + 3 * u * u * t * A[1] + 3 * u * t * t * A[2] + t * t * t * A[3]; }, turun = (A: number[], t: number) => { const u = 1 - t; return u * u * (A[1] - A[0]) + 2 * u * t * (A[2] - A[1]) + t * t * (A[3] - A[2]); };
    for (let i = 0; i <= 40; i++) { const t = i / 40, q = { x: di(X, t), z: di(Z, t), yaw: Math.atan2(turun(X, t), turun(Z, t)) }, a = this.p[i - 1]; if (a) this.l.push(this.l[i - 1] + Math.hypot(q.x - a.x, q.z - a.z)); this.p.push(q); }
  }
  get panjang() { return this.l[40]; }
  di(d: number, ke: Titik) { let i = 1; while (i < 40 && this.l[i] < d) i++; const a = this.p[i - 1], b = this.p[i], k = Math.max(0, Math.min(1, (d - this.l[i - 1]) / (this.l[i] - this.l[i - 1]))); ke.x = a.x + (b.x - a.x) * k; ke.z = a.z + (b.z - a.z) * k; ke.yaw = a.yaw + beda(b.yaw, a.yaw) * k; return ke; }
}
/** Berangkat: menyeberang ke lajur kiri menuju timur. Kembali: lewat sedikit di lajur seberangnya, lalu mundur ke tempatnya. */
const S_KELUAR = S0 + 8, S_MASUK = S0 - 5, SISI_MASUK = 1.9;
const salin = (d: Dudukan): Dudukan => ({ ...d, pinggul: d.pinggul.clone(), telapak: { L: d.telapak.L.clone(), R: d.telapak.R.clone() }, pegang: { L: d.pegang.L.clone(), R: d.pegang.R.clone() }, gagang: d.gagang?.clone() });
const LEHER = new THREE.Vector3(...MOTOR.leher), GAGANG = new THREE.Vector3(...MOTOR.arahGagang), V = new THREE.Vector3();

export class OjekKeliling {
  private fase: 'siap' | 'berangkat' | 'jauh' | 'datang' | 'mundur' | 'parkir' | null = null; private t = 0; private jarak = 0; private v = 0; /** 0 = duduk santai, 1 = berkendara. */ private w = 0; private kaki = 0; private kembali = 0; private hari = 0; private malam = false; private sudah = '';
  private k: Kendaraan | null = null; private mesin = new Loop('motor', { ref: 5 }); private asli: Dudukan | null = null; private keluar = new Tikungan(S_KELUAR, -LAJUR, 1, 3, 4); private masuk = new Tikungan(S_MASUK, SISI_MASUK, -1, 2.2, 2.6); private q: Titik = { x: 0, z: 0, yaw: 0 }; private r: Titik = { x: 0, z: 0, yaw: 0 };
  constructor(private d: DuniaOjek) {}
  /** Sedang pergi atau di jalan: ia tidak bisa disapa dan tidak dipindah oleh jadwal. */
  get pergi() { return this.fase !== null; }

  /** Hari 4 motornya dua kali mati dulu sebelum mau jalan. */
  private get mogok() { return this.d.s.day === 4; }
  private nyala() { const t = this.t; return this.fase !== 'siap' || !this.mogok ? 1 : t < 0.9 ? 1 : t < 1.9 ? 0 : t < 2.7 ? 0.8 + 0.2 * Math.sin(t * 40) : t < 3.8 ? 0 : 1; }
  /** Dipanggil sesudah warga digerakkan. */
  update(dt: number) {
    const { d } = this, { s } = d; if (!this.fase) return this.jadwal(); if (s.day !== this.hari) return this.batal();
    this.t += dt; const f = this.fase;
    if (f === 'jauh') { if (s.hour >= this.kembali) this.muncul(); return; }
    if (f === 'siap') {
      this.w = halus(this.t / 1.6); this.kaki = 0; this.letak(this.keluar.di(0, this.q), dt, 0, 0);
      if (this.t < (this.mogok ? 6 : 2.6)) return; diJalan(S0 + 4, 0, this.r); if (d.lengang(this.r) && !this.terhalang(1, 3)) { this.fase = 'berangkat'; this.jarak = 0; this.t = 0; } else if (this.t > 40 && !d.terlihat(Q)) this.hilang(); return;
    }
    if (f === 'berangkat') {
      const L = this.keluar.panjang, batas = this.jarak < L ? 3.2 : MAKS, jauh = d.jarakFarel(this.q); this.laju(dt, this.jarak < L && this.t < 1 ? 1.6 : batas, 1); this.jarak += this.v * dt; this.kaki = halus((this.jarak - 0.8) / 1.5);
      this.letak(this.titikKeluar(this.jarak, this.q), dt, this.v, 1); if (this.v < 6) d.pejalan(this.q);
      if ((jauh > JAUH && !d.terlihat(this.q)) || jauh > LEPAS || this.jarak > UJUNG) this.hilang(); return;
    }
    if (f === 'datang') { // `jarak` = sisa jalan sampai tempat berhenti
      this.laju(dt, Math.min(MAKS, Math.sqrt(2 * 1.7 * Math.max(0, this.jarak - 0.05)) + 0.12), -1); this.jarak = Math.max(0, this.jarak - this.v * dt); this.kaki = halus((this.jarak - 0.3) / 1.2); this.letak(this.titikDatang(this.jarak, this.q), dt, this.v, 1); if (this.v < 6) d.pejalan(this.q);
      if (this.jarak < 0.02) { this.fase = 'mundur'; this.jarak = this.masuk.panjang; this.v = 0; this.t = 0; } return;
    }
    if (f === 'mundur') { // didorong mundur dengan kaki
      const di = d.jarakFarel(this.titikMasuk(this.jarak - 1, this.r)); this.v = dekati(this.v, this.t < 0.7 || di < 1.1 ? 0 : Math.min(0.95, 0.15 + this.jarak * 0.8), 4, dt); this.jarak = Math.max(0, this.jarak - this.v * dt); this.kaki = 0;
      this.letak(this.titikMasuk(this.jarak, this.q), dt, -this.v, 1, true); if (this.jarak > 1.8) d.pejalan(this.q); if (this.jarak < 0.01) { this.fase = 'parkir'; this.t = 0; this.v = 0; } return;
    }
    this.w = 1 - halus((this.t - 0.4) / 1.4); this.letak(this.masuk.di(0, this.q), dt, 0, 0); if (this.t > 1.9) this.batal();
  }
  private jadwal() {
    const { d } = this, h = d.s.hour, i = JADWAL.findIndex((j) => h >= j.dari && h < j.sampai); if (i < 0) return; const kunci = `${d.s.day}.${i}`, n = d.yanto(); if (this.sudah === kunci || !d.bebas() || n.pergi || !n.tempel || n.tempel.g !== d.motor || Math.hypot(n.x - Q.x, n.z - Q.z) > 0.1) return;
    this.sudah = kunci; this.hari = d.s.day; this.malam = !!JADWAL[i].pulang; this.t = this.jarak = this.v = this.w = this.kaki = 0; if (!d.terlihat(Q) && d.jarakFarel(Q) > JAUH) { this.fase = 'siap'; return this.hilang(); } this.pasang(); this.fase = 'siap';
  }
  private hilang() { this.lepas(); if (this.malam) { this.d.yanto().pergi = true; this.fase = null; return; } this.fase = 'jauh'; this.kembali = this.d.s.hour + LAMA; this.d.yanto().pergi = true; }
  /** Muncul lagi di jalan timur di luar pandangan. Kalau tempat mangkalnya sendiri tidak terlihat, ia langsung sudah di sana. */
  private muncul() {
    const { d } = this; if (!d.terlihat(Q) && d.jarakFarel(Q) > JAUH) return this.batal();
    for (let j = 85; j < UJUNG; j += 15) { this.titikDatang(j, this.q); if (d.jarakFarel(this.q) < JAUH || (d.terlihat(this.q) && d.jarakFarel(this.q) < LEPAS) || !d.lengang(this.q)) continue; d.yanto().pergi = false; this.pasang(); this.w = this.kaki = 1; this.v = MAKS * 0.8; this.jarak = j; this.t = 0; this.fase = 'datang'; this.letak(this.q, 0, this.v, 1); return; }
  }
  /** Semuanya kembali ke tempat mangkal saat itu juga. */
  batal() { if (!this.fase) return; this.lepas(); this.fase = null; this.v = this.w = 0; this.d.yanto().pergi = false; const g = this.d.motor; g.position.set(Q.x, walkHeight(Q.x, Q.z), Q.z); g.rotation.y = Q.yaw; this.ikut(Q.yaw); }

  private pasang() {
    const { motor, yanto } = this.d; if (!this.k) { this.k = new Kendaraan('motor', 0x2b7a5c, null); motor.add(this.k.g); } this.k.mulai(); for (const c of motor.children) c.visible = c === this.k.g; motor.visible = true; const u = yanto().tempel?.dudukan; if (u && !this.asli) this.asli = salin(u);
  }
  private lepas() {
    this.mesin.henti(); const { motor, yanto } = this.d; if (this.k) for (const c of motor.children) c.visible = c !== this.k.g; const n = yanto(), u = n.tempel?.g === motor ? n.tempel.dudukan : undefined; n.c.root.rotation.z = 0; if (this.asli && u) { const a = this.asli; u.pinggul.copy(a.pinggul); for (const m of ['L', 'R'] as const) { u.telapak[m].copy(a.telapak[m]); u.pegang[m].copy(a.pegang[m]); } u.condong = a.condong; u.tegak = a.tegak; u.tengok = 0; u.kepal = a.kepal; u.gagang = undefined; } this.asli = null;
  }
  private titikKeluar(j: number, ke: Titik) { const L = this.keluar.panjang; return j < L ? this.keluar.di(j, ke) : diJalan(S_KELUAR + j - L, -LAJUR, ke); }
  private titikDatang(j: number, ke: Titik) { diJalan(S_MASUK + j, LAJUR + (SISI_MASUK - LAJUR) * (1 - halus(j / 12)), ke); ke.yaw += Math.PI; return ke; }
  private titikMasuk(j: number, ke: Titik) { return this.masuk.di(Math.max(0, j), ke); }
  /** Farel berdiri di jalurnya, sejauh `sampai` meter ke depan. */
  private terhalang(arah: 1 | -1, sampai: number) { for (let m = 0.9; m <= sampai; m += 0.8) if (this.d.jarakFarel(arah > 0 ? this.titikKeluar(this.jarak + m, this.r) : this.titikDatang(Math.max(0, this.jarak - m), this.r)) < 1.1) return true; return false; }
  private laju(dt: number, ke: number, arah: 1 | -1) {
    const rem = (this.v * this.v) / (2 * REM); if (this.terhalang(arah, 1.8 + rem * 1.25)) ke = 0; else if (this.d.depan && (arah < 0 || this.jarak > this.keluar.panjang)) { const s = arah > 0 ? S_KELUAR + this.jarak - this.keluar.panjang : S_MASUK + this.jarak; ke = Math.min(ke, Math.sqrt(2 * 2.4 * Math.max(0, this.d.depan(diJalan(s, 0, this.r), this.r.yaw + (arah < 0 ? Math.PI : 0)) - 4))); }
    this.v = this.v < ke ? Math.min(ke, this.v + GAS * dt) : Math.max(ke, this.v - REM * 1.3 * dt);
  }
  private letak(q: Titik, dt: number, v: number, jalan: number, mundur = false) {
    const g = this.d.motor, k = this.k!, a = beda(q.yaw, g.rotation.y), putar = dt > 0 && jalan ? Math.max(-2.5, Math.min(2.5, a / dt)) : 0, jauh = this.d.jarakFarel(q); g.position.set(q.x, walkHeight(q.x, q.z), q.z); g.rotation.y = q.yaw;
    const w = this.w; k.g.rotation.z = -MOTOR.miring * (1 - w); k.maju(dt, v, { putar: mundur ? 0 : putar, jauh: jauh > 45, setir: w < 1 ? 0.42 * (1 - w) : mundur ? Math.max(-0.5, Math.min(0.5, Math.atan((SUMBU_RODA * putar) / Math.min(-0.3, v)) * 1.2)) : undefined });
    const gas = Math.abs(v) / MAKS; this.mesin.atur((this.fase === 'parkir' ? w : Math.min(1, this.t / 0.5 + (this.fase === 'siap' ? 0 : 1))) * (0.32 + 0.3 * gas) * this.nyala(), (0.72 + 0.55 * gas) * (0.7 + 0.3 * this.nyala()), g.position); this.duduk(w, dt, v); this.ikut(q.yaw);
  }
  /** Badannya berpindah dari duduk santai ke memegang setang; kaki kirinya turun selama motornya pelan. */
  private duduk(w: number, dt: number, v: number) {
    const u = this.d.yanto().tempel?.dudukan, a = this.asli, k = this.k!; if (!u || !a) return; const miring = -k.g.children[0].rotation.z, jok = MOTOR.jok.depan, p = MOTOR.pijak.depan; u.pinggul.lerpVectors(a.pinggul, V.set(miring * 0.05, jok[1] + 0.075, jok[2]), w);
    for (const [m, s] of [['L', 1], ['R', -1]] as const) { u.telapak[m].lerpVectors(a.telapak[m], V.set(s * p[0], p[1], p[2] + 0.01), m === 'L' ? w * this.kaki : w); V.set(s * MOTOR.gagang[0], MOTOR.gagang[1], MOTOR.gagang[2]).sub(LEHER).applyQuaternion(k.setang).add(LEHER); u.pegang[m].lerpVectors(a.pegang[m], V, w); }
    if (v < -0.05) { const l = this.jarak * 5; u.telapak.L.z += Math.sin(l) * 0.16; u.telapak.L.y += Math.max(0, Math.cos(l)) * 0.05; } // mendorong tanah
    u.condong = a.condong + 0.01 * w; u.tegak = dekati(u.tegak, miring * 0.42, 10, dt); u.kepal = w; u.gagang = w > 0.7 ? GAGANG : undefined; const lihat = this.fase === 'siap' && this.t > 1.2 ? Math.sin((this.t - 1.2) * 2.4) * 0.8 : v < -0.05 ? 0.75 : 0; u.tengok = dekati(u.tengok, lihat, 5, dt);
  }
  /** Pengendaranya menempel di motor pada frame yang sama, dan ikut rebah di tikungan. */
  private ikut(yaw: number) { const n = this.d.yanto(), r = n.c.root, g = this.d.motor; if (n.tempel?.g !== g) return; r.position.copy(g.position); r.rotation.y = yaw; r.rotation.z = this.fase && this.k ? this.k.g.children[0].rotation.z : 0; n.x = g.position.x; n.z = g.position.z; n.yaw = yaw; }
}
function diJalan(s: number, sisi: number, ke: Titik): Titik { const q = diJalanRaya(s, sisi); ke.x = q.x; ke.z = q.z; ke.yaw = arahJalan(s); return ke; }
