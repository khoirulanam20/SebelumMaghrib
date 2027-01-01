import * as THREE from 'three';
import type { Player } from '../actors/player';
import { wrap } from '../actors/player';
import type { Dudukan } from '../actors/rig';
import { Loop, mainkan, sfx } from '../core/audio';
import type { Input } from '../core/input';
import { soft } from '../core/materials';
import { Rakit } from '../core/rakit';
import { tulisanTombol } from '../core/setelan';
import { AYUN, AYUNAN, ENGSEL, LUNCUR, PEGANGAN, PEROSOTAN, POMPA, TEMPAT_DUDUK, bagianPompa, lintasan, tanggaZ, type TempatDuduk } from '../world/benda';
import { CAGAK, GAGANG_DIAM, ORANG_SAWAH, OrangSawah } from '../world/orangSawah';
import { resolveCircle } from '../world/collision';
import { diTapak, keTapak, permukaan, walkHeight, type NamaRuang, type P2 } from '../world/layout';

/** Tebal badan di bawah sendi paha saat duduk (m). */
const PANTAT = 0.085;
/** Benda bergerak tidak digambar kalau sejauh ini dari kamera. */
const JAUH = 45;
const halus = (a: number, b: number, u: number) => { const t = Math.max(0, Math.min(1, (u - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t, jepit = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const SISI = [['L', 1], ['R', -1]] as const;

// ---------- pose: letak pinggul, telapak, dan tangan di acuan yang hanya ikut letak dan arah hadap ----------
const pose = (): Dudukan => ({ pinggul: new THREE.Vector3(), condong: 0, tegak: 0, goyang: 0, tengok: 0, telapak: { L: new THREE.Vector3(), R: new THREE.Vector3() }, jinjit: { L: 0, R: 0 }, datar: { L: 0, R: 0 }, pegang: { L: new THREE.Vector3(), R: new THREE.Vector3() } });
/** Letak titik di bawah pangkal jari kalau mata kakinya di (y, z) dan tumitnya terangkat `j`. */
function kaki(d: Dudukan, n: 'L' | 'R', x: number, y: number, z: number, j: number) { d.telapak[n].set(x, y - 0.075 * Math.cos(j) - 0.06 * Math.sin(j), z - 0.075 * Math.sin(j) + 0.06 * Math.cos(j)); d.jinjit[n] = j; }
export function berdiri(y: number, z: number) {
  const d = pose(); d.pinggul.set(0, y + 0.424, z); d.condong = 0.02;
  for (const [n, s] of SISI) { d.telapak[n].set(s * 0.11, y, z + 0.05); d.pegang[n].set(s * 0.225, y + 0.39, z + 0.04); }
  return d;
}
/** Duduk dengan kaki menggantung: `y` = tinggi dudukan, `z` = letak pinggul. */
export function duduk(y: number, z: number, t = 0) {
  const d = pose(), h = y + PANTAT, goyang = Math.sin(t * 1.9) * 0.045; d.pinggul.set(0, h, z); d.condong = 0.05;
  for (const [n, s] of SISI) { kaki(d, n, s * 0.088, h - 0.15, z + 0.205 + s * goyang, 0.22); d.pegang[n].set(s * 0.095, h + 0.138, z + 0.085); }
  return d;
}
/** Dari berdiri di tepi lantai (u = 0) sampai duduk di situ dengan kaki menggantung (u = 1): jongkok, kakinya keluar, lalu turun. */
export function turunDuduk(u: number, t: number) {
  const b = duduk(0, 0, t); if (u >= 1) return b; const d = campur(berdiri(0, -0.02), b, { y: halus(0.02, 0.72, u), z: u, badan: u, kakiY: halus(0.6, 1, u), kakiZ: halus(0.2, 0.66, u), tangan: halus(0.5, 1, u) }); d.condong += 0.35 * Math.sin(Math.PI * u); return d;
}
interface Bobot { y: number; z: number; badan: number; kakiY: number; kakiZ: number; tangan: number }
function campur(a: Dudukan, b: Dudukan, w: Bobot) {
  const d = pose(), v = (p: THREE.Vector3, q: THREE.Vector3, y: number, z: number, o: THREE.Vector3) => o.set(mix(p.x, q.x, z), mix(p.y, q.y, y), mix(p.z, q.z, z));
  v(a.pinggul, b.pinggul, w.y, w.z, d.pinggul); d.condong = mix(a.condong, b.condong, w.badan);
  for (const [n] of SISI) { v(a.telapak[n], b.telapak[n], w.kakiY, w.kakiZ, d.telapak[n]); d.jinjit[n] = mix(a.jinjit[n], b.jinjit[n], w.kakiZ); d.pegang[n].lerpVectors(a.pegang[n], b.pegang[n], w.tangan); }
  return d;
}
const rata = (t: number): Bobot => ({ y: t, z: t, badan: t, kakiY: t, kakiZ: t, tangan: t });
/** Putar seluruh badan `f` radian ke depan mengelilingi titik (y, z). */
function putar(d: Dudukan, f: number, y: number, z: number) {
  const s = Math.sin(f), c = Math.cos(f), p = (v: THREE.Vector3) => { const a = v.y - y, b = v.z - z; v.y = y + a * c - b * s; v.z = z + a * s + b * c; };
  p(d.pinggul); for (const [n] of SISI) { p(d.telapak[n]); p(d.pegang[n]); d.jinjit[n] += f; } d.condong += f; return d;
}
/** Dari berdiri membelakangi dudukan (u = 0) sampai duduk (u = 1): bertumpu dengan tangan, meloncat kecil, lalu duduk. `tumpuan` = tempat tangan selama itu. */
export function naikDuduk(u: number, a: Dudukan, b: Dudukan, tumpuan: (n: 'L' | 'R', s: number, z: number) => THREE.Vector3) {
  const d = campur(a, b, { y: halus(0.08, 0.42, u), z: halus(0.28, 0.85, u), badan: u, kakiY: halus(0.25, 0.75, u), kakiZ: halus(0.28, 0.92, u), tangan: 1 });
  d.pinggul.y += 0.04 * Math.sin(Math.PI * halus(0.3, 0.98, u)) - 0.05 * Math.sin(Math.PI * halus(0, 0.3, u)); d.condong += 0.2 * Math.sin(Math.PI * u);
  for (const [n, s] of SISI) { d.jinjit[n] += 0.55 * Math.sin(Math.PI * halus(0.05, 0.6, u)); d.pegang[n].lerpVectors(a.pegang[n], tumpuan(n, s, d.pinggul.z), halus(0, 0.26, u)).lerp(b.pegang[n], halus(0.8, 1, u)); }
  return d;
}

/** Satu mainan yang sedang dipakai. */
interface Kegiatan { /** Tempat berdiri yang aman, untuk simpanan. */ aman: P2; label(): string | null; /** Tangannya sedang bebas. */ santai?(): boolean; tekan(): void; gerak(dt: number, i: Input | null): void; /** Dipanggil saat selesai atau terputus, misalnya karena pindah hari. */ lepas?(): void }
interface Pilihan { d: number; label: string; use: () => void }
interface Ayunan { pusat: { x: number; y: number; z: number; rot: number }; g: THREE.Group; sudut: number; laju: number; dipakai: boolean }
interface Pompa { x: number; z: number; rot: number; g: THREE.Group; tuas: THREE.Object3D; isap: THREE.Object3D; ember: THREE.Group; air: THREE.Mesh; riak: THREE.Mesh; pancur: THREE.Mesh; isi: number; tuang: number; alir: number; dipakai: boolean; bunyi: Loop }

const MESH = (g: THREE.BufferGeometry, m: THREE.Material, induk: THREE.Object3D, bayang = true) => { const q = new THREE.Mesh(g, m); q.castShadow = bayang; q.receiveShadow = true; induk.add(q); return q; };

/** Rantai dan satu dudukan, dengan titik nol di palang. */
function bentukAyunan(warna: number) {
  const r = new Rakit(), y = AYUN.atas - AYUN.H;
  for (const s of [-1, 1]) {
    for (let k = 0, n = 26; k < n; k++) r.tambah(new THREE.TorusGeometry(0.017, 0.0055, 5, 8), k % 2 ? 0x7b8087 : 0x91979d, [s * AYUN.tali, (y * (k + 0.5)) / n, 0], [0, k % 2 ? Math.PI / 2 : 0, 0], [0.8, 2.1, 0.8]);
    r.kotak(0.03, 0.05, 0.05, s * AYUN.tali, y + 0.01, 0, 0x55585c);
  }
  r.kotak(0.64, 0.045, 0.22, 0, y - 0.0225, 0, warna); r.kotak(0.64, 0.012, 0.23, 0, y - 0.049, 0, 0x3b3d42); return r.jadi();
}
const EMBER = { bawah: 0.125, atas: 0.175, h: 0.3, z: 0.31, y: 0.12 };
/** Ember plastik terbuka: dinding luar, bibir, lalu dinding dan dasar bagian dalam. */
function bentukEmber() {
  const { bawah: a, atas: c, h } = EMBER, r = new Rakit(), v = (x: number, y: number) => new THREE.Vector2(x, y);
  r.tambah(new THREE.LatheGeometry([v(0.001, 0), v(a, 0), v(c, h), v(c + 0.012, h), v(c + 0.012, h + 0.012), v(c - 0.008, h + 0.012), v(a - 0.006, 0.012), v(0.001, 0.012)], 24), (x, y, z, w) => { w.set(Math.hypot(x, z) < a + ((c - a) * y) / h - 0.003 && y < h ? 0xa83c36 : 0xd65f55); });
  r.tambah(new THREE.TorusGeometry(c + 0.012, 0.005, 5, 20, Math.PI), 0xb9c1c4, [0, h - 0.02, 0], [-1.35, 0, 0]);
  for (const s of [-1, 1]) r.kotak(0.012, 0.03, 0.03, s * (c + 0.01), h - 0.015, 0, 0xc8504a); return r.jadi();
}

/** Benda kampung yang bisa dipakai Farel: bangku, ayunan, perosotan, pompa air, dan tali kaleng orang-orangan sawah. */
export class Mainan {
  private kini: Kegiatan | null = null; private ayunan: Ayunan[] = []; private pompa: Pompa[] = []; private sawah: OrangSawah[]; private petunjuk = new Set<string>(); private t = 0;
  private gesek = new Loop('ban'); private rantai = new Loop('rantai');

  constructor(scene: THREE.Scene, private p: Player, private kabar: (t: string, detik?: number) => void) {
    const cat = soft({ vertexColors: true }); this.sawah = ORANG_SAWAH.map((q) => new OrangSawah(scene, q));
    for (const q of AYUNAN) {
      // kedua dudukan satu grup; yang satu dimiringkan dulu supaya kotak culling mencakup seluruh ayunannya
      const g = new THREE.Group(), rot = new THREE.Group(); g.position.set(q.x, AYUN.H, q.z); rot.rotation.y = q.rot; g.add(rot); scene.add(g);
      AYUN.x.forEach((x, i) => { const s = new THREE.Group(); s.position.x = x; s.rotation.x = i ? 1.1 : 0; rot.add(s); MESH(bentukAyunan([0xe8534f, 0x58b368][i]), cat, s); const w = diTapak(q, x, 0); this.ayunan.push({ pusat: { x: w.x, y: AYUN.H, z: w.z, rot: q.rot }, g: s, sudut: 0, laju: i ? 0.12 : -0.1, dipakai: false }); });
    }
    const air = soft({ color: 0x8fc3cc, emissive: 0x16333a }), pancur = soft({ color: 0xc4e6ec, emissive: 0x2a4a52, transparent: true, opacity: 0.82 }), ember = POMPA.length ? bentukEmber() : null;
    for (const q of POMPA) {
      const g = new THREE.Group(), b = bagianPompa(); g.position.set(q.x, 0, q.z); g.rotation.y = q.rot; scene.add(g);
      const tuas = new THREE.Group(); tuas.position.set(0, ENGSEL.y, ENGSEL.z); g.add(tuas); MESH(b.tuas.geo, b.tuas.mat, tuas).position.set(0, -ENGSEL.y, -ENGSEL.z);
      const isap = MESH(b.isap.geo, b.isap.mat, g), e = new THREE.Group(); e.position.set(0, EMBER.y, EMBER.z); g.add(e); MESH(ember!, cat, e);
      const a = MESH(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), air, e, false), r = MESH(new THREE.RingGeometry(0.8, 1, 24).rotateX(-Math.PI / 2), pancur, e, false), c = MESH(new THREE.CylinderGeometry(0.02, 0.013, 1, 10).translate(0, -0.5, 0), pancur, g, false); c.position.set(0, 0.69, 0.28);
      this.pompa.push({ ...q, g, tuas, isap, ember: e, air: a, riak: r, pancur: c, isi: 0, tuang: 0, alir: 0, dipakai: false, bunyi: new Loop('kali', { ref: 1.2 }) });
    }
  }

  // ---------- sambungan ke game ----------
  /** Sedang memakai sesuatu. */
  get aktif() { return !!this.kini && !!this.p.kendali; }
  /** Letak pemain untuk simpanan: tempat berdiri di dekat mainannya, bukan di atas ayunan atau perosotan. */
  get letak(): P2 { return this.aktif ? this.kini!.aman : this.p.pos; }
  get label() { return this.kini?.label() ?? null; }
  /** Duduk tenang di bangku: tangannya bebas, jadi Roda Mainan dan benda di tangan tetap bisa dipakai. */
  get santai() { return this.aktif && !!this.kini!.santai?.(); }
  tekan() { this.kini?.tekan(); }
  /** Turunkan Farel sekarang juga, misalnya karena adegan atau kegiatan misi dimulai. */
  berhenti() { if (this.aktif) this.turun(this.kini!.aman, this.p.yaw); }
  /** Benda terdekat yang bisa dipakai. `d` sebanding dengan titik interaksi lain: 0 = tepat di tempat, 1 = di batas jangkauan. */
  cari(ruang: NamaRuang | null, terisi: (x: number, z: number) => boolean = () => false): Pilihan | null {
    const p = this.p.pos; let best: Pilihan | null = null; const calon = (d: number, label: string, use: () => void) => { if (d < 1 && (!best || d < best.d)) best = { d, label, use }; };
    if (!this.p.grounded) return null;
    for (const q of TEMPAT_DUDUK) {
      if (q.ruang !== ruang || Math.abs(q.x - p.x) > 4 || Math.abs(q.z - p.z) > 4) continue;
      const { u, v } = keTapak(q, p.x, p.z), du = Math.max(0, Math.abs(u) - q.hw), dv = Math.max(0, Math.abs(v) - q.hd), d = Math.hypot(du, dv);
      if (d > 0.8 || Math.abs(p.y - q.atas) > 0.75 || (q.sandar && v < q.depan - 0.12 && p.y < q.atas - 0.1)) continue;
      const r = this.siapDuduk(q, u, v); if (r && !terisi(r.tepi.x, r.tepi.z)) calon(0.4 + d * 0.7, 'Duduk', () => this.duduk(q, r));
    }
    if (ruang) return best;
    for (const a of this.ayunan) { const { u, v } = keTapak(a.pusat, p.x, p.z), d = Math.hypot(Math.max(0, Math.abs(u) - 0.3), Math.max(0, Math.abs(v) - 0.3)); calon(0.2 + d, 'Naik ayunan', () => this.berayun(a, v < 0 ? -1 : 1)); }
    for (const q of PEROSOTAN) { const { u, v } = keTapak(q, p.x, p.z); calon(0.2 + Math.hypot(u, v + 1.35) / 1.2, 'Naik perosotan', () => this.meluncur(q)); }
    for (const q of this.pompa) { const { u, v } = keTapak(q, p.x, p.z), d = Math.max(0, Math.hypot(u, v) - 0.95); calon(0.3 + d, q.isi >= 1 ? 'Tumpahkan air ember' : 'Pompa air', () => (q.isi >= 1 ? this.tumpahkan(q) : this.memompa(q))); }
    for (const q of this.sawah) calon(0.3 + Math.max(0, Math.hypot(q.berdiri.x - p.x, q.berdiri.z - p.z) - 0.55), 'Tarik tali kaleng', () => this.menarik(q));
    return best;
  }
  /** Ayunan yang masih bergoyang, ember, dan pancuran. Panggil tiap frame setelah pemain bergerak. */
  update(dt: number, mata: THREE.Vector3) {
    this.t += dt;
    if (this.kini && !this.p.kendali) this.selesai(); // terputus: pindah tempat, pindah hari, atau simpanan dimuat
    for (const a of this.ayunan) {
      if (!a.dipakai) this.ayun(a, dt, 0, 0.3);
      a.g.rotation.x = -a.sudut; a.g.parent!.parent!.visible = Math.hypot(a.pusat.x - mata.x, a.pusat.z - mata.z) < JAUH;
    }
    for (const q of this.sawah) q.update(dt, mata);
    for (const q of this.pompa) {
      q.g.visible = Math.hypot(q.x - mata.x, q.z - mata.z) < JAUH; if (!q.dipakai) { q.alir *= Math.exp(-dt * 4); if (q.alir < 0.02) q.alir = 0; q.tuas.rotation.x *= Math.exp(-dt * 5); }
      if (q.tuang > 0) { q.tuang = Math.max(0, q.tuang - dt / 1.5); if (q.tuang < 0.62) q.isi = 0; }
      this.gambarPompa(q);
    }
  }
  private mulai(k: Kegiatan) { this.kini = k; this.p.vel.set(0, 0, 0); this.p.kendali = (dt, i) => k.gerak(dt, i); }
  private selesai() { const k = this.kini; this.kini = null; this.p.kendali = null; k?.lepas?.(); this.gesek.henti(); this.rantai.henti(); }
  /** Berdiri bebas lagi di titik ini. */
  private turun(q: P2, yaw: number, laju = 0) { const p = this.p; p.pos.set(q.x, walkHeight(q.x, q.z), q.z); p.yaw = yaw; p.vel.set(Math.sin(yaw) * laju, 0, Math.cos(yaw) * laju); p.grounded = true; p.pose = 'diam'; this.selesai(); }
  private sekali(kunci: string, t: string) { if (this.petunjuk.has(kunci)) return; this.petunjuk.add(kunci); this.kabar(t, 5); }

  /** Pasang badan pada pose `d`, di acuan yang titik nolnya `o` dan menghadap `yaw`. */
  private pasang(dt: number, d: Dudukan, o: THREE.Vector3, yaw: number, wajah: 'duduk' | 'main' = 'duduk') {
    const { p } = this, c = p.char, z = d.pinggul.z; c.dudukan = d; c.root.position.copy(o); c.root.rotation.set(0, yaw, 0); p.pose = wajah; p.speed = 0; p.yaw = yaw;
    p.pos.set(o.x + Math.sin(yaw) * z, o.y + d.pinggul.y - 0.43, o.z + Math.cos(yaw) * z); c.update(dt, wajah, 0);
  }
  /** Berjalan ke `ke` lalu menghadap `yaw`. Mengembalikan fungsi yang dipanggil tiap frame: true = sampai, null = terhalang. */
  private dekati(ke: P2, yaw: number) {
    let lama = 0;
    return (dt: number): boolean | null => {
      const { p } = this, dx = ke.x - p.pos.x, dz = ke.z - p.pos.z, d = Math.hypot(dx, dz), bx = p.pos.x, bz = p.pos.z; if ((lama += dt) > 3.5) return null;
      if (d > 0.02) { const l = Math.min(1, (Math.min(2.3, 0.5 + 6 * d) * dt) / d); p.pos.x += dx * l; p.pos.z += dz * l; resolveCircle(p.pos, 0.13); }
      const y = walkHeight(p.pos.x, p.pos.z); p.pos.y += (y - p.pos.y) * Math.min(1, dt * 16); p.speed = Math.hypot(p.pos.x - bx, p.pos.z - bz) / Math.max(dt, 1e-4);
      const mau = d > 0.3 ? Math.atan2(dx, dz) : yaw; p.yaw = wrap(p.yaw + jepit(wrap(mau - p.yaw), -10 * dt, 10 * dt)); p.pose = p.speed > 0.4 ? 'jalan' : 'diam'; p.sync(dt);
      return d < 0.05 && Math.abs(wrap(yaw - p.yaw)) < 0.06;
    };
  }
  /** Sama, tetapi lewat titik-titik ini dulu supaya tidak tersangkut di tengah jalan. */
  private memutar(lewat: P2[], ke: P2, yaw: number) {
    const { p } = this, sisa = lewat.map((q) => ({ q, jalan: this.dekati(q, yaw) })), akhir = this.dekati(ke, yaw);
    return (dt: number): boolean | null => { const k = sisa[0]; if (!k) return akhir(dt); if (Math.hypot(k.q.x - p.pos.x, k.q.z - p.pos.z) < 0.3) { sisa.shift(); return false; } return k.jalan(dt) === null ? null : false; };
  }
  private gerakBaru(i: Input | null) { return !!i && (i.hit('maju') || i.hit('mundur') || i.hit('kiri') || i.hit('kanan') || i.hit('lompat')); }

  // ---------- bangku ----------
  /** Titik duduk di bangku, arah hadapnya, dan tempat berdiri di depannya. Null kalau di depannya tidak ada tempat. */
  private siapDuduk(q: TempatDuduk, u: number, v: number) {
    const diAtas = this.p.pos.y > q.atas - 0.1, f = q.sandar || (diAtas ? Math.cos(this.p.yaw - q.rot) >= 0 : v >= 0) ? 1 : -1, batas = Math.max(0, q.hw - 0.27), sisi = q.hw > 0.6 && q.hw < 1 ? Math.min(batas, 0.4) : 0, x = jepit(Math.abs(u) < sisi ? (u < 0 ? -sisi : sisi) : u, -batas, batas); // bangku untuk berdua: di salah satu sisinya, supaya ada tempat untuk teman
    const tepi = diTapak(q, x, f * q.depan), berdiri = diTapak(q, x, f * (q.depan + 0.17)), c = { ...berdiri }; if (resolveCircle(c, 0.1) && Math.hypot(c.x - berdiri.x, c.z - berdiri.z) > 0.03) return null;
    return { tepi, berdiri, yaw: wrap(q.rot + (f < 0 ? Math.PI : 0)), diAtas };
  }
  private duduk(q: TempatDuduk, r: NonNullable<ReturnType<Mainan['siapDuduk']>>) {
    const lantai = walkHeight(r.berdiri.x, r.berdiri.z), o = new THREE.Vector3(r.tepi.x, lantai, r.tepi.z), y = q.atas - lantai, zD = -Math.min(0.165, q.hd + q.depan - 0.1), tuju = this.dekati(r.berdiri, r.yaw), menjauh = this.dekati({ x: r.berdiri.x + Math.sin(r.yaw) * 0.19, z: r.berdiri.z + Math.cos(r.yaw) * 0.19 }, r.yaw);
    let tahap: 'dekat' | 'atas' | 'naik' | 'duduk' | 'bangun' | 'langkah' = r.diAtas ? 'atas' : 'dekat', u = 0, t = 0; const dari = keTapak({ ...r.tepi, rot: r.yaw }, this.p.pos.x, this.p.pos.z), putarDari = wrap(this.p.yaw - r.yaw);
    const tumpuan = (_: string, s: number, z: number) => new THREE.Vector3(s * 0.185, y + 0.03, Math.min(-0.03, z + 0.03));
    this.mulai({
      aman: r.berdiri, santai: () => tahap === 'duduk', label: () => (tahap === 'duduk' ? 'Berdiri' : null), tekan: () => { if (tahap === 'duduk') { tahap = 'bangun'; u = 1; } },
      gerak: (dt, i) => {
        t += dt;
        if (tahap === 'dekat') { const s = tuju(dt); if (s === null || this.gerakBaru(i)) return this.selesai(); if (s) { tahap = 'naik'; this.p.char.sambungkan = true; } return; }
        if (tahap === 'atas') { // sudah berdiri di atas bangku: menurunkan badan sambil kakinya keluar dari tepi
          u = Math.min(1, u + dt / 0.75); const k = 1 - halus(0, 0.45, u), a = berdiri(y, zD - 0.02), d = campur(a, duduk(y, zD, t), { y: halus(0.2, 1, u), z: halus(0.1, 0.8, u), badan: u, kakiY: halus(0.45, 1, u), kakiZ: halus(0.05, 0.6, u), tangan: halus(0.2, 0.9, u) }); d.condong += 0.35 * Math.sin(Math.PI * u);
          for (const [n] of SISI) d.telapak[n].y += 0.05 * Math.sin(Math.PI * halus(0.05, 0.6, u));
          const s = Math.sin(r.yaw), c = Math.cos(r.yaw), x = dari.u * k, z = (dari.v - zD) * k; this.pasang(dt, d, new THREE.Vector3(o.x + c * x + s * z, o.y, o.z - s * x + c * z), wrap(r.yaw + putarDari * k)); if (u >= 1) tahap = 'duduk'; return;
        }
        if (tahap === 'naik' || tahap === 'bangun') {
          u = jepit(u + (tahap === 'naik' ? dt / 0.85 : -dt / 0.7), 0, 1); this.pasang(dt, naikDuduk(u, berdiri(0, 0.17), duduk(y, zD, t), tumpuan), o, r.yaw);
          if (u >= 1) tahap = 'duduk'; else if (u <= 0 && tahap === 'bangun') { tahap = 'langkah'; t = 0; } return;
        }
        // selangkah ke depan supaya tidak terdorong mendadak oleh tabrakan bangkunya
        if (tahap === 'langkah') { if (menjauh(dt) !== false || t > 0.4) this.turun(this.p.pos, r.yaw); return; }
        if (this.gerakBaru(i)) { tahap = 'bangun'; u = 1; }
        const d = duduk(y, zD, t); d.tengok = Math.sin(t * 0.45) * 0.25; this.pasang(dt, d, o, r.yaw);
      },
    });
  }

  // ---------- ayunan ----------
  /** Bandul: `dorong` = percepatan dari badan (rad/detik²), `redam` = gesekan. */
  private ayun(a: Ayunan, dt: number, dorong: number, redam: number) {
    const g = 9.8 / (AYUN.H - AYUN.atas - 0.1), n = Math.ceil(dt / 0.012), h = dt / n;
    for (let k = 0; k < n; k++) { a.laju += (-g * Math.sin(a.sudut) + dorong - redam * a.laju) * h; a.sudut += a.laju * h; }
  }
  private berayun(a: Ayunan, f: 1 | -1) {
    const q = a.pusat, yaw = wrap(q.rot + (f < 0 ? Math.PI : 0)), arah = { x: q.x, z: q.z, rot: yaw }, henti = diTapak(arah, 0, 0.36), tuju = this.dekati(henti, yaw), o = new THREE.Vector3(q.x, walkHeight(q.x, q.z), q.z), y = AYUN.atas, H = AYUN.H;
    let tahap: 'dekat' | 'naik' | 'ayun' | 'rem' | 'turun' = 'dekat', u = 0, lurus = 0, t = 0; a.dipakai = true;
    const tali = (_: string, s: number) => new THREE.Vector3(s * (AYUN.tali - 0.004), y + 0.4, 0), pegang = (d: Dudukan) => { for (const [n, s] of SISI) d.pegang[n].copy(tali(n, s)); d.kepal = 1; return d; };
    const rem = () => { if (tahap === 'ayun') tahap = 'rem'; };
    this.mulai({
      aman: henti, label: () => (tahap === 'ayun' ? 'Turun dari ayunan' : null), tekan: rem, lepas: () => { a.dipakai = false; },
      gerak: (dt, i) => {
        t += dt; const depan = () => a.sudut * f, laju = () => a.laju * f;
        if (tahap === 'dekat') { this.ayun(a, dt, 0, 5); const s = tuju(dt); if (s === null || this.gerakBaru(i)) return this.selesai(); if (s && Math.abs(a.sudut) < 0.05) { tahap = 'naik'; this.p.char.sambungkan = true; } return; }
        if (tahap === 'naik' || tahap === 'turun') {
          a.sudut *= Math.exp(-dt * 9); a.laju *= Math.exp(-dt * 9); u = jepit(u + (tahap === 'naik' ? dt / 0.9 : -dt / 0.8), 0, 1);
          this.pasang(dt, naikDuduk(u, berdiri(0, 0.36), pegang(duduk(y, -0.01)), tali), o, yaw);
          if (u >= 1) { tahap = 'ayun'; this.sekali('ayun', `Tahan ${tulisanTombol('maju')} saat mengayun ke depan, ${tulisanTombol('mundur')} saat mengayun ke belakang`); } else if (u <= 0 && tahap === 'turun') this.turun(henti, yaw); return;
        }
        // tombolnya mengikuti kamera: maju = menjauhi kamera. Tenaganya berkurang mendekati puncak supaya tidak pernah terbalik
        let dorong = 0; const g = 9.8 / (H - y - 0.1), tinggi = Math.acos(jepit(Math.cos(a.sudut) - (a.laju * a.laju) / (2 * g), -1, 1));
        if (tahap === 'ayun') { if (i) dorong = (+i.held('maju') - +i.held('mundur')) * (this.lihatDepan(yaw) ? 1 : -1); if (i?.hit('lompat')) rem(); }
        this.ayun(a, dt, dorong * f * 0.85 * jepit((1 - tinggi) * 2.5, 0, 1), tahap === 'rem' ? 2.4 : 0.07);
        if (tahap === 'rem' && tinggi < 0.09) { tahap = 'turun'; u = 1; }
        // kaki diluruskan saat maju dan ditekuk saat mundur, badan melawan arahnya
        const kuat = jepit(tinggi / 0.35, 0, 1), mau = tahap === 'rem' ? 0 : jepit(laju() * 1.6, -1, 1) * Math.max(kuat, Math.abs(dorong) * 0.5); lurus += (mau - lurus) * (1 - Math.exp(-dt * 6));
        const d = pegang(duduk(y, -0.01)), h = d.pinggul.y, e = Math.max(0, lurus), m = Math.max(0, -lurus); d.condong = 0.02 - 0.34 * e + 0.2 * m;
        for (const [n, s] of SISI) kaki(d, n, s * 0.085, h - 0.15 + 0.12 * e + 0.015 * m, 0.195 + 0.125 * e - 0.1 * m, 0.22 - 0.75 * e + 0.45 * m);
        this.rantai.atur(Math.min(0.09, Math.abs(a.laju) * 0.04), 0.55); this.pasang(dt, putar(d, -depan(), H, 0), o, yaw, tinggi > 0.15 ? 'main' : 'duduk');
      },
    });
  }
  private kameraYaw = 0;
  private lihatDepan(yaw: number) { return Math.cos(yaw - this.kameraYaw) < 0.2; }
  /** Arah kamera, supaya tombol maju di ayunan berarti menjauhi kamera. */
  set kamera(yaw: number) { this.kameraYaw = yaw; }

  // ---------- perosotan ----------
  private meluncur(q: { x: number; z: number; rot: number }) {
    const kakiTangga = diTapak(q, 0, -1.33), tuju = this.dekati(kakiTangga, q.rot), o = new THREE.Vector3(q.x, walkHeight(kakiTangga.x, kakiTangga.z), q.z), H = LUNCUR.H, N = LUNCUR.anak, jarak = H / (N + 1), Z0 = 0.33, Z1 = LUNCUR.z1 - 0.04, akhir = diTapak(q, 0, LUNCUR.z1 + 0.42);
    let tahap: 'dekat' | 'panjat' | 'duduk' | 'siap' | 'luncur' | 'mendarat' = 'dekat', u = 0, t = 0, arah = 1, z = Z0, v = 0;
    /** Pijakan ke-k: 0 = tanah, 1..N = anak tangga, sesudahnya panggung. */
    const pijak = (k: number): [number, number] => (k <= 0 ? [0, -1.24] : k <= N ? [k * jarak + 0.024, tanggaZ(k * jarak) + 0.015] : [H, -0.2]);
    /** Letak satu kaki pada waktu `t`; kaki kiri melangkah di hitungan genap. */
    const langkah = (ganjil: number, t: number): [number, number, number] => {
      const m = Math.floor((t - ganjil) / 2), w = jepit(t - ganjil - m * 2, 0, 1), dari = t < ganjil ? 0 : m * 2 + ganjil - 1, ke = t < ganjil ? 0 : m * 2 + ganjil + 1, a = pijak(Math.max(0, dari)), b = pijak(ke), naik = Math.sin(Math.PI * w);
      return [mix(a[0], b[0], halus(0, 0.75, w)) + 0.03 * naik, mix(a[1], b[1], halus(0.35, 1, w)) - (ke > N + 1 ? 0 : 0.05 * naik), naik];
    };
    const T = N + 2, memanjat = (t: number) => {
      const d = pose(), y = 0.41 + jarak * jepit(t - 1, 0, N + 1), atas = halus(N - 0.3, T, t); d.pinggul.set(0.012 * Math.sin(t * Math.PI), y, mix(tanggaZ(y - 0.12) - 0.19, -0.25, atas)); d.condong = mix(0.24, 0.05, atas) + 0.12 * Math.sin(Math.PI * atas);
      for (const [n, s] of SISI) {
        const [ky, kz, naik] = langkah(n === 'L' ? 0 : 1, t), [ly] = langkah(n === 'L' ? 1 : 0, t), ty = Math.min(H + 0.27, Math.max(ly + 0.66, 0.72)); d.telapak[n].set(s * 0.1, ky, kz); d.jinjit[n] = 0.12 + 0.35 * naik;
        d.pegang[n].set(s * 0.29, ty, tanggaZ(ty) - 0.02).lerp(new THREE.Vector3(s * 0.37, H + 0.52, -0.12), halus(N - 0.4, T - 0.5, t));
      }
      const mulai = halus(0, 0.6, t); return mulai < 1 ? campur(berdiri(0, -1.33), d, rata(mulai)) : d;
    };
    const muka = (z: number) => (z <= LUNCUR.z0 ? H + 0.01 : z >= LUNCUR.z1 ? 0.22 : lintasan((z - LUNCUR.z0) / (LUNCUR.z1 - LUNCUR.z0))[1] + 0.02);
    const luncur = (z: number) => {
      const d = pose(), y0 = muka(z), a = Math.atan2(y0 - muka(z + 0.33), 0.33), h = PANTAT + 0.005; d.pinggul.set(0, h, 0); d.condong = -0.85 * a - 0.12;
      for (const [n, s] of SISI) { kaki(d, n, s * 0.095, 0.055, 0.325, -1.05); d.pegang[n].set(s * 0.29, 0.2, 0.06); }
      putar(d, a, 0, 0); for (const k of [d.pinggul, ...SISI.flatMap(([n]) => [d.telapak[n], d.pegang[n]])]) { k.y += y0; k.z += z; } return d;
    };
    this.mulai({
      get aman() { return tahap === 'mendarat' ? akhir : kakiTangga; },
      label: () => (tahap === 'siap' ? 'Meluncur' : tahap === 'panjat' && arah > 0 ? 'Turun lagi' : null), tekan: () => { if (tahap === 'siap') { tahap = 'luncur'; v = 0.5; } else if (tahap === 'panjat') arah = -1; },
      gerak: (dt, i) => {
        if (tahap === 'dekat') { const s = tuju(dt); if (s === null || this.gerakBaru(i)) return this.selesai(); if (s) { tahap = 'panjat'; this.p.char.sambungkan = true; } return; }
        if (tahap === 'panjat') {
          if (i?.hit('mundur')) arah = -1; else if (i?.hit('maju')) arah = 1;
          const lama = Math.floor(t); t = jepit(t + (arah * dt) / 0.3, 0, T); if (Math.floor(t) !== lama) sfx.langkah('beton', 1.2);
          this.pasang(dt, memanjat(t), o, q.rot); if (t >= T) { tahap = 'duduk'; u = 0; arah = 1; } else if (t <= 0 && arah < 0) this.turun(kakiTangga, q.rot); return;
        }
        if (tahap === 'duduk') {
          u = jepit(u + (arah * dt) / 0.8, 0, 1); const d = campur(memanjat(T), luncur(Z0), { y: halus(0.1, 0.9, u), z: halus(0.05, 0.8, u), badan: u, kakiY: halus(0.55, 1, u), kakiZ: halus(0, 0.75, u), tangan: halus(0.2, 1, u) }); d.condong += 0.4 * Math.sin(Math.PI * u);
          for (const [n] of SISI) d.telapak[n].y += 0.05 * Math.sin(Math.PI * halus(0, 0.6, u)); this.pasang(dt, d, o, q.rot);
          if (u >= 1) { tahap = 'siap'; this.sekali('luncur', `${tulisanTombol('maju')} untuk meluncur, ${tulisanTombol('mundur')} untuk turun lewat tangga`); } else if (u <= 0) tahap = 'panjat'; return;
        }
        if (tahap === 'siap') { if (i?.hit('maju') || i?.hit('lompat')) { tahap = 'luncur'; v = 0.5; } else if (i?.hit('mundur')) { tahap = 'duduk'; arah = -1; } this.pasang(dt, luncur(Z0), o, q.rot, 'main'); return; }
        if (tahap === 'luncur') {
          const a = Math.atan2(muka(z) - muka(z + 0.1), 0.1); v = Math.max(0.5, v + (9.8 * Math.sin(a) - 9.8 * 0.2 * Math.cos(a)) * dt); z = Math.min(Z1, z + v * Math.cos(a) * dt);
          this.gesek.atur(Math.min(0.5, v * 0.16), 0.8 + v * 0.12, undefined, 1500); this.pasang(dt, luncur(z), o, q.rot, 'main'); if (z >= Z1) { tahap = 'mendarat'; u = 0; this.gesek.henti(); } return;
        }
        // kakinya turun menapak dulu, lalu badannya terdorong berdiri
        const lama = u; u = Math.min(1, u + dt / 0.5); if (lama < 0.45 && u >= 0.45) sfx.langkah(permukaan(akhir.x, akhir.z), 5, true);
        const d = campur(luncur(Z1), berdiri(0, LUNCUR.z1 + 0.42), { y: halus(0.3, 1, u), z: halus(0.1, 1, u), badan: halus(0.3, 1, u), kakiY: halus(0, 0.45, u), kakiZ: halus(0, 0.5, u), tangan: halus(0.3, 1, u) }); d.condong += 0.35 * Math.sin(Math.PI * u); this.pasang(dt, d, o, q.rot, 'main');
        if (u >= 1) this.turun(akhir, q.rot, Math.min(2, v * 0.5));
      },
    });
  }

  // ---------- tali kaleng di sawah ----------
  /** Gagangnya diambil dari cagak, lalu disentak tiap tombolnya ditekan. Gagang dan kedua tangannya selalu di titik yang sama. */
  private menarik(q: OrangSawah) {
    const henti = q.berdiri, yaw = wrap(q.di.rot + Math.PI), tuju = this.dekati(henti, yaw), o = new THREE.Vector3(henti.x, walkHeight(henti.x, henti.z), henti.z), diam = new THREE.Vector3(0, CAGAK.y + GAGANG_DIAM.y - o.y, CAGAK.mundur - GAGANG_DIAM.z), siap = new THREE.Vector3(0, 0.53, 0.25), jauh = new THREE.Vector3(0, 0.5, 0.1), g = new THREE.Vector3();
    let tahap: 'dekat' | 'pegang' | 'lepas' = 'dekat', u = 0, s = 1, sentak = 0, tunggu = 0, sudah = false; q.dipakai = true;
    this.mulai({
      aman: henti, label: () => (tahap === 'pegang' ? 'Tarik lagi' : null), tekan: () => { if (tahap === 'pegang' && u >= 1) { s = s > 0.45 ? 0 : s; tunggu = 0; } }, lepas: () => { q.dipakai = false; q.gagang = null; q.tarik = 0; },
      gerak: (dt, i) => {
        if (tahap === 'dekat') { const k = tuju(dt); if (k === null || this.gerakBaru(i)) return this.selesai(); if (k) { tahap = 'pegang'; this.p.char.sambungkan = true; } return; }
        if (u >= 1 && !sudah) { sudah = true; s = 0; this.sekali('kaleng', `Tekan ${tulisanTombol('interaksi')} untuk menarik lagi, jalan untuk melepas`); }
        if (tahap === 'pegang' && u >= 1) { tunggu += dt; if (tunggu > 6 || (s > 0.5 && i && (i.hit('maju') || i.hit('mundur') || i.hit('kiri') || i.hit('kanan')))) tahap = 'lepas'; }
        s = Math.min(1, s + dt / 0.62); sentak = halus(0, 0.24, s) * (1 - halus(0.42, 1, s)); u = jepit(u + (tahap === 'pegang' || s < 1 ? dt : -dt) / 0.75, 0, 1);
        // 0 sampai setengah: tangannya ke gagang. Sesudah itu gagangnya ikut terangkat dan talinya mulai tegang
        const angkat = halus(0.5, 1, u), d = berdiri(0, 0), kuda = angkat; g.lerpVectors(diam, siap, angkat).lerp(jauh, sentak * angkat);
        d.pinggul.y -= 0.03 * kuda + 0.045 * sentak; d.pinggul.z -= 0.02 * kuda + 0.075 * sentak; d.condong = 0.02 + 0.16 * halus(0, 0.5, u) * (1 - angkat) - 0.05 * kuda - 0.24 * sentak; d.telapak.L.z += 0.09 * kuda; d.telapak.R.z -= 0.07 * kuda;
        for (const [n, k] of SISI) d.pegang[n].lerp(new THREE.Vector3(k * 0.036, g.y, g.z), halus(0, 0.5, u));
        if (u > 0.48) (q.gagang ??= new THREE.Vector3()).set(0, g.y + o.y, q.D - g.z); else q.gagang = null; q.tarik = 0.35 * angkat + 0.65 * sentak * angkat;
        this.pasang(dt, d, o, yaw, sentak > 0.2 ? 'main' : 'duduk'); if (tahap === 'lepas' && u <= 0) this.turun(henti, yaw);
      },
    });
  }

  // ---------- pompa air ----------
  private gambarPompa(q: Pompa) {
    const s = q.isi, y = 0.02 + s * 0.255, r = EMBER.bawah - 0.008 + (EMBER.atas - EMBER.bawah) * (y / EMBER.h); q.air.visible = s > 0.005; q.air.position.y = y + Math.sin(this.t * 20) * 0.002 * q.alir; q.air.scale.setScalar(r);
    q.isap.position.y = -0.18 * Math.sin(q.tuas.rotation.x); q.pancur.visible = q.alir > 0.02; q.pancur.scale.set(0.35 + 0.75 * q.alir, 0.69 - EMBER.y - y, 0.35 + 0.75 * q.alir);
    const f = (this.t * 1.6) % 1; q.riak.visible = q.alir > 0.1; q.riak.position.y = y + 0.004; q.riak.scale.setScalar(r * (0.2 + 0.75 * f));
    // ember dimiringkan ke depan bertumpu di bibir bawahnya, lalu tegak lagi
    const a = q.tuang > 0 ? halus(1, 0.72, q.tuang) * (1 - halus(0.32, 0, q.tuang)) * 1.75 : 0; q.ember.rotation.x = a; q.ember.position.set(0, EMBER.y + EMBER.bawah * Math.sin(a), EMBER.z + EMBER.bawah * (1 - Math.cos(a)) + 0.1 * Math.sin(a));
    q.bunyi.atur(q.g.visible ? q.alir * 0.9 : 0, 1.55, { x: q.x, y: 0.4, z: q.z });
  }
  private tumpahkan(q: Pompa) { if (q.tuang > 0) return; q.tuang = 1; mainkan('cebur', { pos: { x: q.x, y: 0.2, z: q.z }, vol: 0.5, laju: 1.25 }); }
  /** Mengisi `banyak` ember dengan irama: tuasnya naik sendiri, dan harus ditekan saat sampai di atas. `usai(false)` = berhenti sebelum penuh. */
  isiEmber(di: P2, banyak: number, usai: (penuh: boolean) => void): boolean { const q = this.pompaDi(di); if (!q || q.dipakai || this.aktif) return false; this.memompa(q, { banyak, usai }); return true; }
  pompaDi(di: P2) { return this.pompa.find((q) => Math.hypot(q.x - di.x, q.z - di.z) < 1.5); }
  private memompa(q: Pompa, irama?: { banyak: number; usai: (penuh: boolean) => void }) {
    const Z = -1.08, henti = diTapak(q, 0, Z), { u: pu, v: pv } = keTapak(q, this.p.pos.x, this.p.pos.z), sisi = (pu < 0 ? -1 : 1) * Math.max(1.15, Math.abs(pu)), tuju = this.memutar(pv > -0.75 ? [...(pv > -0.2 && Math.abs(pu) < 0.95 ? [diTapak(q, sisi, pv)] : []), diTapak(q, sisi, Z)] : [], henti, q.rot), // baknya di depan pompa, jadi dilewati dari samping
      o = new THREE.Vector3(q.x, walkHeight(henti.x, henti.z), q.z);
    let tahap: 'dekat' | 'pompa' | 'lepas' = 'dekat', fase = 0, u = 0, ember = 0, tunggu = 0, kuat = 0, mau = false, lama = 0; q.dipakai = true;
    const diAtas = () => fase >= Math.PI - 0.01 && fase < Math.PI + 0.01, penuh = () => !!irama && ember >= irama.banyak;
    /** Satu langkah irama. Ditekan terlalu cepat atau terlambat: tuasnya turun tanpa banyak air. */
    const berirama = (dt: number, i: Input | null) => {
      if ((lama += dt) > 0.6 && i && (i.held('mundur') || i.held('kiri') || i.held('kanan'))) tahap = 'lepas'; if (q.tuang > 0) { mau = false; q.alir *= Math.exp(-dt * 5); return; } if (penuh()) { tahap = 'lepas'; return; }
      if (fase < Math.PI - 0.01) { fase = Math.min(Math.PI, fase + dt * 4.2); tunggu = 0; if (mau) { if (fase < Math.PI * 0.72) { kuat = 0.2; fase = 2 * Math.PI - fase; this.sekali('irama', 'Terlalu cepat. Tekan waktu tuasnya sampai di atas'); mau = false; } } q.alir *= Math.exp(-dt * 6); }
      else if (diAtas()) { tunggu += dt; if (mau || tunggu > 0.8) { kuat = mau ? 1 : 0.12; mau = false; fase = Math.PI + 0.02; } }
      else { const v = 3 + 4.5 * kuat; fase += dt * v; q.alir += (kuat - q.alir) * (1 - Math.exp(-dt * 14)); q.isi = Math.min(1, q.isi + (kuat * 0.18 * dt * v) / Math.PI); mau = false; if (fase >= 2 * Math.PI) fase = 0; if (q.isi >= 1) { ember++; mainkan('plung', { vol: 0.5 }); this.kabar(penuh() ? 'Semua ember sudah penuh!' : `Ember ${ember} dari ${irama!.banyak} penuh`); fase = 0; if (!penuh()) q.tuang = 1; } }
    };
    /** Tuas naik `f` (0 = bawah, 1 = atas). Kedua tangan mengikuti ujung tuasnya. */
    const badan = (f: number) => {
      const s = -0.28 + f * 0.42, d = berdiri(0, Z), dy = PEGANGAN.y - ENGSEL.y, dz = PEGANGAN.z - ENGSEL.z; q.tuas.rotation.x = s;
      d.pinggul.y -= 0.045 * (1 - f); d.pinggul.z += 0.02 + 0.11 * (1 - f); d.condong = 0.1 + 0.3 * (1 - f);
      for (const [n, k] of SISI) { const ly = dy + (n === 'L' ? 0.035 : -0.035), lz = dz + (n === 'L' ? 0.006 : -0.006); d.telapak[n].z += k * 0.045; d.pegang[n].set(k * 0.022, ENGSEL.y + ly * Math.cos(s) - lz * Math.sin(s), ENGSEL.z + ly * Math.sin(s) + lz * Math.cos(s)); }
      return d;
    };
    const awal = () => (1 - Math.cos(fase)) / 2; // fase 0 = tuas di bawah
    this.mulai({
      aman: henti, label: () => (tahap !== 'pompa' ? null : irama ? (q.tuang > 0 ? 'Menuang ke bak' : diAtas() ? 'Tekan sekarang!' : 'Tunggu tuasnya naik') : 'Berhenti memompa'), tekan: () => { if (irama) mau = true; else if (tahap === 'pompa') tahap = 'lepas'; }, lepas: () => { q.dipakai = false; irama?.usai(penuh()); },
      gerak: (dt, i) => {
        if (tahap === 'dekat') { const s = tuju(dt); if (s === null || this.gerakBaru(i)) return this.selesai(); if (s) { tahap = 'pompa'; this.p.char.sambungkan = true; if (irama && q.isi >= 1) q.tuang = 1; if (irama) this.sekali('iramaMulai', 'Tekan tombolnya tiap tuasnya sampai di atas'); else this.sekali('pompa', `Tahan ${tulisanTombol('maju')} untuk memompa`); } return; }
        u = jepit(u + (tahap === 'pompa' ? dt : -dt) / 0.35, 0, 1);
        if (irama && tahap === 'pompa' && u >= 1) berirama(dt, i);
        else if (tahap === 'pompa' && u >= 1) {
          if (i && (i.hit('mundur') || i.hit('kiri') || i.hit('kanan'))) tahap = 'lepas';
          // satu ayunan yang sudah mulai diselesaikan walaupun tombolnya dilepas
          const jalan = !!i && (i.held('maju') || i.held('lompat')) && q.isi < 1, sisa = fase % (2 * Math.PI);
          if (jalan || sisa > 0.02) { const lama = fase; fase += dt * 6.2; if (!jalan && Math.floor(fase / (2 * Math.PI)) !== Math.floor(lama / (2 * Math.PI))) fase = 0; }
          const tekan = Math.max(0, -Math.sin(fase)); // air keluar saat tuas ditekan turun
          q.alir += ((fase ? tekan : 0) - q.alir) * (1 - Math.exp(-dt * (tekan > q.alir ? 14 : 5))); if (q.alir < 0.02) q.alir = 0;
          if (q.isi < 1) { q.isi = Math.min(1, q.isi + q.alir * dt * 0.3); if (q.isi >= 1) { this.kabar('Embernya penuh!'); mainkan('plung', { vol: 0.5 }); tahap = 'lepas'; } }
        } else { q.alir *= Math.exp(-dt * 5); }
        this.pasang(dt, campur(berdiri(0, Z), badan(mix(0.3, awal(), u)), rata(halus(0, 1, u))), o, q.rot);
        if (tahap === 'lepas' && u <= 0) this.turun(henti, q.rot);
      },
    });
  }
}
