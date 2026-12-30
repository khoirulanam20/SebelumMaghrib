import * as THREE from 'three';
import type { Pose } from './character';
import { Kid } from './kid';
import { makeBike } from './vehicles';
import { BOUNDS, PLACES, permukaan, walkHeight } from '../world/layout';
import { resolveCircle } from '../world/collision';
import type { Input } from '../core/input';
import { BunyiSepeda, sfx, LAJU_LARI } from '../core/audio';

export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Player {
  pos = new THREE.Vector3(PLACES.rumah.x, 0, PLACES.rumah.z);
  vel = new THREE.Vector3();
  yaw = 0; speed = 0; riding = false; grounded = true; pose: Pose = 'diam';
  boost = 0;
  char = new Kid();
  bike = makeBike();
  private strideT = 0; private wasDeep = false; private bunyi = new BunyiSepeda(); private jatuh = 0;

  constructor(scene: THREE.Scene) {
    scene.add(this.char.root, this.bike.root);
    this.parkBike(PLACES.sepeda.x, PLACES.sepeda.z, 1.2);
  }
  parkBike(x: number, z: number, yaw: number) {
    this.bike.root.position.set(x, walkHeight(x, z), z); this.bike.root.rotation.set(0, yaw, 0.12);
  }
  toggleBike() {
    this.riding = !this.riding;
    if (this.riding) {
      this.yaw = this.bike.root.rotation.y; this.pos.copy(this.bike.root.position); this.vel.set(0, 0, 0); sfx.bell();
    } else {
      this.parkBike(this.pos.x, this.pos.z, this.yaw);
      this.pos.x += Math.cos(this.yaw) * 0.7; this.pos.z -= Math.sin(this.yaw) * 0.7; this.vel.multiplyScalar(0.2);
      resolveCircle(this.pos, 0.32);
    }
  }
  teleport(x: number, z: number) { this.pos.set(x, walkHeight(x, z), z); this.vel.set(0, 0, 0); }

  update(dt: number, input: Input | null, camYaw: number) {
    const a = input ? input.axis() : { x: 0, y: 0 };
    const h0 = walkHeight(this.pos.x, this.pos.z), wet = h0 < -0.3 && this.pos.y < -0.15;
    const run = !!input?.held('lari');
    let max = this.riding ? (run ? 12 : 8.5) : run ? 6.2 : 3.3;
    if (this.boost > 0) { this.boost -= dt; max *= 1.25; }
    if (wet) max *= this.riding ? 0.25 : h0 < -0.8 ? 0.5 : 0.62;
    const has = a.x !== 0 || a.y !== 0;
    // arah gerak relatif kamera; kamera melihat ke -(sin yaw, cos yaw)
    const dx = -Math.sin(camYaw) * a.y + Math.cos(camYaw) * a.x, dz = -Math.cos(camYaw) * a.y - Math.sin(camYaw) * a.x;
    if (has) {
      const want = Math.atan2(dx, dz), turn = this.riding ? 2.9 : 13;
      const diff = wrap(want - this.yaw);
      this.yaw += Math.max(-turn * dt, Math.min(turn * dt, diff));
      if (this.riding) { max *= 1 - Math.min(0.65, Math.abs(diff) * 0.3); this.bike.root.rotation.z = -Math.max(-0.22, Math.min(0.22, diff * 0.3)); }
    } else if (this.riding) this.bike.root.rotation.z *= 0.9;
    const k = Math.min(1, dt * (this.riding ? (has ? 2.4 : 1.6) : this.grounded ? 12 : 3));
    const tx = has ? (this.riding ? Math.sin(this.yaw) : dx) * max : 0, tz = has ? (this.riding ? Math.cos(this.yaw) : dz) * max : 0;
    this.vel.x += (tx - this.vel.x) * k; this.vel.z += (tz - this.vel.z) * k;
    if (this.grounded && !this.riding && input?.hit('lompat')) { this.vel.y = wet ? 4 : 5.4; this.grounded = false; }
    this.vel.y -= 15 * dt;

    // langkah kecil agar tidak menembus dinding tipis saat ngebut
    const n = Math.ceil((Math.hypot(this.vel.x, this.vel.z) * dt) / 0.2) || 1;
    const bx = this.pos.x, bz = this.pos.z;
    for (let i = 0; i < n; i++) {
      this.pos.x += (this.vel.x * dt) / n; this.pos.z += (this.vel.z * dt) / n;
      resolveCircle(this.pos, this.riding ? 0.45 : 0.32);
    }
    this.pos.x = Math.max(BOUNDS.minX, Math.min(BOUNDS.maxX, this.pos.x)); this.pos.z = Math.max(BOUNDS.minZ, Math.min(BOUNDS.maxZ, this.pos.z));
    this.speed = Math.hypot(this.pos.x - bx, this.pos.z - bz) / Math.max(dt, 1e-4);
    if (this.riding && this.speed < Math.hypot(this.vel.x, this.vel.z) * 0.6) { this.vel.x *= 0.8; this.vel.z *= 0.8; }

    const g = walkHeight(this.pos.x, this.pos.z), diUdara = !this.grounded; if (diUdara) this.jatuh = Math.min(this.jatuh, this.vel.y);
    this.pos.y += this.vel.y * dt;
    if (this.pos.y <= g || (this.grounded && this.vel.y <= 0 && this.pos.y - g < 0.35)) {
      this.pos.y = g < this.pos.y ? g : this.pos.y + (g - this.pos.y) * Math.min(1, dt * 18);
      if (g - this.pos.y > 0.5) this.pos.y = g - 0.5;
      this.vel.y = 0; this.grounded = true;
    } else this.grounded = false;

    if (this.grounded) { if (diUdara && this.jatuh < -2) sfx.langkah(permukaan(this.pos.x, this.pos.z), 6, true); this.jatuh = 0; }
    if (wet && !this.wasDeep) sfx.splash();
    this.wasDeep = wet;
    if (this.grounded && !this.riding && this.speed > 0.6) {
      this.strideT += dt * (3.5 + this.speed * 1.75);
      if (this.strideT > Math.PI) { this.strideT = 0; sfx.langkah(permukaan(this.pos.x, this.pos.z), this.speed); }
    }

    this.bunyi.update(dt, this.riding ? this.speed : 0, has, () => permukaan(this.pos.x, this.pos.z));

    this.pose = this.riding ? 'sepeda' : !this.grounded ? 'udara' : this.speed > 0.4 ? (wet ? 'air' : this.speed > LAJU_LARI ? 'lari' : 'jalan') : 'diam';
    this.sync(dt);
  }
  sync(dt: number) {
    const r = this.char.root;
    r.position.copy(this.pos); r.rotation.y = this.yaw;
    if (this.riding) {
      const b = this.bike.root;
      b.position.copy(this.pos); b.rotation.y = this.yaw; b.rotation.order = 'YXZ'; this.bike.roll(this.speed * dt);
      r.position.y += 0.2; r.position.x -= Math.sin(this.yaw) * 0.2; r.position.z -= Math.cos(this.yaw) * 0.2;
    }
    this.char.update(dt, this.pose, this.speed);
  }
}
