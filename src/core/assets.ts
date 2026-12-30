import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

/** Semua model buatan `tools/blender`. Tambah nama di sini supaya ikut dimuat di layar awal. */
const MODELS = ['budi', 'krat', 'kampung', 'warga', 'hewan'] as const;
export type ModelName = (typeof MODELS)[number];
const store = new Map<ModelName, THREE.Group>();

export async function loadAssets(onProgress: (t: number) => void) {
  const loader = new GLTFLoader(); let done = 0;
  await Promise.all(MODELS.map(async (n) => {
    const g = await loader.loadAsync(`${import.meta.env.BASE_URL}models/${n}.glb`);
    store.set(n, g.scene); onProgress(++done / MODELS.length);
  }));
}
/** Salinan model, atau satu benda di dalamnya. Geometri dan tekstur tetap dipakai bersama. */
export function model(name: ModelName, part?: string) {
  const g = store.get(name);
  if (!g) throw new Error(`Model "${name}" belum dimuat`);
  const src = part ? g.getObjectByName(part) : g;
  if (!src) throw new Error(`Benda "${part}" tidak ada di model "${name}"`);
  return clone(src) as THREE.Group;
}
