import * as THREE from 'three';
import type { Player } from '../actors/player';
import { soft } from '../core/materials';
import { Rakit } from '../core/rakit';
import { DIPAN, LANTAI, PINTU_KAMAR, SAJADAH, diKamarMbah, jarakBenda } from '../world/kamarMbahLetak';
import { KIBLAT } from '../world/kamarMbah';
import { BUDI, diTapak, keTapak, walkHeight } from '../world/layout';
import { LAYER_BAYANGAN_RUANG, LAYER_RUANG, type Ruang } from '../world/ruang';
import type { Npc } from './game';
import { diDalam } from './kecelakaan';
import { kataAcak } from './pilihan';
import { duduk } from './mainan';
import { berisik, mbahMalam, terasPadam, type LakuMbah } from './malamAturan';
import { Pemeran } from './pemeran';
import type { GameState } from './state';

type UV = [u: number, v: number];
const ROT = BUDI.rot, LAJU = 1.05, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), halus = (t: number) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
/** Tempat tiap kegiatan dan arah hadapnya (0 = ke pintu depan). */
const DI: Record<LakuMbah, { di: UV; hadap: number }> = {
  lipat: { di: [0.1, -1.5], hadap: ROT }, tv: { di: [0.1, -1.05], hadap: ROT + Math.PI }, dapur: { di: [2.62, -1.5], hadap: ROT + 2.45 }, masak: { di: [2.62, -1.5], hadap: ROT + 2.45 },
  salat: { di: [SAJADAH.u - Math.sin(KIBLAT - ROT) * 0.25, SAJADAH.v - Math.cos(KIBLAT - ROT) * 0.25], hadap: KIBLAT }, tidur: { di: [DIPAN.u + 0.62, DIPAN.v + 0.15], hadap: ROT + Math.PI / 2 },
};
const DEPAN: UV = [PINTU_KAMAR.u, -2.2], BALIK: UV = [PINTU_KAMAR.u, -3.6], SUDUT: UV = [1.15, -1.35];
/** Mulai duduk di tepi dipan, mulai rebah, dan selesai rebah (detik sejak sampai). */
const DUDUK = 1.3, REBAH = 1.5, BARING = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, ROT, 0));
const w3 = (u: number, y: number, v: number) => { const q = diTapak(BUDI, u, v); return new THREE.Vector3(q.x, y, q.z); }, A = new THREE.Vector3(), Q = new THREE.Quaternion();
const SANDAL = new THREE.Vector3();
function cucian() { const r = new Rakit(); for (const [i, c] of [0x5b7fa6, 0xc9a45c, 0xe8e2d2, 0x8f4a44].entries()) r.kotak(0.3 - i * 0.012, 0.035, 0.22, 0.44, 0.03 + i * 0.037, 0.12, c, [0, i * 0.07, 0]); r.tambah(new THREE.CylinderGeometry(0.2, 0.16, 0.16, 14), 0xb08a55, [-0.46, 0.09, 0.1]); for (const [x, z, c] of [[-0.5, 0.06, 0xf0ede2], [-0.4, 0.14, 0x4f78a8], [-0.48, 0.16, 0xb5564a]] as const) r.bola(0.1, x, 0.18, z, c, [1, 0.6, 1]); return r.jadi(); }

export interface DuniaMalam { s: () => GameState; farel: Player; mbah: () => Npc; ruang: Ruang; gumam(siapa: string, teks: string, detik: number): void; lampuTeras(nyala: boolean): void; /** Farel sedang bebas di dalam rumah dan Mbah tidak dipakai misi. */ boleh(): boolean; /** Kembalikan Mbah ke tempatnya di luar. */ pulangkan(): void }

/** Mbah di dalam rumah pada malam hari: di ruang tengah, membereskan dapur, lalu tidur di kamarnya. Hanya selama Farel juga di dalam. */
export class MalamMbah {
  aktif = false; private laku: LakuMbah = 'tv'; private u = 0; private v = 0; private yaw = 0; private jalan: UV[] = []; private t = 0; private jeda = 0; private bangun = 0; private umur = 0; private padam = false;
  private peran: Pemeran | null = null; private baju: THREE.Mesh | null = null; private asalQ = new THREE.Quaternion(); private asalP = new THREE.Vector3();
  constructor(private d: DuniaMalam) {}

  /** Mbah dilepas lagi, misalnya untuk makan bersama, adegan, atau waktu Farel keluar. */
  lepas() {
    const kamar = this.d.ruang.kamarMbah; kamar.tutup = kamar.lampu = kamar.berbaring = false; if (this.padam) { this.padam = false; this.d.lampuTeras(true); } if (!this.aktif) return;
    this.aktif = false; const n = this.d.mbah(); n.dipegang = false; n.c.dudukan = null; n.c.root.rotation.set(0, this.yaw, 0); n.c.usaiEkspresi(); this.peran = null; if (this.baju) this.baju.visible = false; diDalam(n.c.root, false); this.d.pulangkan();
  }
  private ambil(l: LakuMbah) {
    const n = this.d.mbah(); this.aktif = true; Object.assign(n, { dipegang: true, ke: undefined, jalan: undefined, duduk: undefined, tempel: undefined, bicara: undefined, rantau: undefined, pergi: false, pose: 'diam' }); n.c.dudukan = null; n.c.root.visible = true; diDalam(n.c.root, true);
    this.peran = new Pemeran('Mbah', n.c, n); this.laku = l; [this.u, this.v] = DI[l].di; this.yaw = DI[l].hadap; this.jalan = []; this.t = l === 'tidur' ? DUDUK + REBAH : 0; // waktu Farel masuk, Mbah sudah di sana
  }
  /** Lewat depan TV dan pintu kamar, tidak menembus perabot. */
  private rute(ke: UV) { const dalam = this.v < -3.05, tuju = ke[1] < -3.05, r: UV[] = []; if (!dalam && this.u > 1.6) r.push(SUDUT); if (dalam !== tuju) r.push(...(dalam ? [BALIK, DEPAN] : [DEPAN, BALIK])); if (!tuju && ke[0] > 1.6 && (dalam || this.u < 1.6)) r.push(SUDUT); return [...r, ke]; }

  update(dt: number) {
    const { d } = this, s = d.s(), kamar = d.ruang.kamarMbah, l = d.boleh() ? mbahMalam(s.hour, s.day, true) : null; if (!l) { this.lepas(); if (d.ruang.aktif === 'rumah') kamar.gerak(dt, this.diPintu(d.farel.pos)); return; }
    if (!this.aktif) this.ambil(l); const p = d.farel, n = d.mbah(), c = n.c, r = c.root, g = this.peran!; this.umur += dt; this.jeda -= dt; this.bangun -= dt;
    const padam = terasPadam(s.hour, true); if (padam !== this.padam) { this.padam = padam; d.lampuTeras(!padam); }
    if (l !== this.laku) { this.laku = l; this.t = 0; this.jalan = this.rute(DI[l].di); g.main(null); g.lihat = null; c.dudukan = null; }
    const melangkah = this.jalan.length > 0; let pose: 'diam' | 'jalan' | 'duduk' | 'masak' = 'diam', rebah = 0;
    if (melangkah) {
      const [u, v] = this.jalan[0], a = u - this.u, b = v - this.v, j = Math.hypot(a, b), k = Math.min(j, LAJU * dt), dekat = Math.hypot(p.pos.x - r.position.x, p.pos.z - r.position.z) < 0.6 && !this.membelakangi(p.pos, a, b);
      if (!dekat) { if (j > 1e-4) { this.u += (a / j) * k; this.v += (b / j) * k; } pose = 'jalan'; } this.arah(ROT + Math.atan2(a, b), dt, 7); if (j - k < 0.06) this.jalan.shift(); if (dekat) this.sabar += dt; else this.sabar = 0; if (this.sabar > 1.5) { this.sabar = 0; this.dorong(0.75); }
    } else { this.t += dt; this.arah(DI[l].hadap, dt, 5); }
    const q = diTapak(BUDI, this.u, this.v); n.x = q.x; n.z = q.z; n.yaw = this.yaw; r.position.set(q.x, l === 'tidur' ? LANTAI : walkHeight(q.x, q.z), q.z); const diam = !melangkah;
    if (diam && l === 'tidur') {
      // duduk di tepi dipan, lalu rebah. Tirainya sudah ditutup
      if (this.t < DUDUK) { pose = this.t > 0.25 ? 'duduk' : 'diam'; c.dudukan = this.t > 0.25 ? duduk(DIPAN.atas - LANTAI, -0.3, this.umur) : null; r.rotation.set(0, this.yaw, 0); this.asalQ.copy(r.quaternion); this.asalP.copy(r.position); }
      else { c.dudukan = null; rebah = halus((this.t - DUDUK) / REBAH); if (this.asalP.lengthSq() < 1) { this.asalP.copy(r.position); r.rotation.set(0, this.yaw, 0); this.asalQ.copy(r.quaternion); } A.copy(w3(DIPAN.u, DIPAN.atas + 0.15, DIPAN.v + DIPAN.d / 2 - 0.2)); r.position.lerpVectors(this.asalP, A, rebah); r.position.y += Math.sin(rebah * Math.PI) * 0.12; r.quaternion.copy(Q.slerpQuaternions(this.asalQ, BARING, rebah)); }
    } else { c.dudukan = null; r.rotation.set(0, this.yaw, 0); if (diam && l === 'masak') pose = 'masak'; }
    c.detail(0); c.update(dt, pose, LAJU); this.lakukan(l, diam, rebah, dt); kamar.berbaring = rebah > 0.6; kamar.lampu = l === 'tidur' || l === 'salat'; kamar.tutup = l === 'tidur' && diam; kamar.gerak(dt, this.diPintu(p.pos) || (melangkah && this.diPintu(r.position)));
    if (rebah < 0.5) this.dorong(0.45); if (rebah > 0.9) this.terusik(p); else this.bangun = 0;
  }
  private sabar = 0;
  private membelakangi(f: { x: number; z: number }, a: number, b: number) { const q = keTapak(BUDI, f.x, f.z); return (q.u - this.u) * a + (q.v - this.v) * b < 0; }
  private arah(ke: number, dt: number, k: number) { this.yaw += wrap(ke - this.yaw) * Math.min(1, dt * k); }
  private diPintu(q: { x: number; z: number }) { const { u, v } = keTapak(BUDI, q.x, q.z); return Math.abs(u - PINTU_KAMAR.u) < 0.55 && Math.abs(v - PINTU_KAMAR.v) < 0.55; }
  /** Farel tidak bisa menembus Mbah. */
  private dorong(jauh: number) { const p = this.d.farel.pos, n = this.d.mbah(), dx = p.x - n.x, dz = p.z - n.z, l = Math.hypot(dx, dz); if (l < jauh && l > 0.01) { p.x += (dx / l) * Math.min(0.06, jauh - l); p.z += (dz / l) * Math.min(0.06, jauh - l); } }
  private lakukan(l: LakuMbah, diam: boolean, rebah: number, dt: number) {
    const g = this.peran!, n = this.d.mbah(), t = this.umur, kerja = diam && this.t > 0.6, y = this.yaw, di = (x: number, h: number, z: number) => (v: THREE.Vector3) => v.set(n.x + Math.cos(y) * x + Math.sin(y) * z, LANTAI + h, n.z - Math.sin(y) * x + Math.cos(y) * z);
    const klip = !kerja ? null : l === 'tv' ? 'dudukTanah' : l === 'lipat' ? 'dudukTunduk' : l === 'salat' ? (this.t % 26 < 15 ? 'lipatTangan' : 'dudukTunduk') : null; if (g.klip !== klip) g.main(klip);
    g.merem = (l === 'tidur' && rebah > 0.7 && this.bangun <= 0); g.mood = 'biasa'; g.raihKe = 0; g.tujuKiri = null;
    if (kerja && l === 'lipat') { const k = Math.sin(t * 1.5); g.tuju = di(-0.1 - 0.12 * k, 0.32 + 0.09 * Math.abs(k), 0.42); g.raihKe = 1; g.tujuKiri = di(0.12 + 0.1 * k, 0.32 + 0.07 * Math.abs(Math.cos(t * 1.5)), 0.42); }
    if (kerja && l === 'dapur') { g.tuju = di(-0.06 + Math.sin(t * 3.2) * 0.16, 0.82, 0.42 + Math.cos(t * 3.2) * 0.05); g.raihKe = 1; }
    if (l === 'lipat' && !this.baju) { const m = (this.baju = new THREE.Mesh(cucian(), soft({ vertexColors: true }))); m.castShadow = m.receiveShadow = true; m.layers.set(LAYER_RUANG); m.layers.enable(LAYER_BAYANGAN_RUANG); m.position.copy(w3(DI.lipat.di[0], LANTAI + 0.012, DI.lipat.di[1])); m.rotation.y = ROT; this.d.ruang.kamarMbah.akar.parent!.add(m); }
    if (this.baju) this.baju.visible = l === 'lipat';
    // menoleh ke Farel kalau ia mendekat
    const f = this.d.farel, jarak = Math.hypot(f.pos.x - n.x, f.pos.z - n.z); g.lihat = (l === 'tidur' ? this.bangun > 0 : l !== 'salat' && jarak < 1.7) ? 'Farel' : null;
    if (rebah > 0.3) { n.c.ekspresi('biasa', 0, 0, g.merem || this.umur % 3.1 < 0.12); return; } g.update(dt, -1, (_q, v) => f.char.kepala(v), true, SANDAL, !diam);
  }
  /** Berisik di dekat Mbah yang tidur: ia menggumam, lalu tidur lagi. */
  private terusik(p: Player) {
    const { u, v } = keTapak(BUDI, p.pos.x, p.pos.z), jarak = Math.hypot(u - DIPAN.u, v - DIPAN.v); if (!diKamarMbah(u, v) && jarak > 1.9) return;
    if (this.jeda <= 0 && berisik({ jarak, berlari: p.berlari, laju: p.speed, benda: jarakBenda(u, v) })) { this.jeda = 12; this.bangun = 2.6; this.d.gumam('Mbah', kataAcak(this.d.s(), 'mbahTegur'), 3); }
  }
}
