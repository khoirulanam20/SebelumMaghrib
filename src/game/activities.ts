import * as THREE from 'three';
import { wrap, type Player } from '../actors/player';
import { MELATI, RIVER_WATER, SELOKAN, diSelokan, padaJalan, permukaan, riverX, walkHeight, type P2 } from '../world/layout';
import { dekatDi } from '../world/jalur.ts';
import { resolveCircle } from '../world/collision';
import { Critter } from '../actors/critter';
import { KUCING_SADAR, kucingTidur } from './imersiAturan';
import { GERAK_IKAN, GERAK_YUYU, bentukIkan, bentukYuyu, type JenisIkan } from '../actors/satwa';
import { Kawanan, bahanGerak, waktu } from '../core/rakit';
import { hewan } from '../core/audio';
import { CURIGA, JANGKAU_AYAM, LAJU_KABUR, LAJU_KAGET, LAMA_KABUR, PATUK, PER_TEMPAT, SISA_SISIH, TENGOK, curiga, jauhDariRumah, kenaTangkap, lajuSisih, menyingkir, ributKah, type Datang } from './ayamAturan';
import { rutePindah } from './pindah';

interface Crab { g: THREE.Object3D; s: number; sisi: number; arah: number; t: number; gone: number; laju: number; hadap: number }
/** Banyaknya yuyu di sepanjang selokan, dan besarnya terhadap modelnya: cangkangnya selebar telapak tangan Farel. */
/** Muka air selokan (jalan.ts), sedikit ke bawah supaya kakinya terendam. */
const DASAR_SELOKAN = -0.268;
const YUYU = 14, KECIL = [0.27, 0.36], TEPI = 0.16;
/** Yuyu kecil di selokan Gang Melati. Letaknya dihitung dari jarak sepanjang gang, dan mereka tidak lewat di bawah papan penutup. Semuanya digambar dalam satu perintah. */
export class Crabs {
  list: Crab[] = []; private kawanan: Kawanan;
  constructor(scene: THREE.Scene) {
    for (let k = 0; k < YUYU; k++) {
      const c: Crab = { g: new THREE.Object3D(), s: 0, sisi: 0, arah: 1, t: 0, gone: 0, laju: 0, hadap: 0 }; c.g.scale.setScalar(KECIL[0] + Math.random() * (KECIL[1] - KECIL[0]));
      this.place(c, k); this.list.push(c);
    }
    this.kawanan = new Kawanan(scene, bentukYuyu(), bahanGerak(GERAK_YUYU), YUYU, true, 16);
  }
  private terbuka(s: number, sisi: number) { const q = padaJalan(MELATI, s, SELOKAN.tengah + sisi); return s > SELOKAN.dari + 0.5 && s < SELOKAN.sampai - 0.5 && diSelokan(q.x, q.z); }
  /** Yuyu ke-`k` punya ruas selokannya sendiri, supaya tersebar merata. */
  private place(c: Crab, k: number) {
    const ruas = (SELOKAN.sampai - SELOKAN.dari) / YUYU; c.sisi = (Math.random() * 2 - 1) * TEPI;
    for (let i = 0; i < 30; i++) { c.s = SELOKAN.dari + (k + Math.random()) * ruas; if (this.terbuka(c.s - 0.3, c.sisi) && this.terbuka(c.s + 0.3, c.sisi)) break; }
    this.taruh(c);
  }
  private taruh(c: Crab) { const q = padaJalan(MELATI, c.s, SELOKAN.tengah + c.sisi); c.g.position.set(q.x, DASAR_SELOKAN, q.z); }
  near(p: THREE.Vector3) { return this.list.find((c) => !c.gone && Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z) < 1.25) ?? null; }
  take(c: Crab) { c.gone = 25; c.g.visible = false; }
  update(dt: number, p: Player) {
    waktu.value += dt; let dekat = false; const aku = dekatDi(MELATI, p.pos.x, p.pos.z).s;
    for (const [n, c] of this.list.entries()) {
      if (c.gone > 0) { this.kawanan.taruh(n, null); if ((c.gone -= dt) <= 0) { c.gone = 0; this.place(c, n); c.g.visible = true; } continue; }
      const q = c.g.position, d = Math.hypot(q.x - p.pos.x, q.z - p.pos.z); let v = 0;
      // lari bikin yuyu kabur; jalan pelan bisa mendekat
      if (d < 5 && p.speed > 2.9) { c.arah = c.s < aku ? -1 : 1; v = 1.9; } else if (d < 1.6 && p.speed > 0.4) { c.arah = c.s < aku ? -1 : 1; v = 0.35; }
      else { c.t -= dt; if (c.t < 0) { c.t = 1.5 + Math.random() * 4; c.arah = Math.random() < 0.5 ? -1 : 1; } if (c.t < 1) v = 0.22; }
      const s = c.s + c.arah * v * dt; if (this.terbuka(s + c.arah * 0.12, c.sisi)) c.s = s; else { c.arah *= -1; v = 0; }
      if (v) { c.sisi = THREE.MathUtils.clamp(c.sisi + Math.sin(c.s * 5 + n) * v * dt * 0.4, -TEPI, TEPI); const x = q.x, z = q.z; this.taruh(c); if (Math.hypot(q.x - x, q.z - z) > 1e-5) c.hadap = Math.atan2(q.x - x, q.z - z) + Math.PI / 2; } // yuyu berjalan menyamping
      c.g.rotation.y += wrap(c.hadap - c.g.rotation.y) * Math.min(1, dt * 8);
      c.laju += (Math.min(1.4, v * 2.5) - c.laju) * Math.min(1, dt * 10); dekat ||= d < 35;
      c.g.updateMatrix(); this.kawanan.gerak(n, n, c.laju); this.kawanan.taruh(n, c.g.matrix);
    }
    this.kawanan.mesh.visible = dekat;
  }
}

/** Ikan kali: nila dan mas berenang sendiri-sendiri, wader bergerombol. Satu perintah gambar per jenis. */
export class Fishes {
  private jenis: { k: Kawanan; ekor: { off: number; v: number; ph: number; z: number; dy: number; lompat: boolean }[] }[] = []; private o = new THREE.Object3D();
  constructor(scene: THREE.Scene) {
    const mat = bahanGerak(GERAK_IKAN);
    for (const [nama, n] of [['nila', 9], ['mas', 7], ['wader', 20]] as [JenisIkan, number][]) {
      const k = new Kawanan(scene, bentukIkan(nama), mat, n, true, 30), ekor = Array.from({ length: n }, (_, i) => {
        const grup = nama === 'wader' ? Math.floor(i / 5) : i, arah = grup % 2 ? 1 : -1, laju = nama === 'wader' ? 0.9 + grup * 0.1 : 0.45 + Math.random() * 0.6;
        k.gerak(i, i * 1.9, 0.8 + laju * 0.4);
        return { off: nama === 'wader' ? -4 + grup * 1.6 + Math.random() * 0.9 : Math.random() * 8 - 4, v: laju * arah, ph: grup * 1.7 + (nama === 'wader' ? (i % 5) * 0.12 : 0), z: -100 + ((grup + 0.5) / (nama === 'wader' ? 4 : n)) * 200 + (nama === 'wader' ? Math.random() * 1.6 : 0), dy: Math.random() * 0.05, lompat: false };
      });
      this.jenis.push({ k, ekor });
    }
  }
  update(dt: number, t: number, p: Player) {
    const { o } = this;
    this.jenis.forEach(({ k, ekor }, j) => ekor.forEach((f, i) => {
      f.z += f.v * dt; if (Math.abs(f.z) > 108) f.z = -Math.sign(f.z) * 107;
      // sesekali nila dan mas melompat; badannya mengikuti lengkung lompatannya
      const fase = t * 0.7 + f.ph * 2, lompat = j < 2 ? Math.max(0, Math.sin(fase) - 0.96) * 14 : 0, miring = lompat ? -Math.cos(fase) * 3 : 0, belok = Math.cos(t * 0.6 + f.ph) * 0.3;
      o.position.set(riverX(f.z) + f.off + Math.sin(t * 0.6 + f.ph) * 0.5, RIVER_WATER - 0.13 - f.dy + lompat, f.z);
      if (f.lompat && !lompat && o.position.distanceToSquared(p.pos) < 200) hewan('plung', o.position, 0.5, 2.5);
      f.lompat = lompat > 0;
      o.rotation.set(miring, (f.v > 0 ? 0 : Math.PI) + belok * Math.sign(f.v), 0, 'YXZ'); o.updateMatrix(); k.taruh(i, o.matrix);
    }));
  }
}

const jarak2 = (a: P2, b: P2) => Math.hypot(a.x - b.x, a.z - b.z);
/** Ayam mendatangi jagung sejauh ini (meter). */
const DATANG = 16;
/** Jarak terdekat badan ayam ke badan Farel atau ke garis tengah sepedanya (m). */
const RUANG_AYAM = 0.5, AY = new THREE.Vector3();
/** Kecepatan Farel dari perpindahannya, supaya sama saja saat berlari, bersepeda, atau dibawa adegan. Lompatan tempat tidak dihitung. */
class Datangnya {
  x = 0; z = 0; private px = NaN; private pz = NaN;
  catat(p: Player, dt: number) { const x = (p.pos.x - this.px) / Math.max(dt, 1e-3), z = (p.pos.z - this.pz) / Math.max(dt, 1e-3), sah = Math.hypot(x, z) < 20; this.x = sah ? x : 0; this.z = sah ? z : 0; this.px = p.pos.x; this.pz = p.pos.z; }
}
const UJI = { x: 0, z: 0 };
/** Hewan yang lari tidak masuk ke aspal jalan raya, dan tidak terjun ke selokan, sawah, atau kali. */
const terlarang = (q: P2, x: number, z: number) => (permukaan(x, z) === 'aspal' && permukaan(q.x, q.z) !== 'aspal') || walkHeight(x, z) < walkHeight(q.x, q.z) - 0.2;
/** Satu meter lebih ke arah ini lapang: tidak ada tembok, pagar, jalan raya, atau selokan. */
function lapang(q: P2, arah: number) {
  for (const r of [0.6, 1.2]) { const x = q.x + Math.sin(arah) * r, z = q.z + Math.cos(arah) * r; UJI.x = x; UJI.z = z; resolveCircle(UJI, 0.2); if (Math.hypot(UJI.x - x, UJI.z - z) > 0.06 || terlarang(q, x, z)) return false; }
  return true;
}
/** Arah menyingkir yang lapang: sisi terdekat, sisi sebaliknya, lalu lurus menjauh. */
const arahLapang = (q: P2, s: Datang) => (lapang(q, s.arah) ? s.arah : lapang(q, s.balik) ? s.balik : s.lurus);
type KeadaanAyam = 'bebas' | 'digendong' | 'pulang';
interface Ayam { c: Critter; g: THREE.Group; dir: number; t: number; hx: number; hz: number; /** Kandang aslinya. `hx`/`hz` boleh dipindah sementara oleh pekerjaan ayam hilang. */ ax: number; az: number; peck: number; jago: boolean; bunyi: number; kabur: number; w: number; patuk: number; k: KeadaanAyam; rute: P2[]; i: number; macet: number; /** Dipanggil jagung: pulangnya berlari. */ buru?: boolean; /** Sisa waktu menyingkir dari lintasan Farel (detik), arah dan lajunya, dan lama sejak terakhir ribut. */ sisih: number; ke: number; lajuS: number; ribut: number }
export class Chickens {
  private list: Ayam[] = []; private q = { jarak: 0, laju: 0, depan: 0, menunduk: false, lapar: false }; private datang = new Datangnya();
  /** Titik ini sedang terlihat pemain. Diisi game.ts: ayam yang tersesat hanya dipindahkan di luar pandangan. */ terlihat: (q: P2) => boolean = () => true;
  constructor(scene: THREE.Scene, spots: [number, number][]) {
    for (const [hx, hz] of spots) for (let i = 0; i < PER_TEMPAT; i++) {
      const c = new Critter(i ? 'babon' : 'jago'), g = c.root;
      g.position.set(hx + i, 0, hz); scene.add(g); this.list.push({ c, g, dir: i * 3, t: 0, hx, hz, ax: hx, az: hz, peck: 0, jago: !i, bunyi: 3 + Math.random() * 20, kabur: 0, w: 0, patuk: Math.random() * 2, k: 'bebas', rute: [], i: 0, macet: 0, sisih: 0, ke: 0, lajuS: 0, ribut: 99 });
    }
  }
  /** Letak semua ayam yang di tanah. */ get letak() { return this.list.filter((c) => c.k !== 'digendong').map((c) => c.g.position); }
  get jumlah() { return this.list.length; }
  /** Jagung di tanah: ayam di sekitarnya mendatangi dan tidak takut lagi. */
  umpan: P2 | null = null;
  /** Ada ayam yang cukup dekat untuk mendatangi jagung di titik ini. */
  dekat(u: P2) { return this.list.some((c) => c.k !== 'digendong' && Math.hypot(c.g.position.x - u.x, c.g.position.z - u.z) < DATANG); }
  /** Dua ayam kandang terdekat pasti datang ke `u`. Dipanggil tiap frame selama jagungnya ada. Yang jauh muncul dari luar pandangan, atau berlari lewat jalan kalau sedang terlihat. */
  undang(u: P2) {
    const l = (c: Ayam) => Math.hypot(c.ax - u.x, c.az - u.z), jauh = (q: P2) => Math.hypot(q.x - u.x, q.z - u.z);
    for (const c of this.list.filter((q) => q.k !== 'digendong').sort((a, b) => l(a) - l(b)).slice(0, PER_TEMPAT)) {
      const q = c.g.position; c.kabur = c.w = 0; if (jauh(q) < DATANG * 0.6 && c.macet < 4 && c.k === 'bebas') continue; if (this.terlihat(q)) { if (c.k === 'bebas' && jauh(q) >= DATANG * 0.6) this.pulangkan(c); c.buru = true; continue; }
      cari: for (const r of [7, 8.5, 10, 12]) for (let i = 0; i < 16; i++) {
        const a = i * 0.3927, t = { x: u.x + Math.cos(a) * r, z: u.z + Math.sin(a) * r }; if (this.terlihat(t) || this.list.some((o) => o !== c && jarak2(o.g.position, t) < 0.5)) continue;
        // jalannya ke jagung harus lapang, supaya tidak tertahan pagar
        let lapang = true; for (let k = 0; k <= r / 0.3 && lapang; k++) { const e = (k * 0.3) / r, g = { x: t.x + (u.x - t.x) * e, z: t.z + (u.z - t.z) * e }, h = { ...g }; resolveCircle(h, 0.2); lapang = jarak2(g, h) < 0.05; }
        if (lapang) { q.set(t.x, walkHeight(t.x, t.z), t.z); c.k = 'bebas'; c.macet = 0; break cari; }
      }
    }
  }

  // ---------- menangkap dan menggendong ----------
  private lapar(c: Ayam) { const u = this.umpan; return !!u && c.k !== 'digendong' && jarak2(c.g.position, u) < (c.k === 'pulang' ? 5 : DATANG); }
  private menunduk(c: Ayam) { return c.k !== 'digendong' && c.patuk < PATUK && c.kabur <= 0; }
  /** Ayam yang bisa disambar dari tempat Farel berdiri, atau -1. */
  calon(p: P2) { let n = -1, d = JANGKAU_AYAM; this.list.forEach((c, i) => { const l = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z); if (c.k !== 'digendong' && c.kabur <= 0 && l < d) { d = l; n = i; } }); return n; }
  di(i: number) { return this.list[i].g.position; }
  digendong(i: number) { return this.list[i].k === 'digendong'; }
  jago(i: number) { return this.list[i].jago; }
  kena(i: number, p: P2) { const c = this.list[i]; return kenaTangkap({ jarak: Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z), menunduk: this.menunduk(c), lapar: this.lapar(c) }); }
  kagetkan(i: number) { const c = this.list[i]; c.w = 0.5; c.kabur = LAMA_KABUR; hewan('ayam_ribut', c.g.position, 0.9, 3, c.jago ? 0.85 : 1.05); }
  /** Tidak bergerak selama tangan Farel terulur. */ diamkan(i: number) { const c = this.list[i]; c.patuk = 0; c.w = 0; c.t = 3; }
  gendong(i: number) { const c = this.list[i]; c.k = 'digendong'; c.kabur = c.w = 0; hewan('ayam_ribut', c.g.position, 0.7, 3, c.jago ? 0.85 : 1.05); }
  /** Dipasang tiap frame selama digendong: letak badannya, dan arahnya. */
  pegang(i: number, di: THREE.Vector3, yaw: number, t: number, dt: number) {
    const c = this.list[i], { j } = c.c; c.g.position.copy(di); c.g.rotation.y = yaw; c.c.near(0); const r = Math.max(0, Math.sin(t * 0.9)) ** 6;
    j.badan.set(-0.06 + Math.sin(t * 23) * 0.03 * r); j.kepala.set(Math.sin(t * 1.3) * 0.1, Math.sin(t * 0.7) * 0.5); j.kakiL.set(0.5 + Math.sin(t * 17) * 0.35 * r); j.kakiR.set(0.5 - Math.sin(t * 17) * 0.35 * r);
    if ((c.bunyi -= dt) < 0) { c.bunyi = 4 + Math.random() * 5; hewan(c.jago ? 'jago' : 'babon', di, 0.4, 2.5); }
  }
  /** Ujung paruhnya: letak dan arah barang yang sedang dipatuk. */
  paruh(i: number, v: THREE.Vector3, q: THREE.Quaternion) { const c = this.list[i], b = c.c.j.kepala.bone, y = c.g.rotation.y; b.updateWorldMatrix(true, false); b.getWorldPosition(v); v.x += Math.sin(y) * 0.13; v.z += Math.cos(y) * 0.13; v.y += 0.05; q.copy(c.g.quaternion); }
  /** Diturunkan di mana saja. Kalau jauh dari kandangnya, ia berjalan pulang sendiri. */
  turunkan(i: number, x: number, z: number) { const c = this.list[i], q = c.g.position; q.set(x, walkHeight(x, z), z); resolveCircle(q, 0.2); c.k = 'bebas'; c.t = 1.5; c.w = 0; c.patuk = PATUK; this.pulangkan(c); }
  private pulangkan(c: Ayam) { const q = c.g.position, h = { x: c.hx, z: c.hz }; if (!jauhDariRumah(q, h)) return; c.k = 'pulang'; c.rute = rutePindah({ x: q.x, z: q.z }, h, (p) => resolveCircle(p, 0.25)); c.i = 0; c.macet = 0; }
  /** Untuk pekerjaan ayam hilang: satu ekor tinggal di `di` sampai dikembalikan dengan null. false = sedang terlihat, coba lagi nanti. */
  titipkan(i: number, di: P2 | null, langsung = false): boolean {
    const c = this.list[i], h = di ?? { x: c.ax, z: c.az }; c.hx = h.x; c.hz = h.z; if (c.k === 'digendong') return true;
    if (!jauhDariRumah(c.g.position, h)) return true; if (!langsung) { if (c.k === 'bebas') this.pulangkan(c); return true; }
    if (this.terlihat(c.g.position) || this.terlihat(h)) return false; this.pindah(c); return true;
  }
  private pindah(c: Ayam) { c.g.position.set(c.hx, walkHeight(c.hx, c.hz), c.hz); resolveCircle(c.g.position, 0.2); c.k = 'bebas'; c.w = c.kabur = 0; }
  /** Ayam yang rumahnya paling dekat dengan titik ini. */
  terdekat(u: P2) { let n = 0, d = Infinity; this.list.forEach((c, i) => { const l = Math.hypot(c.ax - u.x, c.az - u.z) + (c.jago ? 0.5 : 0); if (c.k !== 'digendong' && l < d) { d = l; n = i; } }); return n; }

  update(dt: number, p: Player, t: number, jam: number) {
    const f = this.datang; f.catat(p, dt);
    for (const [n, c] of this.list.entries()) {
      if (c.k === 'digendong') continue;
      const q = c.g.position, dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz); let v = 0;
      const u = this.umpan, lapar = this.lapar(c), w = this.q; c.bunyi -= dt; c.kabur -= dt; c.sisih -= dt; c.ribut += dt; if ((c.patuk += dt) > PATUK + TENGOK) c.patuk = 0;
      w.jarak = d; w.laju = p.speed; w.depan = -(Math.sin(c.dir) * dx + Math.cos(c.dir) * dz) / (d || 1); w.menunduk = this.menunduk(c); w.lapar = lapar;
      // yang baru saja menyingkir sudah cukup menjauh: tidak kabur lagi hanya karena Farel lewat di sampingnya
      if (c.kabur <= 0) { c.w = curiga(c.w, dt, w); if (c.sisih > -1.5) c.w = Math.min(c.w, 0.9); if (c.w >= 1) { c.w = 0.5; c.kabur = LAMA_KABUR; /* yang diintai pelan-pelan selalu ribut, yang dilewati sambil lari hanya sesekali */ if (p.speed <= LAJU_KAGET || ributKah(d, c.ribut, Math.random())) { c.ribut = 0; hewan('ayam_ribut', q, 0.8, 3, c.jago ? 0.85 : 1.05); } c.bunyi = Math.max(c.bunyi, 6); } }
      // Farel berlari atau bersepeda ke sini: menyingkir ke samping sebelum ia sampai. Yang sedang makan jagung atau dipanggil tidak peduli
      const s = lapar || c.buru ? null : menyingkir(dx, dz, f.x, f.z, n % 2 ? 1 : -1);
      if (s) { if (c.sisih <= 0) { c.ke = arahLapang(q, s); if (ributKah(d, c.ribut, Math.random())) { c.ribut = 0; hewan('ayam_ribut', q, 0.55 + 0.25 * s.genting, 3, c.jago ? 0.85 : 1.05); c.bunyi = Math.max(c.bunyi, 6); } } else if (!lapang(q, c.ke)) c.ke = arahLapang(q, s); c.sisih = SISA_SISIH; c.lajuS = Math.max(c.lajuS, lajuSisih(s.genting)); }
      else if (c.sisih <= 0) c.lajuS = 0;
      if (c.bunyi < 0) {
        // jago berkokok jauh lebih sering di pagi hari
        c.bunyi = c.jago ? (jam > 5 && jam < 9 ? 14 + Math.random() * 22 : 50 + Math.random() * 60) : 7 + Math.random() * 15;
        if (d < (c.jago ? 110 : 25)) hewan(c.jago ? 'jago' : 'babon', q, c.jago ? 0.9 : 0.45, c.jago ? 9 : 2.5);
      }
      if (c.sisih > 0) { c.dir = c.ke + Math.sin(t * 5 + n) * 0.12; v = c.lajuS; c.t = 2.2; /* sesudahnya berdiri dulu, baru berjalan lagi */ }
      else if (c.kabur > 0) { if (d < 4) c.dir = Math.atan2(dx, dz) + Math.sin(t * 5 + n) * 0.4; /* di tepi jalan raya atau selokan ia berbelok menyusur tepinya */ if (terlarang(q, q.x + Math.sin(c.dir) * 0.5, q.z + Math.cos(c.dir) * 0.5)) c.dir += lapang(q, c.dir + 1.3) ? 1.3 : -1.3; v = LAJU_KABUR; c.t = 1; }
      else if (lapar) { const a = n * 2.4, ux = u!.x + Math.cos(a) * 0.55 - q.x, uz = u!.z + Math.sin(a) * 0.55 - q.z; if (Math.hypot(ux, uz) > 0.25) { c.dir = Math.atan2(ux, uz); v = 2.8; c.macet += dt; } else { c.dir = a + Math.PI; c.macet = 0; if (c.k === 'pulang') c.k = 'bebas'; } }
      // yang sedang berjalan pulang menunggu Farel lewat dulu, tidak langsung kembali ke lintasannya
      else if (c.k === 'pulang') v = c.sisih > -1.2 ? 0 : this.berjalanPulang(c, dt, d);
      // selama diintai ia hanya mematuk dan menengok di tempat
      else if (d < CURIGA && p.speed < LAJU_KAGET && c.w > 0) c.t = Math.max(c.t, 1.3);
      else { c.t -= dt; if (c.t < 0) { c.t = 2 + Math.random() * 3; c.dir = Math.hypot(q.x - c.hx, q.z - c.hz) > 4 ? Math.atan2(c.hx - q.x, c.hz - q.z) : Math.random() * 6.28; if (jauhDariRumah(q, { x: c.hx, z: c.hz })) this.pulangkan(c); } if (c.t < 1.2) v = 0.6; }
      const nx = q.x + Math.sin(c.dir) * v * dt, nz = q.z + Math.cos(c.dir) * v * dt; if ((c.k === 'pulang' && c.sisih <= 0) || ((walkHeight(nx, nz) > -0.45 || walkHeight(q.x, q.z) <= -0.45) && !(v > 2 && terlarang(q, nx, nz)))) { q.x = nx; q.z = nz; } else c.dir += 2; // tidak masuk kali, dan yang lari tidak masuk jalan raya atau selokan
      resolveCircle(q, 0.2); this.beriJalan(c, p);
      c.g.rotation.y += wrap(c.dir - c.g.rotation.y) * Math.min(1, dt * 9); q.y = walkHeight(q.x, q.z) + (v > 2 ? Math.abs(Math.sin(t * 18)) * 0.13 : 0);
      if (!c.c.near(d)) continue;
      // mematuk saat diam, mengangguk saat berjalan. Selama diintai, kepalanya yang terangkat berarti ia sedang waspada
      const intai = d < CURIGA + 1 && !lapar, want = v ? 0 : intai ? (w.menunduk ? 0.72 + 0.28 * Math.sin(t * 13) : 0) : Math.max(0, Math.sin(t * 5 + c.hx + c.g.id)); c.peck += (want - c.peck) * Math.min(1, dt * 14);
      const step = Math.sin(t * (v > 2 ? 26 : 9) + c.hx) * (v ? (v > 2 ? 0.8 : 0.45) : 0), tengok = intai && !v && !w.menunduk ? Math.sin(t * 6) * 0.45 : 0;
      c.c.j.badan.set(c.peck * 0.42 + (v > 2 ? 0.12 : 0)); c.c.j.kepala.set(c.peck * 1.15 + (v ? Math.sin(t * 18 + c.hx) * 0.1 : 0) - (tengok ? 0.15 : 0), tengok);
      c.c.j.kakiL.set(step - c.peck * 0.42); c.c.j.kakiR.set(-step - c.peck * 0.42);
    }
  }
  /** Farel dan ayam tidak pernah menempati tempat yang sama. Ayamnya yang menyingkir; kalau di belakangnya tembok, Farel tertahan selagi ia menyelinap ke samping. */
  private beriJalan(c: Ayam, p: Player) {
    const q = c.g.position; if (Math.abs(q.y - p.pos.y) > 0.9) return; const s = Math.sin(p.yaw), k = Math.cos(p.yaw), l = p.riding ? Math.max(-0.8, Math.min(0.8, (q.x - p.pos.x) * s + (q.z - p.pos.z) * k)) : 0, x = p.pos.x + s * l, z = p.pos.z + k * l, d = Math.hypot(q.x - x, q.z - z); if (d >= RUANG_AYAM) return;
    const a = d > 0.02 ? Math.atan2(q.x - x, q.z - z) : p.yaw + 1.2; let muat = false; for (const b of [0, 0.35, -0.35, 0.7, -0.7]) { AY.set(x + Math.sin(a + b) * RUANG_AYAM, q.y, z + Math.cos(a + b) * RUANG_AYAM); resolveCircle(AY, 0.2); if ((muat = Math.hypot(AY.x - x, AY.z - z) > RUANG_AYAM * 0.93 && Math.hypot(AY.x - q.x, AY.z - q.z) < 0.3)) break; }
    if (muat) { q.x = AY.x; q.z = AY.z; c.dir = Math.atan2(q.x - x, q.z - z); c.t = Math.max(c.t, 1.4); return; }
    c.dir = a + (c.i % 2 ? -1.5 : 1.5); c.t = Math.max(c.t, 1.4); if (p.kendali) return; const mundur = RUANG_AYAM - d; AY.set(p.pos.x - Math.sin(a) * mundur, p.pos.y, p.pos.z - Math.cos(a) * mundur); resolveCircle(AY, 0.22); p.pos.x = AY.x; p.pos.z = AY.z;
  }
  /** Satu langkah di rute pulangnya. Yang tersangkut atau jauh dari pemain langsung sampai, asal tidak terlihat. */
  private berjalanPulang(c: Ayam, dt: number, d: number): number {
    const q = c.g.position, h = { x: c.hx, z: c.hz }; if (!jauhDariRumah(q, h)) { c.k = 'bebas'; c.buru = false; c.macet = 0; return 0; }
    c.macet += dt; if ((d > 40 || c.macet > 6) && !this.terlihat(q) && !this.terlihat(h)) { this.pindah(c); return 0; }
    let r = c.rute[c.i]; while (r && Math.hypot(r.x - q.x, r.z - q.z) < 0.5) { r = c.rute[++c.i]; c.macet = 0; } if (r && c.macet > 6) { c.i++; c.macet = 3; }
    r ??= h; c.dir = Math.atan2(r.x - q.x, r.z - q.z); return c.buru ? 3.4 : 1.7;
  }
}

/** Kucing kampung: duduk, jalan-jalan pendek, dan kabur kalau didekati sambil lari. */
export class Cats {
  private list: { c: Critter; g: THREE.Group; dir: number; t: number; hx: number; hz: number; sit: number; walk: number; phase: number; bunyi: number; kaget: number; minggir?: boolean; /** Sisa waktu menyingkir dari lintasan Farel (detik), dan arahnya. */ sisih: number; ke: number; /** Mendekam tidur, dan kepalanya rebah (0..1). */ tidur: number; lelap: number }[] = []; private datang = new Datangnya();
  constructor(scene: THREE.Scene, spots: [number, number][]) {
    spots.forEach(([hx, hz], i) => {
      const c = new Critter('kucing'), g = c.root; g.position.set(hx, 0, hz); scene.add(g);
      this.list.push({ c, g, dir: i * 2, t: 4 + i * 3, hx, hz, sit: 1, walk: 0, phase: 0, bunyi: 4, kaget: 0, sisih: 0, ke: 0, tidur: 0, lelap: 0 });
    });
  }
  /** Letak semua kucing. */ get letak() { return this.list.map((c) => c.g.position); }
  /** `jam` = jam game: siang dan malam kucingnya pulang ke tempatnya lalu tidur. */
  update(dt: number, p: Player, t: number, jam = 8) {
    const f = this.datang, ngantuk = kucingTidur(jam); f.catat(p, dt);
    for (const c of this.list) {
      const q = c.g.position, dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz), scared = d < 2.6 && p.speed > 4.6; let v = 0;
      // Farel terlalu dekat: kucingnya menyingkir dulu, tidak tertembus kakinya
      c.minggir = !scared && d < (c.minggir ? 1.05 : 0.78); if (c.minggir) { c.dir = Math.atan2(dx, dz); c.t = Math.max(c.t, 3); }
      // Farel berlari atau bersepeda ke sini: kucingnya melompat ke samping lebih dulu, tanpa menggeram
      const s = scared ? null : menyingkir(dx, dz, f.x, f.z, 1, 6); c.sisih -= dt; if (s) { if (c.sisih <= 0 || !lapang(q, c.ke)) c.ke = arahLapang(q, s); c.sisih = SISA_SISIH; c.minggir = false; }
      c.kaget -= dt; if (d < 8) c.bunyi -= dt;
      if (scared) { if (c.kaget < 0) { hewan('kucing_geram', q, 0.7, 2.5); c.bunyi = 12; } c.kaget = 5; c.dir = Math.atan2(dx, dz); c.t = 0.9; }
      else if (c.bunyi < 0) { c.bunyi = 9 + Math.random() * 16; hewan('kucing', q, 0.6, 2.5); }
      c.t -= dt; const rumah = Math.hypot(q.x - c.hx, q.z - c.hz), pulas = ngantuk && rumah < 0.7 && !scared && !c.minggir && c.sisih <= 0 && c.kaget <= 0;
      if (pulas) c.t = Math.max(c.t, 2.5); /* tidak jalan-jalan dulu */ else if (ngantuk && rumah >= 0.7 && c.t >= 2 && c.kaget <= 0) { c.t = 1.9; c.dir = Math.atan2(c.hx - q.x, c.hz - q.z); } // waktunya tidur: pulang
      if (c.t < 0) { c.t = 7 + Math.random() * 6; c.dir = rumah > 2.5 ? Math.atan2(c.hx - q.x, c.hz - q.z) : Math.random() * 6.28; }
      if (scared) v = d < 1.2 ? Math.max(4, p.speed + 0.8) : 4; /* tidak pernah terkejar lalu tertembus */ else if (c.sisih > 0) { c.dir = c.ke; c.t = 0.9; v = 3.6; } else if (c.minggir) v = Math.max(1.3, p.speed + 0.4); else if (c.t < 2) v = 0.7;
      const nx = q.x + Math.sin(c.dir) * v * dt, nz = q.z + Math.cos(c.dir) * v * dt; if (!(c.sisih > 0 && !scared && terlarang(q, nx, nz))) { q.x = nx; q.z = nz; }
      resolveCircle(q, 0.2); q.y = walkHeight(q.x, q.z);
      const tidur = pulas && !v, watch = !v && d < (tidur ? KUCING_SADAR : 3) ? wrap(Math.atan2(-dx, -dz) - c.g.rotation.y) : 0;
      if (Math.abs(watch) > 1.1 && !tidur) c.dir = Math.atan2(-dx, -dz); // yang tidur cukup menoleh, badannya tetap mendekam
      c.g.rotation.y += wrap(c.dir - c.g.rotation.y) * Math.min(1, dt * 6);
      if (!c.c.near(d)) continue;
      const ease = (a: number, b: number) => a + (b - a) * Math.min(1, dt * 6); c.sit = ease(c.sit, v ? 0 : 1); c.walk = ease(c.walk, v ? 1 : 0); c.phase += dt * (6 + v * 5);
      const pelan = Math.min(1, dt * 2.2); c.tidur += ((tidur ? 1 : 0) - c.tidur) * (tidur ? pelan : Math.min(1, dt * 7)); c.lelap += ((tidur && !watch ? 1 : 0) - c.lelap) * (watch ? Math.min(1, dt * 5) : pelan);
      c.c.cat(c.sit, c.walk, c.phase, t, Math.max(-0.9, Math.min(0.9, watch)), c.tidur, c.lelap);
    }
  }
}
