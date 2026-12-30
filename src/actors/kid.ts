import * as THREE from 'three';
import { model } from '../core/assets';
import { soft } from '../core/materials';
import type { Pose } from './character';
import { BUDI, drawFace, drawHair, drawPants, drawShirt, paintSleeves, type Mood, type Outfit } from './wardrobe';

const e = new THREE.Euler(), q = new THREE.Quaternion();
/** Tulang dengan sumbu putar mengikuti badan tokoh (x = kiri, y = atas, z = depan), apa pun arah tulang di file. */
class Joint {
  private a: THREE.Quaternion; private b: THREE.Quaternion; readonly rest: THREE.Vector3;
  constructor(readonly bone: THREE.Object3D, top: THREE.Object3D) {
    const inv = top.getWorldQuaternion(new THREE.Quaternion()).invert(), parent = inv.multiply(bone.parent!.getWorldQuaternion(new THREE.Quaternion()));
    this.a = parent.clone().invert(); this.b = parent.multiply(bone.quaternion); this.rest = bone.position.clone();
  }
  set(x: number, y = 0, z = 0) { this.bone.quaternion.copy(this.a).multiply(q.setFromEuler(e.set(x, y, z, 'YXZ'))).multiply(this.b); }
}

/** Tokoh anak berkerangka. Cara pakainya sama dengan `Character`. */
export class Kid {
  root = new THREE.Group();
  /** Ekspresi dasar. `null` = mengikuti gerakan. */
  mood: Mood | null = null;
  private body = new THREE.Group(); private j: Record<string, Joint> = {};
  private faces = new Map<string, THREE.Texture>(); private head!: THREE.MeshToonMaterial; private look = 0;
  private phase = 0; private t = Math.random() * 9; private blend = 0; private lean = 0;

  constructor(private outfit: Outfit = BUDI) {
    const m = model('budi'); this.body.add(m); this.root.add(this.body); this.root.updateMatrixWorld(true);
    const o = outfit, colors: Record<string, THREE.MeshToonMaterialParameters> = {
      // sedikit merah dari dalam supaya sisi gelap kulit tetap hangat
      kepala: { map: this.face('biasa', false), emissive: 0x2a0d05 }, kulit: { color: o.skin, emissive: 0x2a0d05 }, rambut: { map: drawHair(o) }, batok: { color: o.hair },
      sandal: { color: o.sandals }, tas: { color: o.bag ?? 0 },
      kaus: { map: drawShirt(o) }, celana: { map: drawPants(o) },
    };
    m.traverse((n) => {
      if ((n as THREE.Bone).isBone) this.j[n.name] = new Joint(n, this.root);
      const s = n as THREE.SkinnedMesh; if (!s.isSkinnedMesh) return;
      const mat = soft({ vertexColors: true, shadowSide: THREE.FrontSide, ...colors[s.name] });
      s.material = mat; s.castShadow = s.receiveShadow = true; s.frustumCulled = false;
      if (s.name === 'kepala') this.head = mat;
      if (s.name === 'kaus') paintSleeves(mat, o);
      if (s.name === 'tas') s.visible = o.bag !== null;
    });
  }
  private face(mood: Mood, closed: boolean) {
    const k = `${mood}${closed}${this.look}`;
    if (!this.faces.has(k)) this.faces.set(k, drawFace(this.outfit, mood, closed ? 'tutup' : 'buka', this.look));
    return this.faces.get(k)!;
  }

  update(dt: number, pose: Pose, speed = 0) {
    this.t += dt;
    const { j, t } = this, moving = pose === 'jalan' || pose === 'lari' || pose === 'air', bike = pose === 'sepeda';
    const ease = (v: number, to: number, r: number) => v + (to - v) * Math.min(1, dt * r);
    this.blend = ease(this.blend, moving ? 1 : 0, 10); this.lean = ease(this.lean, pose === 'lari' ? 1 : 0, 8);
    this.phase += dt * (bike ? speed * 1.1 : 3.5 + speed * 1.75);
    const run = this.lean, B = this.blend, amp = (0.5 + run * 0.42) * B, s = Math.sin(this.phase), c = Math.cos(this.phase), breathe = Math.sin(t * 2.2);
    this.body.position.y = Math.abs(c) * 0.035 * B * (1 + run); this.body.rotation.x = bike ? 0.1 : run * 0.12 * B;
    j.pinggul.set(0, s * 0.12 * B, s * 0.03 * B);
    j.dada.set(run * 0.08 + breathe * 0.008, -s * 0.24 * B, -s * 0.04 * B);
    j.leher.set(-run * 0.14 - breathe * 0.008 + (bike ? -0.08 : 0), moving ? s * 0.1 : Math.sin(t * 0.6) * 0.18, breathe * 0.012);
    for (const side of [1, -1]) {
      const n = side > 0 ? 'L' : 'R', k = side, a = this.phase + (side > 0 ? 0 : Math.PI);
      const leg = (x: number, knee: number, foot = 0, z = 0) => { j['paha' + n].set(x, 0, z); j['lutut' + n].set(knee); j['kaki' + n].set(foot); };
      const arm = (x: number, z: number, elbow: number, inward = 0) => { j['lengan' + n].set(x, 0, z * side); j['siku' + n].set(elbow, 0, inward * side); };
      const lift = Math.max(0, -c * k);
      leg(s * k * amp - run * 0.12 * B, lift * amp * 1.35 + run * 0.15 * B, -lift * amp * 0.3 + Math.max(0, s * k) * amp * 0.35);
      arm(-s * k * amp * 0.95, -0.05 * B + breathe * 0.012, -0.12 - (0.18 + run * 1.05) * B, -run * 0.25);
      if (bike) { leg(-1.15 + Math.sin(a) * 0.32, 1.25 + Math.cos(a) * 0.3, 0.05, side * 0.06); arm(-1.02, -0.12, -0.3, -0.12); }
      else if (pose === 'udara') { leg(-0.5 * k - 0.15, 0.8, 0.35); arm(-0.35, 1.05, -0.35); }
      else if (pose === 'masak') { arm(-0.85 + Math.sin(t * 7 + k * 1.5) * 0.16, -0.2, -0.75, -0.25); leg(0, 0); }
    }
    if (pose === 'masak') { j.dada.set(0.14); j.leher.set(0.2, 0, 0); }
    // wajah: kedip sebentar, melirik pelan saat diam
    const mood = this.mood ?? (pose === 'lari' || bike ? 'senang' : pose === 'udara' ? 'kaget' : 'biasa');
    const l = pose === 'diam' ? [0, 0, 1, 0, -1][Math.floor(t / 1.7) % 5] : 0; this.look = l;
    const map = this.face(mood, t % 3.4 < 0.12); if (this.head.map !== map) this.head.map = map;
  }
}
