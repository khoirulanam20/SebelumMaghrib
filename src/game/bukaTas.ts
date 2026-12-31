import * as THREE from 'three';
import { BENDA_UTANG } from './kegiatan/bendaUtang';
import { mainkan, sfx } from '../core/audio';
import { soft } from '../core/materials';
import type { Player } from '../actors/player';
import { pointBlocked } from '../world/collision';
import { walkHeight } from '../world/layout';
import { LayarTas } from '../ui/tas';
import { belSetang, joranRizky } from './bendaSampingan';
import { DAGANGAN, garam, kantongJagung } from './kegiatan/benda';
import { tangkapan } from './kegiatan/tangkap';
import { bentukJajan, type Penjaja } from './jajan';
import { Pemeran } from './pemeran';
import type { GameState } from './state';
import { keluarkan, type Aksi, type Barang, type Gambar } from './tas';

// Membuka tas: Farel menarik tasnya ke depan dan melihat ke dalam, kamera mendekat ke samping bahunya. Dunia berhenti selama itu.

type V3 = [number, number, number];
/** Lama tasnya berpindah ke depan dan kembali (detik), dan lama satu barang dikeluarkan. */
const BUKA = 0.75, TUTUP = 0.5, KELUAR = 1.25;
/** Letak terhadap badan Farel: x = kiri, y = atas, z = depan. */
const DEPAN: V3 = [0, 0.59, 0.27], TANGAN: V3 = [-0.12, 0.72, 0.3], BIBIR: V3 = [0.15, 0.55, 0.27];
const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };

/** Tas sekolah yang terbuka. Asalnya di tengah mulut tas; saku depannya menghadap +z. */
function bentukTas(warna: string) {
  const g = new THREE.Group(), kain = soft({ color: new THREE.Color(warna) }), tua = soft({ color: new THREE.Color(warna).multiplyScalar(0.72) }), dalam = soft({ color: new THREE.Color(warna).multiplyScalar(0.3), side: THREE.BackSide });
  const lonjong = (w: number, d: number, r: number) => { const s = new THREE.Shape(), x = w / 2, y = d / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
  const tambah = (geo: THREE.BufferGeometry, m: THREE.Material, p: V3, r: V3 = [0, 0, 0]) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = true; g.add(o); return o; };
  const W = 0.27, D = 0.14, T = 0.27, luar = lonjong(W, D, 0.055); luar.holes.push(lonjong(W - 0.018, D - 0.018, 0.047));
  tambah(new THREE.ExtrudeGeometry(luar, { depth: T, bevelEnabled: false, curveSegments: 8 }), kain, [0, 0, 0], [Math.PI / 2, 0, 0]);
  tambah(new THREE.ExtrudeGeometry(lonjong(W - 0.02, D - 0.02, 0.046), { depth: T - 0.01, bevelEnabled: false, curveSegments: 8 }), dalam, [0, -0.002, 0], [Math.PI / 2, 0, 0]);
  tambah(new THREE.ExtrudeGeometry(lonjong(W, D, 0.055), { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.01, curveSegments: 8 }), tua, [0, -T + 0.01, 0], [Math.PI / 2, 0, 0]);
  tambah(new THREE.ExtrudeGeometry(lonjong(0.19, 0.12, 0.03), { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, curveSegments: 6 }), kain, [0, -0.17, D / 2 - 0.004]);
  tambah(new THREE.BoxGeometry(0.15, 0.007, 0.006), tua, [0, -0.135, D / 2 + 0.036]);
  // penutupnya terlipat ke luar, dengan ritsleting di tepinya
  tambah(new THREE.ExtrudeGeometry(lonjong(W - 0.02, 0.1, 0.045), { depth: 0.01, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, curveSegments: 8 }), kain, [0, -0.028, D / 2 + 0.012], [-0.25, 0, 0]);
  for (const s of [-1, 1]) tambah(new THREE.TorusGeometry(0.1, 0.011, 6, 18, Math.PI).scale(1, 1, 1.7), tua, [s * 0.075, -0.14, -D / 2], [0, Math.PI / 2, s > 0 ? -Math.PI / 2 : -Math.PI / 2]);
  // buku PR dan pensil, selalu ada
  tambah(new THREE.BoxGeometry(0.17, 0.22, 0.014), soft({ color: 0x3f7fb8 }), [0.02, -0.12, -0.036], [0.06, 0, 0.05]); tambah(new THREE.BoxGeometry(0.16, 0.21, 0.009), soft({ color: 0xf7efd8 }), [0.021, -0.119, -0.025], [0.06, 0, 0.05]);
  tambah(new THREE.CylinderGeometry(0.005, 0.005, 0.16, 6), soft({ color: 0xf2b632 }), [-0.095, -0.07, -0.02], [0, 0, 0.12]);
  return g;
}
/** Barang yang diangkat dari tas. */
export function bentuk(n: Gambar): THREE.Object3D {
  const g = new THREE.Group(), isi = (geo: THREE.BufferGeometry, c: number, p: V3) => { const m = new THREE.Mesh(geo, soft({ color: c })); m.position.set(...p); m.castShadow = true; g.add(m); };
  if (n === 'ikan' || n === 'yuyu') { const m = tangkapan(n, 0.5), k = m.geometry.boundingBox!.getSize(new THREE.Vector3()), u = (n === 'ikan' ? 0.2 : 0.13) / Math.max(k.x, k.y, k.z); m.scale.setScalar(u); if (n === 'ikan') m.rotation.set(-1.1, 0.5, 0); g.add(m); }
  else if (n === 'garam') g.add(garam()); else if (n === 'bukuUtang') g.add(BENDA_UTANG.bukuUtang());
  else if (n === 'kelereng') [[0, 0, 0, 0x4d9fd0], [0.03, 0.004, 0.012, 0xd9584c], [-0.028, 0.002, 0.014, 0x5fae62], [0.004, 0.026, 0.01, 0xf7c93e]].forEach(([x, y, z, c]) => isi(new THREE.SphereGeometry(0.015, 14, 10), c, [x, y, z]));
  else if (n === 'bel') { const m = belSetang(); m.scale.setScalar(1.5); g.add(m); } else if (n === 'joran') { const m = joranRizky(); m.scale.setScalar(0.16); m.position.y = -0.1; g.add(m); }
  else if (n === 'mobil') { isi(new THREE.BoxGeometry(0.06, 0.022, 0.13), 0xd9382e, [0, 0.016, 0]); isi(new THREE.BoxGeometry(0.042, 0.02, 0.05), 0xcfe6f2, [0, 0.036, -0.005]); isi(new THREE.BoxGeometry(0.066, 0.006, 0.018), 0xf7c93e, [0, 0.05, -0.058]); for (const x of [-0.034, 0.034]) for (const z of [-0.04, 0.042]) isi(new THREE.CylinderGeometry(0.018, 0.018, 0.016, 14).rotateZ(Math.PI / 2), 0x29242a, [x, 0.012, z]); }
  else if (n === 'jagung') { const m = kantongJagung(); m.castShadow = true; m.position.y = 0.05; g.add(m); } else if (n === 'senter') { const m = DAGANGAN.senter(); m.castShadow = true; m.rotation.x = -1.1; g.add(m); }
  else if (n === 'permen') g.add(DAGANGAN.permen()); else if (n === 'umpan') { isi(new THREE.CylinderGeometry(0.034, 0.034, 0.04, 18), 0x3f8f5a, [0, 0, 0]); isi(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 18), 0x6b4a32, [0, 0.021, 0]); }
  else if (n === 'chiki') { isi(new THREE.SphereGeometry(0.055, 14, 10).scale(1, 1.15, 0.42), 0xe2362c, [0, 0, 0]); for (const y of [-0.058, 0.058]) isi(new THREE.BoxGeometry(0.095, 0.014, 0.006), 0xb8261e, [0, y, 0]); isi(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 16).rotateX(Math.PI / 2), 0xf7c93e, [0, 0, 0.023]); }
  else if (n === 'tazos') [0x2f6fb0, 0xd8322c, 0xf7c93e, 0x3f8a4a].forEach((c, i) => isi(new THREE.CylinderGeometry(0.026, 0.026, 0.005, 20), c, [(i % 2) * 0.004, i * 0.0065, 0]));
  else if (n === 'kertas') [0xd8322c, 0xf7c93e, 0x3f8fd0].forEach((c, i) => isi(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 10).rotateZ(0.12 * (i - 1)), c, [(i - 1) * 0.02, 0.01, 0]));
  else if (n === 'gelasan') { isi(new THREE.CylinderGeometry(0.034, 0.034, 0.06, 18), 0xc23b6a, [0, 0, 0]); for (const y of [-0.034, 0.034]) isi(new THREE.CylinderGeometry(0.042, 0.042, 0.01, 18), 0xf2e4c0, [0, y, 0]); }
  else if (n === 'lem') { isi(new THREE.BoxGeometry(0.05, 0.075, 0.03), 0xf7f0d8, [0, 0, 0]); isi(new THREE.BoxGeometry(0.052, 0.034, 0.032), 0xf7c93e, [0, -0.012, 0]); isi(new THREE.CylinderGeometry(0.005, 0.012, 0.03, 8), 0xd8322c, [0, 0.052, 0]); }
  else if (n === 'bambu') for (const y of [-0.11, 0, 0.11]) { isi(new THREE.CylinderGeometry(0.014, 0.014, 0.105, 10), 0x8fae4a, [0, y, 0]); isi(new THREE.CylinderGeometry(0.016, 0.016, 0.006, 10), 0xc8cf86, [0, y + 0.054, 0]); }
  else if (n === 'layangan') { const s = new THREE.Shape([[0, 0.13], [0.11, 0.035], [0, -0.13], [-0.11, 0.035]].map(([x, y]) => new THREE.Vector2(x, y))); isi(new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false }), 0xd8322c, [0, 0.03, 0]); isi(new THREE.BoxGeometry(0.004, 0.26, 0.004), 0xd7b066, [0, 0.03, 0.004]); isi(new THREE.BoxGeometry(0.22, 0.004, 0.004), 0xd7b066, [0, 0.065, 0.005]); }
  else g.add(bentukJajan(n));
  return g;
}

export interface DuniaTas { scene: THREE.Scene; camera: THREE.PerspectiveCamera; s: GameState; player: Player; jajan: Penjaja; /** Arah kali dari Farel kalau airnya dekat. */ air: { x: number; z: number } | null; periksa(): void; /** Sobek sebungkus chiki sesudah tasnya tertutup. */ chiki(): void; /** Baca buku utang sesudah tasnya tertutup. */ baca(): void; /** Sepeda Farel terjangkau. */ sepeda: boolean; pasangBel(): void }
export class BukaTas {
  private t = 0; private menutup = false; private aku: Pemeran; private tas: THREE.Group; private layarnya: LayarTas; private barang: THREE.Object3D | null = null; private pilihan: Barang | null = null; private angkat = 0;
  /** Barang yang sedang dikeluarkan: turun ke tanah, lalu yuyu berjalan pergi dan ikan berenang. */
  private keluar: { m: THREE.Object3D; t: number; dari: THREE.Vector3; ke: THREE.Vector3; hidup: boolean; bunyi: boolean } | null = null; /** Dilakukan sesudah tasnya tertutup. */ private nanti: (() => void) | null = null;
  /** Di atas sepeda: hanya isinya yang tampil. Tasnya tetap di punggung dan kameranya diam. */ private ringkas: boolean;
  private c0 = new THREE.Vector3(); private q0 = new THREE.Quaternion(); private fov0: number; private sisi: 1 | -1; private a = new THREE.Vector3(); private b = new THREE.Vector3(); private q = new THREE.Quaternion(); private mt = new THREE.Matrix4();
  constructor(private d: DuniaTas) {
    const p = d.player; this.aku = new Pemeran('Farel', p.char, null); this.tas = bentukTas(p.char.warnaTas ?? '#7a5136'); this.tas.visible = false; d.scene.add(this.tas); this.ringkas = p.riding; if (!this.ringkas) { p.char.tasPunggung(false); d.jajan.sembunyi(true); }
    this.c0.copy(d.camera.position); this.q0.copy(d.camera.quaternion); this.fov0 = d.camera.fov;
    // kamera di atas bahu yang tidak terhalang, lebih suka yang dekat dengan letaknya sekarang
    const bebas = (s: number) => { for (let k = 0.3; k <= 1; k += 0.1) { const v = this.badan(this.a, this.mata(s)).lerp(this.badan(this.b, DEPAN), 1 - k); if (pointBlocked(v.x, v.y, v.z)) return false; } return true; };
    const dekat = this.badan(this.a, this.mata(1)).distanceTo(this.c0) < this.badan(this.b, this.mata(-1)).distanceTo(this.c0) ? 1 : -1; this.sisi = bebas(dekat) || !bebas(-dekat) ? dekat : -dekat as 1 | -1;
    this.layarnya = new LayarTas({ s: d.s, air: !!d.air, sepeda: d.sepeda, tangan: () => d.jajan.tangan, pilih: (b) => this.pilih(b), aksi: (a, b) => this.aksi(a, b), tutup: () => this.tutup() }); sfx.sapu();
  }
  /** Letak kamera di atas bahu; 1 = bahu kiri. */
  private mata(s: number): V3 { return [s * 0.8, 1.2, 0.2]; }
  private badan(v: THREE.Vector3, [x, y, z]: V3) { const p = this.d.player; return v.set(x, y, z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, p.yaw).add(p.pos); }
  tutup() { if (this.menutup || this.keluar) return; this.menutup = true; this.t = Math.min(this.t, BUKA) / BUKA * TUTUP; this.layarnya.tampak(false); this.pilih(null); sfx.sapu(); }
  private pilih(b: Barang | null) {
    if (b?.id === this.pilihan?.id && (this.ringkas || !!b === !!this.barang)) return; this.pilihan = b; this.lepasBarang(this.barang); this.barang = null; this.angkat = 0;
    if (b && !this.ringkas) { this.barang = bentuk(b.gambar); this.barang.visible = false; this.d.scene.add(this.barang); }
  }
  private lepasBarang(o: THREE.Object3D | null) { if (!o) return; o.removeFromParent(); o.traverse((m) => (m as THREE.Mesh).geometry?.dispose()); }
  private aksi(a: Aksi, b: Barang) {
    const { s, jajan, player: p, air } = this.d;
    if (a === 'simpan') { if (jajan.simpan()) sfx.coin(); this.pilihan = null; return this.layarnya.segarkan(); }
    if (a === 'makan' && b.id === 'permen') { keluarkan(s, b); mainkan('klik', { menu: true, vol: 0.3, laju: 1.5 }); return this.layarnya.segarkan(); }
    if (a === 'baca') { this.nanti = () => this.d.baca(); return this.tutup(); }
    if (a === 'bunyi') return sfx.belKuno(); if (a === 'pasang') { this.d.pasangBel(); this.pilihan = null; return this.layarnya.segarkan(); }
    if (a === 'buka') { this.nanti = () => this.d.chiki(); return this.tutup(); }
    if (a === 'makan') { const q = s.bekal[b.ke!]; keluarkan(s, b); this.nanti = () => jajan.makan(q.n, q.sisa); this.d.periksa(); return this.tutup(); }
    if (this.ringkas && this.pilihan) { this.barang = bentuk(this.pilihan.gambar); this.d.scene.add(this.barang); this.badan(this.barang.position, [-0.3, 1, 0.1]); }
    const m = this.barang; if (!m || this.keluar) return; this.barang = null; this.pilihan = null; keluarkan(s, b); this.layarnya.sibuk = true;
    const ke = a === 'lepas' && b.id === 'ikan' && air ? new THREE.Vector3(p.pos.x + air.x, p.pos.y - 0.9, p.pos.z + air.z) : this.badan(new THREE.Vector3(), [-this.sisi * 0.35, 0, 0.75]); if (b.id !== 'ikan' || a !== 'lepas') ke.y = walkHeight(ke.x, ke.z) + 0.02;
    this.keluar = { m, t: 0, dari: m.position.clone(), ke, hidup: a === 'lepas', bunyi: false }; m.visible = true;
  }
  /** Dipanggil tiap frame selama dunia berhenti, sesudah badan Farel diperbarui. Mengembalikan false kalau sudah selesai. */
  update(dt: number): boolean {
    const { camera: c, player: p } = this.d, k = p.char; this.t += this.menutup ? -dt : dt; const u = halus(this.t / (this.menutup ? TUTUP : BUKA));
    if (this.menutup && this.t <= 0) { this.nanti?.(); return false; }
    if (!this.menutup && this.t > BUKA * 0.75) this.layarnya.tampak(true);
    if (this.ringkas) { this.jatuh(dt); return true; }
    // dari punggung, memutar lewat sisi kiri, ke depan dada
    const s = (1 - u) * Math.PI, r = 0.19 + 0.08 * u + 0.06 * Math.sin(s); this.tas.visible = true; this.badan(this.tas.position, [Math.sin(s) * (r + 0.05), 0.72 + (DEPAN[1] - 0.72) * u, Math.cos(s) * r]); this.tas.rotation.set(0.12 * u, p.yaw + s, 0, 'YXZ');
    const ada = !!this.barang, x = this.keluar; this.angkat += ((ada && !this.menutup && u > 0.95 ? 1 : 0) - this.angkat) * Math.min(1, dt * 8);
    const naik = this.angkat, aku = this.aku; aku.lihat = 'tas'; aku.mood = this.pilihan ? 'senang' : 'biasa';
    aku.tujuKiri = (v) => this.badan(v, u < 0.9 ? [0.2 + 0.05 * Math.sin(s), 0.62, 0.05 + 0.18 * u] : BIBIR);
    aku.raihKe = u > 0.5 ? 1 : 0; aku.tuju = (v) => { this.badan(v, [TANGAN[0] * 0.55, DEPAN[1] - 0.06, DEPAN[2]]); if (!x) return v.lerp(this.badan(this.b, TANGAN), naik); return v.lerp(this.badan(this.b, [-0.24, 0.62, 0.36]), Math.sin(Math.min(1, x.t / 0.6) * Math.PI)); };
    aku.update(dt, -1, (_, v) => this.badan(v, naik > 0.5 ? [-0.03, 0.62, 0.32] : [0, 0.45, 0.3]), true, this.tas.position); k.genggam('L'); if (ada || x) k.genggam('R', 0.8);
    if (this.barang) { const m = this.barang; m.visible = naik > 0.04; k.telapakTangan('R', m.position).add((this.pilihan?.gambar === 'kelereng' || this.pilihan?.gambar === 'mobil' ? this.b.set(0, 0.022, 0.01) : this.b.set(-0.015, 0.05, 0.045)).applyAxisAngle(THREE.Object3D.DEFAULT_UP, p.yaw)); m.rotation.y = p.yaw + (this.sisi > 0 ? 0.7 : -0.7) + Math.sin(this.t * 1.4) * 0.15; m.scale.setScalar(0.3 + 0.7 * naik); }
    this.jatuh(dt);
    // kamera meluncur dari tempatnya semula, dan sebaliknya saat menutup
    // di layar yang pendek, tasnya dinaikkan ke atas deretan barang
    const pendek = innerHeight < 480; this.badan(this.a, this.mata(this.sisi)); this.badan(this.b, [0.04 * this.sisi, pendek ? 0.3 : 0.5, 0.2]); this.mt.lookAt(this.a, this.b, THREE.Object3D.DEFAULT_UP); this.q.setFromRotationMatrix(this.mt);
    c.position.lerpVectors(this.c0, this.a, u); c.quaternion.copy(this.q0).slerp(this.q, u); c.fov = this.fov0 + ((pendek ? 56 : 46) - this.fov0) * u; c.updateProjectionMatrix(); return true;
  }
  /** Barang yang dikeluarkan jatuh ke tanah, lalu pergi kalau hidup. */
  private jatuh(dt: number) {
    const x = this.keluar, p = this.d.player; if (!x) return;
    x.t += dt; const j = Math.min(1, x.t / 0.55), m = x.m; m.position.lerpVectors(x.dari, x.ke, j); m.position.y += Math.sin(j * Math.PI) * 0.16; m.scale.setScalar(1);
    if (j >= 1) { if (!x.bunyi) { x.bunyi = true; if (x.hidup && this.d.air && m.position.y < p.pos.y - 0.5) sfx.splash(); else sfx.tabur(); } if (x.hidup) { const l = x.t - 0.55; m.position.addScaledVector(this.badan(this.b, [-this.sisi, 0, 0.5]).sub(p.pos).setY(0), l * 1.1); m.position.y = m.position.y < p.pos.y - 0.5 ? m.position.y - l * 0.5 : walkHeight(m.position.x, m.position.z) + 0.02; m.rotation.y = p.yaw + Math.sin(x.t * 30) * 0.1; } }
    if (x.t > KELUAR) { this.lepasBarang(m); this.keluar = null; this.d.periksa(); this.layarnya.sibuk = false; this.layarnya.segarkan(); }
  }
  buang() { this.layarnya.buang(); this.lepasBarang(this.barang); this.lepasBarang(this.keluar?.m ?? null); this.lepasBarang(this.tas); this.d.player.char.tasPunggung(true); this.d.player.char.usaiEkspresi(); this.d.jajan.sembunyi(false); }
}
