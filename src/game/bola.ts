// Bola di lapangan: digiring, dioper, ditendang, tertahan jaring, dan dilempar masuk lagi kalau keluar.
import * as THREE from 'three';
import { KLIP, PANJANG, Pegas, ambil } from '../actors/gerak';
import type { Player } from '../actors/player';
import { Villager } from '../actors/villager';
import { WARGA } from '../actors/warga';
import { sfx } from '../core/audio';
import { soft } from '../core/materials';
import type { Input } from '../core/input';
import { resolveCircle } from '../world/collision';
import { GAWANG, guncangJaring } from '../world/lapangan';
import { FIELD, walkHeight, type P2 } from '../world/layout';
import type { Hud } from '../ui/hud';
import { siapkanFisika } from './fisika';
import type { Orang } from './kegiatan/jenis';
import { Pemeran } from './pemeran';
import { SandalLepas } from './sandalLepas';

const R = 0.17, G = 13, batas = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Tekanan lebih pendek dari ini (detik) = oper. Setelah PENUH detik tenaganya penuh, dan setelah LEBIH bolanya melambung. */
const KETUK = 0.2, PENUH = 0.85, LEBIH = 1.35;
/** Dari tombol dilepas sampai kaki menyentuh bola (detik). */
const AYUN = 0.13;
/** Peluang sandalnya ikut terbang kalau tenaganya penuh. */
const COPOT = 0.2;

/** Yang diputari kiper: gawangnya sendiri dan bangku di belakangnya. */
const HALANG = [{ x: FIELD.x + FIELD.hw + GAWANG.dalam / 2, z: FIELD.z, hw: GAWANG.dalam / 2, hd: GAWANG.lebar + 0.1 }, { x: 1.2, z: 49, hw: 0.3, hd: 1.15 }];
/** Titik berikutnya dari `a` menuju `b`: langsung, atau lewat sudut benda yang menghalangi. */
function hindari(a: P2, b: P2): P2 {
  const kena = (h: (typeof HALANG)[number], p: P2, q: P2, r: number) => { let t0 = 0, t1 = 1; for (const [o, v, k] of [[p.x - h.x, q.x - p.x, h.hw + r], [p.z - h.z, q.z - p.z, h.hd + r]]) { if (Math.abs(v) < 1e-6) { if (Math.abs(o) >= k) return false; continue; } const u = (-k - o) / v, w = (k - o) / v; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } return t1 - t0 > 1e-3; };
  for (const h of HALANG) {
    const dalam = (p: P2) => Math.abs(p.x - h.x) < h.hw + 0.36 && Math.abs(p.z - h.z) < h.hd + 0.36, r = dalam(a) || dalam(b) ? 0.02 : 0.34; if (!kena(h, a, b, r)) continue;
    let q = b, best = Infinity; for (const s of [-1, 1]) for (const k of [-1, 1]) { const c = { x: h.x + s * (h.hw + 0.45), z: h.z + k * (h.hd + 0.45) }, d = Math.hypot(c.x - a.x, c.z - a.z), l = d + Math.hypot(b.x - c.x, b.z - c.z) + (kena(h, c, b, r) ? 5 : 0); if (d > 0.04 && l < best && !kena(h, a, c, r)) { best = l; q = c; } } return q;
  }
  return b;
}

/** Bola kulit: dua belas segi lima hitam di sudut-sudut ikosahedron, menyatu dengan permukaannya. */
function kulitBola() {
  const N = 9, g = new THREE.IcosahedronGeometry(R, N - 1), dasar = new THREE.IcosahedronGeometry(1, 0).attributes.position, p = g.attributes.position, w = new Float32Array(p.count * 3), hitam = new THREE.Color(0x2b2c31), putih = new THREE.Color(0xf6f3ea), M = new THREE.Matrix3(), q = [0, 1, 2].map(() => new THREE.Vector3()), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    const k = Math.floor(i / 3 / (N * N)) * 3; c.set(0, 0, 0); q.forEach((v, j) => { v.fromBufferAttribute(dasar, k + j); c.x += p.getX(i + j); c.y += p.getY(i + j); c.z += p.getZ(i + j); });
    M.set(q[0].x, q[1].x, q[2].x, q[0].y, q[1].y, q[2].y, q[0].z, q[1].z, q[2].z).invert(); c.applyMatrix3(M); const warna = Math.max(c.x, c.y, c.z) / (c.x + c.y + c.z) > 0.655 ? hitam : putih; for (let j = 0; j < 3; j++) warna.toArray(w, (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(w, 3)); g.setAttribute('normal', p.clone()); g.normalizeNormals(); const m = new THREE.Mesh(g, soft({ vertexColors: true })); m.castShadow = true; return m;
}

export class Ball {
  pos = new THREE.Vector3(FIELD.x, R, FIELD.z); vel = new THREE.Vector3(); private cool = 0;
  private mesh = new THREE.Group(); keeper = new Villager(WARGA.kiper); /** Kiper gawang timur. `patuh` = sedang mengambil bola yang keluar. */ kiper: Anak = { c: this.keeper, x: FIELD.x + FIELD.hw - 0.9, z: FIELD.z, yaw: -Math.PI / 2 };
  /** Ada di kaki Farel. */ dikuasai = false;
  /** Yang bisa diopori, dan orang yang menghalangi jalannya bola. */ teman: () => P2[] = () => []; hadang: () => Iterable<P2> = () => []; /** Kiper gawang sandal: menahan bola sama seperti kiper gawang timur. */ kiperLain: P2 | null = null;
  /** Di gawang mana bolanya tersangkut: -1, 1, atau 0. */ jala = 0; private diJala = 0;
  /** Lama bolanya di luar garis dan tidak dibawa siapa pun (detik). */ diluar = 0;
  private fase = 0; private tahan = -1; private siap: { t: number; aksi: () => void } | null = null; private klip = -1; private pegas = new Pegas(); private ke = new Float32Array(PANJANG);
  private copot: SandalLepas | null = null;
  constructor(private scene: THREE.Scene, private onGoal: () => void) {
    this.mesh.add(kulitBola());
    scene.add(this.mesh, this.keeper.root);
  }
  /** Dipanggil saat pemain menyentuh bola. Selama terisi, bolanya langsung tertendang dan tidak bisa digiring. */
  saatTendang?: () => void;
  /** Kena orang sesudah ditendang Farel. `laju` = kerasnya (m/detik). */ kena?: (q: P2, laju: number) => void; private dariFarel = false;
  taruh(x: number, z: number) { this.bebaskan(); this.pos.set(x, walkHeight(x, z) + R, z); this.vel.set(0, 0, 0); this.gulirKe = null; }
  private bebaskan() { this.dikuasai = this.dariFarel = false; this.jala = this.diJala = this.diluar = 0; this.siap = null; }
  private gulirKe: { a: THREE.Vector3; b: THREE.Vector3; t: number; lama: number } | null = null; private digiring = false; private tangan: THREE.Vector3 | null = null;
  /** Menggelinding sendiri ke satu titik selama adegan. */
  gulir(dari: P2, ke: P2, lama: number) { const p = (q: P2) => new THREE.Vector3(q.x, walkHeight(q.x, q.z) + R, q.z); this.bebaskan(); this.gulirKe = { a: p(dari), b: p(ke), t: 0, lama }; this.vel.set(0, 0, 0); }
  /** Digiring orang: dipanggil tiap frame selama digiring. */
  giring(x: number, z: number) { this.bebaskan(); this.digiring = true; this.gulirKe = null; this.vel.set(0, 0, 0); this.pos.x = x; this.pos.z = z; }
  /** Dioper orang ke `ke`. */
  sodor(ke: P2, v: number) { const dx = ke.x - this.pos.x, dz = ke.z - this.pos.z, l = Math.hypot(dx, dz) || 1; this.digiring = false; this.vel.set((dx / l) * v, 0.5, (dz / l) * v); this.cool = 0.15; this.dariFarel = false; sfx.operBola(); }
  /** Ditendang anak yang bermain sendiri. `olehAnak` padam begitu Farel menyentuhnya. */
  sepak(x: number, y: number, z: number) { this.vel.set(x, y, z); this.dariFarel = false; this.olehAnak = true; } olehAnak = false;
  /** Dipegang tangan orang; null = tidak lagi. */
  pegang(di: THREE.Vector3 | null) { if (di && !this.tangan) this.bebaskan(); this.tangan = di; }
  lempar(v: THREE.Vector3) { this.tangan = null; this.dariFarel = false; this.vel.copy(v); this.pusing.set(-v.z, 0, v.x).multiplyScalar(0.25 / R); this.cool = 0.4; }
  private putar(dx: number, dz: number) { this.mesh.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), -dx / R); this.mesh.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), dz / R); }
  /** Putaran bolanya (rad/detik). Letaknya tetap menurut rumus di `langkah`; putarannya cuma terlihat, jadi tidak mengubah operan dan gol. */
  private pusing = new THREE.Vector3(); private sumbu = new THREE.Vector3();
  /** Di tanah ikut menggelinding, di udara berputar terus dengan putaran terakhirnya. */
  private putarLepas(dt: number, dx: number, dz: number) {
    if (dt <= 0) return; if (Math.hypot(dx, dz) > 1) dx = dz = 0; /* baru dipindahkan */ const w = this.pusing; if (this.pos.y - walkHeight(this.pos.x, this.pos.z) - R < 0.012 || this.dikuasai) w.lerp(this.sumbu.set(dz / dt / R, 0, -dx / dt / R), 1 - Math.exp(-dt * 28)); else w.multiplyScalar(Math.exp(-dt * 0.25));
    const l = w.length(); if (l > 0.02) this.mesh.rotateOnWorldAxis(this.sumbu.copy(w).divideScalar(l), l * dt);
  }
  /** Tendangan yang meleset: bolanya cuma menggelinding. */
  lemah() { this.vel.multiplyScalar(0.18); this.vel.y = 0; }
  /** Farel merebutnya dari kaki orang: langsung bisa digiring. */
  rebut() { this.digiring = false; this.cool = 0; this.dikuasai = true; sfx.operBola(); }
  /** Pengali kelincahan kiper menggeser badannya. */ gesit = 1;
  /** Bolanya diam atau menggelinding, tidak sedang dipegang atau diatur adegan. */
  get lepas() { return !this.dikuasai && !this.digiring && !this.gulirKe && !this.tangan; }

  // ---------- tombol ----------
  /** Dipanggil setelah bola dioper atau ditendang lewat tombol. */ sesudah?: () => void;
  /** Tombol selama bola di kaki. `boleh` = tombolnya tidak sedang dipakai urusan lain. */
  kendali(dt: number, input: Input, hud: Hud, p: Player, boleh: boolean) {
    const tekan = input.hit('interaksi') || input.klik.baru, ditahan = input.held('interaksi') || input.klik.tahan;
    if (!boleh || !this.dikuasai || this.siap) { if (this.tahan >= 0) { this.tahan = -1; hud.ukur(null); } return; }
    if (tekan) this.tahan = 0; if (this.tahan < 0) return;
    if (ditahan) { this.tahan += dt; if (this.tahan > KETUK) hud.ukur(Math.min(1, (this.tahan - KETUK) / (PENUH - KETUK)), this.tahan > LEBIH ? 'Kelamaan, bolanya melambung' : '', true); return; }
    const t = this.tahan; this.tahan = -1; hud.ukur(null); this.klip = 0; this.siap = { t: AYUN, aksi: () => (t < KETUK ? this.oper(p) : this.tendang(p, Math.min(1, (t - KETUK) / (PENUH - KETUK)), t > LEBIH)) }; this.sesudah?.();
  }
  private luncur(p: Player, a: number, v: number, naik: number) { this.dikuasai = false; this.dariFarel = true; this.cool = 0.5; this.vel.set(Math.sin(a) * v, naik, Math.cos(a) * v); }
  /** Ke teman yang paling searah dengan hadapan Farel; kalau tidak ada, bolanya didorong ke depan. */
  private oper(p: Player) {
    let a = p.yaw, jarak = 5, best = 0.9;
    for (const q of this.teman()) { const dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz), s = Math.atan2(dx, dz), nilai = Math.abs(wrap(s - p.yaw)) + d * 0.012; if (d > 1.5 && d < 24 && nilai < best) { best = nilai; a = s; jarak = d; } }
    this.luncur(p, a, 2 + jarak * 1.12, 0.6); sfx.operBola();
  }
  /** Lurus ke arah hadap Farel, sedikit dibantu kalau gawangnya sudah hampir kena. */
  private tendang(p: Player, k: number, lebih: boolean) {
    let a = p.yaw;
    for (const s of [-1, 1]) {
      const gx = FIELD.x + s * FIELD.hw, dx = gx - p.pos.x, arah = Math.sin(a); if (dx * s < 1 || arah * s < 0.3 || Math.abs(dx) > 26) continue;
      const kena = p.pos.z + (dx / arah) * Math.cos(a), bidik = FIELD.z + batas(kena - FIELD.z, -2.1, 2.1); if (Math.abs(kena - bidik) < 1.8) a = Math.atan2(dx, bidik - p.pos.z);
    }
    this.luncur(p, a, 9 + 12 * k, lebih ? 9 : 1.2 + 3 * k); sfx.kick(); if (k >= 1 && !this.copot && Math.random() < COPOT) this.copot = new SandalLepas(this.scene, p);
  }
  /** Adegan dimulai atau layar menggelap: sandalnya langsung di kaki lagi. */
  sandalBalik() { this.copot?.buang(); this.copot = null; }

  // ---------- gerak ----------
  /** `bebas` = pemain sedang memegang kendali Farel, jadi bolanya boleh disentuh. */
  update(dt: number, p: Player, bebas: boolean, input: Input) {
    this.cool -= dt; this.copot?.update(dt, bebas, input, this.dikuasai); if (this.copot?.usai) this.copot = null; this.jagaGawang(dt, p); const l = this.mesh.position, ax = l.x, az = l.z, Q = this.gulirKe;
    if (this.tangan) { this.pos.copy(this.tangan); l.copy(this.pos); this.vel.set(0, 0, 0); return; }
    if (Q || this.digiring) {
      if (Q) { Q.t += dt; const u = Math.min(1, Q.t / Q.lama); this.pos.lerpVectors(Q.a, Q.b, 1 - (1 - u) ** 2.2); if (u >= 1) this.gulirKe = null; }
      this.digiring = false; this.pos.y = walkHeight(this.pos.x, this.pos.z) + R; l.copy(this.pos); this.putar(l.x - ax, l.z - az); this.cool = 0.4; return;
    }
    const dx = this.pos.x - p.pos.x, dz = this.pos.z - p.pos.z, d = Math.hypot(dx, dz), rendah = this.pos.y - p.pos.y < 0.8;
    if (!bebas || p.riding || p.aksi || p.kendali || !p.grounded) this.dikuasai = false;
    if (bebas && !this.dikuasai && this.cool <= 0 && rendah && d < (p.riding ? 0.8 : 0.62)) this.sentuh(p, dx / (d || 1), dz / (d || 1));
    if (this.siap && (this.siap.t -= dt) <= 0) { const a = this.siap.aksi, dekat = this.dikuasai || (d < 1.1 && rendah); this.siap = null; if (dekat) a(); }
    if (this.dikuasai) this.menggiring(dt, p, d);
    const n = Math.max(1, Math.ceil((Math.hypot(this.vel.x, this.vel.y, this.vel.z) * dt) / 0.09)); for (let i = 0; i < n; i++) if (this.langkah(dt / n)) break;
    l.copy(this.pos); this.putarLepas(dt, l.x - ax, l.z - az); this.kembali(dt, p);
  }
  private sentuh(p: Player, nx: number, nz: number) {
    this.olehAnak = false;
    if (this.saatTendang || p.riding) { // tersenggol sepeda, atau tendangan pertama di cerita
      if (p.speed <= 0.5) return; const f = 4.5 + p.speed * 2; this.vel.set((Math.sin(p.yaw) * 0.8 + nx * 0.2) * f, p.speed > 4 ? 3.2 : 1.2, (Math.cos(p.yaw) * 0.8 + nz * 0.2) * f); this.cool = 0.35; sfx.kick(); this.saatTendang?.(); return;
    }
    const v = Math.hypot(this.vel.x - p.vel.x, this.vel.z - p.vel.z);
    if (v > 11) { const k = this.vel.x * nx + this.vel.z * nz; if (k < 0) { this.vel.x -= 1.35 * k * nx; this.vel.z -= 1.35 * k * nz; } this.vel.multiplyScalar(0.45); this.cool = 0.25; sfx.operBola(); return; } // terlalu kencang: mental dulu dari badannya
    void siapkanFisika(); /* untuk sandal yang mungkin ikut terbang */ this.dikuasai = true; this.jala = this.diDalam; this.diJala = this.diluar = 0; this.gulirKe = null; if (v > 3) sfx.operBola();
  }
  /** Bola didorong sedikit demi sedikit di depan kaki. Makin kencang larinya, makin jauh dorongannya. */
  private menggiring(dt: number, p: Player, d: number) {
    const f = p.speed, lama = this.fase; this.fase += dt * (0.5 + f * 0.42); if (f > 0.6 && Math.floor(this.fase) !== Math.floor(lama)) sfx.giringBola(f);
    const dorong = Math.abs(Math.sin(this.fase * Math.PI)) * Math.min(1, f / 6.2) * 0.42, jauh = 0.4 + Math.min(f, 6) * 0.03 + dorong, kiri = 0.25, s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    const mx = p.pos.x + s * jauh + c * kiri - this.pos.x, mz = p.pos.z + c * jauh - s * kiri - this.pos.z, m = Math.hypot(mx, mz) || 1, laju = Math.min(m * 13, 3.5 + f * 0.75), beda = Math.abs(wrap(Math.atan2(this.pos.x - p.pos.x, this.pos.z - p.pos.z) - p.yaw));
    if (d > 1.45 || (f > 4.4 && beda > 1.25 && d > 0.45)) { this.dikuasai = false; this.cool = 0.35; return; } // berbelok tajam sambil lari: bolanya ketinggalan
    this.vel.x = p.vel.x + (mx / m) * laju; this.vel.z = p.vel.z + (mz / m) * laju; if (this.vel.y > 0) this.vel.y = 0;
  }
  private pantul(nx: number, ny: number, nz: number, k: number) { const v = this.vel.x * nx + this.vel.y * ny + this.vel.z * nz; if (v < 0) this.vel.addScaledVector(new THREE.Vector3(nx, ny, nz), -(1 + k) * v); if (v < -1 && !ny) { this.pusing.multiplyScalar(0.5); this.pusing.y += (this.vel.x * nz - this.vel.z * nx) * 1.5; } return -v; } // tembok dan orang mengubah putarannya
  /** Satu potongan kecil gerak. true = bolanya baru masuk gawang. */
  private langkah(dt: number) {
    const o = this.pos, v = this.vel, px = o.x, py = o.y, pz = o.z; let gol = false;
    v.y -= G * dt; o.addScaledVector(v, dt); const g = walkHeight(o.x, o.z) + R;
    if (o.y < g) { o.y = g; v.y = Math.abs(v.y) > 1 ? -v.y * 0.55 : 0; if (!this.dikuasai) { const l = Math.hypot(v.x, v.z), k = l > 0 ? Math.max(0, l * Math.exp(-0.95 * dt) - 0.45 * dt) / l : 0; v.x *= k; v.z *= k; } }
    const bx = o.x, bz = o.z; if (resolveCircle(o, R, -Infinity, Infinity, o.y - R)) { const l = Math.hypot(o.x - bx, o.z - bz); if (l > 1e-4 && this.pantul((o.x - bx) / l, 0, (o.z - bz) / l, 0.55) > 3) sfx.operBola(); }
    for (const q of this.hadang()) { if (q === this.kiperLain) continue; const dx = o.x - q.x, dz = o.z - q.z, l = Math.hypot(dx, dz); if (l < 0.42 && l > 1e-3 && o.y - g < 1.2) { o.x = q.x + (dx / l) * 0.42; o.z = q.z + (dz / l) * 0.42; const k = this.pantul(dx / l, 0, dz / l, 0.25); if (this.dariFarel && k > 3) this.kena?.(q, k); } }
    for (const k of [this.keeper.root.visible && !this.kiper.patuh && !this.jala ? this.kiper : null, this.kiperLain]) { if (!k) continue; const ex = o.x - k.x, ez = o.z - k.z, el = Math.hypot(ex, ez); if (el < 0.44 && el > 1e-3 && o.y < 1.1 && this.pantul(ex / el, 0, ez / el, 0.5) > 1) { v.z += (Math.random() - 0.5) * 3; this.dikuasai = false; this.cool = 0.4; sfx.kick(); } }
    for (const s of [-1, 1]) {
      const gx = FIELD.x + s * FIELD.hw, w = o.z - FIELD.z, H = GAWANG.tinggi, u = (o.x - gx) * s, lama = (px - gx) * s; if (Math.abs(o.x - gx) > 3 || Math.abs(w) > 3.5) continue;
      const mx = o.x - gx, my = o.y - H, ml = Math.hypot(mx, my); if (Math.abs(w) < 2.85 && ml < R + 0.055 && ml > 1e-4 && this.pantul(mx / ml, my / ml, 0, 0.5) > 1) { o.x = gx + (mx / ml) * (R + 0.056); o.y = H + (my / ml) * (R + 0.056); this.dikuasai = false; sfx.operBola(); }
      const mulut = Math.abs(w) < GAWANG.lebar && o.y < H; if (!this.jala && lama < 0 && u >= 0 && mulut) { this.jala = s; this.diJala = 0; gol = true; }
      const isi = GAWANG.dalam * (1 - o.y / H) - R, L = GAWANG.lebar;
      if (this.jala === s) {
        if (u < -R) { this.jala = 0; continue; }
        if (u > isi) { o.x = gx + s * Math.max(0.02, isi); const k = this.pantul(-s * 0.87, -0.5, 0, 0); if (k > 0.6) { v.multiplyScalar(0.3); guncangJaring(s, o.y, w, k); if (k > 3) sfx.jaring(); } }
        if (Math.abs(w) > L - R) { const t = Math.sign(w); o.z = FIELD.z + t * (L - R); if (this.pantul(0, 0, -t, 0) > 1) { v.multiplyScalar(0.4); guncangJaring(s, o.y, w, 4); } }
      } else if (lama >= 0 && u < isi + R * 1.6 && Math.abs(w) < L + R && o.y < H) { // kena jaring dari luar
        const k = v.length(); o.set(px, py, pz); v.multiplyScalar(-0.2); this.dikuasai = false; this.cool = 0.3; if (k > 1) { guncangJaring(s, o.y, w, -k * 0.6); if (k > 4) sfx.jaring(); }
      }
    }
    if (gol) { this.dikuasai = false; this.cool = 0.6; this.onGoal(); } return gol;
  }
  private kiperGeser = false;
  private jagaGawang(dt: number, p: Player) {
    const kx = FIELD.x + FIELD.hw - 0.9, diam = this.jala > 0 || this.tangan, tz = diam ? FIELD.z : batas(this.pos.z, FIELD.z - 2.1, FIELD.z + 2.1), n = this.kiper, r = this.keeper.root, z0 = n.z; let pose: 'diam' | 'jalan' | 'lari' = 'diam', laju = 1.7;
    const ke = n.patuh ? n.ke : { x: kx, z: tz };
    if (ke && !n.patuh && Math.abs(n.x - kx) < 0.02) { n.x = kx; const e = tz - n.z; this.kiperGeser = Math.abs(e) > (this.kiperGeser ? 0.03 : 0.14); /* bola yang bergoyang sedikit tidak membuatnya ikut bergetar */ if (this.kiperGeser) n.z += batas(e, -1.3 * this.gesit * dt, 1.3 * this.gesit * dt); n.yaw = -Math.PI / 2; if (Math.abs(n.z - z0) > 0.12 * dt) pose = 'jalan'; } // bergeser menyamping di depan gawang
    else if (ke) { const q = hindari(n, ke), dx = q.x - n.x, dz = q.z - n.z, l = Math.hypot(dx, dz); laju = n.patuh ? (n.laju ?? 3.6) : 2; if (l > 0.01) { const k = Math.min(l, laju * dt) / l; n.x += dx * k; n.z += dz * k; n.yaw = Math.atan2(dx, dz); pose = laju > 3 ? 'lari' : 'jalan'; } }
    r.position.set(n.x, walkHeight(n.x, n.z), n.z); r.rotation.y += wrap(n.yaw - r.rotation.y) * Math.min(1, dt * 9); this.keeper.detail(Math.hypot(n.x - p.pos.x, n.z - p.pos.z)); if (r.visible) this.keeper.update(dt, pose, laju);
  }
  /** Gawang yang jaringnya sedang mengurung bola. */
  private get diDalam() { const x = this.pos.x - FIELD.x, s = Math.sign(x), u = Math.abs(x) - FIELD.hw; return u > -R && u < GAWANG.dalam && Math.abs(this.pos.z - FIELD.z) < GAWANG.lebar && this.pos.y < GAWANG.tinggi ? s : 0; }
  /** Garis lapangan dilewati, kecuali di dalam gawang. */
  private get melewatiGaris() { const x = Math.abs(this.pos.x - FIELD.x) - FIELD.hw, z = Math.abs(this.pos.z - FIELD.z) - FIELD.hd; return !this.jala && (x > 0.5 || z > 0.5); }
  /** Dari dalam jaring digulirkan lagi ke lapangan; yang hanyut atau tertinggal jauh kembali ke tengah. */
  private kembali(dt: number, p: Player) {
    if (this.dikuasai) { this.diluar = 0; return; }
    if (this.jala && (this.diJala += dt) > 2.6) { const s = this.jala; return this.gulir(this.pos, { x: FIELD.x + s * (FIELD.hw - 9), z: FIELD.z + (Math.random() - 0.5) * 4 }, 1.9); }
    this.diluar = this.melewatiGaris ? this.diluar + dt : 0; if (!this.diluar) return;
    if ((this.diluar > 2.5 && walkHeight(this.pos.x, this.pos.z) < -0.4) || (this.diluar > 6 && Math.hypot(this.pos.x - p.pos.x, this.pos.z - p.pos.z) > 35)) this.taruh(FIELD.x, FIELD.z);
  }
  /** Ayunan kaki Farel. Panggil setelah badannya digerakkan. */
  akhir(dt: number, p: Player) {
    this.copot?.akhir(dt); if (this.klip < 0) return; this.klip += dt; const K = KLIP.tendang; if (this.klip < K.lama) ambil(K, this.klip, this.ke); else this.ke.fill(0);
    this.pegas.update(dt, this.ke); if (this.klip > K.lama + 0.5 || p.riding || p.aksi) { this.klip = -1; this.pegas.langsung(this.ke.fill(0)); return; } p.char.lakon(this.pegas.v);
  }
}

type Anak = Orang & { path?: P2[]; duduk?: number; tempel?: unknown; lari?: boolean; laju?: number };
/** Anak terdekat berlari mengambil bola yang keluar, melemparnya masuk, lalu kembali ke tempatnya. */
export class PelemparBola {
  private k: { n: Anak; asal: P2 & { yaw: number }; path?: P2[]; m: Pemeran; tahap: 'lari' | 'ambil' | 'bawa' | 'lempar' | 'pulang'; t: number } | null = null;
  constructor(private bola: () => Ball, private calon: () => Anak[]) {}
  private get ball() { return this.bola(); }
  punya(n: unknown) { return this.k?.n === n; }
  update(dt: number, farel: P2, boleh: boolean) {
    const { ball } = this, k = this.k;
    if (!k) {
      if (!boleh || ball.diluar < 1.2 || !ball.lepas || Math.hypot(ball.vel.x, ball.vel.z) > 5 || Math.abs(ball.pos.x - FIELD.x) > FIELD.hw + 13 || Math.abs(ball.pos.z - FIELD.z) > FIELD.hd + 13) return;
      const K = ball.kiper, ada = ball.keeper.root.visible && !K.patuh; // yang keluar di belakang gawang timur selalu urusan kiper
      let n: Anak | null = null, best = 45; if (ada && ball.pos.x > FIELD.x + FIELD.hw) n = K; else for (const q of ada ? [...this.calon(), K] : this.calon()) { const d = Math.hypot(q.x - ball.pos.x, q.z - ball.pos.z); if (d < best) { best = d; n = q; } } if (!n) return;
      this.k = { n, asal: { x: n.x, z: n.z, yaw: n.yaw }, path: n.path, m: new Pemeran('Pelempar', n.c, n), tahap: 'lari', t: 0 }; n.path = undefined; n.patuh = true; n.lari = true; n.laju = 4.2; return;
    }
    const { n } = k; k.t += dt; if (n.pergi || !boleh) return this.selesai(true);
    if (k.tahap === 'lari') {
      const d = Math.hypot(ball.pos.x - n.x, ball.pos.z - n.z); if (!ball.lepas || k.t > 14 || !ball.diluar) return this.pulang(); // sudah diambil Farel
      if (d < 0.5) { n.ke = undefined; k.tahap = 'ambil'; k.t = 0; k.m.main('pungut'); n.yaw = Math.atan2(ball.pos.x - n.x, ball.pos.z - n.z); } else n.ke = { x: ball.pos.x, z: ball.pos.z };
    } else if (k.tahap === 'ambil') { if (!ball.lepas && k.t < 0.45) return this.pulang(); if (k.t > 0.45) { const bawa = n === ball.kiper; k.tahap = bawa ? 'bawa' : 'lempar'; k.t = 0; k.m.main(bawa ? null : 'lemparDalam'); } }
    else if (k.tahap === 'bawa') { // kiper membawanya balik ke depan gawang dulu
      const x = FIELD.x + FIELD.hw - 1.6, ke = { x: Math.min(x, Math.max(n.x, x)), z: FIELD.z + batas(n.z - FIELD.z, -4, 4) }; n.laju = 3.2; n.ke ??= ke; if (Math.hypot(n.ke.x - n.x, n.ke.z - n.z) < 0.15 || k.t > 12) { n.ke = undefined; k.tahap = 'lempar'; k.t = 0; k.m.main('lemparDalam'); } }
    else if (k.tahap === 'lempar') {
      const x = FIELD.x + batas(farel.x - FIELD.x, 4 - FIELD.hw, FIELD.hw - 4), z = FIELD.z + batas(farel.z - FIELD.z, 4 - FIELD.hd, FIELD.hd - 4), dx = x - n.x, dz = z - n.z, l = Math.hypot(dx, dz) || 1, d = batas(l, 3, 11); n.yaw = Math.atan2(dx, dz);
      if (k.t > 0.92) { const T = 0.5 + d * 0.045, y = ball.pos.y - walkHeight(n.x, n.z); ball.lempar(new THREE.Vector3((dx / l) * (d / T), (R - y) / T + (G * T) / 2, (dz / l) * (d / T))); sfx.sapu(); k.tahap = 'pulang'; k.t = -0.45; }
    } else if (k.t > 0) { if (n === ball.kiper) return this.selesai(false); if (Math.hypot(k.asal.x - n.x, k.asal.z - n.z) < 0.15 || k.t > 16) return this.selesai(false); n.ke = k.asal; n.lari = false; n.laju = 1.8; }
  }
  private pulang() { const k = this.k!; this.ball.pegang(null); k.tahap = 'pulang'; k.t = 0; k.m.main(null); }
  private selesai(langsung: boolean) {
    const k = this.k!; this.k = null; const { n, asal } = k; if (k.tahap === 'lempar' || k.tahap === 'bawa') this.ball.pegang(null); n.ke = undefined; n.lari = false; n.laju = undefined; n.patuh = false; n.path = k.path; n.c.usaiEkspresi();
    if (n === this.ball.kiper) return; if (langsung || k.t > 16) { n.x = asal.x; n.z = asal.z; } n.yaw = asal.yaw;
  }
  private L = new THREE.Vector3(); private Rn = new THREE.Vector3();
  /** Badan dan tangannya, lalu bolanya mengikuti tangan. Panggil setelah semua orang digerakkan. */
  akhir(dt: number) {
    const k = this.k; if (!k || !k.n.c.root.visible) return; const { n, m } = k, y = n.c.root.rotation.y; m.lihat = k.tahap === 'ambil' ? [this.ball.pos.x, this.ball.pos.y, this.ball.pos.z] : null;
    m.update(dt, -1, (q, ke) => (typeof q === 'string' ? n.c.kepala(ke) : ke.set(...q)), true, this.ball.pos, k.tahap === 'lari' || k.tahap === 'bawa' || (k.tahap === 'pulang' && k.t > 0));
    if (k.tahap === 'bawa') { // didekap di depan perut
      const u = Math.min(1, k.t / 0.3), o = n.c.root.position, p = this.ball.pos.clone().lerp(this.L.set(o.x + Math.sin(y) * 0.33, o.y + 0.66, o.z + Math.cos(y) * 0.33), u < 1 ? u * 0.4 : 1); this.ball.pegang(p); for (const [t, s] of [['L', 1], ['R', -1]] as const) n.c.raih(t, new THREE.Vector3(p.x + Math.cos(y) * R * s, p.y - 0.04, p.z - Math.sin(y) * R * s), u); return;
    }
    if (k.tahap !== 'lempar') return; n.c.telapakTangan('L', this.L); n.c.telapakTangan('R', this.Rn); const v = this.L.add(this.Rn).multiplyScalar(0.5); v.x += Math.sin(y) * 0.06; v.z += Math.cos(y) * 0.06; v.y += 0.05;
    // kepala anak-anak besar: bolanya ditahan di depan dahinya supaya tidak menembus dahinya, lalu kedua tangan mengikuti sisi bola
    const kepala = n.c.kepala(this.Rn), dy = v.y - kepala.y, dep = (v.x - kepala.x) * Math.sin(y) + (v.z - kepala.z) * Math.cos(y), l = Math.hypot(dy, dep), kurang = 0.47 - l;
    if (kurang > 0) v.lerp(new THREE.Vector3(kepala.x + Math.sin(y) * 0.4, kepala.y + 0.17, kepala.z + Math.cos(y) * 0.4), Math.min(1, kurang * 8));
    const u = Math.min(1, k.t / 0.2), p = this.ball.pos.clone().lerp(v, u * u * (3 - 2 * u)); this.ball.pegang(p);
    for (const [t, s] of [['L', 1], ['R', -1]] as const) n.c.raih(t, new THREE.Vector3(p.x + Math.cos(y) * R * s, p.y - 0.03, p.z - Math.sin(y) * R * s), 1);
  }
}
