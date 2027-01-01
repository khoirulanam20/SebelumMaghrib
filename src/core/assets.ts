import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

/** Semua model buatan `tools/blender`. Tambah nama di sini supaya ikut dimuat di layar awal. */
const MODELS = ['budi', 'krat', 'kampung', 'kampung_rumah', 'kampung_tempat', 'kampung_dalam', 'kampung_markas', 'kampung_desa', 'warga', 'hewan', 'benda'] as const;
export type ModelName = (typeof MODELS)[number];
const store = new Map<ModelName, THREE.Group>();

export async function loadAssets(onProgress: (t: number) => void) {
  const loader = new GLTFLoader(), draco = new DRACOLoader().setDecoderPath(`${import.meta.env.BASE_URL}draco/`); const diambil = MODELS.map(() => 0), ukuran = MODELS.map(() => 1e6), lapor = () => onProgress(MODELS.reduce((a, _, i) => a + diambil[i] * ukuran[i], 0) / ukuran.reduce((a, b) => a + b));
  loader.setDRACOLoader(draco);
  await Promise.all(MODELS.map(async (n, i) => {
    const g = await loader.loadAsync(`${import.meta.env.BASE_URL}models/${n}.glb`, (e) => { if (e.lengthComputable) { ukuran[i] = e.total; diambil[i] = e.loaded / e.total; lapor(); } });
    store.set(n, g.scene); diambil[i] = 1; lapor();
  }));
  draco.dispose();
  shareMaterials(['kampung', 'kampung_rumah', 'kampung_tempat', 'kampung_dalam', 'kampung_markas', 'kampung_desa']);
}
/** File pertama membawa tekstur; bahan bernama sama di file lain diganti dengan miliknya. */
function shareMaterials(names: ModelName[]) {
  const mats = new Map<string, THREE.Material>();
  for (const n of names) store.get(n)!.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const mat = m.material as THREE.Material, first = mats.get(mat.name);
    if (first) m.material = first; else mats.set(mat.name, mat);
  });
}
/** Salinan model, atau satu benda di dalamnya. Geometri dan tekstur tetap dipakai bersama. */
export function model(name: ModelName, part?: string) {
  const g = store.get(name);
  if (!g) throw new Error(`Model "${name}" belum dimuat`);
  const src = part ? g.getObjectByName(part) : g;
  if (!src) throw new Error(`Benda "${part}" tidak ada di model "${name}"`);
  return clone(src) as THREE.Group;
}
/** File yang berisi benda kampung bernama `part`. */
export const partOf = (part: string): ModelName | undefined => (['kampung', 'kampung_rumah', 'kampung_tempat', 'kampung_dalam', 'kampung_markas', 'kampung_desa'] as const).find((n) => store.get(n)?.getObjectByName(part));
/** Bahan bertekstur dari kampung.glb menurut namanya: paving, semen, dan lain-lain. */
export function material(nama: string) {
  let found: THREE.MeshStandardMaterial | undefined;
  store.get('kampung')!.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.name === nama) found = m; });
  if (!found) throw new Error(`Bahan "${nama}" tidak ada di kampung.glb`);
  return found;
}
