import * as THREE from 'three';
import { wrap, type Player } from '../actors/player';
import { MELATI, RIVER_WATER, SELOKAN, diSelokan, padaJalan, riverX, walkHeight, type P2 } from '../world/layout';
import { dekatDi } from '../world/jalur.ts';
import { resolveCircle } from '../world/collision';
import { Critter } from '../actors/critter';
import { GERAK_IKAN, GERAK_YUYU, bentukIkan, bentukYuyu, type JenisIkan } from '../actors/satwa';
import { Kawanan, bahanGerak, waktu } from '../core/rakit';
import { hewan } from '../core/audio';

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

/** Ayam mendatangi jagung sejauh ini dari rumahnya (meter). */
const DATANG = 16;
export class Chickens {
  private list: { c: Critter; g: THREE.Group; dir: number; t: number; hx: number; hz: number; peck: number; jago: boolean; bunyi: number; kaget: number }[] = [];
  constructor(scene: THREE.Scene, spots: [number, number][]) {
    for (const [hx, hz] of spots) for (let i = 0; i < 2; i++) {
      const c = new Critter(i ? 'babon' : 'jago'), g = c.root;
      g.position.set(hx + i, 0, hz); scene.add(g); this.list.push({ c, g, dir: i * 3, t: 0, hx, hz, peck: 0, jago: !i, bunyi: 3 + Math.random() * 20, kaget: 0 });
    }
  }
  /** Letak semua ayam. */ get letak() { return this.list.map((c) => c.g.position); }
  /** Jagung di tanah: ayam di sekitarnya mendatangi dan tidak takut lagi. */
  umpan: P2 | null = null;
  /** Ada ayam yang rumahnya cukup dekat untuk mendatangi jagung di titik ini. */
  dekat(u: P2) { return this.list.some((c) => Math.hypot(c.hx - u.x, c.hz - u.z) < DATANG); }
  update(dt: number, p: Player, t: number, jam: number) {
    for (const [n, c] of this.list.entries()) {
      const q = c.g.position, dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz); let v = 0;
      const u = this.umpan, lapar = !!u && Math.hypot(c.hx - u.x, c.hz - u.z) < DATANG; if (lapar) c.kaget = 5;
      c.bunyi -= dt; c.kaget -= dt;
      if (!lapar && d < 1.9 && c.kaget < 0) { hewan('ayam_ribut', q, 0.8, 3, c.jago ? 0.85 : 1.05); c.bunyi = Math.max(c.bunyi, 6); }
      if (d < 1.9) c.kaget = 5;
      if (c.bunyi < 0) {
        // jago berkokok jauh lebih sering di pagi hari
        c.bunyi = c.jago ? (jam > 5 && jam < 9 ? 14 + Math.random() * 22 : 50 + Math.random() * 60) : 7 + Math.random() * 15;
        if (d < (c.jago ? 110 : 25)) hewan(c.jago ? 'jago' : 'babon', q, c.jago ? 0.9 : 0.45, c.jago ? 9 : 2.5);
      }
      if (lapar) { const a = n * 2.4, ux = u.x + Math.cos(a) * 0.55 - q.x, uz = u.z + Math.sin(a) * 0.55 - q.z; if (Math.hypot(ux, uz) > 0.25) { c.dir = Math.atan2(ux, uz); v = 2.8; } else c.dir = a + Math.PI; }
      else if (d < 1.9) { c.dir = Math.atan2(dx, dz); v = 3.4; c.t = 1; }
      else { c.t -= dt; if (c.t < 0) { c.t = 2 + Math.random() * 3; c.dir = Math.hypot(q.x - c.hx, q.z - c.hz) > 4 ? Math.atan2(c.hx - q.x, c.hz - q.z) : Math.random() * 6.28; } if (c.t < 1.2) v = 0.6; }
      q.x += Math.sin(c.dir) * v * dt; q.z += Math.cos(c.dir) * v * dt; resolveCircle(q, 0.2);
      c.g.rotation.y += wrap(c.dir - c.g.rotation.y) * Math.min(1, dt * 9); q.y = walkHeight(q.x, q.z) + (v > 2 ? Math.abs(Math.sin(t * 18)) * 0.13 : 0);
      if (!c.c.near(d)) continue;
      // mematuk saat diam, mengangguk saat berjalan
      const want = v ? 0 : Math.max(0, Math.sin(t * 5 + c.hx + c.g.id)); c.peck += (want - c.peck) * Math.min(1, dt * 14);
      const step = Math.sin(t * (v > 2 ? 26 : 9) + c.hx) * (v ? (v > 2 ? 0.8 : 0.45) : 0);
      c.c.j.badan.set(c.peck * 0.42 + (v > 2 ? 0.12 : 0)); c.c.j.kepala.set(c.peck * 1.15 + (v ? Math.sin(t * 18 + c.hx) * 0.1 : 0));
      c.c.j.kakiL.set(step - c.peck * 0.42); c.c.j.kakiR.set(-step - c.peck * 0.42);
    }
  }
}

/** Kucing kampung: duduk, jalan-jalan pendek, dan kabur kalau didekati sambil lari. */
export class Cats {
  private list: { c: Critter; g: THREE.Group; dir: number; t: number; hx: number; hz: number; sit: number; walk: number; phase: number; bunyi: number; kaget: number }[] = [];
  constructor(scene: THREE.Scene, spots: [number, number][]) {
    spots.forEach(([hx, hz], i) => {
      const c = new Critter('kucing'), g = c.root; g.position.set(hx, 0, hz); scene.add(g);
      this.list.push({ c, g, dir: i * 2, t: 4 + i * 3, hx, hz, sit: 1, walk: 0, phase: 0, bunyi: 4, kaget: 0 });
    });
  }
  /** Letak semua kucing. */ get letak() { return this.list.map((c) => c.g.position); }
  update(dt: number, p: Player, t: number) {
    for (const c of this.list) {
      const q = c.g.position, dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz), scared = d < 2.6 && p.speed > 4.6; let v = 0;
      c.kaget -= dt; if (d < 8) c.bunyi -= dt;
      if (scared) { if (c.kaget < 0) { hewan('kucing_geram', q, 0.7, 2.5); c.bunyi = 12; } c.kaget = 5; c.dir = Math.atan2(dx, dz); c.t = 0.9; }
      else if (c.bunyi < 0) { c.bunyi = 9 + Math.random() * 16; hewan('kucing', q, 0.6, 2.5); }
      c.t -= dt;
      if (c.t < 0) { c.t = 7 + Math.random() * 6; c.dir = Math.hypot(q.x - c.hx, q.z - c.hz) > 2.5 ? Math.atan2(c.hx - q.x, c.hz - q.z) : Math.random() * 6.28; }
      if (scared) v = 4; else if (c.t < 2) v = 0.7;
      q.x += Math.sin(c.dir) * v * dt; q.z += Math.cos(c.dir) * v * dt; resolveCircle(q, 0.2); q.y = walkHeight(q.x, q.z);
      const watch = !v && d < 3 ? wrap(Math.atan2(-dx, -dz) - c.g.rotation.y) : 0;
      if (Math.abs(watch) > 1.1) c.dir = Math.atan2(-dx, -dz);
      c.g.rotation.y += wrap(c.dir - c.g.rotation.y) * Math.min(1, dt * 6);
      if (!c.c.near(d)) continue;
      const ease = (a: number, b: number) => a + (b - a) * Math.min(1, dt * 6); c.sit = ease(c.sit, v ? 0 : 1); c.walk = ease(c.walk, v ? 1 : 0); c.phase += dt * (6 + v * 5);
      c.c.cat(c.sit, c.walk, c.phase, t, Math.max(-0.9, Math.min(0.9, watch)));
    }
  }
}
