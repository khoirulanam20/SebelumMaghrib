import * as THREE from 'three';
import type { Dudukan } from '../actors/rig';
import { N, PANJANG } from '../actors/gerak';
import { GAYA, Sepeda } from '../actors/sepeda';
import { mainkan } from '../core/audio';
import { soft } from '../core/materials';
import { colliders, resolveCircle, type Collider } from '../world/collision';
import { GEROBAK, type Gerobak } from '../world/gerobak';
import { HOUSES, diTapak, walkHeight, type P2 } from '../world/layout';
import type { Npc } from './game';
import { kotak, rakit, silinder } from './kegiatan/benda';
import { Pemeran } from './pemeran';
import { diJalanRaya, rutePindah } from './pindah';
import { titikRute } from './rute';
import type { GameState } from './state';
import { ambang, depan } from './tetanggaTempat';
import type { Tempat } from './tokoh';
import { rumahDari } from './warga';

// Pedagang kampung pulang sore hari dan berangkat lagi pagi harinya: beres-beres, menutup terpal, berjalan sampai masuk rumah. Gerobaknya ditinggal, tetapi Kang Asep membawa pulang sepedanya. Membelinya tetap di jajan.ts.
export type Kampung = 'cilok' | 'telurGulung' | 'gulali' | 'esLilin';
export const KAMPUNG: Kampung[] = ['cilok', 'telurGulung', 'gulali', 'esLilin'];
/** Jam mulai beres-beres (masih melayani), menutup terpal, dan keluar rumah di pagi hari. */
export const BERES = 17.5, TUTUP_TERPAL = 17.75, KELUAR_RUMAH = 6.25;
/** Satu jam permainan sama dengan dua menit. */
const DETIK = 120;
export interface DuniaPedagang {
  scene: THREE.Scene; s: GameState; farel: { pos: P2; char: { kepala(v: THREE.Vector3): THREE.Vector3 } }; kirim(n: Npc, ke: Tempat | null, rumah: P2, laju: number): void; berhenti(n: Npc): void; pintu(i: number): void; siapPintu(i: number): boolean; terlihat(q: P2): boolean; /** Sedang diajak bicara atau dipakai adegan. */ sibuk(n: Npc): boolean;
  pejalan(q: P2): void; lengang(q: P2): boolean; orang(): Npc[];
}
/** Sisa langkah yang terlalu pendek untuk berjalan digeser pelan. */
const rapat = (n: P2, q: P2, dt: number) => { const l = Math.sqrt(kuadrat(n, q)), k = l > 1e-3 ? Math.min(1, (dt * 0.35) / l) : 1; n.x += (q.x - n.x) * k; n.z += (q.z - n.z) * k; return k === 1; };
type Tahap = 'jual' | 'beres' | 'tutup' | 'tunggu' | 'siap' | 'sepeda' | 'jalan' | 'masuk' | 'rumah' | 'keluar' | 'berangkat' | 'buka';
interface Dagang { nama: Kampung; g: Gerobak; n: Npc; m: Pemeran; rumah: number; laju: number; tahap: Tahap; t: number; terpal: Terpal | null; tempat: Tempat; ketuk: boolean; kt: number; k: number; lambai: number }
const LAJU: Record<Kampung, number> = { cilok: 1.3, telurGulung: 1.35, gulali: 1, esLilin: 1.35 };
const halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); }, campur = (a: number, b: number, k: number) => a + (b - a) * k, beda = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), kuadrat = (a: P2, b: P2) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2, V = new THREE.Vector3(), Q = { x: 0, z: 0 };
const panjang = (r: P2[]) => { let l = 0; for (let i = 1; i < r.length; i++) l += Math.sqrt(kuadrat(r[i], r[i - 1])); return l; };

// ---------- terpal ----------
/** Terpal yang benar-benar dibentangkan. `t` detik: berjalan ke ujung kiri, mengambil lipatannya di tanah, menyampirkannya ke atas gerobak, lalu menariknya sampai ujung kanan. Membukanya memakai gerakan yang sama dari belakang. */
class Terpal {
  t = 0; private kain: THREE.Mesh; private lipat: THREE.Mesh; private asal: Float32Array; private xl: number; private xr: number; private atas: number; private tangan: number; private belakang: number; private lama: number[]; private akhir = -1;
  constructor(scene: THREE.Scene, geo: THREE.BufferGeometry, bahan: THREE.Material, private g: Gerobak) {
    const [w, h, d, y, x] = g.terpal; this.kain = new THREE.Mesh(geo, bahan); this.kain.receiveShadow = true; this.asal = (geo.attributes.position.array as Float32Array).slice(); this.xl = x - w / 2; this.xr = x + w / 2; this.atas = y + h; this.tangan = Math.min(this.atas + 0.03, 1.42); this.belakang = -d / 2 - 0.02;
    this.lipat = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.26, 3, 1, 2), bahan); this.lipat.castShadow = true; const p = this.lipat.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.012 * Math.sin(i * 2.7)); this.lipat.geometry.computeVertexNormals();
    for (const m of [this.kain, this.lipat]) scene.add(m); this.kain.position.set(g.x, 0, g.z); this.kain.rotation.y = g.rot; this.lama = [Math.abs(this.xl - 0.1 - g.penjual[0]) / 0.8 + 0.2, 1, 1, 0.8, (w + 0.35) / 0.4, 1]; this.atur(0);
  }
  get panjang() { return this.lama.reduce((a, b) => a + b, 0); }
  /** Bagian mana yang sedang berjalan: nomornya dan 0..1 di dalamnya. */
  private bagian() { let t = this.t; for (let i = 0; i < this.lama.length; i++) { if (t < this.lama[i] || i === this.lama.length - 1) return [i, Math.min(1, t / this.lama[i])]; t -= this.lama[i]; } return [0, 0]; }
  /** Letak orangnya sepanjang gerobak, dan apakah ia melangkah. */
  badan() { const [i, k] = this.bagian(), kiri = this.xl - 0.1; return { u: i === 0 ? campur(this.g.penjual[0], kiri, k) : i < 4 ? kiri : i === 4 ? campur(kiri, this.xr - 0.1, k) : this.xr - 0.1, langkah: i === 0 || i === 4 }; }
  /** Tujuan kedua tangan (di koordinat gerobak), kuatnya, dan jongkoknya. */
  tanganKe(L: THREE.Vector3, R: THREE.Vector3) {
    const [i, k] = this.bagian(), h = halus(k), tanah = this.tanah; let x = this.xl - 0.08, y = tanah + 0.08, z = this.g.penjual[1] + 0.33, w = 1, jongkok = 0;
    if (i === 0) w = 0; else if (i === 1) { w = halus(k * 1.6); jongkok = h; } else if (i === 2) { jongkok = 1 - h; y = campur(y, this.tangan, h); z = campur(z, this.belakang, h); } else { x = i === 3 ? this.xl : i === 4 ? Math.min(this.xr, campur(this.xl, this.xr + 0.35, k)) : this.xr; y = i === 5 ? campur(this.tangan, this.tangan - 0.25, h) : this.tangan; z = this.belakang - 0.02; if (i === 5) w = 1 - halus((k - 0.55) / 0.45); }
    L.set(x + 0.17, y, z); R.set(x - 0.17, y, z); return { w, jongkok };
  }
  private get tanah() { return walkHeight(...this.dunia(this.xl - 0.08, this.g.penjual[1] + 0.33)); }
  private dunia(u: number, v: number): [number, number] { const q = diTapak(this.g, u, v); return [q.x, q.z]; }
  /** 0 = terlipat di tanah, `panjang` = menutupi gerobaknya. */
  atur(t: number) {
    this.t = Math.max(0, Math.min(this.panjang, t)); if (this.t === this.akhir) return; this.akhir = this.t; const [i, k] = this.bagian(), h = halus(k), L = this.lipat, naik = i < 3 ? 0 : i === 3 ? h : 1, q = i < 4 ? 0 : i === 4 ? k : 1;
    const x = i < 3 ? this.xl - 0.08 : Math.min(this.xr, campur(this.xl, this.xr + 0.35, q)), angkat = i < 2 ? 0 : i === 2 ? h : 1, [px, pz] = this.dunia(x, campur(this.g.penjual[1] + 0.33, this.belakang - 0.05, angkat)); L.position.set(px, campur(this.tanah + 0.05, this.tangan - 0.03, angkat) - (i === 5 ? 0.25 * h : 0), pz); L.rotation.y = this.g.rot; const sisa = i < 4 ? 1 : i === 4 ? 1 - 0.8 * k : 0.2 * (1 - h); L.scale.set(campur(0.4, 1, sisa), Math.max(0.05, sisa), Math.max(0.05, sisa)); L.visible = sisa > 0.01;
    this.kain.visible = naik > 0; if (!naik) return; const p = this.kain.geometry.attributes.position as THREE.BufferAttribute, a = this.asal, e = campur(this.xl, this.xr + 0.36, q), tinggi = this.atas > this.tangan + 0.1;
    for (let v = 0; v < p.count; v++) { const ax = a[v * 3], ay = a[v * 3 + 1], az = a[v * 3 + 2], r = halus((e - ax) / 0.35), hem = tinggi && az < this.belakang * 0.7, y0 = hem ? Math.min(ay, this.tangan) : campur(this.tangan, this.atas, naik), z0 = campur(this.belakang, az, hem ? 1 : naik); p.setXYZ(v, Math.min(ax, Math.max(e, this.xl - 0.03)), campur(y0, ay, r), campur(z0, az, r)); }
    p.needsUpdate = true; this.kain.geometry.computeVertexNormals(); const nr = this.kain.geometry.attributes.normal as THREE.BufferAttribute; for (let v = 0; v < nr.count; v++) if (Math.abs(nr.getX(v)) + Math.abs(nr.getY(v)) + Math.abs(nr.getZ(v)) < 1e-3) nr.setXYZ(v, 0, 1, 0); // lipatan yang gepeng tidak punya arah
  }
}

// ---------- sepeda es lilin ----------
/** Sepeda orang dewasa: bentuk sepeda anak yang dibesarkan. Badannya duduk di `dudukan` yang ikut dibesarkan. */
const BESAR = 1.52, RADIUS_PUTAR = 1.5, LAJU_SEPEDA = 3.3, SAMPING = 0.4;
/** Tempat berjualannya sama seperti dulu, dan tempat parkirnya di halaman depan rumahnya. */
const YAW_JUAL = GEROBAK.esLilin.rot + Math.PI / 2, JUAL: P2 = { x: GEROBAK.esLilin.x, z: GEROBAK.esLilin.z }, RUMAH_ASEP = HOUSES[35], PARKIR: P2 = diTapak(RUMAH_ASEP, -2, 4.55), YAW_PARKIR = RUMAH_ASEP.rot - Math.PI / 2, /** Di jalan depan pagarnya: di sini ia turun, lalu menuntun sepedanya masuk halaman. */ GERBANG_ASEP: P2 = diTapak(RUMAH_ASEP, 0, 6.6), YAW_GERBANG = RUMAH_ASEP.rot + Math.PI;
/** Lengkung menuntun dari gerbang (0) sampai tempat parkirnya (1). */
const MASUK = [GERBANG_ASEP, diTapak(RUMAH_ASEP, 0, 4.9), diTapak(RUMAH_ASEP, -0.35, 4.55), PARKIR], PANJANG_MASUK = 3.35;
const tuntunan = (t: number) => { const u = 1 - t, f = (k: 'x' | 'z') => u * u * u * MASUK[0][k] + 3 * u * u * t * MASUK[1][k] + 3 * u * t * t * MASUK[2][k] + t * t * t * MASUK[3][k], g = (k: 'x' | 'z') => u * u * (MASUK[1][k] - MASUK[0][k]) + 2 * u * t * (MASUK[2][k] - MASUK[1][k]) + t * t * (MASUK[3][k] - MASUK[2][k]); return { x: f('x'), z: f('z'), yaw: Math.atan2(g('x'), g('z')) }; };
type FaseSepeda = 'parkir' | 'tuntun' | 'dekati' | 'pegang' | 'putar' | 'naik' | 'kayuh' | 'turun' | 'atur' | 'standar';
const PUTIH = 0xf6f3ea, HIJAU = 0x2fa88f;
class SepedaEs {
  readonly b = new Sepeda(GAYA.jengkiHijau, { ukuran: 'besar' }); readonly g = this.b.root; fase: FaseSepeda = 'parkir'; private t = 0; private u = 0; v = 0; private setir = 0; private miring = 0; s = 0; rute: P2[] = []; private yawKe = 0; private tujuanYaw = 0; private samping = 0; private macet = 0; private berat: Collider = { x: 0, z: 0, hw: 0.95, hd: 0.3, rot: 0, h: 1.1, y0: 0 };
  /** Payungnya: 1 = terbuka. */ payung = 1; private kerucut: THREE.Mesh; private dud: Dudukan; private kaki0 = new THREE.Vector3(); private kaki1 = new THREE.Vector3(); private lengkung = new THREE.CatmullRomCurve3([0, 1, 2, 3, 4].map(() => new THREE.Vector3())); readonly pegang = { L: new THREE.Vector3(), R: new THREE.Vector3() }; di: 'jual' | 'rumah' | 'jalan' = 'jual'; tunggu = 0;
  constructor(private d: DuniaPedagang) {
    const v = () => new THREE.Vector3(); this.dud = { pinggul: v(), condong: 0, tegak: 0, goyang: 0, tengok: 0, telapak: { L: v(), R: v() }, jinjit: { L: 0, R: 0 }, datar: { L: 0, R: 0 }, pegang: { L: v(), R: v() }, kepal: 1 };
    const { g } = this, isi = new THREE.Group(), L = [0xe8534f, 0x58b368, 0xf2c23c, 0xf08fb0, 0x7a5ab0]; g.scale.setScalar(BESAR); isi.scale.setScalar(1 / BESAR); isi.position.set(0, 0.485, -0.47); g.add(isi);
    const kotakEs = rakit([[kotak(0.4, 0.34, 0.5, 0, 0.17, 0), HIJAU], [kotak(0.42, 0.05, 0.52, 0, 0.08, 0), PUTIH], [kotak(0.45, 0.08, 0.55, 0, 0.37, 0), PUTIH], [kotak(0.05, 0.03, 0.16, 0, 0.425, 0), 0x33373c], [kotak(0.3, 0.02, 0.6, 0, -0.01, 0), 0x5f666b], [silinder(0.014, 0.014, 0.96, 0.1, 0.85, -0.2, 7), 0xe9e4d6], ...L.map((w, i): [THREE.BufferGeometry, number] => [silinder(0.017, 0.017, 0.15, 0, 0, 0, 7).rotateZ(-0.25).translate(-0.1, 0.47, 0.13 - i * 0.07), w])]); kotakEs.castShadow = true; isi.add(kotakEs);
    this.kerucut = rakit(Array.from({ length: 8 }, (_, i): [THREE.BufferGeometry, number] => [new THREE.ConeGeometry(0.72, 0.28, 1, 1, true, (i / 8) * 6.2832, 6.2832 / 8).translate(0, -0.14, 0), i % 2 ? PUTIH : HIJAU])); (this.kerucut.material as THREE.Material) = soft({ vertexColors: true, side: THREE.DoubleSide }); this.kerucut.castShadow = true; this.kerucut.position.set(0.1, 1.36, -0.2); isi.add(this.kerucut);
    for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.18), papan()); m.position.set(s * 0.213, 0.23, 0); m.rotation.y = (s * Math.PI) / 2; isi.add(m); }
    d.scene.add(g); colliders.push(this.berat); this.taruh('jual');
  }
  /** Diparkir seketika. Tabrakannya selalu di tempat sepedanya. */
  taruh(di: 'jual' | 'rumah') { const q = di === 'jual' ? JUAL : PARKIR; this.di = di; this.fase = 'parkir'; this.v = this.s = this.u = this.setir = this.miring = this.samping = 0; this.g.position.set(q.x, walkHeight(q.x, q.z), q.z); this.g.rotation.set(0, di === 'jual' ? YAW_JUAL : YAW_PARKIR, 0); this.b.parkir(); this.padat(true); this.atur(di === 'jual' ? 1 : 0); }
  private padat(ya: boolean) { const c = this.berat, p = this.g.position; c.x = p.x; c.z = p.z; c.rot = this.g.rotation.y - Math.PI / 2; c.y0 = ya ? 0 : 90; c.h = ya ? p.y + 1.1 : 91; }
  atur(k: number) { this.payung = k; const h = halus(k); this.kerucut.scale.set(campur(0.1, 1, h), campur(2.1, 1, h), campur(0.1, 1, h)); }
  /** Di sebelah kiri sepedanya. */
  sisi(m = SAMPING, z = -0.05) { const p = this.g.position, y = this.g.rotation.y; return { x: p.x + Math.cos(y) * m + Math.sin(y) * z, z: p.z - Math.sin(y) * m + Math.cos(y) * z }; }
  /** Tiang payungnya, di dunia. */
  tiang(v: THREE.Vector3) { v.set(0.1, 1.15, -0.2).multiplyScalar(1 / BESAR).add(new THREE.Vector3(0, 0.485, -0.47)); return this.g.localToWorld(v); }
  berangkat(ke: 'jual' | 'rumah') { const a = ke === 'jual' ? GERBANG_ASEP : JUAL, b = ke === 'jual' ? JUAL : GERBANG_ASEP; this.rute = SepedaEs.jalan(a, b); this.s = 0; this.ke = ke; this.tujuanYaw = ke === 'jual' ? YAW_JUAL : YAW_GERBANG; const q = titikRute(this.rute, 3); this.yawKe = Math.atan2(q.x - a.x, q.z - a.z); this.di = 'jalan'; this.fase = 'dekati'; this.t = 0; this.tunggu = 0; }
  /** Langsung sudah mengayuh sejauh `m` meter dari awal rutenya. */
  maju(n: Npc, m: number) {
    const r = this.rute, akhir = r.length - 1; let i = 0; for (let l = m; i < akhir - 3 && l > 0; i++) l -= Math.sqrt(kuadrat(r[i], r[i + 1])); const p = this.g.position; this.s = i; p.set(r[i].x, walkHeight(r[i].x, r[i].z), r[i].z); const q = titikRute(r, Math.min(akhir, i + 2)); this.g.rotation.set(0, Math.atan2(q.x - p.x, q.z - p.z), 0); this.padat(false); this.catatPegang(); this.b.naik(); this.siapNaik(); this.lompat(1);
    this.fase = 'kayuh'; this.u = 1; this.v = 1.5; this.setir = this.miring = 0; n.tekun = true; n.tempel = { g: this.g, di: new THREE.Vector3(), yaw: 0, dudukan: this.dud }; n.c.dudukan = this.dud; n.x = p.x; n.z = p.z; n.yaw = this.g.rotation.y;
  }
  static jalan(a: P2, b: P2) { return rutePindah(a, b, (p) => resolveCircle(p, 0.45)); }
  get sampai() { return this.fase === 'parkir'; }
  private tanah = (x: number, z: number) => { const { position: p, rotation: r } = this.g, s = Math.sin(r.y), c = Math.cos(r.y); return (walkHeight(p.x + (s * z + c * x) * BESAR, p.z + (c * z - s * x) * BESAR) - p.y) / BESAR; };
  /** Dudukan sepeda anak dibesarkan. Kakinya melangkah lewat depan sadel, karena di belakang ada termosnya. */
  private salin(u: number) {
    const a = this.b.dudukan, d = this.dud; d.pinggul.copy(a.pinggul).multiplyScalar(BESAR); d.condong = a.condong; d.tegak = a.tegak; d.goyang = a.goyang; d.tengok = a.tengok; for (const m of ['L', 'R'] as const) { d.telapak[m].copy(a.telapak[m]).multiplyScalar(BESAR); d.pegang[m].copy(a.pegang[m]).multiplyScalar(BESAR); d.jinjit[m] = a.jinjit[m]; d.datar[m] = a.datar[m]; }
    if (u < 0.6) { const k = 1 - halus(u / 0.6); d.pinggul.y += 0.105 * k; d.pinggul.x += 0.06 * k; } // orang dewasa berdiri lebih tegak daripada dudukan anak yang dibesarkan
    if (u > 0 && u < 1) { const p = this.lengkung.points; p[0].copy(this.kaki0); p[1].set(0.17, 0.3, 0.1); p[2].set(0.02, 0.44, 0.13); p[3].set(-0.13, 0.36, 0.08); p[4].copy(this.kaki1); this.lengkung.getPoint(halus((u - 0.12) / 0.66), d.telapak.R).multiplyScalar(BESAR); d.goyang *= 0.4; }
  }
  private lompat(u: number) { this.b.lompat(u, 1, 0, this.tanah); this.salin(u); }
  private siapNaik() { this.b.lompat(1, 1, 0, this.tanah); this.kaki1.copy(this.b.dudukan.telapak.R); this.b.lompat(0, 1, 0, this.tanah); this.kaki0.copy(this.b.dudukan.telapak.R); }
  private catatPegang() { this.b.lompat(0, 1, 0, this.tanah); for (const m of ['L', 'R'] as const) this.pegang[m].copy(this.b.dudukan.pegang[m]); }
  /** Memutar sepedanya di tempat sambil dituntun. Mengembalikan true kalau arahnya sudah pas. */
  private putar(ke: number, dt: number, n: Npc) { const r = this.g.rotation, a = beda(ke, r.y), l = Math.min(Math.abs(a), 1.15 * dt); r.y += Math.sign(a) * l; this.b.dituntun(dt, (l * 0.2) / BESAR); const q = this.sisi(); n.gerak = l > 0.2 * dt ? { pose: 'jalan', laju: 0.55 } : undefined; n.x = q.x; n.z = q.z; n.yaw = r.y; n.c.root.rotation.y = r.y; return Math.abs(a) < 0.01; }
  /** Sebelum warga digerakkan. Mengembalikan true kalau sepedanya sudah diparkir di tujuannya. */
  update(dt: number, n: Npc): boolean {
    const { g, b } = this; this.t += dt;
    switch (this.fase) {
      case 'parkir': return true;
      case 'dekati': { const q = this.sisi(), l = Math.sqrt(kuadrat(n, q)); if (l > 0.17 && this.t < 14) { n.ke ??= q; n.laju = 1.1; return false; } n.ke = undefined; n.laju = undefined; n.tekun = true; if (!rapat(n, q, dt) || Math.abs(beda(g.rotation.y, n.c.root.rotation.y)) > 0.12) { n.yaw = g.rotation.y; return false; } this.fase = 'pegang'; this.t = 0; this.catatPegang(); b.parkir(); return false; }
      case 'pegang': if (this.t < 0.7) return false; this.padat(false); this.fase = this.ke === 'jual' ? 'tuntun' : 'putar'; this.t = 0; this.maju01 = 1; return false;
      case 'tuntun': { // masuk halaman dengan maju, dan keluarnya ditarik mundur lewat jalan yang sama
        const masuk = this.ke === 'rumah'; if (this.terhalang(tuntunan(Math.max(0, Math.min(1, this.maju01 + (masuk ? 0.1 : -0.1)))), dt)) { n.gerak = undefined; b.dituntun(dt, 0); return false; } const l = 0.62 * dt * Math.min(1, this.t * 2); this.maju01 = Math.max(0, Math.min(1, this.maju01 + ((masuk ? 1 : -1) * l) / PANJANG_MASUK)); const q = tuntunan(this.maju01); g.position.set(q.x, walkHeight(q.x, q.z), q.z); g.rotation.y = q.yaw; b.dituntun(dt, ((masuk ? 1 : -1) * l) / BESAR); const k = this.sisi(); Object.assign(n, k, { yaw: q.yaw, gerak: { pose: 'jalan', laju: masuk ? 0.62 : -0.62 } }); n.c.root.rotation.y = q.yaw;
        if (this.maju01 > 0 && this.maju01 < 1) return false; n.gerak = undefined; this.fase = masuk ? 'standar' : 'putar'; this.t = 0; return false; }
      case 'putar': if (!this.putar(this.yawKe, dt, n)) return false; n.gerak = undefined; if (this.t < 0.6) return false; b.naik(); this.siapNaik(); n.c.lamaSambung = 0.35; n.c.sambungkan = true; this.fase = 'naik'; this.u = 0; n.tempel = { g, di: new THREE.Vector3(), yaw: 0, dudukan: this.dud }; n.c.dudukan = this.dud; this.lompat(0); return false;
      case 'naik': this.u = Math.min(1, this.u + dt / 1.25); this.lompat(this.u); if (this.u >= 1) { this.fase = 'kayuh'; this.v = 0; this.setir = this.miring = 0; mainkan('bel', { pos: g.position, vol: 0.4, ref: 4 }); } return false;
      case 'kayuh': return this.kayuh(dt, n);
      case 'turun': this.u = Math.max(0, this.u - dt / 1.15); this.lompat(this.u); if (this.u > 0) return false; n.tempel = undefined; n.c.dudukan = null; n.c.lamaSambung = 0.35; n.c.sambungkan = true; n.c.root.rotation.z = n.c.root.rotation.x = 0; this.catatPegang(); this.fase = 'atur'; this.t = 0; this.putar(g.rotation.y, 0, n); return false;
      case 'atur': { // didorong sedikit ke tempatnya sambil diputar
        const q = this.akhirnya, p = g.position, l = Math.sqrt(kuadrat(p, q)), m = Math.min(l, 0.6 * dt); if (l > 1e-3) { p.x += ((q.x - p.x) / l) * m; p.z += ((q.z - p.z) / l) * m; p.y = walkHeight(p.x, p.z); } const pas = this.putar(this.tujuanYaw, dt, n); if (m > 0.2 * dt) n.gerak = { pose: 'jalan', laju: 0.55 }; if (!pas || l > 0.01) return false; n.gerak = undefined; this.fase = this.ke === 'rumah' ? 'tuntun' : 'standar'; this.maju01 = 0; this.t = 0; return false; }
      case 'standar': b.dituntun(dt, 0, 1); if (this.t < 0.7) return false; b.parkir(); this.padat(true); n.tekun = false; this.di = this.ke; this.fase = 'parkir'; return true;
    }
  }
  /** Farel berdiri di jalur menuntunnya: ditunggu sebentar, lalu Farel tergeser pelan ke arah teras. */
  private terhalang(q: P2, dt: number) {
    const f = this.d.farel.pos, p = this.g.position, l = Math.sqrt(kuadrat(f, q)); if (l > 1.05 || l > Math.sqrt(kuadrat(f, p))) { this.sabar = Math.max(0, this.sabar - dt * 0.3); return false; }
    if ((this.sabar += dt) > 3) { const y = RUMAH_ASEP.rot; f.x -= Math.sin(y) * dt * 0.9; f.z -= Math.cos(y) * dt * 0.9; resolveCircle(f, 0.3); if (this.sabar > 9) return false; } return true;
  }
  private sabar = 0;
  private ke: 'jual' | 'rumah' = 'jual'; private maju01 = 0;
  /** Tempat ia turun dari sepedanya. */
  private get akhirnya() { return this.ke === 'jual' ? JUAL : GERBANG_ASEP; }
  /** Yang menghalangi di depannya: Farel atau warga. */
  private halangan(n: Npc) { const p = this.g.position, s = Math.sin(this.g.rotation.y), c = Math.cos(this.g.rotation.y), jauh = 1.6 + this.v * 0.8, kena = (q: P2) => { const dx = q.x - p.x, dz = q.z - p.z, m = dx * s + dz * c; return m > 0.2 && m < jauh && Math.abs(dx * c - dz * s) < 0.75; }; if (kena(this.d.farel.pos)) return true; for (const q of this.d.orang()) if (q !== n && !q.pergi && kena(q)) return true; return false; }
  private kayuh(dt: number, n: Npc) {
    const { g, d, rute } = this, p = g.position, r = g.rotation, akhir = rute.length - 1; while (this.s < akhir - 0.05 && kuadrat(titikRute(rute, Math.min(akhir, this.s + 0.2)), p) < kuadrat(titikRute(rute, this.s), p)) this.s = Math.min(akhir, this.s + 0.2);
    const tujuan = this.akhirnya, sisa = Math.sqrt(kuadrat(p, tujuan)), dekat = this.s > akhir - 3, t = dekat && sisa < 2.4 ? tujuan : titikRute(rute, Math.min(akhir, this.s + 1.8)), arah = Math.atan2(t.x - p.x, t.z - p.z), serong = this.samping * 0.9, a = beda(arah, r.y);
    let ke = LAJU_SEPEDA * Math.max(0.42, 1 - Math.abs(a) * 0.9); if (akhir - this.s < 6) ke = Math.min(ke, Math.sqrt(2 * 0.7 * Math.max(0.02, sisa)) + 0.15); const hadang = this.halangan(n); if (hadang) { this.macet += dt; if (this.macet < 2.2) ke = 0; else ke = 1.1; } else this.macet = Math.max(0, this.macet - dt * 0.7); this.samping += ((this.macet > 2 ? 0.9 : 0) - this.samping) * (1 - Math.exp(-dt * 1.6));
    const muka = titikRute(rute, Math.min(akhir, this.s + 2.2)), sini = diJalanRaya(p).di; if (!sini && diJalanRaya(muka).di && !d.lengang(muka) && (this.tunggu += dt) < 15) ke = 0; else if (sini) this.tunggu = 0;
    this.v += Math.max(-3 * dt, Math.min(1.3 * dt, ke - this.v)); const maks = this.v / RADIUS_PUTAR, putar = Math.max(-maks, Math.min(maks, (a - serong) * 2.4)); r.y += putar * dt; const lalu = p.y; p.x += Math.sin(r.y) * this.v * dt; p.z += Math.cos(r.y) * this.v * dt; p.y = walkHeight(p.x, p.z); if (dt > 0) p.y = lalu + (p.y - lalu) * (1 - Math.exp(-dt * 14));
    const e = 1 - Math.exp(-dt * 7); this.setir += (Math.max(-0.7, Math.min(0.7, Math.atan((0.95 * BESAR * putar) / Math.max(0.7, this.v)))) - this.setir) * e; this.miring += (Math.max(-0.28, Math.min(0.28, -(this.v * putar) / 9.8 * 1.1)) - this.miring) * e;
    this.b.update(dt, { laju: this.v / BESAR, kayuh: this.v > 0.5 && ke > 0.4, ngebut: false, setir: this.setir, miring: this.miring, berhenti: this.v < 0.25, tanahKiri: this.tanah(0.235, 0.05) }); this.salin(1);
    const selesai = sisa < 0.35 || (akhir - this.s < 0.6 && sisa < 1.2 && Math.cos(a) < 0.2); if (selesai && this.v < 1.1) { this.v = 0; if (this.b.turun < 0.97) { this.b.update(dt, { laju: 0, kayuh: false, ngebut: false, setir: this.setir, miring: 0, berhenti: true, tanahKiri: this.tanah(0.235, 0.05) }); this.salin(1); this.henti += dt; if (this.henti < 0.8) return false; } this.henti = 0; this.siapNaik(); this.fase = 'turun'; this.u = 1; this.lompat(1); }
    return false;
  }
  private henti = 0;
  /** Sesudah warga digerakkan: tangannya di setang, dan badannya ikut rebah. */
  akhir(n: Npc) {
    const { fase } = this, r = n.c.root; if (n.tempel?.g === this.g) { r.rotation.z = this.g.rotation.z; return; }
    const w = fase === 'pegang' ? halus(this.t / 0.6) : fase === 'putar' || fase === 'atur' ? 1 : fase === 'standar' ? 1 - halus((this.t - 0.35) / 0.35) : 0; if (!w) return; this.g.updateMatrixWorld(true); r.updateMatrixWorld(true); for (const m of ['L', 'R'] as const) { n.c.genggam(m, w); n.c.raih(m, this.g.localToWorld(V.copy(this.pegang[m])), w, null); }
  }
}
let bahanPapan: THREE.Material | null = null;
function papan() {
  if (bahanPapan) return bahanPapan; const c = document.createElement('canvas'); c.width = 256; c.height = 104; const x = c.getContext('2d')!; x.fillStyle = '#f6f3ea'; x.fillRect(0, 0, 256, 104); x.strokeStyle = '#1f7f6c'; x.lineWidth = 6; x.strokeRect(6, 6, 244, 92); x.fillStyle = '#1f7f6c'; x.font = 'bold 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ES LILIN', 128, 55); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (bahanPapan = soft({ map: t }));
}

// ---------- orangnya ----------
export class PedagangPulang {
  readonly dagang: Dagang[] = []; readonly sepeda: SepedaEs; private pose = new Float32Array(PANJANG); private L = new THREE.Vector3(); private R = new THREE.Vector3(); private lamaRute = new Map<string, number>();
  constructor(private d: DuniaPedagang, orang: Record<Kampung, Npc>, nama: Record<Kampung, string>, terpal: (n: Kampung) => THREE.BufferGeometry) {
    const kain = soft({ color: 0x2f6aa8, side: THREE.DoubleSide }); this.sepeda = new SepedaEs(d);
    for (const k of KAMPUNG) { const g = GEROBAK[k], n = orang[k], q = diTapak(g, ...g.penjual); this.dagang.push({ nama: k, g, n, m: new Pemeran('Pedagang', n.c, n), rumah: rumahDari(nama[k])!.no as number, laju: LAJU[k], tahap: 'jual', t: 0, terpal: k === 'esLilin' ? null : new Terpal(d.scene, terpal(k), kain, g), tempat: { x: q.x, z: q.z, yaw: g.rot }, ketuk: false, kt: 1, k: 0, lambai: 0 }); }
  }
  private di(k: Kampung) { return this.dagang[KAMPUNG.indexOf(k)]; }
  /** Sedang melayani. Selama beres-beres masih bisa. */
  buka(k: Kampung) { const { tahap } = this.di(k); return tahap === 'jual' || tahap === 'beres'; }
  /** Tempat jualannya kosong: sepedanya sedang tidak di sana. */
  kosong(k: Kampung) { return k === 'esLilin' && this.sepeda.di !== 'jual'; }
  private lama(o: Dagang, a: P2, b: P2, kunci: string) { const k = `${o.nama}.${kunci}`; let l = this.lamaRute.get(k); if (l === undefined) this.lamaRute.set(k, (l = panjang(rutePindah(a, b, (p) => resolveCircle(p, 0.3))))); return l / o.laju; }

  /** Semua orang di tempat yang benar menurut jamnya, seketika. */
  langsung() {
    const { d } = this, h = d.s.hour; for (const o of this.dagang) {
      const { n } = o, pintu = depan(o.rumah); d.berhenti(n); Object.assign(n, { tempel: undefined, ke: undefined, laju: undefined, gerak: undefined, tekun: undefined, pergi: false, x: o.tempat.x, z: o.tempat.z, yaw: o.tempat.yaw, geser: undefined }); n.c.dudukan = null; n.c.root.rotation.set(0, n.yaw, 0); n.c.sambungkan = true; o.m.main(null); n.c.usaiEkspresi(); o.t = 0; o.ketuk = false; o.kt = 1;
      const malam = h < KELUAR_RUMAH, pagi = h < 12, x = (h - (pagi ? KELUAR_RUMAH : TUTUP_TERPAL)) * DETIK, T = o.terpal; this.sejak = 0;
      if (o.nama === 'esLilin') { // perjalanannya kira-kira satu menit: yang tanggung dianggap sudah sampai
        const p = this.sepeda, lama = this.lamaSepeda(); if (malam || (!pagi && x > lama)) { p.taruh('rumah'); this.kePintu(o, 'rumah'); } else if (pagi && x < lama) { p.taruh('rumah'); if (x < 6) this.kePintu(o, 'rumah'); else this.sepedaDi(o, 'jual', x - 18); } else { p.taruh('jual'); if (!pagi && x > 4) this.sepedaDi(o, 'rumah', x - 14); else o.tahap = !pagi && h >= BERES ? 'beres' : 'jual'; } continue;
      }
      if (malam) { T!.atur(99); this.kePintu(o, 'rumah'); continue; }
      if (pagi) { const j = this.lama(o, pintu, o.tempat, 'pagi'); if (x < 3) { T!.atur(99); this.kePintu(o, 'rumah'); } else if (x < j) { T!.atur(99); this.jalankan(o, pintu, o.tempat, x * o.laju); o.tahap = 'berangkat'; } else { const t = T!.panjang - (x - j); T!.atur(t); o.tahap = t > 0 ? 'buka' : 'jual'; if (t > 0) this.badanTerpal(o); } continue; }
      if (x < 0) { T!.atur(0); o.tahap = h >= BERES ? 'beres' : 'jual'; continue; } if (x < T!.panjang) { T!.atur(x); o.tahap = 'tutup'; this.badanTerpal(o); continue; } T!.atur(99);
      const mulai = this.mulaiPulang(o), j = this.lama(o, o.tempat, pintu, 'sore'); if (x < mulai) { const e = this.di('telurGulung'), u = this.di('cilok'); if (o === u) { o.tahap = 'tunggu'; const q = this.tungguDi; Object.assign(n, { x: q.x, z: q.z, yaw: q.yaw }); } else this.jalankan(e, e.tempat, this.jemput, (x - T!.panjang) * o.laju), (o.tahap = 'tunggu'); } else if (x > mulai + j) this.kePintu(o, 'rumah'); else { this.jalankan(o, o === this.di('telurGulung') ? this.jemput : o.tempat, pintu, (x - mulai) * o.laju); o.tahap = 'jalan'; }
    }
  }
  private sejak = 0;
  /** Teh Euis mampir dulu ke gerobak suaminya, lalu keduanya berangkat bersama. */
  private get jemput(): Tempat { const g = GEROBAK.cilok, q = diTapak(g, -1.9, 1.35), y = diTapak(g, -1.1, 0.4); return { x: q.x, z: q.z, yaw: Math.atan2(y.x - q.x, y.z - q.z) }; }
  /** Mang Ujang menunggu di samping gerobaknya, menengok ke arah datangnya. */
  private get tungguDi(): Tempat { const g = GEROBAK.cilok, q = diTapak(g, -1.5, 0.35), y = diTapak(g, -6, 1.6); return { x: q.x, z: q.z, yaw: Math.atan2(y.x - q.x, y.z - q.z) }; }
  /** Detik sesudah 17.45 saat ia mulai berjalan pulang. */
  private mulaiPulang(o: Dagang) { if (o.nama === 'gulali') return o.terpal!.panjang; const e = this.di('telurGulung'); return e.terpal!.panjang + this.lama(e, e.tempat, this.jemput, 'jemput') + 4 + (o.nama === 'telurGulung' ? 1.2 : 0); }
  private lamaSepeda() { const a = this.lamaRute.get('sepeda'); if (a !== undefined) return a; const l = panjang(SepedaEs.jalan(JUAL, GERBANG_ASEP)) / (LAJU_SEPEDA * 0.93) + 30; this.lamaRute.set('sepeda', l); return l; }
  /** Sudah mengayuh selama `t` detik. */
  private sepedaDi(o: Dagang, ke: 'jual' | 'rumah', t: number) { const p = this.sepeda, { n } = o; p.berangkat(ke); p.maju(n, Math.max(0, t) * LAJU_SEPEDA * 0.93); p.atur(0); o.tahap = 'sepeda'; }
  private jalankan(o: Dagang, a: P2, ke: P2, maju: number) { const { n } = o; n.x = a.x; n.z = a.z; this.d.kirim(n, 'yaw' in ke ? (ke as Tempat) : { ...ke, yaw: Math.atan2(ke.x - a.x, ke.z - a.z) }, depan(o.rumah), o.laju); const j = n.jalan; if (!j) return; let i = 0; for (let l = maju; i < j.rute.length - 1 && l > 0; i++) l -= Math.sqrt(kuadrat(j.rute[i], j.rute[i + 1])); j.s = Math.min(i, j.rute.length - 1.2); const q = titikRute(j.rute, j.s), w = titikRute(j.rute, j.s + 1); n.x = q.x; n.z = q.z; n.yaw = n.c.root.rotation.y = Math.atan2(w.x - q.x, w.z - q.z); }
  private kePintu(o: Dagang, tahap: Tahap) { o.n.pergi = true; o.tahap = tahap; }
  private badanTerpal(o: Dagang) { const { n, g } = o, b = o.terpal!.badan(), q = diTapak(g, b.u, g.penjual[1]); n.x = q.x; n.z = q.z; n.yaw = g.rot; return b.langkah; }

  /** Sebelum warga digerakkan. */
  update(dt: number) {
    const { day, hour } = this.d.s, lewat = (day - this.hariLalu) * 24 + hour - this.jamLalu; this.hariLalu = day; this.jamLalu = hour; if (lewat > 0.12 || lewat < -0.01) return this.langsung(); // lama di dalam rumah, tidur, atau jamnya dilompati
    for (const o of this.dagang) this.langkah(o, dt);
  }
  private jamLalu = -99; private hariLalu = 0;
  private langkah(o: Dagang, dt: number) {
    const { n } = o, { d } = this, h = d.s.hour, sore = h >= TUTUP_TERPAL || h < 5, pagi = h >= KELUAR_RUMAH && h < TUTUP_TERPAL; if (d.sibuk(n)) return void (n.gerak && (n.gerak = undefined)); o.t += dt;
    switch (o.tahap) {
      case 'jual': if (h >= BERES || h < 5) { o.tahap = 'beres'; o.t = 0; } return;
      case 'beres': if (sore) { o.tahap = 'tutup'; o.t = 0; o.m.main(null); n.tekun = true; } return;
      case 'tutup': {
        if (o.terpal) { const T = o.terpal; T.atur(T.t + dt); const jalan = this.badanTerpal(o); n.gerak = jalan ? { pose: 'jalan', laju: 0.5 } : undefined; if (T.t < T.panjang) return; n.gerak = undefined; n.tekun = false; o.t = 0; o.tahap = o.nama === 'gulali' ? 'siap' : 'tunggu'; if (o.nama === 'cilok') this.d.kirim(n, this.tungguDi, depan(o.rumah), 1.1); if (o.nama === 'telurGulung') this.d.kirim(n, this.jemput, depan(o.rumah), o.laju); return; }
        const p = this.sepeda, q = p.sisi(0.5, -0.62); if (o.t < 9 && kuadrat(n, q) > 0.02 && p.payung >= 1) { n.ke = q; n.laju = 0.9; o.k = o.t; return; } n.ke = undefined; n.laju = undefined; n.yaw = p.g.rotation.y - Math.PI / 2; const t = o.t - o.k; if (t > 0.8) p.atur(1 - (t - 0.8) / 1.3); if (t < 2.7) return; n.tekun = false; p.berangkat('rumah'); o.tahap = 'sepeda'; o.t = 0; return; }
      case 'tunggu': { // Mang Ujang dan Teh Euis
        const e = this.di('telurGulung'), u = this.di('cilok'); if (o === e) return; if (u.n.jalan || (n.ke && o.t < 5)) return; const ada = e.tahap === 'tunggu' && !e.n.jalan && kuadrat(e.n, this.jemput) < 1.5; this.sejak = ada ? this.sejak + dt : 0;
        if (ada) { u.n.yaw = Math.atan2(e.n.x - u.n.x, e.n.z - u.n.z); e.n.yaw = u.n.yaw + Math.PI; if (this.sejak > 0.7 && this.sejak - dt <= 0.7) e.m.main('lambai'); if (this.sejak > 2 && this.sejak - dt <= 2) u.m.main('angguk'); if (this.sejak < 4) return; for (const q of [u, e]) { q.m.main(null); q.tahap = 'siap'; q.t = q === u ? 0 : -1.2; } this.sejak = 0; } else if (o.t > 260 || (e.tahap === 'rumah' && o.t > 20)) { o.tahap = 'siap'; o.t = 0; } return; }
      case 'siap': if (o.t < 0) return; d.kirim(n, { ...depan(o.rumah), yaw: HOUSES[o.rumah].rot + Math.PI }, depan(o.rumah), o.nama === 'cilok' ? LAJU.telurGulung : o.laju); o.ketuk = false; o.tahap = 'jalan'; return;
      case 'jalan': {
        const l = kuadrat(n, depan(o.rumah)); if (l < 6.25 && !o.ketuk) { o.ketuk = true; d.pintu(o.rumah); } if (l > 0.25 && n.jalan) return; if (l > 1) { o.tahap = 'siap'; o.t = 0; return; } if (this.dagang.some((q) => q !== o && q.rumah === o.rumah && q.tahap === 'masuk')) return d.berhenti(n);
        d.berhenti(n); d.pintu(o.rumah); n.ke = ambang(o.rumah); n.laju = 1.1; o.tahap = 'masuk'; o.t = 0; return; }
      case 'masuk': if (kuadrat(n, ambang(o.rumah)) > 0.06 && (o.t < 7 || d.terlihat(n))) { n.ke ??= ambang(o.rumah); n.laju = 1.1; return; } n.ke = undefined; n.laju = undefined; n.pergi = true; o.tahap = 'rumah'; return;
      case 'rumah': if (!pagi || (h > 7.5 && d.terlihat(depan(o.rumah)))) return; if (o.ketuk || !this.dagang.some((q) => q !== o && q.rumah === o.rumah && (q.tahap === 'keluar' || (q.tahap === 'rumah' && q.ketuk)))) { if (!o.ketuk) { o.ketuk = true; o.t = 0; d.pintu(o.rumah); } if (o.t < 0.7 || !d.siapPintu(o.rumah)) return; const a = ambang(o.rumah), b = depan(o.rumah); Object.assign(n, { x: a.x, z: a.z, yaw: HOUSES[o.rumah].rot, pergi: false, geser: undefined, ke: b, laju: 1.1 }); n.c.root.rotation.set(0, n.yaw, 0); o.tahap = 'keluar'; o.t = 0; } return;
      case 'keluar': if (n.ke && o.t < 9) return; n.ke = undefined; n.laju = undefined; o.ketuk = false; o.t = 0; if (o.nama === 'esLilin') { this.sepeda.berangkat('jual'); o.tahap = 'sepeda'; } else { d.kirim(n, this.ujungTerpal(o), depan(o.rumah), o.laju); o.tahap = 'berangkat'; } return;
      case 'berangkat': if (n.jalan) return; if (kuadrat(n, this.ujungTerpal(o)) > 1) return void d.kirim(n, this.ujungTerpal(o), depan(o.rumah), o.laju); { const q = this.ujungTerpal(o); if (kuadrat(n, q) > 0.03 && o.t < 400) { n.ke = q; n.laju = 0.8; return; } n.ke = undefined; n.laju = undefined; n.yaw = o.g.rot; n.tekun = true; if (!rapat(n, q, dt) || Math.abs(beda(n.c.root.rotation.y, n.yaw)) > 0.1) return; } o.tahap = 'buka'; o.t = 0; return;
      case 'buka': {
        if (o.terpal) { const T = o.terpal; T.atur(T.t - dt); const jalan = this.badanTerpal(o); n.gerak = jalan ? { pose: 'jalan', laju: 0.5 } : undefined; if (T.t > 0) return; n.gerak = undefined; } else { const p = this.sepeda, q = p.sisi(0.5, -0.62); if (p.payung <= 0 && kuadrat(n, q) > 0.02 && o.t < 9) { n.ke = q; n.laju = 0.9; o.k = o.t; return; } if (p.payung < 1) { n.ke = undefined; n.yaw = p.g.rotation.y - Math.PI / 2; p.atur((o.t - o.k - 0.6) / 1.3); return; } if (kuadrat(n, o.tempat) > 0.02 && o.t < 20) { n.ke = o.tempat; n.laju = 0.9; return; } }
        n.ke = undefined; n.laju = undefined; n.tekun = false; n.x = o.terpal ? o.tempat.x : n.x; n.z = o.terpal ? o.tempat.z : n.z; n.yaw = o.tempat.yaw; o.tahap = 'jual'; o.t = 0; return; }
      case 'sepeda': if (!this.sepeda.update(dt, n)) return; o.t = 0; if (this.sepeda.di === 'rumah') o.tahap = 'siap'; else { o.tahap = 'buka'; n.tekun = true; } return;
    }
  }
  /** Tempat mulai menggulung terpalnya: di ujung kanan, di belakang gerobak. */
  private ujungTerpal(o: Dagang): Tempat { const { g } = o, [w, , , , x] = g.terpal, q = diTapak(g, x + w / 2 - 0.1, g.penjual[1]); return { x: q.x, z: q.z, yaw: g.rot }; }

  private titik = (_q: unknown, v: THREE.Vector3) => this.d.farel.char.kepala(v);
  /** Sesudah semua badan digerakkan. */
  akhir(dt: number) {
    const { d } = this; for (const o of this.dagang) {
      const { n, m } = o; if (n.pergi) continue; if (o.tahap === 'sepeda') { this.sepeda.akhir(n); if (diJalanRaya(this.sepeda.g.position).di) d.pejalan({ x: n.x, z: n.z }); continue; } if (!n.c.root.visible || d.sibuk(n)) continue;
      if ((o.tahap === 'tutup' || o.tahap === 'buka') && o.terpal) this.tarik(o); else if (o.tahap === 'tutup' || o.tahap === 'buka') this.payungnya(o);
      else if (o.tahap === 'beres' || o.tahap === 'tunggu') { if ((o.kt -= dt) <= 0 && !n.jalan && !n.ke) { const a = o.tahap === 'beres' ? BERESAN : MENUNGGU; m.main(a[o.k++ % a.length]); o.kt = 3.2 + (o.k % 3); } m.update(dt, -1, this.titik, true, n.c.root.position, !!n.jalan); o.lambai = 0.6; continue; }
      else if (o.nama === 'gulali' && o.tahap === 'jalan') this.sapaan(o, dt); else if (o.lambai > 0) { if ((o.lambai -= dt) <= 0) { m.main(null); n.c.usaiEkspresi(); } else m.update(dt, -1, this.titik, true, n.c.root.position, true); }
    }
  }
  /** Pak Karta dan anak-anak yang berpapasan saling melambai. */
  private sapaan(o: Dagang, dt: number) { const { n, m } = o; if (o.lambai <= 0) { if ((o.kt -= dt) > 0) return; o.kt = 0.5; const a = this.d.orang().find((q) => q.sapa === 'anak' && !q.pergi && q !== n && kuadrat(q, n) < 20); if (!a) return; m.main('lambai'); o.lambai = 2; o.kt = 14; return; } if ((o.lambai -= dt) <= 0) { m.main(null); n.c.usaiEkspresi(); return; } m.update(dt, -1, this.titik, true, n.c.root.position, true); }
  private tarik(o: Dagang) {
    const { n, g } = o, { w, jongkok } = o.terpal!.tanganKe(this.L, this.R), p = this.pose.fill(0); if (!w && !jongkok) return; p[N.jongkok] = jongkok * 0.7; p[N.dada] = 0.06 + jongkok * 0.55; n.c.lakon(p); n.c.root.updateMatrixWorld(true);
    for (const [m, q] of [['L', this.L], ['R', this.R]] as const) { Object.assign(Q, diTapak(g, q.x, q.z)); n.c.genggam(m, w); n.c.raih(m, V.set(Q.x, q.y, Q.z), w, null); }
  }
  private payungnya(o: Dagang) { const { n } = o, t = o.t - o.k, w = o.tahap === 'tutup' ? halus(t / 0.7) * (1 - halus((t - 2.1) / 0.5)) : halus(t / 0.6) * (1 - halus((this.sepeda.payung - 0.75) / 0.25)); if (n.ke || w <= 0.01) return; n.c.root.updateMatrixWorld(true); this.sepeda.tiang(V); V.y -= 0.12 * (1 - this.sepeda.payung); n.c.genggam('R', w); n.c.raih('R', V, w, null); }
}
const BERESAN = ['pungut', 'amati', 'jongkok', 'pungut', 'silau'] as const, MENUNGGU = ['silau', 'pinggang', 'lipatTangan', 'amati'] as const;
