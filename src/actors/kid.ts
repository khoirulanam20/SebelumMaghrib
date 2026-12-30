import * as THREE from 'three';
import { model } from '../core/assets';
import { soft } from '../core/materials';
import type { Pose } from './character';
import { bayanganRingan } from '../render/bayangan';
import { Joint, Rig } from './rig';
import { BUDI, drawFace, drawHair, drawPants, drawShirt, paintSleeves, type Mood, type Outfit } from './wardrobe';

/** Tokoh anak berkerangka. Cara pakainya sama dengan `Character`. */
export class Kid extends Rig {
  /** Ekspresi dasar. `null` = mengikuti gerakan. */
  mood: Mood | null = null;
  private faces = new Map<string, THREE.Texture>(); private head!: THREE.MeshToonMaterial; private look = 0;

  constructor(private outfit: Outfit = BUDI) {
    super();
    const m = model('budi'); this.body.add(m); this.root.updateMatrixWorld(true);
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
      s.material = mat; s.castShadow = s.receiveShadow = true; s.frustumCulled = false; bayanganRingan(s, 0.01);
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
    this.move(dt, pose, speed); const { t } = this;
    // wajah: kedip sebentar, melirik pelan saat diam
    const mood = this.mood ?? (pose === 'lari' || pose === 'sepeda' ? 'senang' : pose === 'udara' ? 'kaget' : 'biasa');
    const l = pose === 'diam' ? [0, 0, 1, 0, -1][Math.floor(t / 1.7) % 5] : 0; this.look = l;
    const map = this.face(mood, t % 3.4 < 0.12); if (this.head.map !== map) this.head.map = map;
  }
}
