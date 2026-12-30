import * as THREE from 'three';
import { toon } from '../world/builder';

// KARAKTER SEMENTARA. Semua tampilan lewat `Look`, jadi model asli nanti cukup
// mengganti isi kelas ini tanpa menyentuh logika pemain, NPC, atau quest.
export interface Look {
  skin: number; hair: number; shirt: number; pants: number;
  style: 'pendek' | 'cepak' | 'kuncir' | 'bob' | 'kerudung' | 'topi';
  skirt?: boolean; adult?: boolean;
}
export type Pose = 'diam' | 'jalan' | 'lari' | 'sepeda' | 'udara' | 'air' | 'masak';

const outlineMat = new THREE.MeshBasicMaterial({ color: 0x3a2430, side: THREE.BackSide });
outlineMat.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * 0.013;');
};
const mats = new Map<number, THREE.Material>();
const mat = (c: number) => mats.get(c) ?? mats.set(c, toon({ color: c })).get(c)!;

export function part(parent: THREE.Object3D, geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, outline = true) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z); m.castShadow = true;
  if (outline) m.add(new THREE.Mesh(geo, outlineMat));
  parent.add(m);
  return m;
}
const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 5, 12);
const sph = (r: number, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);

export class Character {
  root = new THREE.Group();
  private body = new THREE.Group();
  private head = new THREE.Group();
  private legs: THREE.Group[] = []; private knees: THREE.Group[] = [];
  private arms: THREE.Group[] = []; private elbows: THREE.Group[] = [];
  private eyes: THREE.Mesh[] = [];
  private phase = 0; private t = Math.random() * 9; private blend = 0;

  constructor(look: Look) {
    const { skin, hair, shirt, pants } = look;
    this.root.add(this.body);
    this.body.add(this.head);
    if (look.adult) { this.root.scale.set(1.28, 1.34, 1.28); this.head.scale.setScalar(0.82); }
    this.head.position.y = 0.86;
    for (const s of [-1, 1]) {
      const leg = new THREE.Group(), knee = new THREE.Group();
      leg.position.set(s * 0.1, 0.45, 0); knee.position.y = -0.2;
      part(leg, cap(0.085, 0.1), pants, 0, -0.08, 0); part(knee, cap(0.062, 0.12), skin, 0, -0.08, 0);
      const foot = part(knee, sph(0.095, 12, 8), 0x3d6fc4, 0, -0.2, 0.045); foot.scale.set(0.85, 0.5, 1.45);
      leg.add(knee); this.body.add(leg); this.legs.push(leg); this.knees.push(knee);
      const arm = new THREE.Group(), elbow = new THREE.Group();
      arm.position.set(s * 0.2, 0.79, 0); elbow.position.y = -0.16;
      part(arm, cap(0.068, 0.08), shirt, 0, -0.05, 0); part(elbow, cap(0.05, 0.12), skin, 0, -0.05, 0); part(elbow, sph(0.064, 12, 8), skin, 0, -0.16, 0);
      arm.add(elbow); this.body.add(arm); this.arms.push(arm); this.elbows.push(elbow);
    }
    const torso = part(this.body, cap(0.17, 0.2), shirt, 0, 0.66, 0); torso.scale.z = 0.82;
    if (look.skirt) part(this.body, new THREE.CylinderGeometry(0.17, 0.3, look.adult ? 0.42 : 0.26, 16), pants, 0, look.adult ? 0.33 : 0.42, 0);
    else { const hip = part(this.body, sph(0.175), pants, 0, 0.48, 0); hip.scale.set(1.02, 0.62, 0.86); }

    const skull = part(this.head, sph(0.27, 26, 20), skin, 0, 0.24, 0); skull.scale.set(1.04, 0.98, 0.98);
    for (const s of [-1, 1]) {
      if (look.style !== 'kerudung') part(this.head, sph(0.06, 10, 8), skin, s * 0.275, 0.2, 0);
      const eye = part(this.head, sph(0.042, 12, 10), 0x2a1c22, s * 0.1, 0.235, 0.247, false); eye.scale.set(0.85, 1.3, 0.5);
      part(eye, sph(0.015, 8, 6), 0xffffff, 0.012, 0.016, 0.036, false); this.eyes.push(eye);
      const brow = part(this.head, cap(0.011, 0.055), hair, s * 0.1, 0.33, 0.243, false); brow.rotation.set(0, 0, Math.PI / 2 - s * 0.14);
      const blush = part(this.head, sph(0.04, 10, 8), 0xf08a78, s * 0.175, 0.155, 0.2, false); blush.scale.set(1, 0.6, 0.35); blush.rotation.y = s * 0.7; blush.castShadow = false;
    }
    part(this.head, sph(0.028, 10, 8), skin, 0, 0.185, 0.272, false);
    const mouth = part(this.head, new THREE.TorusGeometry(0.045, 0.01, 6, 12, Math.PI), 0x8a3440, 0, 0.142, 0.252, false); mouth.rotation.set(-0.25, 0, Math.PI);
    this.hair(look);
  }

  private hair({ style, hair, shirt }: Look) {
    const dome = (r: number, theta: number, c: number, tilt = -0.42) => {
      const m = part(this.head, new THREE.SphereGeometry(r, 26, 14, 0, Math.PI * 2, 0, theta), c, 0, 0.25, -0.012); m.rotation.x = tilt; return m;
    };
    if (style === 'kerudung') {
      dome(0.31, 2.05, shirt, -0.78);
      part(this.head, new THREE.CylinderGeometry(0.2, 0.3, 0.26, 18), shirt, 0, -0.07, -0.02);
      return;
    }
    dome(style === 'cepak' ? 0.284 : 0.3, style === 'cepak' ? 1.3 : 1.5, hair);
    if (style === 'pendek' || style === 'bob' || style === 'kuncir')
      for (let i = -2; i <= 2; i++) { const p = part(this.head, sph(0.075, 10, 8), hair, i * 0.085, 0.4 - Math.abs(i) * 0.014, 0.2 - Math.abs(i) * 0.024); p.scale.set(0.9, 0.95, 0.55); p.rotation.z = i * -0.16; }
    if (style === 'bob') { const m = part(this.head, sph(0.29), hair, 0, 0.14, -0.07); m.scale.set(1.06, 0.85, 0.78); }
    if (style === 'kuncir') for (const s of [-1, 1]) { part(this.head, sph(0.045, 8, 6), 0xf0476a, s * 0.29, 0.34, -0.06); const m = part(this.head, sph(0.1, 12, 10), hair, s * 0.37, 0.24, -0.07); m.scale.set(0.8, 1.45, 0.8); }
    if (style === 'topi') { dome(0.315, 1.42, 0xe8433f, -0.3); const v = part(this.head, new THREE.CylinderGeometry(0.2, 0.2, 0.025, 18), 0xe8433f, 0, 0.35, 0.24); v.scale.z = 0.85; }
  }

  update(dt: number, pose: Pose, speed = 0) {
    this.t += dt;
    const moving = pose === 'jalan' || pose === 'lari' || pose === 'air';
    this.blend += ((moving ? 1 : 0) - this.blend) * Math.min(1, dt * 10);
    this.phase += dt * (pose === 'sepeda' ? speed * 1.1 : 3.5 + speed * 1.75);
    const run = pose === 'lari' ? 1 : 0, amp = (0.55 + run * 0.45) * this.blend, s = Math.sin(this.phase), breathe = Math.sin(this.t * 2.2);
    this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.045 * this.blend * (1 + run) + breathe * 0.004;
    this.body.rotation.set(run * 0.16 * this.blend, 0, s * 0.035 * this.blend);
    this.head.rotation.set(-run * 0.12, moving ? 0 : Math.sin(this.t * 0.6) * 0.16, breathe * 0.015);
    for (let i = 0; i < 2; i++) {
      const k = i ? -1 : 1, side = i ? 1 : -1;
      this.legs[i].rotation.set(s * k * amp, 0, 0);
      this.knees[i].rotation.x = Math.max(0, -Math.cos(this.phase) * k) * amp * 1.35;
      this.arms[i].rotation.set(-s * k * amp * 1.05, 0, side * (0.14 + breathe * 0.02));
      this.elbows[i].rotation.x = -0.18 - run * 1.15 * this.blend;
      if (pose === 'sepeda') {
        const a = this.phase + i * Math.PI;
        this.legs[i].rotation.set(-1.15 + Math.sin(a) * 0.32, 0, side * 0.08); this.knees[i].rotation.x = 1.25 + Math.cos(a) * 0.3;
        this.arms[i].rotation.set(-1.05, 0, side * 0.08); this.elbows[i].rotation.x = -0.2;
      } else if (pose === 'udara') {
        this.legs[i].rotation.x = -0.5 * k; this.knees[i].rotation.x = 0.8; this.arms[i].rotation.set(-0.4, 0, side * 1.7);
      } else if (pose === 'masak') { this.arms[i].rotation.set(-0.9 + Math.sin(this.t * 7 + i * 2) * 0.18, 0, side * -0.1); this.elbows[i].rotation.x = -0.6; }
    }
    if (pose === 'sepeda') this.body.rotation.x = 0.14;
    const blink = this.t % 3.4 < 0.1 ? 0.12 : 1.3;
    for (const e of this.eyes) e.scale.y = blink;
  }
}

export const HERO: Look = { skin: 0xd99a68, hair: 0x2c1d1c, shirt: 0xf2c230, pants: 0x3b5ba5, style: 'pendek' };
