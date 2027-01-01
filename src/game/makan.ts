import * as THREE from 'three';
import { bendaHalus } from '../world/bendaHalus';
import { sfx } from '../core/audio';
import { soft } from '../core/materials';
import { Rakit } from '../core/rakit';
import type { Player } from '../actors/player';
import { BUDI, diTapak, walkHeight, type P2 } from '../world/layout';
import { LAYER_BAYANGAN_RUANG, LAYER_RUANG, type Ruang } from '../world/ruang';
import { duduk } from './mainan';
import { DEKAT_MEJA_MBAH as DEKAT_MEJA } from './mengajar';
import type { Bibir } from '../actors/wardrobe';
import type { Badan } from './pemeran';
import type { Babak, Isyarat, Lakon, P3 } from './sutradara';
import type { Makan } from './tenaga';

// Makan di meja rumah Mbah: piring dan lauknya, tudung saji yang diangkat, dan menyuap dengan sendok.
const k2 = (u: number, v: number): P2 => diTapak(BUDI, u, v), k3 = (u: number, y: number, v: number): P3 => { const p = k2(u, v); return [p.x, y, p.z]; };
const YAW = BUDI.rot + Math.PI, MEJA = 1.027, BANGKU = 0.74, KURSI = { farel: k2(1.65, -1.98), mbah: k2(2.2, -1.98) };
/** Tempat berdiri di belakang bangku. */
export { DEKAT_MEJA_MBAH as DEKAT_MEJA } from './mengajar';
const PIRING = { farel: [1.65, -2.42], mbah: [2.2, -2.42] } as const;
const ATAS = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), halus = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Lama satu suapan, dan berapa suapan sampai piringnya hampir bersih. */
const SUAP = 1.75, BANYAK = 9;
/** Dari cekungan sendok ke genggaman, menurut arah hadap badan: saat menyendok, dan saat di depan mulut. */
const DI_PIRING = new THREE.Vector3(-0.07, 0.055, -0.055), DI_MULUT = new THREE.Vector3(-0.075, -0.02, 0.075);
const gagang = (naik: number, y: number, v: THREE.Vector3) => v.copy(DI_PIRING).lerp(DI_MULUT, naik).setLength(0.107).applyAxisAngle(ATAS, y);
/** Mulut pada bagian `f` dari satu suapan: terbuka saat sendoknya hampir sampai, menutup begitu isinya masuk, lalu mengunyah sampai suapan berikutnya. `t` = detik, `isi` = mulutnya masih berisi suapan sebelumnya. */
export const mulutSuap = (f: number, t: number, isi: boolean): Bibir => (f > 0.38 && f < 0.57 ? 2 : (f >= 0.62 || (isi && f < 0.26)) && t % 0.42 < 0.22 ? 1 : 0);
const naikKe = (f: number) => halus(0.24, 0.48, f) * (1 - halus(0.64, 0.92, f));
const PUTIH = 0xf6f2e8, NASI = 0xfaf7ee;

function isiPiring(r: Rakit, m: Makan) {
  if (m === 'sarapan') { r.bola(0.062, 0, 0.012, 0, 0xc98a4b, [1, 0.5, 1]); r.bola(0.04, 0.028, 0.036, 0.012, 0xfdf8ec, [1, 0.22, 1]); r.bola(0.014, 0.03, 0.045, 0.012, 0xf4b62c, [1, 0.7, 1]); for (let i = 0; i < 5; i++) r.bola(0.008, -0.03 + i * 0.011, 0.04, -0.03 + (i % 2) * 0.014, i % 2 ? 0x5f9c3c : 0xc8382e, [1.4, 0.5, 0.8]); return; }
  r.bola(0.056, -0.008, 0.012, 0, NASI, [1, 0.62, 1]); r.bola(0.02, 0.045, 0.015, 0.02, 0x5f9c3c, [1.3, 0.5, 1]);
  if (m === 'siang') r.kotak(0.04, 0.012, 0.026, 0.035, 0.018, -0.03, 0xb97a3a, [0, 0.5, 0]); else r.bola(0.036, 0.03, 0.02, -0.03, 0x9a6b3c, [1.3, 0.28, 0.5], [0, 0.6, 0]);
}
/** Lauk di bawah tudung saji, dengan titik nol di tengahnya. */
function lauk(m: Makan, simbah = false) {
  const r = new Rakit(), wadah = (x: number, z: number, R: number, h: number, cat: number) => { r.tambah(new THREE.CylinderGeometry(R, R * 0.68, h, 20), cat, [x, h / 2, z]); };
  if (m === 'sarapan') { wadah(-0.02, -0.06, 0.12, 0.045, 0x8fb7c9); r.bola(0.104, -0.02, 0.045, -0.06, 0xc98a4b, [1, 0.42, 1]); for (let i = 0; i < 9; i++) r.bola(0.009, -0.02 + Math.cos(i * 2.4) * 0.07, 0.076 + (i % 3) * 0.004, -0.06 + Math.sin(i * 2.4) * 0.06, i % 2 ? 0x5f9c3c : 0xc8382e); for (let i = 0; i < 5; i++) r.tambah(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 14), 0x7fb255, [0.15, 0.008 + i * 0.006, -0.02 + i * 0.008], [0.12 * i, 0, 0.1]); }
  else {
    wadah(-0.09, -0.12, 0.095, 0.075, 0xb9834a); r.bola(0.086, -0.09, 0.075, -0.12, NASI, [1, 0.5, 1]); // bakul nasi
    wadah(0.1, -0.12, 0.085, 0.06, PUTIH); r.tambah(new THREE.CylinderGeometry(0.076, 0.076, 0.006, 20), m === 'siang' ? 0xc9a03c : 0x7fa348, [0.1, 0.058, -0.12]); // sayur
    for (let i = 0; i < 6; i++) r.bola(0.013, 0.1 + Math.cos(i * 1.9) * 0.045, 0.064, -0.12 + Math.sin(i * 1.9) * 0.045, [0x5f9c3c, 0xe2c65a, 0xc8382e][i % 3], [1.5, 0.7, 1], [0, i, 0]);
    if (simbah) { // Si Mbah digoreng: satu piring besar penuh
      r.tambah(new THREE.CylinderGeometry(0.1, 0.075, 0.016, 26), PUTIH, [0.1, 0.008, 0.055], [0, 0, 0], [1.25, 1, 0.8]); r.bola(0.1, 0.095, 0.034, 0.055, 0xb06a24, [1.02, 0.26, 0.5], [0, 0.12, 0]); r.papan([[-0.03, -0.045], [0.012, 0], [-0.03, 0.045]], 0.012, 0x8f4f1a, { x: 0, ubah: (v) => { const y = v.y; v.set(0.215 - v.z, 0.034 + v.x, 0.04 + y); } }); r.bola(0.007, 0.03, 0.05, 0.075, 0xf4ead2); for (let i = 0; i < 3; i++) r.kotak(0.006, 0.004, 0.055, 0.075 + i * 0.03, 0.0605 - Math.abs(i - 1) * 0.002, 0.055, 0x6f3a12, [0, 0.35, 0]); r.bola(0.02, 0.175, 0.02, 0.1, 0x8fc24a, [1, 0.6, 1]);
    } else wadah(0.13, 0.05, 0.062, 0.016, PUTIH); if (!simbah) for (let i = 0; i < 4; i++) m === 'siang' ? r.kotak(0.042, 0.016, 0.03, 0.11 + (i % 2) * 0.042, 0.024 + (i > 1 ? 0.014 : 0), 0.035 + (i % 2) * 0.026, i % 2 ? 0xb97a3a : 0xc78a48, [0, i * 0.5, 0]) : (r.bola(0.036, 0.13, 0.024 + i * 0.008, 0.035 + i * 0.011, i % 2 ? 0x9a6b3c : 0xb07c48, [1.35, 0.24, 0.42], [0, 0.25 * i, 0]));
    wadah(-0.15, 0.03, 0.036, 0.022, 0x5a5550); r.bola(0.028, -0.15, 0.022, 0.03, 0xb8301f, [1, 0.35, 1]); // sambal
  }
  return r.jadi();
}
interface Penyuap { rig: Badan; piring: THREE.Vector3; nasi: THREE.Mesh; sendok: THREE.Group; muatan: THREE.Mesh; /** Sendoknya sedang diletakkan di piring, 0 sampai 1. */ taruh: number; t: number; mulai: boolean; jeda: number; bunyi: number }

export class MejaMakan {
  private akar = new THREE.Group(); private orang: Penyuap[] = []; private buka = -1; private t = 0; private asal = new THREE.Vector3();
  constructor(private scene: THREE.Scene, private ruang: Ruang, private p: Player, mbah: { rig: Badan } | null, waktu: Makan, simbah = false) {
    const bahan = soft({ vertexColors: true }), mesh = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, bahan); m.castShadow = m.receiveShadow = true; return m; }, taruh = (o: THREE.Object3D, u: number, v: number) => { const q = k2(u, v); o.position.set(q.x, MEJA, q.z); o.rotation.y = BUDI.rot; this.akar.add(o); return o; };
    taruh(mesh(lauk(waktu, simbah)), 1.65, -2.66); if (ruang.tudung) this.asal.copy(ruang.tudung.position); ruang.utuh = true;
    for (const [rig, tempat, jeda] of [[p.char, 'farel', 0], ...(mbah ? [[mbah.rig, 'mbah', 0.9]] : [])] as [Badan, 'farel' | 'mbah', number][]) {
      const [u, v] = PIRING[tempat], isi = new Rakit(), s = new Rakit(), butir = new Rakit(); isiPiring(isi, waktu);

      const piring = taruh(new THREE.Group(), u, v), nasi = mesh(isi.jadi()); nasi.position.y = 0.0065; piring.add(bendaHalus('piring'), nasi);
      s.bola(0.019, 0, 0, 0, 0xd3d8dc, [1, 0.32, 1.35]); s.ruas([0, 0.002, 0.02], [0, 0.002, 0.15], 0.0035, 0xc4cace, 6); butir.bola(0.015, 0, 0.006, 0, waktu === 'sarapan' ? 0xc98a4b : NASI, [1, 0.65, 1.2]);
      const sendok = new THREE.Group(), muatan = mesh(butir.jadi()); sendok.add(mesh(s.jadi()), muatan); sendok.visible = false; sendok.rotation.order = 'YXZ'; this.akar.add(sendok);
      this.orang.push({ rig, piring: piring.position, nasi, sendok, muatan, taruh: -1, t: -1, mulai: false, jeda, bunyi: -1 });
    }
    this.akar.traverse((o) => { o.layers.set(LAYER_RUANG); o.layers.enable(LAYER_BAYANGAN_RUANG); }); scene.add(this.akar);
    p.teleport(KURSI.farel.x, KURSI.farel.z); p.kendali = (dt) => this.duduk(dt); this.duduk(0);
  }
  private duduk(dt: number) {
    const { p } = this, c = p.char, y = walkHeight(KURSI.farel.x, KURSI.farel.z); this.t += dt; c.dudukan = duduk(BANGKU - y, 0, this.t); c.root.position.set(KURSI.farel.x, y, KURSI.farel.z); c.root.rotation.set(0, YAW, 0);
    p.pos.set(KURSI.farel.x, y, KURSI.farel.z); p.pose = 'duduk'; p.speed = 0; p.yaw = YAW; c.update(dt, 'duduk', 0);
  }
  angkatTudung() { if (this.buka < 0) this.buka = 0; }
  mulaiSuap() { for (const o of this.orang) { o.mulai = true; o.taruh = -1; } }
  /** Suapan yang sedang jalan dihabiskan, lalu sendoknya diletakkan di piring. */
  taruhSendok() { for (const o of this.orang) if (o.mulai && o.t >= 0) o.taruh = Math.max(0, o.taruh); }
  /** Benda lain di atas meja, sejajar dengan mejanya. */
  tambah(m: THREE.Mesh, u: number, v: number, naik = 0) { const q = k2(u, v); m.position.set(q.x, MEJA + naik, q.z); m.rotation.y = YAW; m.castShadow = m.receiveShadow = true; m.layers.set(LAYER_RUANG); m.layers.enable(LAYER_BAYANGAN_RUANG); this.akar.add(m); return m; }
  /** Pegangan di puncak tudung saji. */
  puncak = (): P3 => { const q = this.ruang.tudung?.position ?? this.asal; return [q.x, q.y + 0.235, q.z]; };
  /** Tempat tangan kanan yang menyuap: turun ke piring, menyendok, lalu ke mulut. */
  tangan = (i: number) => (): P3 => {
    const o = this.orang[i], r = o.rig.root, y = r.rotation.y, f = o.t < 0 ? 0 : (o.t / SUAP) % 1, naik = naikKe(f), garuk = Math.sin(Math.min(1, f / 0.24) * Math.PI) * 0.026;
    const m = o.rig.mulut(new THREE.Vector3()), a = new THREE.Vector3(garuk - 0.01, 0.05, -0.012).applyAxisAngle(ATAS, y).add(o.piring).lerp(m, naik); a.y += Math.sin(naik * Math.PI) * 0.03;
    a.add(gagang(naik, y, V)); return [a.x, a.y, a.z];
  };
  /** Tangan kiri menahan tepi piring. */
  tahan = (i: number) => (): P3 => { const o = this.orang[i], a = new THREE.Vector3(0.105, 0.035, -0.02).applyAxisAngle(ATAS, o.rig.root.rotation.y).add(o.piring); return [a.x, a.y, a.z]; };
  /** Dipanggil sesudah semua badan digerakkan. */
  update(dt: number) {
    const d = this.ruang.tudung;
    if (d && this.buka >= 0) { // diangkat, lalu diletakkan di lantai di samping meja
      this.buka += dt; const u = halus(0.55, 1.15, this.buka), w = halus(0.95, 1.9, this.buka), ke = k3(1.0, walkHeight(KURSI.farel.x, KURSI.farel.z) + 0.01, -2.2); d.position.copy(this.asal); d.position.y += 0.34 * u; V.set(ke[0], ke[1], ke[2]); d.position.lerp(V, w); d.position.y += Math.sin(w * Math.PI) * 0.22;
    }
    for (const o of this.orang) {
      if (!o.mulai) continue; if (o.t >= 0) { const f = (o.t / SUAP) % 1; o.rig.suapan = o.taruh === 1 ? null : o.taruh > 0 ? 0 : mulutSuap(f, o.t, o.t > SUAP); }
      if (o.taruh > 0 || (o.taruh === 0 && ((o.t / SUAP) % 1 < 0.1 || (o.t / SUAP) % 1 > 0.92))) { // gagangnya bersandar di tepi piring
        o.taruh = Math.min(1, o.taruh + dt / 0.35); const y = o.rig.root.rotation.y, k = Math.min(1, dt * 9); V.set(-0.035, 0.03, 0.01).applyAxisAngle(ATAS, y).add(o.piring); o.sendok.position.lerp(V, k); o.sendok.rotation.x += (-0.12 - o.sendok.rotation.x) * k; o.sendok.rotation.y += Math.atan2(Math.sin(y - 2.2 - o.sendok.rotation.y), Math.cos(y - 2.2 - o.sendok.rotation.y)) * k; o.muatan.visible = false; continue;
      }
      if ((o.jeda -= dt) > 0) continue; o.t = Math.max(0, o.t) + dt; const f = (o.t / SUAP) % 1, ke = Math.floor(o.t / SUAP);
      if (f > 0.12 && o.bunyi !== ke) { o.bunyi = ke; if (o === this.orang[0] || ke % 2) sfx.sendok(); }
      o.rig.genggam('R'); o.sendok.visible = true; o.rig.telapakTangan('R', o.sendok.position); gagang(naikKe(f), o.rig.root.rotation.y, V); o.sendok.position.sub(V); V.normalize(); o.sendok.rotation.set(-Math.asin(V.y), Math.atan2(V.x, V.z), 0); o.muatan.visible = f > 0.2 && f < 0.56;
      const sisa = Math.max(0.12, 1 - (ke + (f > 0.2 ? 1 : 0)) / BANYAK), k = o.nasi.scale; k.setScalar(k.x + (Math.cbrt(sisa) - k.x) * Math.min(1, dt * 5));
    }
  }
  tutup() {
    const { p } = this; for (const o of this.orang) o.rig.suapan = null; this.scene.remove(this.akar); this.akar.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); this.ruang.utuh = false; this.ruang.tudung?.position.copy(this.asal);
    p.kendali = null; p.char.dudukan = null; p.teleport(DEKAT_MEJA.x, DEKAT_MEJA.z); p.pose = 'diam'; p.yaw = YAW; p.char.root.rotation.set(0, YAW, 0); p.char.root.position.copy(p.pos);
  }
}

/** Bahan untuk percakapan yang mengganti obrolan makan malam biasa. */
export interface BahanMalam { meja: MejaMakan; k3: typeof k3; suap: Isyarat[]; depan(lama?: number): Babak['kamera']; berdua(lama?: number): Babak['kamera']; mbah(lama?: number): Babak['kamera'] }
export type IntiMalam = (b: BahanMalam) => Pick<Lakon, 'babak' | 'cabang'>;
/** Adegan makannya. Yang bicara dan berapa lama mengikuti waktu makan dan siapa yang duduk di sana. */
export function adeganMakan(m: Makan, meja: MejaMakan, bersama: boolean, telat: boolean, hari: number, /** Kabar pagi dari Mbah, diucapkan sesudah sarapannya. */ kabar?: string, inti?: IntiMalam, /** Sarapan hari pertama: ajakannya sudah diucapkan di halaman. */ pertama = false): Lakon {
  const suap: Isyarat[] = [{ siapa: 'Farel', raih: meja.tangan(0), raihKiri: meja.tahan(0), lihat: null }, ...(bersama ? [{ siapa: 'Mbah', raih: meja.tangan(1), raihKiri: meja.tahan(1), lihat: null } as Isyarat] : [])];
  // kameranya di sisi tangan yang menyuap, supaya sendoknya kelihatan
  const depan = (lama = 5): Babak['kamera'] => ({ dari: k3(2.3, 1.58, -2.95), ke: k3(2.22, 1.54, -2.9), lihat: k3(1.68, 1.2, -2.1), fov: 52, fovKe: 48, lama }), berdua = (lama = 5): Babak['kamera'] => ({ dari: k3(2.62, 1.88, -3.0), ke: k3(2.55, 1.84, -2.97), lihat: k3(1.93, 1.17, -2.15), fov: 60, lama });
  const mbah = (lama = 4): Babak['kamera'] => ({ dari: k3(1.42, 1.66, -2.95), ke: k3(1.47, 1.64, -2.92), lihat: 'Mbah', naik: -0.12, fov: 48, lama });
  const buka: Babak = { lama: 2.5, acara: [[0.1, 'tudungBuka']], kamera: { dari: k3(0.5, 1.95, -1.5), ke: k3(0.62, 1.88, -1.6), lihat: k3(1.6, 1.12, -2.5), fov: 50, lama: 3 }, isyarat: [{ t: 0.05, siapa: 'Farel', raih: meja.puncak, lihat: k3(1.65, 1.1, -2.65), mood: 'senang' }, { t: 1.75, siapa: 'Farel', raih: null }] };
  const makan = (lama: number, kamera: Babak['kamera'], lagi: Partial<Babak> = {}): Babak => ({ lama, kamera, ...lagi, acara: [[0, 'mulaiSuap']], isyarat: [...suap, ...(lagi.isyarat ?? [])] });
  const jawab = (teks: string): Babak => ({ siapa: 'Farel', teks, jeda: 0.3, kamera: depan(3), isyarat: [{ siapa: 'Farel', mood: 'senang', lihat: 'Mbah' }, { siapa: 'Mbah', mood: 'senang', lihat: 'Farel' }] });
  const kata = (teks: string, kamera: Babak['kamera']): Babak => ({ siapa: 'Mbah', teks, jeda: 0.35, kamera, isyarat: [{ siapa: 'Mbah', mood: 'senang', lihat: 'Farel' }, { t: 0.3, siapa: 'Farel', lihat: 'Mbah' }] });
  const lain = bersama && m === 'malam' ? inti?.({ meja, k3, suap, depan, berdua, mbah }) : undefined;
  const ganjil = hari % 2 === 1, babak: Babak[] = lain ? [kata(telat ? 'Nasinya udah Mbah angetin lagi. Ayo, makan dulu.' : 'Makan yang banyak, Le. Seharian lari terus.', berdua()), buka, makan(4.4, berdua()), ...lain.babak] : !bersama ? (m === 'siang' ? [buka, { siapa: 'Farel', teks: 'Asyik, ada sayur asem!', jeda: 0.2, kamera: depan(3), isyarat: [{ siapa: 'Farel', mood: 'senang' }] }, makan(5.6, depan(6))] : [buka, makan(5.6, depan(6))])
    : m === 'sarapan' ? [{ ...kata(pertama ? 'Nah, duduk sini, Le. Nasi gorengnya masih anget.' : 'Sarapan dulu, Le. Perut kosong itu gampang marah.', berdua()), jeda: 0.2 }, buka, makan(4.6, berdua()), jawab('Enak banget, Mbah!'), kata('Dihabisin, ya. Habis ini Mbah buka warung.', mbah()), ...(kabar ? [kata(kabar, mbah())] : []), { lama: 2, kamera: berdua(3), isyarat: [{ siapa: ['Farel', 'Mbah'], lihat: null }] }]
    : [kata(telat ? 'Nasinya udah Mbah angetin lagi. Ayo, makan dulu.' : 'Makan yang banyak, Le. Seharian lari terus.', berdua()), buka, makan(4.4, berdua()), ...(ganjil ? [kata('Tadi main ke mana aja, Le? Cerita sama Mbah.', mbah()), jawab('Banyak, Mbah! Sampai lupa capek.')] : [kata('Ambil lagi ikannya. Mbah udah kenyang lihat kamu makan.', mbah()), jawab('Enak banget, Mbah!')]), { lama: 2.4, kamera: berdua(3), isyarat: [{ siapa: ['Farel', 'Mbah'], lihat: null }] }];
  return { farel: { hadap: k2(1.65, -2.6), diam: true }, langsung: true, potong: true, pemeran: bersama ? { Mbah: { ...KURSI.mbah, yaw: YAW } } : {}, babak, cabang: lain?.cabang };
}
