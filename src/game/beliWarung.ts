import * as THREE from 'three';
import { jedaDunia, mainkan, sfx, suaraDialog } from '../core/audio';
import type { Player } from '../actors/player';
import { LayarLapak } from '../ui/lapak';
import type { IsiWarung } from '../world/isiWarung';
import { TEMPAT, diTapak } from '../world/layout';
import { DAGANGAN, bersihkan } from './kegiatan/benda';
import type { Orang } from './kegiatan/jenis';
import { Pemeran, bacaan } from './pemeran';
import { SITUASI } from './kalimat';
import { kataAcak } from './pilihan';
import { rupiah, type GameState } from './state';
import { DIJUAL, bayar, halangan, hitungan, isiKeranjang, stok, terbuka, total, type Jual, type Keranjang } from './warungAturan';

// Membeli di warung Mbah: kamera mendekat ke meja, barang yang ditunjuk terangkat, dan semuanya dibayar sekali. Dunia berhenti selama itu.

type V3 = [number, number, number];
const W = TEMPAT.warung, BUKA = 0.6, TUTUP = 0.45, TERBANG = 0.55;
const taruh = ([u, y, v]: V3, ke: THREE.Vector3) => { const q = diTapak(W, u, v); return ke.set(q.x, y, q.z); };
/** Letak kamera untuk tiap barang, dan saat membayar. */
const MATA: Record<Jual, V3> = { jagung: [-1.95, 1.5, 2.75], kelereng: [-2.02, 1.5, 1.98], chiki: [-1.5, 1.72, 2.55], esLilin: [0.12, 1.55, 2.5], umpan: [0.42, 1.5, 1.98], permen: [0.86, 1.58, 1.98], kertas: [-2.05, 1.72, -0.35], gelasan: [-1.72, 1.7, -0.45], lem: [-0.84, 1.6, 1.95], layangan: [1.8, 1.9, 3] };
const MATA_BAYAR: V3 = [0.62, 1.62, 2.75], LIHAT_BAYAR: V3 = [0.12, 1.12, 0.3];
const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** Rekaman yang sudah ada, dipakai kalau belanjanya hanya satu macam ini. */
const SUARA: Partial<Record<Jual, [minta: string, jawab: string]>> = { esLilin: ['Es lilinnya satu, Mbah!', 'Nih, yang paling dingin. Makannya sambil duduk, ya.'], kelereng: ['Beli kelereng lima, Mbah!', 'Nih, lima butir. Jangan sampai hilang, ya, Le.'] };

interface Langkah { lama: number; mulai?: () => void }
interface Lempar { m: THREE.Object3D; t: number; tunggu: number; dari: THREE.Vector3; ke: (v: THREE.Vector3) => THREE.Vector3; besar: [number, number]; usai?: () => void }
export interface DuniaBeli { scene: THREE.Scene; camera: THREE.PerspectiveCamera; s: GameState; player: Player; isi: IsiWarung; mbah: Orang; makan: boolean; /** Mbah sudah menyapa di pilihan sebelumnya. */ disapa?: boolean; /** Orang lain di dunia, supaya yang berdiri persis di depan kamera disembunyikan. */ orang: Orang[]; /** Sesudah layarnya tertutup. Kosong = tidak jadi beli. */ usai(k: Keranjang): void }

export class BeliWarung {
  private keranjang: Keranjang = {}; private layarnya: LayarLapak; private kini: Jual; private t = 0; private menutup = false; private lunas = false; private dijual: Jual[]; private mbah: Pemeran;
  private antre: Langkah[] = []; private sisa = 0; private laju = 1; private terbang: Lempar[] = []; private bicara = false;
  private c0 = new THREE.Vector3(); private q0 = new THREE.Quaternion(); private fov0: number; private mata = new THREE.Vector3(); private lihat = new THREE.Vector3(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private q = new THREE.Quaternion(); private mt = new THREE.Matrix4(); private awal = true;
  constructor(private d: DuniaBeli) {
    this.dijual = DIJUAL.filter((n) => terbuka(d.s, n)); this.kini = this.dijual[0]; this.mbah = new Pemeran('Mbah', d.mbah.c, null); this.mbah.mood = 'senang'; this.c0.copy(d.camera.position); this.q0.copy(d.camera.quaternion); this.fov0 = d.camera.fov;
    this.layarnya = new LayarLapak({ s: d.s, keranjang: this.keranjang, dijual: this.dijual, halangan: (n) => halangan(d.s, this.keranjang, n, d.makan), pilih: (n) => this.pilih(n), kena: (x, y) => this.kena(x, y), tambah: (n) => this.tambah(n), kurang: (n) => this.kurang(n), bayar: () => this.bayar(), tutup: () => this.tutup(), cepat: () => { this.laju = 3; } });
    if (!d.disapa) this.ucap('Mbah', kataAcak(d.s, 'warungSambut'));
  }
  private pilih(n: Jual) { this.kini = n; if (!this.lunas) this.d.isi.angkat(stok(this.d.s, n) > (this.d.isi.diambil[n] ?? 0) ? n : null); }
  /** Barang yang paling dekat dengan titik di layar. */
  private kena(x: number, y: number) {
    let best = 0.17 * innerHeight, ke = -1; this.dijual.forEach((n, i) => { this.d.isi.titik(n, this.a).project(this.d.camera); if (this.a.z > 1) return; const l = Math.hypot(((this.a.x + 1) / 2) * innerWidth - x, ((1 - this.a.y) / 2) * innerHeight - y); if (l < best) { best = l; ke = i; } }); return ke;
  }
  private depanKamera = (v: THREE.Vector3) => v.set(0.05, -0.34, -0.55).applyQuaternion(this.d.camera.quaternion).add(this.d.camera.position);
  private diMeja = (i: number) => (v: THREE.Vector3) => taruh([0.55 + (i % 3) * 0.13, 1.13, i < 3 ? 1.14 : 0.96], v); // di antara kaleng pelet dan toples permen
  private tambah(n: Jual) { this.keranjang[n] = (this.keranjang[n] ?? 0) + 1; this.d.isi.diambil[n] = this.keranjang[n]; mainkan('klik', { menu: true, vol: 0.4, laju: 1.3 }); this.layarnya.kata('', ''); }
  private kurang(n: Jual) { const b = this.keranjang[n]! - 1; if (b) this.keranjang[n] = b; else delete this.keranjang[n]; this.d.isi.diambil[n] = b; mainkan('klik', { menu: true, vol: 0.4, laju: 0.9 }); }
  private lempar(m: THREE.Object3D, dari: THREE.Vector3, ke: Lempar['ke'], tunggu = 0, besar: [number, number] = [1, 1], usai?: () => void) { m.position.copy(dari); this.d.scene.add(m); this.terbang.push({ m, t: 0, tunggu, dari: dari.clone(), ke, besar, usai }); }
  private ucap(siapa: string, teks: string) { this.layarnya.kata(siapa, teks); this.bicara = siapa === 'Mbah'; suaraDialog.ucap(teks, true); }
  /** Mbah mengambilkan satu per satu sambil menghitung, lalu Farel membayar. Uangnya berpindah saat itu juga, jadi tidak bisa terbayar dua kali. */
  private bayar() {
    const { s, isi } = this.d, k = isiKeranjang(this.keranjang), harga = rupiah(total(this.keranjang)), rinci = ([n, b]: [Jual, number]) => hitungan(n, b).slice(0, -1); if (this.lunas || !bayar(s, this.keranjang)) return; this.lunas = true; const pas = kataAcak(s, 'warungPas'); this.layarnya.bayar(); isi.angkat(null); jedaDunia(false); const diMeja: THREE.Object3D[] = [], satu = k.length === 1 && k[0][1] === 1 ? SUARA[k[0][0]] : undefined; isi.diambil[this.kini] = 0; for (const [n] of k) isi.diambil[n] = 0;
    if (satu) this.antre.push({ lama: bacaan(satu[0]) + 0.2, mulai: () => this.ucap('Farel', satu[0]) });
    k.forEach(([n, b], i) => this.antre.push({ lama: satu || k.length === 1 ? 0.7 : 1.3, mulai: () => { const m = isi.barang(n); diMeja.push(m); if (!satu && k.length > 1) { const teks = `${SITUASI.warungHitung[0]}‖ (${rinci([n, b])})`; if (i) this.layarnya.kata('Mbah', teks); else this.ucap('Mbah', teks); } mainkan('klik', { menu: true, vol: 0.35, laju: 1.2 }); this.lempar(m, isi.titik(n, this.a), this.diMeja(i), 0.15, n === 'esLilin' || n === 'permen' ? [1, 1.25] : [1, 1.15]); } }));
    if (!satu) { const teks = `${SITUASI.warungJumlah[0]}‖ (${k.length > 1 ? harga : rinci(k[0])})`; this.antre.push({ lama: bacaan(teks) + 0.2, mulai: () => this.ucap('Mbah', teks) }); }
    this.antre.push({ lama: 0.8, mulai: () => { const u = total(this.keranjang) < 1000 ? DAGANGAN.uang() : DAGANGAN.seribu(); this.lempar(u, this.depanKamera(this.a), (v) => this.d.mbah.c.telapakTangan('R', v), 0, [1, 1], () => bersihkan(u)); this.mbah.main('terima'); sfx.coin(); } });
    this.antre.push({ lama: satu ? bacaan(satu[1]) + 0.3 : bacaan(pas), mulai: () => { if (satu) this.ucap('Mbah', satu[1]); else this.ucap('Mbah', pas); this.mbah.main('beri'); diMeja.forEach((m, i) => { this.terbang = this.terbang.filter((q) => q.m !== m); this.lempar(m, m.position, this.depanKamera, i * 0.1, [m.scale.x, 0.7], () => m.removeFromParent()); }); } });
    this.antre.push({ lama: 0.01, mulai: () => { this.bicara = false; this.tutup(true); } }); this.sisa = 0;
  }
  private tutup(selesai = false) { if (this.menutup || (this.lunas && !selesai)) return; if (!selesai) suaraDialog.henti(); this.menutup = true; this.t = TUTUP; this.d.isi.angkat(null); if (!this.lunas) for (const n of DIJUAL) this.d.isi.diambil[n] = 0; this.layarnya.buang(); }
  /** Dipanggil tiap frame selama dunia berhenti, sesudah badan Farel diperbarui. Mengembalikan false kalau sudah selesai. */
  update(dt: number): boolean {
    const { camera: c, player: p, isi, s, mbah: m } = this.d; this.t += this.menutup ? -dt : dt; const u = halus(this.t / (this.menutup ? TUTUP : BUKA)); if (this.menutup && this.t <= 0) return false;
    const d = dt * this.laju; if (this.lunas && !this.menutup && (this.sisa -= d) <= 0) { const q = this.antre.shift(); if (q) { q.mulai?.(); this.sisa = q.lama; if (this.laju === 1) { const r = suaraDialog.sisa(); if (r) this.sisa = Math.max(this.sisa, r + 0.15); } } }
    if (!this.lunas && suaraDialog.sisa() === null) this.bicara = false;
    // Mbah berdiri di tempatnya: hanya menghadap dan menunjuk ke barangnya. Tidak ada yang lain yang menggerakkannya selama dunia berhenti
    isi.titik(this.kini, this.b); const r = m.c.root, mau = this.lunas ? Math.atan2(c.position.x - r.position.x, c.position.z - r.position.z) : Math.atan2(this.b.x - r.position.x, this.b.z - r.position.z), beda = Math.atan2(Math.sin(mau - r.rotation.y), Math.cos(mau - r.rotation.y)); r.rotation.y += beda * Math.min(1, dt * 5);
    m.c.update(dt, 'diam', 0); this.mbah.lihat = 'arah'; this.mbah.update(dt, this.bicara ? suaraDialog.keras() || 0.25 + 0.25 * Math.sin(this.t * 17) : -1, (_, v) => v.copy(this.lunas ? c.position : this.b), true, this.b);
    for (const q of [...this.terbang]) { if ((q.tunggu -= d) > 0) continue; q.t = Math.min(1, q.t + d / TERBANG); const k = halus(q.t); q.m.position.lerpVectors(q.dari, q.ke(this.a), k); q.m.position.y += Math.sin(k * Math.PI) * 0.22; q.m.scale.setScalar(q.besar[0] + (q.besar[1] - q.besar[0]) * k); q.m.rotation.y = r.rotation.y; if (q.t >= 1 && q.usai) { this.terbang = this.terbang.filter((o) => o !== q); q.usai(); } }
    // kamera berpindah halus antara barang
    const lm = this.lunas ? MATA_BAYAR : MATA[this.kini]; taruh(lm, this.a); if (this.lunas) taruh(LIHAT_BAYAR, this.b); this.b.y -= innerHeight < 480 ? 0.16 : 0.1; const k = this.awal ? 1 : Math.min(1, dt * 5); this.awal = false; this.mata.lerp(this.a, k); this.lihat.lerp(this.b, k);
    this.mt.lookAt(this.mata, this.lihat, THREE.Object3D.DEFAULT_UP); this.q.setFromRotationMatrix(this.mt); c.position.lerpVectors(this.c0, this.mata, u); c.quaternion.copy(this.q0).slerp(this.q, u); c.fov = this.fov0 + (46 - this.fov0) * u; c.updateProjectionMatrix(); c.updateMatrixWorld();
    p.char.root.visible = Math.hypot(c.position.x - p.pos.x, c.position.z - p.pos.z) > 1.1 && u < 0.5; for (const o of this.d.orang) if (o !== m && !o.pergi && Math.hypot(c.position.x - o.x, c.position.z - o.z) < 1) o.c.root.visible = false;
    isi.update(dt, c.position, (n) => stok(s, n)); return true;
  }
  buang() { if (!this.menutup) this.layarnya.buang(); for (const q of this.terbang) q.m.removeFromParent(); this.d.isi.angkat(null); for (const n of DIJUAL) this.d.isi.diambil[n] = 0; this.d.mbah.c.usaiEkspresi(); this.d.player.char.root.visible = true; this.d.usai(this.lunas ? this.keranjang : {}); }
}
