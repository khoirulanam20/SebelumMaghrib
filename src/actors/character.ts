import * as THREE from 'three';
import { toon } from '../world/builder';

export interface Look {
  skin: number; hair: number; shirt: number; pants: number;
  style: 'pendek' | 'cepak' | 'kuncir' | 'bob' | 'kerudung' | 'topi';
  skirt?: boolean; adult?: boolean;
  /** Bagian tambahan dari warga.glb: topi, topi_balik, peci, bando. */
  extras?: { part: string; color: number; second?: number }[];
  /** Motif baju dan rok beserta warnanya. */
  print?: 'bintang' | 'nomor' | 'garis' | 'kotak' | 'bunga' | 'batik'; printColor?: number; skirtPrint?: Look['print']; skirtColor?: number;
  veil?: number; sleeves?: boolean; feet?: number; /** Warna alas kaki kanan kalau berbeda dari kiri. */ feet2?: number; shoes?: boolean; /** Tanpa alas kaki. */ nyeker?: boolean; size?: number;
  face?: { mood?: 'biasa' | 'senang' | 'kaget' | 'kesal'; lash?: boolean; moustache?: boolean; lines?: boolean; smirk?: boolean };
}
export type Pose = 'diam' | 'jalan' | 'lari' | 'sepeda' | 'udara' | 'air' | 'masak' | 'jatuh' | /** Badan mengikuti `Rig.dudukan`, seperti di sepeda. 'main' berwajah senang. */ 'duduk' | 'main';

export const outlineMat = new THREE.MeshBasicMaterial({ color: 0x3a2430, side: THREE.BackSide });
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
