import * as THREE from 'three';
import { cuaca } from '../core/cuaca';
import { Critter } from '../actors/critter';
import type { Player } from '../actors/player';
import { wrap } from '../actors/player';
import { Loop, hewan, sfx } from '../core/audio';
import { soft } from '../core/materials';
import { Rakit } from '../core/rakit';
import { TEMPAT_DUDUK, type TempatDuduk } from '../world/benda';
import { Hujan } from '../world/hujan';
import { lukisanBeras } from '../world/isiRumah';
import { HOUSES, diTapak, walkHeight, type P2 } from '../world/layout';
import { Kain } from './kain';
import { tangkapan } from './kegiatan/tangkap';
import { berdiri, duduk, naikDuduk } from './mainan';
import type { GameState } from './state';
import { EMBER, H, IKAN, KAIN, KOTOR_JATUH, NOMOR_TEJO, SANDAL, TALI, TANDA_IKAN, anginnya, basahi, derasnya, dt as di, kotori, uv } from './tejoAturan';

// Rumah di gang tembus: tali jemuran, embernya, sandal di undakan, isi rumah yang terlihat dari pintu, dan Farel yang duduk di bangku terasnya.
// Baru dirakit saat ceritanya sampai ke sana, dan tidak dihitung kalau Farel jauh.
export type AcaraTejo = 'tejoKetuk' | 'tejoAngin' | 'tejoPintuBuka' | 'tejoPintuTutup' | 'tejoLepasSandal' | 'tejoDuduk' | 'tejoBangun' | 'tejoSandalKanan' | 'tejoSandalKiri';
export type Pemegang = 'farel' | 'bu';
type St = 'tali' | 'terbang' | 'jatuh' | 'ayam' | 'kepala' | 'ember' | Pemegang;
interface Helai { k: Kain; st: St; dari: THREE.Vector3; ke: THREE.Vector3; yaw: number; /** 0..1 menuju tempatnya. Negatif = menunggu. */ u: number; lama: number; tinggi: number; /** Sudah berapa kali terangkat lagi. */ lagi: number; urut: number; /** 0..1, terlihat di kainnya. */ basah: number; kotor: number }
interface Alat { scene: THREE.Scene; s: GameState; farel: Player; pintu(i: number): void; pamitkan(n: string): void; adegan(): boolean }
const JAUH = 62, V = new THREE.Vector3(), halus = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const KELILING: [number, number][] = [[-0.6, 8.2], [-3.2, 9.2], [-1.4, 11.8], [2, 12.2], [4.4, 10.8], [3.4, 8.4]];
const di3 = (u: number, y: number, v: number, o: THREE.Vector3) => { const q = di(u, v); return o.set(q.x, y, q.z); };

export class RumahTejo {
  /** 0 = cerah, 1 = mendung, 1,25 = hujan deras. Dibaca langitnya. */ mendung = 0; /** Derasnya hujan sekarang, 0..1. */ hujan = 0; private air: Hujan | null = null; private bunyiHujan = new Loop('hujan');
  /** Jalannya badai: `t` detik memungut, `w` detik cuaca, `gel` embusan terakhir, `sejak` detik sesudahnya. `jalan` = kegiatannya sedang dimainkan. Kalau ditinggal lalu kembali, dilanjutkan dari sini. */ readonly badai = { t: 0, w: 0, gel: 0, sejak: 0, jalan: false }; /** Farel sedang tanpa alas kaki di teras. */ telanjang = false;
  readonly helai: Helai[] = []; private g: THREE.Group | null = null; private pasang = ''; private t = 0; private angin = 0; private tiup = 0; private bunyi = new Loop('angin');
  private pintuTahan = false; private dalam!: THREE.Mesh; private ikan!: THREE.Mesh; private daun!: THREE.Mesh; private kaki: { farel: [THREE.Mesh, THREE.Mesh]; rangga: THREE.Group } | null = null;
  private ayam: { c: Critter; w: number; t: number; lari: number; gigit: number } | null = null; private bangku: TempatDuduk | null = null;
  private kursi: { u: number; arah: 1 | -1; t: number; dari: THREE.Vector3; yaw0: number } | null = null;
  constructor(private a: Alat) {}
  private get langkah() { return this.a.s.misi.utangBuTejo; }
  /** Barang-barangnya baru ada sesudah ceritanya sampai ke rumah ini. */
  get ada() { const l = this.langkah; return (l !== undefined && l !== 'bukuTerakhir') || 'utangBuTejo' in this.a.s.tamat; }
  private get dasar() { const l = this.langkah; return !l ? (this.a.s.tamat.utangBuTejo === this.a.s.day ? 'ember' : 'tali') : l === 'rumahBuTejo' ? 'tali' : l === 'jemuran' ? 'jatuh' : 'ember'; }

  // ---------- merakit ----------
  private rakit() {
    const g = (this.g = new THREE.Group()), mat = soft({ vertexColors: true }), r = new Rakit(), mesh = (b: THREE.BufferGeometry, induk: THREE.Object3D = g) => { const m = new THREE.Mesh(b, mat); m.castShadow = m.receiveShadow = true; induk.add(m); return m; };
    const bambu = (x: number, y: number, z: number, c: THREE.Color) => { c.set(Math.abs(((y * 2.4) % 1) - 0.5) > 0.45 ? 0x8f7a3c : 0xc2a558); void x; void z; };
    for (const u of [TALI.u0, TALI.u1]) { r.tambah(new THREE.CylinderGeometry(0.026, 0.032, 1.92, 9, 18), bambu, [u, 0.94, TALI.v]); r.ruas([u, 1.5, TALI.v], [u, 1.86, TALI.v + 0.16], 0.016, 0xb09448); r.ruas([u, 1.8, TALI.v + 0.06], [u, 1.8, TALI.v + TALI.dua - 0.08], 0.016, 0xb09448); }
    for (const z of [TALI.v, TALI.v + TALI.dua]) for (let i = 0; i < 12; i++) { const a = i / 12, b = (i + 1) / 12, y = (k: number) => TALI.y + 0.03 - 0.05 * Math.sin(Math.PI * k), u = (k: number) => TALI.u0 + (TALI.u1 - TALI.u0) * k; r.ruas([u(a), y(a), z], [u(b), y(b), z], 0.005, 0x3f6fa8, 5); }
    const jepit = [0xe8534f, 0x58b368, 0xf0b93a]; this.tali().forEach((u, i) => { for (const s of [-1, 1]) r.kotak(0.014, 0.06, 0.022, u + s * KAIN[i].w * 0.36, TALI.y + 0.01, this.letakTali(i), jepit[(i + (s > 0 ? 1 : 0)) % 3]); });
    const v = (x: number, y: number) => new THREE.Vector2(x, y); // bak cucian
    r.tambah(new THREE.LatheGeometry([v(0.001, 0), v(0.25, 0), v(0.33, 0.24), v(0.355, 0.245), v(0.35, 0.26), v(0.318, 0.25), v(0.24, 0.015), v(0.001, 0.015)], 28), (x, y, z, c) => { c.set(Math.hypot(x, z) < 0.24 + 0.33 * y - 0.004 && y < 0.245 ? 0x2f6f9c : 0x4a97c8); }, [EMBER.u, EMBER.y, EMBER.v]);
    mesh(r.jadi());
    // di muka lukisan ruangannya (isiRumah.ts): tempat beras dengan jendela kaca, tinggal selapis
    this.dalam = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.54), new THREE.MeshBasicMaterial({ map: lukisanBeras(), alphaTest: 0.5, color: new THREE.Color(0.66, 0.62, 0.58) })); this.dalam.position.set(-0.2, 0.62, 1.226); g.add(this.dalam); this.dalam.visible = false; this.dalam.castShadow = false;
    // sandal Farel (kiri dan kanan) dan sepasang yang beda warna
    const kiri = this.a.farel.char.bentukSandal(), sandal = (warna: number | null, kanan: boolean, induk: THREE.Object3D) => { const b = kiri.clone(); if (warna !== null) { const c = b.attributes.color as THREE.BufferAttribute, w = new THREE.Color(warna), a = new THREE.Color(this.a.farel.char.outfit.feet); for (let i = 0; i < c.count; i++) c.setXYZ(i, Math.min(1, (c.getX(i) / Math.max(0.03, a.r)) * w.r), Math.min(1, (c.getY(i) / Math.max(0.03, a.g)) * w.g), Math.min(1, (c.getZ(i) / Math.max(0.03, a.b)) * w.b)); } const m = mesh(b, induk); m.scale.x = kanan ? -1 : 1; m.position.x = kanan ? -0.075 : 0.075; return m; };
    const F = new THREE.Group(), R = new THREE.Group(); F.position.set(SANDAL.farel.u, walkHeight(di(SANDAL.farel.u, SANDAL.farel.v).x, di(SANDAL.farel.u, SANDAL.farel.v).z) + 0.022, SANDAL.farel.v); F.rotation.y = Math.PI + 0.06;
    R.position.set(SANDAL.rangga.u, F.position.y, SANDAL.rangga.v); R.rotation.y = -0.35; g.add(F, R); const f: [THREE.Mesh, THREE.Mesh] = [sandal(null, false, F), sandal(null, true, F)]; f.forEach((m) => (m.visible = false)); const ka = sandal(0x2f6fc4, false, R), ki = sandal(0xf0b93a, true, R); ka.rotation.y = 0.18; ki.position.z = 0.05; ki.rotation.y = -0.25; R.scale.setScalar(1.08); this.kaki = { farel: f, rangga: R }; kiri.dispose();
    this.ikan = tangkapan('ikan', 1.6) as THREE.Mesh; this.ikan.scale.setScalar(0.55); this.ikan.position.set(IKAN.u, 0.355, IKAN.v); this.ikan.rotation.set(0, 0.5, Math.PI / 2); const daun = new Rakit(); daun.kotak(0.3, 0.006, 0.17, 0, 0, 0, 0x4f8a3c, [0, 0.5, 0]); daun.kotak(0.3, 0.004, 0.012, 0, 0.004, 0, 0x7fb255, [0, 0.5, 0]); this.daun = mesh(daun.jadi()); this.daun.position.set(IKAN.u, 0.312, IKAN.v); g.add(this.ikan); this.ikan.visible = this.daun.visible = false;
    g.position.set(H.x, 0, H.z); g.rotation.y = H.rot; this.a.scene.add(g);
    for (let i = 0; i < KAIN.length; i++) { const k = new Kain(i); this.a.scene.add(k.mesh); this.helai.push({ k, st: 'tali', dari: new THREE.Vector3(), ke: new THREE.Vector3(), yaw: H.rot, u: 1, lama: 1, tinggi: 0, lagi: 0, urut: 0, basah: 0, kotor: 0 }); }
    for (const h of this.helai) this.taruh(h, 'tali');
    this.bangku = TEMPAT_DUDUK.find((b) => !b.ruang && Math.hypot(b.x - di(-1.8, 1.6).x, b.z - di(-1.8, 1.6).z) < 0.5) ?? null;
  }
  /** Letak tengah tiap kain di talinya. */
  private tali() { const letak: number[] = []; for (const dua of [false, true]) { const baris = KAIN.filter((k) => !!k.dua === dua), sela = (TALI.u1 - TALI.u0 - 0.2 - baris.reduce((a, k) => a + k.w, 0)) / (baris.length - 1); let u = TALI.u0 + 0.1; for (const k of baris) { letak[KAIN.indexOf(k)] = u + k.w / 2; u += k.w + sela; } } return letak; }
  private letakTali(i: number) { return TALI.v + (KAIN[i].dua ? TALI.dua : 0); }
  private tinggiJatuh(i: number, q: P2) { return walkHeight(q.x, q.z) + (KAIN[i].y ?? 0); }

  // ---------- jemuran ----------
  /** Langsung di tempatnya, tanpa gerakan. */
  private taruh(h: Helai, st: 'tali' | 'jatuh' | 'ember') {
    const i = h.k.i; h.st = st; h.u = 1; h.lagi = 0;
    if (st === 'tali') { h.basah = h.kotor = 0; di3(this.tali()[i], TALI.y, this.letakTali(i), h.k.mesh.position); h.yaw = H.rot; h.k.jadi('gantung', 0); }
    else if (st === 'jatuh') { const q = di(...KAIN[i].ke); h.k.mesh.position.set(q.x, this.tinggiJatuh(i, q), q.z); h.yaw = H.rot + i * 1.3; h.k.jadi(KAIN[i].y ? 'sangkut' : 'tanah', 0); }
    else { h.urut = this.helai.filter((o) => o !== h && o.st === 'ember').length; this.diEmber(h.urut, h.k.mesh.position); h.yaw = H.rot + (h.urut % 2 ? 0.2 : -0.15); h.k.jadi('lipat', 0); }
    h.k.mesh.rotation.set(0, h.yaw, 0); h.ke.copy(h.k.mesh.position);
  }
  private diEmber(n: number, o: THREE.Vector3) { return di3(EMBER.u + (n % 2 ? 0.1 : -0.1), EMBER.y + 0.04 + Math.floor(n / 2) * 0.033, EMBER.v + (n % 4 > 1 ? 0.03 : -0.02), o); }
  private layang(h: Helai, u: number, v: number, lama: number, tinggi: number, tunda = 0) {
    const q = di(u, v); h.st = 'terbang'; h.dari.copy(h.k.mesh.position); h.ke.set(q.x, this.tinggiJatuh(h.k.i, q), q.z); h.lama = lama; h.tinggi = tinggi; h.u = -tunda / lama; if (!tunda) h.k.jadi('terbang');
  }
  /** Satu embusan kencang: jepitan kain giliran itu lepas satu per satu. Yang untuk muka Farel masih bertahan, lihat `keKepala`. */
  lepaskan(gel: number, langsung = false) {
    this.tiup = 1; let n = 0; for (const h of this.helai) { const k = h.k.d, m = h.k.mesh.position; if (h.st !== 'tali' || k.gel !== gel || k.kepala) continue; if (langsung) { this.taruh(h, 'jatuh'); continue; } const q = di(...k.ke), l = Math.hypot(q.x - m.x, q.z - m.z); this.layang(h, ...k.ke, 1.4 + l / 5, 1.2 + l * 0.08, n++ * 0.6 + 0.3); }
    if (!langsung) sfx.sapu();
  }
  /** Kain yang bisa diambil dari titik ini. */
  dekat(p: P2, r = 1.15): Helai | null { let best: Helai | null = null; for (const h of this.helai) { const q = h.k.mesh.position, bisa = h.st === 'jatuh' || (h.st === 'ayam' && (this.ayam?.lari ?? 0) < 6) || (h.st === 'terbang' && h.u > 0.35 && q.y < walkHeight(q.x, q.z) + 1.5), l = Math.hypot(q.x - p.x, q.z - p.z); if (bisa && l < r) { r = l; best = h; } } return best; }
  ambil(h: Helai, siapa: Pemegang) { if (h.st === 'ayam') { hewan('ayam_ribut', h.k.mesh.position, 0.8, 5); if (this.ayam) this.ayam.gigit = -1; } h.urut = this.dibawa(siapa); h.st = siapa; h.dari.copy(h.k.mesh.position); h.u = 0; h.lama = 0.4; h.k.jadi('lipat', 0.4); sfx.sapu(); }
  /** Kain yang tersangkut bergerak-gerak selagi ditarik. */
  goyang(h: Helai | null, k: number, t: number) { if (h && h.st === 'jatuh') { h.k.mesh.rotation.set(Math.sin(t * 13) * 0.08 * k, h.k.mesh.rotation.y, Math.sin(t * 17) * 0.1 * k); h.k.mesh.position.y = h.ke.y + (0.05 + 0.03 * Math.sin(t * 15)) * k; } }
  dibawa(siapa: St) { let n = 0; for (const h of this.helai) if (h.st === siapa) n++; return n; }
  /** Yang nanti menutupi muka Farel, selama masih di tali. */ get untukMuka() { return this.helai.find((h) => h.st === 'tali' && h.k.d.kepala) ?? null; }
  get diTali() { return this.helai.find((h) => h.st === 'tali') ?? null; }
  /** Masih ada yang di luar ember dan tangan. */ get tersisa() { return this.helai.filter((h) => h.st !== 'ember' && h.st !== 'farel' && h.st !== 'bu').length; }
  masukEmber(siapa: Pemegang) { let n = this.dibawa('ember'); for (const h of this.helai) if (h.st === siapa) { h.st = 'ember'; h.urut = n++; h.dari.copy(h.k.mesh.position); h.u = -0.12 * (n % 4); h.lama = 0.42; } sfx.sapu(); }
  /** Tumpukan di gendongan. Dipanggil sesudah badannya digerakkan. */
  tumpuk(siapa: Pemegang, v: THREE.Vector3, yaw: number) { for (const h of this.helai) if (h.st === siapa) { h.ke.set(v.x, v.y + 0.02 + h.urut * 0.043, v.z); h.yaw = yaw + (h.urut % 2 ? 0.12 : -0.1); this.susul(h); } }
  private susul(h: Helai) { const e = halus(h.u), m = h.k.mesh; m.position.lerpVectors(h.dari, h.ke, e); m.position.y += Math.sin(Math.PI * e) * 0.16; m.rotation.x *= 1 - e; m.rotation.z *= 1 - e; m.rotation.y += wrap(h.yaw - m.rotation.y) * Math.max(e * 0.4, 0.05); if (e >= 1) m.rotation.set(0, h.yaw, 0); }
  /** Yang masih di tali terbang ke titik ini, lalu menutupi kepala Farel. */
  keKepala(h: Helai) { const f = this.a.farel.pos; h.st = 'kepala'; h.dari.copy(h.k.mesh.position); h.u = 0; h.lama = 1.05 + Math.hypot(h.dari.x - f.x, h.dari.z - f.z) * 0.07; h.k.jadi('terbang'); this.tiup = 1; }
  /** Yang terakhir di tali akhirnya lepas juga. */
  jatuhkan(h: Helai) { this.tiup = 0.8; this.layang(h, ...KAIN[h.k.i].ke, 1.8, 0.6); }
  /** Kegiatannya ditinggal: yang masih di tangan terbang lagi ke tempat jatuhnya. */
  kembalikan() { let n = 0; for (const h of this.helai) if (h.st === 'farel' || h.st === 'bu' || h.st === 'kepala' || h.st === 'ayam') { const q = di(...h.k.d.ke), m = h.k.mesh.position; this.layang(h, ...h.k.d.ke, 1.2 + Math.hypot(q.x - m.x, q.z - m.z) / 6, 1.1, n++ * 0.2); } if (this.ayam) this.ayam.gigit = 0; }
  private gerakKain(dt: number) {
    const { farel: p } = this.a, main = this.langkah === 'jemuran';
    for (const h of this.helai) {
      const { k } = h, m = k.mesh; if (main && this.badai.jalan) { h.basah = basahi(h.basah, dt, this.hujan, h.st === 'ember' ? 'ember' : h.st === 'farel' || h.st === 'bu' ? 'peluk' : 'luar'); if (h.st === 'jatuh' && !k.d.y) h.kotor = kotori(h.kotor, dt, this.hujan); } k.noda(h.basah, h.kotor); if (h.u < 1) { const mula = h.u < 0; h.u = Math.min(1, h.u + dt / h.lama); if (mula && h.u >= 0 && h.st === 'terbang') { k.jadi('terbang'); sfx.sapu(); } }
      if (h.st === 'terbang' && h.u >= 0) {
        const e = halus(h.u), x = Math.sin(h.u * 9 + k.fase) * 0.45 * Math.sin(Math.PI * h.u); m.position.lerpVectors(h.dari, h.ke, e); m.position.y += Math.sin(Math.PI * Math.min(1, h.u * 1.06)) * h.tinggi; m.position.x += x; m.position.z -= x * 0.6;
        const r = Math.sin(Math.PI * h.u); m.rotation.set((1 - h.u) * 1.2 * r + Math.sin(this.t * 3 + k.fase) * 0.5 * r, m.rotation.y + dt * 1.6 * r, Math.sin(this.t * 2.3 + k.fase) * 0.55 * r);
        if (h.u > 0.86) k.jadi(k.d.y ? 'sangkut' : 'tanah'); if (h.u >= 1) { h.st = 'jatuh'; if (main && !k.d.y) h.kotor = Math.min(1, h.kotor + KOTOR_JATUH); m.rotation.set(0, m.rotation.y, 0); }
      }
      const lagi = k.d.lagi?.[h.lagi]; if (h.st === 'jatuh' && lagi && main && this.badai.jalan && this.tiup < 0.6 && Math.hypot(m.position.x - p.pos.x, m.position.z - p.pos.z) < 1.75) { h.lagi++; this.layang(h, ...lagi, 1.7, 0.75); this.tiup = 0.9; } // terangkat lagi tepat sebelum tertangkap
      if (h.st === 'ember' && (h.u < 1 || m.position.y !== h.ke.y)) { this.diEmber(h.urut, h.ke); h.yaw = H.rot + (h.urut % 2 ? 0.2 : -0.15); if (h.u >= 0) this.susul(h); }
      if (h.st === 'kepala') { p.char.kepala(h.ke); h.ke.y += 0.405; const e = halus(h.u); m.position.lerpVectors(h.dari, h.ke, e); m.position.y += Math.sin(Math.PI * e) * 0.5; if (h.u > 0.8) k.jadi('kepala', 0.22); m.rotation.set(0, p.yaw + (1 - e) * 2, 0); }
      const gerak = h.st === 'terbang' || h.st === 'tali'; k.update(dt, this.t, gerak || h.st === 'jatuh' ? this.angin : 0);
    }
  }
  private gerakAyam(dt: number) {
    const y = (this.ayam ??= (() => { const c = new Critter('babon'), q = di(2.2, 11.6); c.root.position.set(q.x, walkHeight(q.x, q.z), q.z); this.a.scene.add(c.root); return { c, w: 3, t: 0, lari: 0, gigit: 0 }; })()), { c } = y, r = c.root, giat = this.langkah === 'jemuran', celana = this.helai.find((h) => h.k.d.ayam)!, p = this.a.farel.pos;
    if (!c.near(Math.hypot(r.position.x - p.x, r.position.z - p.z))) return; y.t += dt; let ke: P2 | null = null, v = 0;
    if (giat && y.gigit === 0 && celana.st === 'jatuh' && this.dibawa('farel') + this.dibawa('ember') >= 3) { const q = celana.k.mesh.position; ke = q; v = 2.2; if (Math.hypot(q.x - r.position.x, q.z - r.position.z) < 0.35) { y.gigit = 1; y.lari = 9; celana.st = 'ayam'; celana.k.jadi('punggung', 0.4); celana.dari.copy(q); celana.u = 0; celana.lama = 0.35; hewan('ayam_ribut', r.position, 1, 5); } }
    else if (y.gigit === 1) { const q = di(...KELILING[y.w]); ke = q; y.lari -= dt; v = y.lari > 0 ? 3.1 : 1.3; if (Math.hypot(q.x - r.position.x, q.z - r.position.z) < 0.5) y.w = (y.w + 1) % KELILING.length; }
    if (y.gigit === 1 && y.lari < -10 && celana.st === 'ayam') { y.gigit = -1; const q = uv({ x: r.position.x - Math.sin(r.rotation.y) * 0.5, z: r.position.z - Math.cos(r.rotation.y) * 0.5 }); this.layang(celana, q.u, q.v, 0.7, 0.2); hewan('ayam_ribut', r.position, 0.7, 5); } // bosan, celananya ditinggal
    if (ke) { const a = Math.atan2(ke.x - r.position.x, ke.z - r.position.z); r.rotation.y += wrap(a - r.rotation.y) * Math.min(1, dt * 7); r.position.x += Math.sin(r.rotation.y) * v * dt; r.position.z += Math.cos(r.rotation.y) * v * dt; r.position.y = walkHeight(r.position.x, r.position.z); }
    // ayamnya menyingkir dari badan Farel, tidak pernah menembusnya
    { const dx = r.position.x - p.x, dz = r.position.z - p.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 1e-3 && Math.abs(r.position.y - p.y) < 0.9) { r.position.x = p.x + (dx / d) * 0.5; r.position.z = p.z + (dz / d) * 0.5; r.position.y = walkHeight(r.position.x, r.position.z); } }
    if (y.gigit === 1 && celana.st === 'ayam') { celana.ke.copy(r.position); celana.ke.y += 0.4; const e = halus(celana.u); celana.k.mesh.position.lerpVectors(celana.dari, celana.ke, e); celana.k.mesh.rotation.set(0, r.rotation.y, 0); }
    const l = v ? Math.sin(y.t * (v > 2 ? 22 : 12)) * 0.6 : 0, patuk = v ? 0 : Math.max(0, Math.sin(y.t * 1.3)) * Math.abs(Math.sin(y.t * 7)); c.j.kakiL.set(l); c.j.kakiR.set(-l); c.j.badan.set(v ? 0.1 : patuk * 0.45); c.j.kepala.set(v ? Math.sin(y.t * 18) * 0.1 : patuk * 0.7);
  }

  // ---------- Farel di teras ----------
  private duduki(arah: 1 | -1, langsung: boolean) {
    const p = this.a.farel, b = this.bangku; if (!b) return; if (arah > 0) { const q = this.titikDuduk(b); this.kursi = { u: langsung ? 1 : 0, arah: 1, t: 0, dari: new THREE.Vector3(p.pos.x - q.o.x, 0, p.pos.z - q.o.z), yaw0: wrap(p.yaw - b.rot) }; p.char.sambungkan = true; this.pasangKursi(); }
    else if (langsung) this.lepasKursi(); else if (this.kursi) this.kursi.arah = -1;
  }
  private pasangKursi() { this.a.farel.kendali = this.gerakKursi; }
  /** Di ujung bangku yang dekat pintu, supaya lawan bicaranya bisa dilihat. */
  private titikDuduk(b: TempatDuduk) { const q = diTapak(b, 0.36, b.depan), y = walkHeight(di(-1.44, 2.2).x, di(-1.44, 2.2).z); return { o: V.set(q.x, y, q.z), atas: b.atas - y, z: -Math.min(0.165, b.hd + b.depan - 0.1) }; }
  private gerakKursi = (dt: number) => {
    const k = this.kursi, p = this.a.farel, c = p.char, b = this.bangku!; if (!k) return; k.t += dt; k.u = Math.max(0, Math.min(1, k.u + (k.arah > 0 ? dt / 0.95 : -dt / 0.8))); const { o, atas: y, z } = this.titikDuduk(b), ke = berdiri(0, 0.17), sisa = k.arah > 0 ? 1 - halus(k.u * 3) : 0, s = Math.sin(b.rot), co = Math.cos(b.rot);
    const d = naikDuduk(k.u, ke, duduk(y, z, k.t), (_, a, q) => new THREE.Vector3(a * 0.185, y + 0.03, Math.min(-0.03, q + 0.03)));
    c.dudukan = d; const yaw = wrap(b.rot + k.yaw0 * sisa); c.root.position.set(o.x + (k.dari.x - s * 0.17) * sisa, o.y, o.z + (k.dari.z - co * 0.17) * sisa); c.root.rotation.set(0, yaw, 0); p.pose = 'duduk'; p.speed = 0; p.yaw = yaw; p.pos.set(c.root.position.x + s * d.pinggul.z, o.y + d.pinggul.y - 0.43, c.root.position.z + co * d.pinggul.z); c.update(dt, 'duduk', 0);
    if (k.u <= 0 && k.arah < 0) this.lepasKursi();
  };
  private lepasKursi() { const k = this.kursi, p = this.a.farel, b = this.bangku; this.kursi = null; if (!k || !b) return; const q = diTapak(b, 0.36, b.depan + 0.17); p.kendali = null; p.char.sambungkan = true; p.char.dudukan = null; p.pos.set(q.x, walkHeight(q.x, q.z), q.z); p.yaw = b.rot; p.pose = 'diam'; p.grounded = true; p.sync(0); }
  private alas(kanan: boolean, kiri: boolean) { // yang tidak di kaki ada di tanah
    const f = this.kaki!.farel, c = this.a.farel.char, sepatu = c.outfit.shoes; this.telanjang = sepatu ? !kiri : !kanan && !kiri; c.sandalSebelah(kanan && !kiri && !sepatu); f[0].visible = !kiri; f[1].visible = sepatu ? !kiri : !kanan;
  }

  acara(n: AcaraTejo, langsung: boolean) {
    if (!this.g) this.rakit();
    if (n === 'tejoKetuk' && !langsung) sfx.ketuk(); if (n === 'tejoAngin') { Object.assign(this.badai, { t: 0, w: 0, gel: 0, sejak: 0 }); this.lepaskan(0, langsung); } if (n === 'tejoPintuBuka') this.pintuTahan = true; if (n === 'tejoPintuTutup') this.pintuTahan = false;
    if (n === 'tejoLepasSandal') this.alas(false, false); if (n === 'tejoSandalKanan') this.alas(true, false); if (n === 'tejoSandalKiri') this.alas(true, true); if (n === 'tejoDuduk') this.duduki(1, langsung); if (n === 'tejoBangun') this.duduki(-1, langsung);
  }
  /** Naik dan redanya selalu perlahan, juga sesudah kegiatannya selesai atau ditinggal. */
  private turunHujan(dt: number) {
    const p = this.a.farel.pos, jauh = Math.hypot(p.x - H.x, p.z - H.z) > JAUH * 0.7, ke = this.badai.jalan ? derasnya(this.badai.w) : 0, turun = jauh ? 0.2 : this.hujan > 0.35 ? 0.13 : 0.012; this.hujan += Math.max(-dt * turun, Math.min(dt * 0.12, ke - this.hujan)); if (!this.hujan && !this.air) return;
    const c = Math.cos(H.rot), z = -Math.sin(H.rot); (this.air ??= new Hujan(this.a.scene, HOUSES.slice())).update(dt, this.hujan, this.angin, c, z, Math.max(0, Math.min(1, (this.a.s.hour - 16.5) / 2)), p); this.bunyiHujan.atur(this.hujan * 0.85, 0.85 + 0.25 * this.hujan, undefined, 2600 + 6000 * this.hujan);
  }
  update(dt: number) {
    const { s, farel: p } = this.a, l = this.langkah, cerita = l === 'rumahBuTejo' || l === 'jemuran' || l === 'limaBelasRibu'; this.turunHujan(dt); cuaca.hujan = this.hujan; cuaca.angin = this.angin; cuaca.x = H.x; cuaca.z = H.z; this.mendung += Math.max(-dt * 0.04, Math.min(dt * 0.12, (cerita ? 1 : 0) + 0.25 * this.hujan - this.mendung));
    const q = this.ada && Math.hypot(p.pos.x - H.x, p.pos.z - H.z) < JAUH; if (!q) { if (this.g?.visible) { this.g.visible = false; for (const h of this.helai) h.k.mesh.visible = false; if (this.ayam) this.ayam.c.root.visible = false; this.bunyi.henti(); } cuaca.angin = this.hujan * 0.5; return; }
    if (!this.g) this.rakit(); if (!this.g!.visible) { this.g!.visible = true; for (const h of this.helai) h.k.mesh.visible = true; }
    const dasar = this.dasar; if (dasar !== this.pasang) { this.pasang = dasar; if (dasar === 'tali') Object.assign(this.badai, { t: 0, w: 0, gel: 0, sejak: 0 }); for (const h of this.helai) if (dasar === 'jatuh' ? h.st === 'tali' && !h.k.d.gel : h.st !== dasar && !(dasar === 'tali' && h.st === 'terbang')) this.taruh(h, dasar); }
    this.t += dt; this.tiup = Math.max(0, this.tiup - dt * 0.28); this.angin += ((l === 'rumahBuTejo' ? 0.3 : l === 'jemuran' ? anginnya(this.badai.jalan ? this.badai.w : 0) : cerita ? 0.25 : 0.1) + this.tiup * 0.55 - this.angin) * Math.min(1, dt * 2.5);
    const j = Math.hypot(p.pos.x - di(2, 7).x, p.pos.z - di(2, 7).z); if (cerita && j < 30) this.bunyi.atur(this.angin * 0.7 * (1 - j / 30), 0.9 + this.angin * 0.4); else this.bunyi.henti();
    this.gerakKain(dt); if (cerita || this.ayam) this.gerakAyam(dt);
    if (this.pintuTahan) { this.a.pintu(NOMOR_TEJO); this.dalam.visible = true; if (!this.a.adegan() && l !== 'jemuran') this.pintuTahan = false; }
    this.ikan.visible = this.daun.visible = s.hariIni.includes(TANDA_IKAN);
    this.kaki!.rangga.visible = !!l || s.tamat.utangBuTejo === s.day;
    if (this.kursi && p.kendali !== this.gerakKursi) this.pasangKursi(); if (!this.a.adegan()) { if (this.kursi) this.lepasKursi(); if (this.kaki!.farel[0].visible || this.telanjang) this.alas(true, true); }
    // tiang jemuran dan bak cucian tidak bisa ditembus
    if (!p.kendali && !this.a.adegan()) { const k = uv(p.pos); for (const [u, v, r] of [[TALI.u0, TALI.v, 0.27], [TALI.u1, TALI.v, 0.27], [EMBER.u, EMBER.v, 0.56]]) { const du = k.u - u, dv = k.v - v, d = Math.hypot(du, dv); if (d < r && d > 1e-3) { const t = di(u + (du / d) * r, v + (dv / d) * r); p.pos.x = t.x; p.pos.z = t.z; } } }
  }
  /** Pintunya dibuka dari luar adegan, misalnya saat yang punya rumah keluar membantu. */
  buka(ya: boolean) { this.pintuTahan = ya; }
}
