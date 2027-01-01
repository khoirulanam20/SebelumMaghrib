import * as THREE from 'three';
import { model } from '../core/assets';
import { soft } from '../core/materials';
import { Joint } from './rig';
import { buatVersi, pasangVersi } from '../render/versi';

export type CritterName = 'jago' | 'babon' | 'kucing';
let mat: THREE.Material | null = null;
/** Hewan dari hewan.glb: satu mesh berwarna titik dengan beberapa tulang. */
export class Critter {
  root = new THREE.Group(); private body = new THREE.Group(); j: Record<string, Joint> = {}; private mesh!: THREE.SkinnedMesh;
  constructor(name: CritterName) {
    const m = model('hewan', `r_${name}`); this.body.add(m); this.root.add(this.body); this.root.updateMatrixWorld(true);
    m.traverse((n) => {
      if ((n as THREE.Bone).isBone) this.j[n.name.slice(name.length + 1)] = new Joint(n, this.root);
      const s = n as THREE.SkinnedMesh; if (!s.isSkinnedMesh) return;
      s.material = mat ??= soft({ vertexColors: true, shadowSide: THREE.FrontSide }); s.castShadow = s.receiveShadow = true;
      s.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.25, 0), 0.5); this.mesh = s; pasangVersi(s, buatVersi(s.geometry, [[5, 0.003], [16, 0.01], [36, 0.025]], 0.01));
    });
  }
  /** Sembunyikan yang jauh dan hemat bayangan. Mengembalikan false kalau tidak perlu digerakkan. */
  near(d: number) { this.mesh.castShadow = d < 28; return (this.root.visible = d < 70); }

  /** Gerakan kucing. sit dan walk 0 sampai 1, watch = arah menoleh. */
  cat(sit: number, walk: number, phase: number, t: number, watch = 0) {
    const { j } = this, s = Math.sin(phase) * 0.55 * walk, up = sit * 0.49;
    this.body.position.set(0, -0.07 * sit, 0.03 * sit); j.badan.set(-up, 0, 0);
    j.kepala.set(up * 0.92 + Math.sin(t * 1.3) * 0.03, watch * 0.8 + Math.sin(t * 0.5) * 0.12 * sit, 0);
    j.kakiDL.set(s + up * 0.93); j.kakiDR.set(-s + up * 0.93); j.kakiBL.set(-s - sit * 0.78, sit * 0.25); j.kakiBR.set(s - sit * 0.78, -sit * 0.25);
    j.ekor1.set(-sit * 0.86 + Math.sin(t * 1.7) * 0.06, 0, Math.sin(t * 1.1) * 0.16 + sit * 0.5); j.ekor2.set(sit * 0.2, 0, Math.sin(t * 1.1 - 0.8) * 0.28);
  }
}
