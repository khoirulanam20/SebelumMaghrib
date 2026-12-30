import * as THREE from 'three';
import { part } from '../actors/character';
import { wrap, type Player } from '../actors/player';
import { FIELD, PADDY_FLOOR, PETAK_KEPITING, RIVER_WATER, paddyCell, riverX, walkHeight, type P2 } from '../world/layout';
import { resolveCircle } from '../world/collision';
import { Villager } from '../actors/villager';
import { WARGA } from '../actors/warga';
import { Critter } from '../actors/critter';
import { sfx } from '../core/audio';

export class Ball {
  pos = new THREE.Vector3(FIELD.x, 0.17, FIELD.z); private vel = new THREE.Vector3(); private cool = 0; private rest = 0;
  private mesh: THREE.Group;
  keeper = new Villager(WARGA.kiper);
  private kz = FIELD.z;
  constructor(scene: THREE.Scene, private onGoal: (east: boolean) => void) {
    this.mesh = new THREE.Group();
    part(this.mesh, new THREE.SphereGeometry(0.17, 18, 14), 0xffffff);
    for (const v of [[0, 1, 0], [0, -1, 0], [1, 0.3, 0], [-1, -0.3, 0], [0, 0.3, 1], [0, -0.3, -1]]) {
      const n = new THREE.Vector3(v[0], v[1], v[2]).normalize().multiplyScalar(0.125); part(this.mesh, new THREE.SphereGeometry(0.06, 8, 6), 0x25262a, n.x, n.y, n.z, false);
    }
    scene.add(this.mesh, this.keeper.root);
  }
  reset() { this.pos.set(FIELD.x, 0.17, FIELD.z); this.vel.set(0, 0, 0); this.rest = 0; }
  update(dt: number, p: Player) {
    this.cool -= dt;
    const dx = this.pos.x - p.pos.x, dz = this.pos.z - p.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.62 && this.pos.y - p.pos.y < 0.8 && this.cool <= 0 && p.speed > 0.5) {
      const f = 4.5 + p.speed * 2, nx = Math.sin(p.yaw) * 0.8 + (dx / (d || 1)) * 0.2, nz = Math.cos(p.yaw) * 0.8 + (dz / (d || 1)) * 0.2;
      this.vel.set(nx * f, p.speed > 4 ? 3.2 : 1.2, nz * f); this.cool = 0.35; sfx.kick();
    }
    // kiper cuma menjaga gawang timur
    const kx = FIELD.x + FIELD.hw - 0.9, tz = Math.max(FIELD.z - 2.1, Math.min(FIELD.z + 2.1, this.pos.z)), mv = Math.max(-1.1 * dt, Math.min(1.1 * dt, tz - this.kz));
    this.kz += mv;
    this.keeper.root.position.set(kx, 0, this.kz); this.keeper.root.rotation.y = -Math.PI / 2; this.keeper.detail(Math.hypot(kx - p.pos.x, this.kz - p.pos.z)); this.keeper.update(dt, Math.abs(mv) > 0.004 ? 'jalan' : 'diam', 1.7);
    if (Math.hypot(this.pos.x - kx, this.pos.z - this.kz) < 0.42 && this.pos.y < 1.1 && this.vel.x > 0) { this.vel.x *= -0.5; this.vel.z += (Math.random() - 0.5) * 4; sfx.kick(); }

    const px = this.pos.x;
    this.vel.y -= 13 * dt; this.pos.addScaledVector(this.vel, dt);
    const g = walkHeight(this.pos.x, this.pos.z) + 0.17;
    if (this.pos.y < g) { this.pos.y = g; this.vel.y = Math.abs(this.vel.y) > 1 ? -this.vel.y * 0.55 : 0; const fr = Math.exp(-1.1 * dt); this.vel.x *= fr; this.vel.z *= fr; }
    const bx = this.pos.x, bz = this.pos.z;
    if (resolveCircle(this.pos, 0.17)) { if (Math.abs(this.pos.x - bx) > 1e-4) this.vel.x *= -0.6; if (Math.abs(this.pos.z - bz) > 1e-4) this.vel.z *= -0.6; }
    this.mesh.position.copy(this.pos);
    this.mesh.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), (-this.vel.x * dt) / 0.17); this.mesh.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), (this.vel.z * dt) / 0.17);
    for (const s of [-1, 1]) {
      const gx = FIELD.x + s * FIELD.hw;
      if ((px - gx) * s < 0 && (this.pos.x - gx) * s >= 0 && Math.abs(this.pos.z - FIELD.z) < 2.6 && this.pos.y < 2.2) { this.onGoal(s > 0); this.reset(); return; }
    }
    const out = Math.abs(this.pos.x - FIELD.x) > FIELD.hw + 7 || Math.abs(this.pos.z - FIELD.z) > FIELD.hd + 7;
    this.rest = out ? this.rest + dt : 0;
    if (this.rest > 3) this.reset();
  }
}

interface Crab { g: THREE.Group; i: number; j: number; titik: P2[]; dir: number; t: number; gone: number; legs: THREE.Object3D[] }
export class Crabs {
  list: Crab[] = [];
  constructor(scene: THREE.Scene) {
    // dua kepiting di tiap petak berair tanpa padi
    for (const petak of PETAK_KEPITING) for (let k = 0; k < 2; k++) {
      const g = new THREE.Group(), c = 0xd9552b, gelap = 0xb23f20, terang = 0xee7f4a, legs: THREE.Object3D[] = [];
      // cangkang pipih dengan punggung yang lebih gelap
      const body = part(g, new THREE.SphereGeometry(0.17, 16, 10), c, 0, 0.15, 0); body.scale.set(1.35, 0.5, 0.95);
      const punggung = part(g, new THREE.SphereGeometry(0.16, 14, 8, 0, 6.2832, 0, 1.15), gelap, 0, 0.158, -0.012, false); punggung.scale.set(1.3, 0.5, 0.9);
      for (const s of [-1, 1]) {
        // mata bertangkai
        part(g, new THREE.CylinderGeometry(0.012, 0.015, 0.1, 6), c, s * 0.07, 0.24, 0.13, false); part(g, new THREE.SphereGeometry(0.028, 8, 6), 0x1d1416, s * 0.07, 0.3, 0.13, false);
        // capit: lengan, kepalan, dan dua jari yang sedikit terbuka
        const lengan = part(g, new THREE.CapsuleGeometry(0.03, 0.1, 3, 6), c, s * 0.2, 0.13, 0.13, false); lengan.rotation.set(1.1, 0, -s * 0.9);
        const kepal = part(g, new THREE.SphereGeometry(0.07, 10, 8), terang, s * 0.27, 0.15, 0.22); kepal.scale.set(0.95, 0.8, 1.25);
        for (const q of [-1, 1]) { const jari = part(g, new THREE.ConeGeometry(0.03, 0.12, 6), q > 0 ? terang : 0xf6ead8, s * 0.27, 0.15 + q * 0.035, 0.32, false); jari.rotation.x = Math.PI / 2 - q * 0.28; jari.scale.x = 1.3; }
        // empat kaki beruas di tiap sisi
        for (let q = 0; q < 4; q++) {
          const kaki = new THREE.Group(); kaki.position.set(s * 0.18, 0.13, -0.11 + q * 0.065); kaki.rotation.y = -s * (q - 1.5) * 0.3;
          part(kaki, new THREE.CapsuleGeometry(0.016, 0.1, 3, 6), c, s * 0.06, 0.03, 0, false).rotation.z = -s * 1.1;
          part(kaki, new THREE.CapsuleGeometry(0.012, 0.12, 3, 6), gelap, s * 0.145, -0.03, 0, false).rotation.z = s * 0.35;
          g.add(kaki); legs.push(kaki);
        }
      }
      g.scale.setScalar(1.15); scene.add(g);
      const cr: Crab = { g, i: petak.i, j: petak.j, titik: petak.titik, dir: Math.random() * 6.28, t: 0, gone: 0, legs };
      this.place(cr); this.list.push(cr);
    }
  }
  private place(c: Crab) { const q = c.titik[Math.floor(Math.random() * c.titik.length)]; c.g.position.set(q.x, PADDY_FLOOR + 0.08, q.z); }
  near(p: THREE.Vector3) { return this.list.find((c) => !c.gone && Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z) < 1.25) ?? null; }
  take(c: Crab) { c.gone = 25; c.g.visible = false; }
  update(dt: number, p: Player) {
    for (const c of this.list) {
      if (c.gone > 0) { if ((c.gone -= dt) <= 0) { c.gone = 0; this.place(c); c.g.visible = true; } continue; }
      const q = c.g.position, dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz);
      let v = 0;
      // lari bikin kepiting kabur; jalan pelan bisa mendekat
      if (d < 6 && p.speed > 2.9) { c.dir = Math.atan2(dx, dz); v = 3; } else if (d < 2.2) { c.dir = Math.atan2(dx, dz) + 0.7; v = 0.9; }
      else { c.t -= dt; if (c.t < 0) { c.t = 1 + Math.random() * 3; c.dir = Math.random() * 6.28; } if (c.t < 1) v = 0.6; }
      // tetap di dasar petaknya sendiri; kalau menabrak pematang, ganti arah
      const nx = q.x + Math.sin(c.dir) * v * dt, nz = q.z + Math.cos(c.dir) * v * dt, sel = paddyCell(nx, nz);
      if (sel && sel.i === c.i && sel.j === c.j && sel.depth > 0.85) { q.x = nx; q.z = nz; } else { c.dir += 2 + Math.random() * 2; c.t = 1; }
      c.g.rotation.y = c.dir + Math.PI / 2; // kepiting jalan menyamping
      if (v) c.legs.forEach((l, i) => (l.rotation.x = Math.sin(performance.now() * 0.02 * (0.5 + v) + i * 1.7) * 0.4));
    }
  }
}

export class Fishes {
  private list: { g: THREE.Group; off: number; v: number; ph: number }[] = [];
  constructor(scene: THREE.Scene) {
    for (let i = 0; i < 18; i++) {
      const g = new THREE.Group(), c = [0xf58a3c, 0xd9dde2, 0xf2c640][i % 3];
      part(g, new THREE.SphereGeometry(0.16, 12, 8), c, 0, 0, 0, false).scale.set(0.55, 0.8, 1.6);
      part(g, new THREE.ConeGeometry(0.13, 0.2, 4), c, 0, 0, -0.3, false).rotation.x = Math.PI / 2;
      g.position.z = -100 + i * 11.7; scene.add(g);
      this.list.push({ g, off: Math.random() * 7 - 3.5, v: (0.6 + Math.random()) * (i % 2 ? 1 : -1), ph: i });
    }
  }
  update(dt: number, t: number) {
    for (const f of this.list) {
      const p = f.g.position; p.z += f.v * dt; if (Math.abs(p.z) > 108) p.z = -Math.sign(p.z) * 107;
      p.x = riverX(p.z) + f.off + Math.sin(t + f.ph) * 0.4;
      p.y = RIVER_WATER - 0.12 + Math.max(0, Math.sin(t * 0.7 + f.ph * 2) - 0.96) * 14;
      f.g.rotation.set(0, (f.v > 0 ? 0 : Math.PI) + Math.sin(t * 8 + f.ph) * 0.2, 0);
    }
  }
}

export class Chickens {
  private list: { c: Critter; g: THREE.Group; dir: number; t: number; hx: number; hz: number; peck: number }[] = [];
  constructor(scene: THREE.Scene, spots: [number, number][]) {
    for (const [hx, hz] of spots) for (let i = 0; i < 2; i++) {
      const c = new Critter(i ? 'babon' : 'jago'), g = c.root;
      g.position.set(hx + i, 0, hz); scene.add(g); this.list.push({ c, g, dir: i * 3, t: 0, hx, hz, peck: 0 });
    }
  }
  update(dt: number, p: Player, t: number) {
    for (const c of this.list) {
      const q = c.g.position, dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz); let v = 0;
      if (d < 1.9) { c.dir = Math.atan2(dx, dz); v = 3.4; c.t = 1; }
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
  private list: { c: Critter; g: THREE.Group; dir: number; t: number; hx: number; hz: number; sit: number; walk: number; phase: number }[] = [];
  constructor(scene: THREE.Scene, spots: [number, number][]) {
    spots.forEach(([hx, hz], i) => {
      const c = new Critter('kucing'), g = c.root; g.position.set(hx, 0, hz); scene.add(g);
      this.list.push({ c, g, dir: i * 2, t: 4 + i * 3, hx, hz, sit: 1, walk: 0, phase: 0 });
    });
  }
  update(dt: number, p: Player, t: number) {
    for (const c of this.list) {
      const q = c.g.position, dx = q.x - p.pos.x, dz = q.z - p.pos.z, d = Math.hypot(dx, dz), scared = d < 2.6 && p.speed > 4.6; let v = 0;
      if (scared) { c.dir = Math.atan2(dx, dz); c.t = 0.9; }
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
